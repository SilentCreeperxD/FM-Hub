//! Ligação ao FM HUB: ler uma cópia da app, conferir a extracção contra ela e preparar o que se importa.

use crate::extraccao::{Extraccao, Jogador, ATRIBUTOS};
use crate::{erro, Resultado};
use serde::Serialize;
use serde_json::{json, Map, Value};
use std::collections::{BTreeMap, BTreeSet};

/// Um jogador na cópia: os campos de cada data, da mais antiga para a mais recente.
#[derive(Debug, Default)]
struct NaCopia {
    datas: BTreeMap<String, Map<String, Value>>,
    nascimento: Option<String>,
}

#[derive(Debug)]
pub struct Copia {
    jogadores: BTreeMap<String, NaCopia>,
}

/// "1/6/2004 (30 anos)" ou "01/06/2004" → "2004-06-01"
fn data_iso(t: &str) -> Option<String> {
    let mut p = t.split_whitespace().next()?.split('/').map(|x| x.parse::<u32>().ok());
    let (d, m, a) = (p.next()??, p.next()??, p.next()??);
    ((1..=31).contains(&d) && (1..=12).contains(&m) && (1900..2300).contains(&a)).then(|| format!("{a:04}-{m:02}-{d:02}"))
}

/// Valor de um campo; vazio e "-" querem dizer que não há.
fn valor<'a>(c: &'a Map<String, Value>, k: &str) -> Option<&'a str> {
    c.get(k)?.as_str().map(str::trim).filter(|v| !v.is_empty() && *v != "-")
}

/// Só números inteiros por semana: "375.000 € p/s", "275m €". `None` quando não dá para ter a certeza.
fn salario(t: &str) -> Option<f64> {
    let t = t.replace(['€', '\u{a0}', ' '], "").replace("p/s", "").replace("p/semana", "");
    let (n, vezes) = match t.strip_suffix('m') {
        Some(n) => (n.to_string(), 1000.0),
        None => (t, 1.0),
    };
    n.replace('.', "").replace(',', ".").parse::<f64>().ok().map(|v| v * vezes).filter(|v| *v > 0.0)
}

impl Copia {
    pub fn ler(texto: &str) -> Resultado<Copia> {
        let Ok(c) = serde_json::from_str::<Value>(texto.trim_start_matches('\u{feff}')) else { return erro("A cópia do FM HUB não se consegue ler.") };
        let registos = c["registos"].as_array();
        if c["app"] != "fmclubhub" || c["versao"] != 1 || registos.is_none() {
            return erro("Este ficheiro não é uma cópia do FM HUB.");
        }
        let mut jogadores: BTreeMap<String, NaCopia> = BTreeMap::new();
        for r in registos.into_iter().flatten() {
            let (Some(id), Some(data), Some(campos)) = (r["id"].as_str(), r["data"].as_str(), r["campos"].as_object()) else { return erro("A cópia do FM HUB tem um registo estragado.") };
            jogadores.entry(id.into()).or_default().datas.insert(data.into(), campos.clone());
        }
        if jogadores.is_empty() {
            return erro("A cópia do FM HUB não tem jogadores.");
        }
        for j in jogadores.values_mut() {
            j.nascimento = j.datas.values().rev().find_map(|c| data_iso(valor(c, "Data Nasc.")?));
        }
        for p in c["prints"].as_array().into_iter().flatten() {
            if let Some(j) = p["id"].as_str().and_then(|i| jogadores.get_mut(i)) {
                j.nascimento = j.nascimento.take().or_else(|| data_iso(p["dados"]["Nascimento"].as_str()?));
            }
        }
        Ok(Copia { jogadores })
    }

    pub fn ids(&self) -> BTreeSet<String> {
        self.jogadores.keys().cloned().collect()
    }
}

#[derive(Debug, Default, Serialize)]
pub struct Campo {
    pub comparados: usize,
    pub iguais: usize,
    /// IDU, no FM HUB, no save.
    pub diferentes: Vec<[String; 3]>,
}

