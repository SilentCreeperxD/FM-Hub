//! Ligação ao FM HUB: ler uma cópia da app, conferir a extracção contra ela e preparar o que se importa.

use crate::extraccao::{Extraccao, Jogador, Transferencia, ATRIBUTOS};
use crate::percurso::{EpocaNoClube, Numeros};
use crate::premios::Premio;
use crate::tacticas::Lado;
use crate::{erro, Resultado};
use serde::Serialize;
use crate::palmares::Classificacao;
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
    /// Os salários da app estão todos em euros por semana. O jogo deixa escolher outra moeda e outro período.
    euros_por_semana: bool,
    transferencias: Vec<Map<String, Value>>,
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
        let euros_por_semana = jogadores.values().flat_map(|j| j.datas.values()).filter_map(|c| valor(c, "Salário")).all(|v| v.ends_with("€ p/s") || v.ends_with("£ p/s"));
        let transferencias = c["historia"].as_array().into_iter().flatten().filter(|x| x["tipo"] == "transferencia").filter_map(|x| x.as_object().cloned()).collect();
        Ok(Copia { jogadores, euros_por_semana, transferencias })
    }

    /// Já está na app, talvez com o nome que o jogador tinha na altura.
    fn tem(&self, t: &Transferencia) -> bool {
        self.transferencias.iter().any(|x| {
            let v = |k| valor(x, k);
            v("data") == Some(&t.data) && v("sentido") == Some(sentido(t)) && (v("idJogador") == Some(&t.idu) || v("nome") == Some(&t.nome) || (v("clube"), v("valor")) == (Some(&t.clube), Some(&t.valor)))
        })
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
    /// No plantel e ainda fora do FM HUB: IDU e nome no save.
    pub novos: Vec<[String; 2]>,
    /// Campos lidos na app na mesma data do save: têm de ser todos iguais.
    pub mesma_data: BTreeMap<String, Campo>,
    /// Atributos face à observação anterior da app: aqui as diferenças são evolução.
    pub evolucao: Campo,
    pub data_anterior: Option<String>,
}

fn texto_data(iso: &str) -> String {
    let p: Vec<u32> = iso.split('-').filter_map(|x| x.parse().ok()).collect();
    format!("{}/{}/{}", p[2], p[1], p[0])
}

/// Só o que já foi validado contra o jogo. O salário só vai para uma app que já o tenha em euros por semana.
fn campos_validados(j: &Jogador, salario: bool) -> Map<String, Value> {
    let mut c = Map::new();
    let mut por = |k: &str, v: String| c.insert(k.into(), json!(v));
    if let (Some(n), Some(i)) = (&j.nascimento, j.idade) {
        por("Data Nasc.", format!("{} ({i} anos)", texto_data(n)));
        por("Idade", i.to_string());
    }
    if let Some(v) = j.nacionalidade {
        por("Nac", v.into());
    }
    for (k, v) in ["Pé Preferido", "Pé Esquerdo", "Pé Direito"].iter().zip(j.pes.iter().flatten()) {
        por(k, v.to_string());
    }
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
    if !j.posicao.is_empty() {
        c.insert("Posição".into(), json!(j.posicao));
    }
    if let Some(v) = &j.clube {
        c.insert("Clube".into(), json!(v));
    }
    // "Equipa", na exportação do jogo, é a da selecção
    if let Some(v) = j.equipa {
        c.insert("Equipa do Clube".into(), json!(v));
    }
    if let Some(v) = &j.fim_contrato {
        c.insert("Expira".into(), json!(texto_data(v)));
    }
    // o empréstimo: para onde (se for o nosso clube, veio emprestado) e quando acaba
    if let (Some(clube), Some(fim)) = (&j.provisorio.clube_do_emprestimo, &j.provisorio.fim_emprestimo) {
        c.insert("Emprestado a".into(), json!(clube));
        c.insert("Fim do empréstimo".into(), json!(texto_data(fim)));
    }
    if let Some(v) = j.falta_no_contrato {
        c.insert("Falta no contrato".into(), json!(v));
    }
    if let Some(v) = j.salario.as_ref().filter(|_| salario) {
        c.insert("Salário".into(), json!(v));
    }
    if let Some(v) = j.valor.as_ref().filter(|_| salario) {
        c.insert("Valor Estimado".into(), json!(v));
    }
    // valem em conjunto: a app esquece as de outra data quando vêm estas
    for (k, v) in j.estatisticas.iter().flat_map(|e| &e.colunas) {
        c.insert((*k).into(), json!(v));
    }
    c
}

pub fn comparar(e: &Extraccao, copia: &Copia) -> Comparacao {
    let mut r = Comparacao::default();
    for j in &e.jogadores {
        let Some(h) = copia.jogadores.get(&j.idu) else {
            if j.do_plantel {
                r.novos.push([j.idu.clone(), j.nome.clone().unwrap_or_default()]);
            }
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
        let validados = campos_validados(j, copia.euros_por_semana);
        if let Some(c) = h.datas.get(&e.origem.data_jogo) {
            if let (Some(x), Some(n)) = (valor(c, "Jogador"), j.alcunha.as_ref().or(j.nome.as_ref())) {
                r.mesma_data.entry("Jogador".into()).or_default().juntar(&j.idu, x, n);
            }
            for (k, v) in &validados {
                if let Some(x) = valor(c, k) {
                    let grupo = if j.atributos.contains_key(k.as_str()) { "Atributos" } else { k };
                    r.mesma_data.entry(grupo.into()).or_default().juntar(&j.idu, x, v.as_str().unwrap_or(""));
                }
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

fn sentido(t: &Transferencia) -> &'static str {
    if t.entrada {
        "entrada"
    } else {
        "saida"
    }
}

/// Transferências e finanças. Vão com `quando` 1: o que já estiver na app com o mesmo ID, lido de um print
/// ou escrito à mão, é mais recente e fica como está.
fn historia(e: &Extraccao, copia: Option<&Copia>) -> Vec<Value> {
    let mut v: Vec<Value> = e
        .transferencias
        .iter()
        .filter(|t| !copia.is_some_and(|c| c.tem(t)))
        .map(|t| {
            let s = sentido(t);
            json!({"id": format!("t|{}|{}|{s}", t.data, t.nome), "tipo": "transferencia", "sentido": s, "data": t.data, "nome": t.nome, "idJogador": t.idu, "clube": t.clube, "valor": t.valor, "quando": 1})
        })
        .collect();
    if let Some(f) = &e.financas {
        v.extend(f.meses.iter().map(|m| json!({
            "id": format!("f|{}", m.data), "tipo": "financas", "data": m.data, "quando": 1,
            "saldo": m.saldo, "lucroMes": m.lucro, "receitaMes": m.receita, "despesaMes": m.despesa,
            "orcTransf": m.orcamento_transferencias, "orcSalarial": m.orcamento_salarios, "gastoSalarial": m.salarios,
        })));
        let d = &e.origem.data_jogo;
        v.push(json!({
            "id": format!("f|{d}"), "tipo": "financas", "data": d, "quando": 1,
            "saldo": f.saldo, "lucroMes": f.lucro_mes, "lucroEpoca": f.lucro_epoca, "lucroUltima": f.lucro_epoca_passada,
            "receitaMes": f.receita_mes, "despesaMes": f.despesa_mes,
            "orcTransf": f.orcamento_transferencias, "orcSalarial": f.orcamento_salarios, "gastoSalarial": f.salarios,
            "receitas": f.receitas, "despesas": f.despesas,
        }));
    }
    v
}

/// Quem já saiu do clube, com os jogos que lá fez. Não vai nos registos, que são o plantel. Aqui vale o save mais recente.
fn antigos(e: &Extraccao) -> impl Iterator<Item = Value> + '_ {
    e.antigos.iter().map(|a| {
        let gr = a.posicao == "GR";
        let oficiais: Vec<Value> = a.oficiais.iter().map(|x| json!(epoca(x, gr))).collect();
        json!({"id": format!("a|{}", a.idu), "tipo": "antigo", "idJogador": a.idu, "nome": a.nome, "nascimento": a.nascimento, "nac": a.nacionalidade,
            "posicao": a.posicao, "clube": a.clube, "data": e.origem.data_jogo, "oficiais": oficiais, "premios": premios(&a.premios), "quando": e.origem.gravado_em})
    })
}

/// As listas preferenciais. Todos levam a hora do save: na app contam só os do save mais recente.
fn observados(e: &Extraccao, euros: bool) -> impl Iterator<Item = Value> + '_ {
    e.observados.iter().flatten().map(move |o| {
        let listas: Vec<Value> = o.listas.iter().map(|(nome, entrou)| json!([nome, entrou])).collect();
        json!({"id": format!("o|{}", o.idu), "tipo": "observado", "idJogador": o.idu, "nome": o.nome, "nascimento": o.nascimento, "nac": o.nacionalidade, "posicao": o.posicao,
            "clube": o.clube, "expira": o.fim_contrato, "valor": o.valor.as_ref().filter(|_| euros), "salario": o.salario.as_ref().filter(|_| euros), "atributos": o.atributos, "listas": listas, "data": e.origem.data_jogo, "quando": e.origem.gravado_em})
    })
}

/// Classificações e troféus do clube, com `quando` 1 e um ID que não muda de save para save: o que se emendar ou
/// apagar na app fica como lá está.
///
/// Vai sempre um registo a dizer o que se conseguiu ler, para a app não tomar por falta de títulos o que não se leu.
fn palmares(e: &Extraccao) -> Vec<Value> {
    let epoca = |ano: u16| format!("{ano}/{:02}", (ano + 1) % 100);
    let nomeada = |ano: u16| e.titulos.iter().flat_map(|t| &t.classificacoes).any(|x| x.1.ano == ano);
    let (sem_nome, tacas) = e.palmares.as_ref().map(|p| (p.sem_nome.iter().filter(|a| !nomeada(**a)).map(|a| epoca(*a)).collect(), p.tacas_por_ler.clone())).unwrap_or((vec![], vec![]));
    let leitura = json!({"id": "palmares", "tipo": "palmares", "lido": e.palmares.is_some(), "semNome": sem_nome, "tacasPorLer": tacas, "titulos": e.titulos.is_some(), "quando": e.origem.gravado_em});
    let trofeu = |nome: &str, ano: u16| json!({"id": format!("p|{ano}|{nome}"), "tipo": "trofeu", "epoca": epoca(ano), "nome": nome, "lugar": null, "notas": "", "quando": 1});
    // os de antes da carreira vão num registo à parte, para não contarem como ganhos por quem joga
    let historial = e.titulos.as_ref().map(|t| {
        let provas: Vec<Value> = t.antigos.iter().map(|(nome, epocas)| json!({"nome": nome, "epocas": epocas})).collect();
        json!({"id": "historial", "tipo": "historial", "provas": provas, "quando": e.origem.gravado_em})
    });
    let fora: Vec<Value> = e.titulos.iter().flat_map(|t| &t.carreira).map(|(nome, ano)| trofeu(nome, *ano)).collect();
    let Some(p) = &e.palmares else { return fora.into_iter().chain(historial).chain([leitura]).collect() };
    let lugar = |nome: &str, c: &Classificacao| {
        json!({"id": format!("e|{}|{nome}", c.ano), "tipo": "epoca", "epoca": epoca(c.ano), "nome": nome, "lugar": c.lugar, "notas": "", "quando": 1,
            "tabela": {"equipas": c.equipas, "jogos": c.jogos, "v": c.vitorias, "e": c.empates, "d": c.derrotas, "gm": c.marcados, "gs": c.sofridos, "pontos": c.pontos}})
    };
    let nomeadas = e.titulos.iter().flat_map(|t| &t.classificacoes).map(|(nome, c)| lugar(nome, c));
    let lugares = p.classificacoes.iter().map(|c| lugar(c.prova, c)).chain(nomeadas);
    let trofeus = p.trofeus.iter().map(|t| trofeu(t.prova, t.ano)).chain(fora);
    let perdidas = p.finais_perdidas.iter().map(|t| json!({"id": format!("e|{}|{}", t.ano, t.prova), "tipo": "epoca", "epoca": epoca(t.ano), "nome": t.prova, "lugar": 2, "notas": "Final perdida", "quando": 1}));
    lugares.chain(trofeus).chain(perdidas).chain(historial).chain([leitura]).collect()
}

/// As provas cujo número na base do FM já vi confirmado num save. Das outras a app diz o nome que já souber.
const NOMES_DE_LIGAS: [(u32, &str); 6] = [(60, "Primeira Liga Portuguesa"), (11, "Premier League"), (12, "Championship"), (13, "League One"), (14, "League Two"), (109201, "National League")];

/// O nome de uma liga cujo número já vi confirmado.
pub(crate) fn nome_de_liga(prova: u32) -> Option<&'static str> {
    NOMES_DE_LIGAS.iter().find(|x| x.0 == prova).map(|x| x.1)
}

fn epoca_atual(l: &crate::extraccao::Liga) -> String {
    if l.cruzado { format!("{}/{:02}", l.ano, (l.ano + 1) % 100) } else { l.ano.to_string() }
}

/// Os jogos da época. É um tipo que as apps mais antigas deixam de fora.
fn calendario(e: &Extraccao) -> Option<Value> {
    let l = e.liga.as_ref().filter(|_| !e.calendario.is_empty())?;
    Some(json!({"id": "calendario", "tipo": "calendario", "epoca": epoca_atual(l), "data": e.origem.data_jogo, "quando": e.origem.gravado_em, "jogos": e.calendario, "outros": e.outros}))
}

/// A classificação de hoje. É um tipo que as apps mais antigas deixam de fora.
fn liga(e: &Extraccao) -> Option<Value> {
    let l = e.liga.as_ref()?;
    let t = &l.tabela;
    let epoca = epoca_atual(l);
    let nome = nome_de_liga(t.prova).unwrap_or("");
    let classificacao: Vec<Value> = e.classificacao.iter().map(|c| {
        let x = &c.linha;
        json!({"nome": c.nome, "nossa": c.nossa, "jogos": x.jogos, "v": x.vitorias, "e": x.empates, "d": x.derrotas, "gm": x.marcados, "gs": x.sofridos, "pontos": x.pontos})
    }).collect();
    Some(json!({"id": "liga", "tipo": "liga", "epoca": epoca, "nome": nome, "lugar": t.lugar, "data": e.origem.data_jogo, "quando": e.origem.gravado_em, "classificacao": classificacao,
        "tabela": {"equipas": t.equipas, "jogos": t.jogos, "v": t.vitorias, "e": t.empates, "d": t.derrotas, "gm": t.marcados, "gs": t.sofridos, "pontos": t.pontos}}))
}

/// Quem jogou cada final ganha e quem era o capitão. É um tipo que as apps mais antigas deixam de fora.
fn finais(e: &Extraccao) -> impl Iterator<Item = Value> + '_ {
    e.finais.iter().map(|f| {
        json!({"id": format!("final|{}|{}", f.ano, f.prova), "tipo": "final", "epoca": format!("{}/{:02}", f.ano, (f.ano + 1) % 100), "nome": f.prova, "data": f.data,
            "jogaram": f.jogaram, "capitao": f.capitao, "quando": e.origem.gravado_em})
    })
}