impl Campo {
    fn juntar(&mut self, id: &str, hub: &str, save: &str) {
        self.comparados += 1;
        if hub == save {
            self.iguais += 1;
        } else {
            self.diferentes.push([id.into(), hub.into(), save.into()]);
        }
    }
}

#[derive(Debug, Default, Serialize)]
pub struct Comparacao {
    /// Prova da identidade: o nascimento da app é igual ao do save.
    pub confirmados: Vec<String>,
    /// O mesmo ID com outro nascimento. Nunca se importam.
    pub conflitos: Vec<String>,
    /// Encontrados, mas sem nascimento na app para confirmar.
    pub por_confirmar: Vec<String>,
    /// No clube e ainda fora do FM HUB: IDU e nome no save.
    pub novos: Vec<[String; 2]>,
    /// Campos lidos na app na mesma data do save: têm de ser todos iguais.
    pub mesma_data: BTreeMap<String, Campo>,
    /// Atributos face à observação anterior da app: aqui as diferenças são evolução.
    pub evolucao: Campo,
    pub data_anterior: Option<String>,
    /// Euros na app por cada libra no save. Se for sempre o mesmo valor, o salário está bem lido.
    pub euros_por_libra: Vec<(String, f64)>,
}

fn texto_data(iso: &str) -> String {
    let p: Vec<u32> = iso.split('-').filter_map(|x| x.parse().ok()).collect();
    format!("{}/{}/{}", p[2], p[1], p[0])
}

/// Só o que já foi validado contra o jogo.
fn campos_validados(j: &Jogador) -> Map<String, Value> {
    let mut c = Map::new();
    for (_, k) in ATRIBUTOS {
        if let Some(v) = j.atributos.get(k) {
            c.insert(k.into(), json!(v.to_string()));
        }
    }
    if let Some(v) = j.altura_cm {
        c.insert("Altura".into(), json!(format!("{v} cm")));
    }
    if let Some(v) = j.peso_kg {
        c.insert("Peso".into(), json!(format!("{v} kg")));
    }
    c
}

pub fn comparar(e: &Extraccao, copia: &Copia) -> Comparacao {
    let mut r = Comparacao::default();
    for j in &e.jogadores {
        let Some(h) = copia.jogadores.get(&j.idu) else {
            r.novos.push([j.idu.clone(), j.nome.clone().unwrap_or_default()]);
            continue;
        };
        match (&h.nascimento, &j.nascimento) {
            (Some(a), Some(b)) if a == b => r.confirmados.push(j.idu.clone()),
            (Some(_), Some(_)) => {
                r.conflitos.push(j.idu.clone());
                continue;
            }
            _ => r.por_confirmar.push(j.idu.clone()),
        }
        let validados = campos_validados(j);
        if let Some(c) = h.datas.get(&e.origem.data_jogo) {
            for (k, v) in &validados {
                if let Some(x) = valor(c, k) {
                    let grupo = if j.atributos.contains_key(k.as_str()) { "Atributos" } else { k };
                    r.mesma_data.entry(grupo.into()).or_default().juntar(&j.idu, x, v.as_str().unwrap_or(""));
                }
            }
            if let (Some(x), Some(v)) = (valor(c, "Expira"), &j.provisorio.fim_contrato) {
                r.mesma_data.entry("Expira".into()).or_default().juntar(&j.idu, x, &texto_data(v));
            }
            if let (Some(x), Some(v)) = (valor(c, "Clube"), &j.provisorio.clube) {
                r.mesma_data.entry("Clube".into()).or_default().juntar(&j.idu, x, v);
            }
            if let (Some(x), Some(v)) = (valor(c, "Salário").and_then(salario), j.provisorio.salario_gbp.filter(|v| *v > 0)) {
                r.euros_por_libra.push((j.idu.clone(), (x / v as f64 * 1e4).round() / 1e4));
            }
        }
        let anterior = h.datas.range(..e.origem.data_jogo.clone()).rev().find(|(_, c)| j.atributos.keys().any(|k| valor(c, k).is_some()));
        if let Some((data, c)) = anterior {
            r.data_anterior = r.data_anterior.take().max(Some(data.clone()));
            for (k, v) in &j.atributos {
                if let Some(x) = valor(c, k) {
                    r.evolucao.comparados += 1;
                    if x == v.to_string() {
                        r.evolucao.iguais += 1;
                    } else {
                        r.evolucao.diferentes.push([format!("{} {k}", j.idu), x.into(), v.to_string()]);
                    }
                }
            }
        }
    }
    r
}