/// As tácticas, com a hora do save: vale a mais recente. A app só mostra as que não estiverem lá com o mesmo nome, feitas à mão.
fn tacticas(e: &Extraccao) -> impl Iterator<Item = Value> + '_ {
    e.tacticas.iter().enumerate().map(|(i, t)| {
        let onze: Vec<Value> = t
            .onze
            .iter()
            .map(|l| {
                let mut v = json!({"pos": l.pos, "sigla": l.sigla, "papel": l.papel, "tarefa": l.tarefa, "titular": l.titular});
                if let Some(x) = l.sem_bola {
                    v["semBola"] = json!(x);
                }
                if let Some(x) = l.lado {
                    v["x"] = json!(if x == Lado::Esquerda { 37 } else { 63 });
                }
                v
            })
            .collect();
        json!({"id": format!("s|{}", t.nome), "tipo": "tactica", "nome": t.nome, "mentalidade": t.mentalidade.unwrap_or(""), "principal": i == 0, "onze": onze, "quando": e.origem.gravado_em})
    })
}

fn premios(l: &[Premio]) -> Value {
    l.iter().map(|p| json!([p.ano, p.nome, p.lugar])).collect()
}

/// Uma época num clube. O historial do jogo não mostra suplentes nem cartões.
fn epoca(e: &EpocaNoClube, guarda_redes: bool) -> Map<String, Value> {
    let mut m = numeros(&e.numeros, guarda_redes);
    m.retain(|k, _| if e.so_jogos_e_golos { ["jogos", "golos"].contains(&k.as_str()) } else { !["suplente", "am", "verm"].contains(&k.as_str()) });
    m.insert("ano".into(), json!(e.ano));
    m.insert("equipa".into(), json!(e.equipa));
    m
}

/// Como a app guarda uma linha de números lida de um print.
fn numeros(n: &Numeros, guarda_redes: bool) -> Map<String, Value> {
    let mut m = Map::new();
    for (k, v) in [("jogos", n.jogos), ("suplente", n.suplente), ("golos", n.golos), ("assist", n.assistencias), ("mec", n.homem_do_jogo), ("am", n.amarelos), ("verm", n.vermelhos)] {
        m.insert(k.into(), json!(v));
    }
    if let Some(v) = n.nota.as_ref().and_then(|v| v.parse::<f64>().ok()) {
        m.insert("nota".into(), json!(v));
    }
    if n.parcial {
        m.remove("mec");
        m.remove("verm");
    } else if guarda_redes {
        m.insert("sofridos".into(), json!(n.sofridos));
        m.insert("semSofrer".into(), json!(n.sem_sofrer));
    }
    m
}

/// As estatísticas por competição e o historial, no sítio onde a app põe os dos prints. Também com `quando` 1:
/// um print do utilizador, da mesma data, vale mais e só recebe o que lhe faltar.
fn print(j: &Jogador, data: &str, euros: bool, lesoes: bool) -> Option<Value> {
    let gr = j.posicao == "GR";
    let com = |mut m: Map<String, Value>, k: &str, v: &str| {
        m.insert(k.into(), json!(v));
        m
    };
    let mut r = json!({"id": j.idu, "data": data, "quando": 1, "posicoes": j.posicoes, "funcoes": [], "dados": {}, "stats": [], "carreira": []});
    if let Some(e) = j.estatisticas.as_ref().filter(|e| !e.por_prova.is_empty()) {
        r["stats"] = e.por_prova.iter().map(|(k, n)| com(numeros(n, gr), "comp", k)).collect();
        r["total"] = json!(numeros(&e.total, gr));
        r["dataStats"] = json!(data);
    }
    if let Some(h) = j.historico.as_ref().filter(|h| !h.epocas.is_empty()) {
        // o historial do jogo não mostra suplentes nem cartões
        let so = |n: &Numeros| {
            let mut m = numeros(n, gr);
            m.retain(|k, _| !["suplente", "am", "verm"].contains(&k.as_str()));
            m
        };
        let linha = |e: &EpocaNoClube| {
            let m = epoca(e, gr);
            match e.info.as_ref().filter(|i| euros || !i.contains('€')) {
                Some(i) => com(m, "info", i),
                None => m,
            }
        };
        r["carreira"] = h.epocas.iter().map(linha).collect();
        r["oficiais"] = h.oficiais.iter().filter(|e| e.numeros.jogos > 0).map(|e| json!(epoca(e, gr))).collect();
        r["dataCarreira"] = json!(data);
        if let Some(t) = &h.total {
            r["carreiraTotal"] = json!(so(t));
        }
    }
    // num campo à parte: as estrelas que o utilizador pôs na app valem sempre mais
    if let Some(e) = &j.estrelas {
        r["estimativa"] = json!({"capAtual": e.capacidade, "capPotencial": e.potencial, "reputacao": e.reputacao});
        // o potencial de um jovem é um intervalo: as estrelas brancas do jogo
        if e.potencial_max > e.potencial {
            r["estimativa"]["capPotencialMax"] = json!(e.potencial_max);
        }
    }
    if let Some(n) = j.camisola {
        r["camisola"] = json!(n);
    }
    if let Some(c) = j.capitao {
        r["capitao"] = json!(c);
    }
    if !j.premios.is_empty() {
        r["premios"] = premios(&j.premios);
    }
    if let Some((n, ano)) = j.seguidos {
        r["seguidos"] = json!({"n": n, "ano": ano});
    }
    if !j.torneios.is_empty() {
        r["torneios"] = json!(j.torneios);
    }
    // sem lesão vai `null`, que é diferente de não saber
    if lesoes {
        r["lesao"] = json!(j.lesao);
        r["dataLesao"] = json!(data);
    }
    if let Some(c) = &j.castigo {
        r["castigo"] = json!(c.as_ref().map(|d| json!({"desde": d})));
        r["dataCastigo"] = json!(data);
    }
    if let Some(l) = &j.caracteristicas {
        let mut l: Vec<String> = l.iter().map(|x| x.to_string()).collect();
        match j.caracteristicas_por_ler {
            0 if l.is_empty() => l.push("Nenhuma".into()),
            0 => {}
            n => l.push(format!("{}{n} por identificar", if l.is_empty() { "" } else { "mais " })),
        }
        r["dados"]["Características"] = json!(l.join("; "));
    }
    if let Some(v) = j.estatuto {
        r["dados"]["Tempo de jogo acordado"] = json!(v);
    }
    if let Some(inicio) = j.provisorio.inicio_contrato.as_ref().filter(|_| euros && !j.condicoes.is_empty()) {
        let l = |premio: bool| j.condicoes.iter().filter(|x| x.premio == premio).map(|x| json!([x.nome, x.valor])).collect::<Vec<_>>();
        r["contrato"] = json!({"data": data, "inicio": inicio, "premios": l(true), "clausulas": l(false)});
    }
    let tem = !j.posicoes.is_empty() || ["dataStats", "dataCarreira", "contrato"].iter().any(|k| !r[*k].is_null());
    tem.then_some(r)
}