/// Ficheiro que a app aceita em "Repor cópia". Leva só jogadores que já lá estão e de identidade confirmada:
/// notas, fotografias, histórico e prints não vão, por isso não podem ser alterados.
pub fn para_a_app(e: &Extraccao, c: &Comparacao, copia: &Copia) -> Resultado<Value> {
    if c.conflitos.len() * 2 > c.conflitos.len() + c.confirmados.len() {
        return erro("Este save não parece ser o da cópia: a maioria dos jogadores tem outro nascimento. Não preparei nada para importar.");
    }
    let sim: BTreeSet<&String> = c.confirmados.iter().collect();
    let registos: Vec<Value> = e
        .jogadores
        .iter()
        .filter(|j| sim.contains(&j.idu))
        .map(|j| {
            let mut campos = Map::new();
            campos.insert("IDU".into(), json!(j.idu));
            // o nome fica como o utilizador o tem na app
            if let Some(n) = copia.jogadores[&j.idu].datas.values().rev().find_map(|c| valor(c, "Jogador")) {
                campos.insert("Jogador".into(), json!(n));
            }
            campos.extend(campos_validados(j));
            // a hora do save, e não a de agora: repetir a extracção dá sempre o mesmo ficheiro
            json!({"id": j.idu, "data": e.origem.data_jogo, "campos": campos, "quando": e.origem.gravado_em})
        })
        .collect();
    if registos.is_empty() {
        return erro("Nenhum jogador da cópia foi confirmado neste save. Não preparei nada para importar.");
    }
    Ok(json!({"app": "fmclubhub", "versao": 1, "registos": registos, "fotos": [], "notas": [], "historia": [], "prints": []}))
}

/// Resumo para o ecrã.
pub fn resumo(e: &Extraccao, c: Option<&Comparacao>) -> String {
    let mut l = vec![format!("Data no jogo: {}", texto_data(&e.origem.data_jogo)), format!("Jogadores no save: {} ({} com ID provado)", e.diagnostico.jogadores_no_save, e.diagnostico.com_identidade)];
    if let Some(n) = &e.clube {
        l.push(format!("Clube: {n}"));
    }
    if let Some(c) = c {
        l.push(format!("Do teu FM HUB: {} confirmados, {} por confirmar, {} em conflito, {} não encontrados", c.confirmados.len(), c.por_confirmar.len(), c.conflitos.len(), e.em_falta.len()));
        for (k, v) in &c.mesma_data {
            l.push(format!("{k} na mesma data: {} de {} iguais", v.iguais, v.comparados));
        }
        if let Some(d) = &c.data_anterior {
            l.push(format!("Atributos que mudaram desde {}: {}", texto_data(d), c.evolucao.diferentes.len()));
        }
        l.push(format!("No clube e fora do FM HUB: {}", c.novos.len()));
    }
    l.join("\n")
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn datas_e_salarios_como_a_app_os_guarda() {
        assert_eq!(data_iso("1/6/2004 (30 anos)").as_deref(), Some("2004-06-01"));
        assert_eq!(data_iso("16/12/2008").as_deref(), Some("2008-12-16"));
        assert_eq!(data_iso("-"), None);
        assert_eq!(salario("375.000 € p/s"), Some(375000.0));
        assert_eq!(salario("32,5m €"), Some(32500.0));
        assert_eq!(salario("-"), None);
        assert_eq!(salario("275.000 € p/a"), None);
    }
}