/// Ficheiro que a app aceita em "Repor cópia", com o plantel do clube, as estatísticas, os historiais,
/// as transferências e as finanças. Notas e fotografias não vão, por isso não podem ser alteradas. Com uma cópia da app, serve de protecção: o save tem de ser da mesma carreira
/// e ninguém com o mesmo ID e outro nascimento passa.
pub fn para_a_app(e: &Extraccao, com_copia: Option<(&Comparacao, &Copia)>) -> Resultado<Value> {
    if let Some((c, _)) = com_copia {
        mesma_carreira(c)?;
    }
    let fora: BTreeSet<&String> = com_copia.iter().flat_map(|(c, _)| c.conflitos.iter().chain(&c.por_confirmar)).collect();
    let salario = com_copia.is_none_or(|(_, x)| x.euros_por_semana);
    // a app toma por plantel quem vem na data mais recente: quem já saiu do clube não pode ir
    let vai = |j: &Jogador| j.do_plantel && !fora.contains(&j.idu);
    let registos: Vec<Value> = e
        .jogadores
        .iter()
        .filter(|j| vai(j))
        .filter_map(|j| {
            // o nome fica como o utilizador o tem na app
            let na_app = com_copia.and_then(|(_, x)| x.jogadores.get(&j.idu)?.datas.values().rev().find_map(|c| valor(c, "Jogador")));
            let nome = na_app.or(j.alcunha.as_deref()).or(j.nome.as_deref())?;
            let mut campos = Map::new();
            campos.insert("IDU".into(), json!(j.idu));
            campos.insert("Jogador".into(), json!(nome));
            campos.extend(campos_validados(j, salario));
            // a hora do save, e não a de agora: repetir a extracção dá sempre o mesmo ficheiro
            Some(json!({"id": j.idu, "data": e.origem.data_jogo, "campos": campos, "quando": e.origem.gravado_em}))
        })
        .collect();
    if registos.is_empty() {
        return erro("Não encontrei jogadores do teu clube neste save. Não preparei nada para importar.");
    }
    // os valores são em euros: numa app noutra moeda não se misturam
    let mut historia = if salario { historia(e, com_copia.map(|x| x.1)) } else { vec![] };
    historia.extend(antigos(e));
    historia.extend(observados(e, salario));
    historia.extend(palmares(e));
    historia.extend(liga(e));
    historia.extend(calendario(e));
    historia.extend(finais(e));
    historia.extend(tacticas(e));
    let prints: Vec<Value> = e.jogadores.iter().filter(|j| vai(j)).filter_map(|j| print(j, &e.origem.data_jogo, salario, e.lesoes_lidas)).collect();
    // é por "carreira" que a app sabe onde guardar o ficheiro, sem misturar saves
    let moeda = json!({"simbolo": if e.moeda.libras { "£" } else { "€" }, "euros_por_libra": e.moeda.euros_por_libra});
    let mut dados = json!({"app": "fmclubhub", "versao": 1, "carreira": {"id": e.carreira, "clube": e.clube, "moeda": moeda}, "registos": registos, "fotos": [], "notas": [], "historia": historia, "prints": prints});
    if e.moeda.libras {
        em_libras(&mut dados);
    }
    Ok(dados)
}

/// Troca o símbolo só onde vem a seguir a uma quantia ("32.500 € p/s", "13,75M €"): um nome com "€" fica como está.
fn em_libras(v: &mut Value) {
    match v {
        Value::String(t) if t.contains('€') => {
            let mut antes = ['\0', '\0'];
            *t = t.chars().map(|c| {
                let quantia = c == '€' && matches!(antes[1], ' ' | '\u{a0}') && matches!(antes[0], '0'..='9' | 'm' | 'M');
                antes = [antes[1], c];
                if quantia { '£' } else { c }
            }).collect();
        }
        Value::Array(l) => l.iter_mut().for_each(em_libras),
        Value::Object(o) => o.values_mut().for_each(em_libras),
        _ => {}
    }
}

/// Na mesma carreira ninguém muda de nascimento. Tolera-se um engano na app, não mais do que isso.
fn mesma_carreira(c: &Comparacao) -> Resultado<()> {
    let n = c.conflitos.len();
    if c.confirmados.is_empty() || n > 1 && n * 10 > n + c.confirmados.len() {
        return erro("Este save não parece ser da mesma carreira que a cópia do FM HUB: os jogadores não coincidem. Não preparei nada, para não misturar as duas.");
    }
    Ok(())
}

/// Resumo para o ecrã.
pub fn resumo(e: &Extraccao, c: Option<&Comparacao>) -> String {
    let mut l = vec![format!("Data no jogo: {}", texto_data(&e.origem.data_jogo)), format!("Jogadores no save: {} ({} com ID provado)", e.diagnostico.jogadores_no_save, e.diagnostico.com_identidade)];
    if let Some(n) = &e.clube {
        l.push(format!("Clube: {n}, com {} jogadores", e.jogadores.iter().filter(|j| j.do_plantel).count()));
    }
    let b = e.jogadores.iter().filter(|j| j.equipa_b).count();
    if b > 0 {
        l.push(format!("Da equipa B, que ficam de fora: {b}"));
    }
    l.push(format!("Já jogaram no clube e saíram: {}", e.antigos.len()));
    if let Some(o) = &e.observados {
        let n = e.diagnostico.observados_por_identificar;
        l.push(format!("Nas listas preferenciais e nos relatórios dos olheiros: {}{}", o.len(), if n > 0 { format!(", mais {n} que não consegui identificar") } else { String::new() }));
    }
    let quantos = |f: &dyn Fn(&&Jogador) -> bool| e.jogadores.iter().filter(|j| j.do_plantel).filter(f).count();
    let mut faltas: BTreeMap<&str, usize> = BTreeMap::new();
    for m in e.jogadores.iter().filter(|j| j.do_plantel).filter_map(|j| j.falta_no_contrato) {
        *faltas.entry(m).or_default() += 1;
    }
    for (m, n) in faltas {
        l.push(format!("Sem salário ou fim de contrato: {n} ({m})"));
    }
    let sem_valor = quantos(&|j| j.valor.is_none());
    if sem_valor > 0 {
        l.push(format!("Sem valor no save: {sem_valor}"));
    }
    if e.diagnostico.transferencias_incompletas > 0 {
        l.push(format!("Transferências que ficaram de fora, por não saber o nome ou o outro clube: {}", e.diagnostico.transferencias_incompletas));
    }
    let na = |n: &str| quantos(&|j| j.equipa == Some(n));
    let escaloes = [("Equipa B", "equipa B"), ("U-23", "sub-23"), ("U-21", "sub-21"), ("U-19", "sub-19"), ("U-18", "sub-18")].map(|(k, t)| (na(k), t));
    let jovens: String = escaloes.iter().filter(|x| x.0 > 0).map(|(n, t)| format!(", {t}: {n}")).collect();
    l.push(format!("Equipa A: {}{jovens}, por identificar: {} (com os emprestados)", na("Equipa A"), quantos(&|j| j.equipa.is_none() && j.provisorio.clube_do_emprestimo.is_none())));
    l.push(format!("Com estatísticas da época: {}", quantos(&|j| j.estatisticas.is_some())));
    l.push(format!("Com historial: {}, {} deles com a carreira toda", quantos(&|j| j.historico.is_some()), quantos(&|j| j.historico.as_ref().is_some_and(|h| h.total.is_some()))));
    l.push(format!("Com prémios e cláusulas do contrato: {}", quantos(&|j| !j.condicoes.is_empty())));
    let por_ler: usize = e.jogadores.iter().filter(|j| j.do_plantel).map(|j| j.clausulas_por_ler).sum();
    if por_ler > 0 {
        l.push(format!("Cláusulas que ainda não sei ler, e ficam de fora: {por_ler}"));
    }
    l.push(format!("Classificações e troféus: {}", match &e.palmares {
        Some(p) if !p.sem_nome.is_empty() => format!("{} e {} (épocas numa liga que ainda não reconheço: {})", p.classificacoes.len(), p.trofeus.len(), p.sem_nome.len()),
        Some(p) => format!("{} e {}", p.classificacoes.len(), p.trofeus.len()),
        None => "não os consegui provar, ficam de fora".into(),
    }));
    l.push(match e.lesoes_lidas {
        true => format!("Lesionados: {}", quantos(&|j| j.lesao.is_some())),
        false => "Lesionados: não os consegui ler".into(),
    });
    l.push(format!("Tácticas: {}", e.tacticas.len()));
    l.push(format!("Prémios individuais: {}", e.jogadores.iter().filter(|j| j.do_plantel).map(|j| j.premios.len()).sum::<usize>()));
    l.push(format!("Transferências: {}", e.transferencias.len()));
    l.push(format!("Finanças: {}", match &e.financas {
        Some(f) => format!("lidas, com {} meses para trás", f.meses.len()),
        None => "não encontradas".into(),
    }));
    if let Some(c) = c {
        l.push(format!("Do teu FM HUB: {} confirmados, {} por confirmar, {} em conflito, {} não encontrados", c.confirmados.len(), c.por_confirmar.len(), c.conflitos.len(), e.em_falta.len()));
        for (k, v) in &c.mesma_data {
            l.push(format!("{k} na mesma data: {} de {} iguais", v.iguais, v.comparados));
        }
        if let Some(d) = &c.data_anterior {
            l.push(format!("Atributos que mudaram desde {}: {}", texto_data(d), c.evolucao.diferentes.len()));
        }
        l.push(format!("No clube e ainda fora do FM HUB: {}", c.novos.len()));
    }
    l.join("\n")
}

/// As imagens que foram. `None` se não houver no PC nenhuma pasta de imagens.
pub fn linha_das_imagens(c: Option<crate::caras::Contas>, plantel: usize) -> Linha {
    let como = "Põe um pacote de caras e emblemas na pasta graphics do teu FM e grava o jogo";
    let (estado, nota) = match c {
        None => ("nao", format!("Não encontrei imagens do FM neste PC. {como}")),
        Some(c) => {
            let nota = format!("Caras de {} em {plantel} do plantel e de {} fora dele, e {} emblemas", c.plantel, c.outros, c.emblemas);
            (if c.plantel + c.outros + c.emblemas == 0 { "nao" } else if c.plantel < plantel { "falhas" } else { "lido" }, nota)
        }
    };
    Linha { nome: "Caras e emblemas", estado, nota }
}

/// Uma linha da cobertura, para a página do PC. As notas vão no relatório de problemas: nunca levam nomes.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct Linha {
    pub nome: &'static str,
    pub estado: &'static str,
    pub nota: String,
}

/// O que se leu, o que ficou com falhas, o que é estimativa e o que ainda não se sabe ler.
pub fn cobertura(e: &Extraccao) -> Vec<Linha> {
    let plantel: Vec<&Jogador> = e.jogadores.iter().filter(|j| j.do_plantel).collect();
    let n = plantel.len();
    let com = |f: &dyn Fn(&Jogador) -> bool| plantel.iter().filter(|j| f(j)).count();
    // "lido" se nada faltar; senão "falhas", com a explicação
    let linha = |nome, falhas: bool, nota: String| Linha { nome, estado: if falhas { "falhas" } else { "lido" }, nota };
    let nao = |nome, nota: &str| Linha { nome, estado: "nao", nota: nota.into() };
    let fm27 = e.origem.versao_gravacao.as_deref().is_some_and(|v| v.starts_with("27."));
    let mut l = vec![linha("Plantel e atributos", n == 0, format!("{n} jogadores"))];
    let fm20 = e.origem.versao_gravacao.as_deref().is_some_and(|v| v.starts_with("20."));
    let mut faltas: BTreeMap<&str, usize> = BTreeMap::new();
    for m in plantel.iter().filter_map(|j| j.falta_no_contrato) {
        *faltas.entry(m).or_default() += 1;
    }
    let motivos: String = faltas.iter().map(|(m, q)| format!(". {q}: {m}")).collect();
    let (salario, valor) = (com(&|j| j.salario.is_some()), com(&|j| j.valor.is_some()));
    l.push(linha("Salário e fim do contrato", faltas.keys().any(|m| !m.contains("em data de fim")), format!("Salário de {salario} em {n}{motivos}")));
    let intervalo = if fm27 { ". O FM27 mostra um intervalo: aqui vem um só valor, dentro dele ou muito perto" } else { "" };
    l.push(linha("Valor estimado", valor < n, format!("{valor} em {n}{intervalo}")));
    let sem_equipa = com(&|j| j.equipa.is_none() && j.provisorio.clube_do_emprestimo.is_none());
    l.push(linha("Equipa A e escalões", sem_equipa > 0, if sem_equipa > 0 { format!("{sem_equipa} em {n} por identificar") } else { "Todos identificados".into() }));
    let por_ler: usize = plantel.iter().map(|j| j.clausulas_por_ler).sum();
    l.push(linha("Prémios e cláusulas", por_ler > 0, format!("{} jogadores{}", com(&|j| !j.condicoes.is_empty()), if por_ler > 0 { format!(". De fora, por ainda não as saber ler: {por_ler} cláusulas") } else { String::new() })));
    l.push(linha("Estatísticas da época", false, format!("{} em {n} jogadores", com(&|j| j.estatisticas.is_some()))));
    let com_historial = com(&|j| j.historico.is_some());
    let inteiro = com(&|j| j.historico.as_ref().is_some_and(|h| h.total.is_some()));
    l.push(linha("Historial", false, if fm27 {
        let antes = com(&|j| j.historico.as_ref().is_some_and(|h| h.epocas.iter().any(|e| e.so_jogos_e_golos)));
        // no FM27 há sempre gente com passado: se ninguém o tem, é porque a base de dados do jogo não está cá
        if antes > 0 { format!("{com_historial} em {n} jogadores, {antes} com épocas de antes desta carreira") } else { format!("{com_historial} em {n} jogadores. Só as épocas desta carreira, porque não encontrei o FM27 neste PC") }
    } else {
        format!("{com_historial} em {n} jogadores, {inteiro} com a carreira toda")
    }));
    let fora = e.diagnostico.transferencias_incompletas;
    let de_fora = if fora > 0 { format!(". De fora: {fora}, por não saber o nome ou o outro clube") } else { String::new() };
    let do_inicio = if fm27 { ". As do arranque da carreira não vêm" } else { "" };
    l.push(linha("Transferências", fora > 0, format!("{} lidas{de_fora}{do_inicio}", e.transferencias.len())));
    l.push(match &e.palmares {
        Some(p) => linha("Classificações e troféus", !p.sem_nome.is_empty(), format!("{} classificações e {} troféus{}", p.classificacoes.len(), p.trofeus.len(), if p.sem_nome.is_empty() { String::new() } else { if p.sem_nome.len() == 1 { ". 1 época numa liga que ainda não reconheço".to_string() } else { format!(". {} épocas numa liga que ainda não reconheço", p.sem_nome.len()) } })),
        None if fm27 && e.liga.is_some() => linha("Classificações e troféus", true, "A classificação atual da liga vem. Os troféus não os consegui confirmar".into()),
        None => nao("Classificações e troféus", "Não os consegui confirmar, por isso ficam de fora"),
    });
    if let Some(t) = &e.titulos {
        let n: usize = t.antigos.iter().map(|x| x.1.len()).sum();
        l.push(linha("Títulos de antes da carreira", false, format!("{n} lidos")));
    } else if fm27 {
        l.push(nao("Títulos de antes da carreira", "Não encontrei o FM27 neste PC"));
    }
    l.push(match &e.financas {
        Some(f) => linha("Finanças", false, format!("{} meses para trás", f.meses.len())),
        None => nao("Finanças", "Não as encontrei neste save"),
    });
    l.push(match e.lesoes_lidas {
        true => linha("Lesões atuais", false, format!("{} lesionados", com(&|j| j.lesao.is_some()))),
        false => nao("Lesões atuais", "Não as consegui ler"),
    });
    l.push(linha("Táticas", false, format!("{} lidas", e.tacticas.len())));
    let por_identificar = e.diagnostico.observados_por_identificar;
    l.push(match &e.observados {
        Some(o) => linha("Listas preferenciais e olheiros", por_identificar > 0, format!("{} jogadores{}", o.len(), if por_identificar > 0 { format!(". {por_identificar} por identificar") } else { String::new() })),
        None => nao("Listas preferenciais e olheiros", "Não as consegui ler"),
    });
    // no FM20 isto ainda não se lê
    if fm20 {
        const POR_LER: [&str; 1] = ["Listas preferenciais e olheiros"];
        for x in l.iter_mut().filter(|x| POR_LER.contains(&x.nome)) {
            (x.estado, x.nota) = ("nao", "Ainda não sei ler isto no FM20".into());
        }
    }
    if com(&|j| j.estrelas.is_some()) > 0 {
        l.push(Linha { nome: "Estrelas", estado: "estimado", nota: "Aproximadas, menos certas no potencial. Aparecem de início e podem revelar o que ainda não sabes; desligam-se na app, em Definições".into() });
    }
    l.push(Linha { nome: "Equipa técnica, historial médico completo, FM26", estado: "futuro", nota: "Não vêm nesta versão".into() });
    l
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn datas_como_a_app_os_guarda() {
        assert_eq!(data_iso("1/6/2004 (30 anos)").as_deref(), Some("2004-06-01"));
        assert_eq!(data_iso("16/12/2008").as_deref(), Some("2008-12-16"));
        assert_eq!(data_iso("-"), None);
    }
}
