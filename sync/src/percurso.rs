//! Estatísticas e historial de um jogador, escritos como o jogo os mostra.

use crate::anteriores::{Anterior, Saida};
use crate::contratos::valor_no_ecra;
use crate::estatisticas::{Epoca, Linha, Passada, CONTINENTAL, LIGA, PARTICULARES, SELECCAO, TACA};
use serde::Serialize;
use std::collections::BTreeMap;

/// Uma linha das estatísticas por competição ou do historial.
#[derive(Debug, Clone, Default, PartialEq, Serialize)]
pub struct Numeros {
    pub jogos: u32,
    pub suplente: u32,
    pub golos: u32,
    pub assistencias: u32,
    pub homem_do_jogo: u32,
    pub amarelos: u32,
    pub vermelhos: u32,
    pub nota: Option<String>,
    pub sofridos: u32,
    pub sem_sofrer: u32,
    /// Sem homem do jogo, vermelhos nem golos sofridos: não os sei ler neste FM.
    #[serde(skip)]
    pub parcial: bool,
}

impl From<Linha> for Numeros {
    fn from(l: Linha) -> Numeros {
        Numeros { jogos: l.titular, suplente: l.suplente, golos: l.golos, assistencias: l.assistencias, homem_do_jogo: l.homem_do_jogo, amarelos: l.amarelos, vermelhos: l.vermelhos, nota: l.nota(), sofridos: l.sofridos, sem_sofrer: l.sem_sofrer, parcial: false }
    }
}

#[derive(Debug, Clone, Serialize)]
pub struct Estatisticas {
    /// As colunas da exportação do jogo: "10 (16)", "1.216", "7.16", "79%".
    pub colunas: BTreeMap<&'static str, String>,
    pub por_prova: Vec<(&'static str, Numeros)>,
    /// Jogos oficiais pelos clubes.
    pub total: Numeros,
}

/// Uma época numa equipa.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct EpocaNoClube {
    /// "2033/34", ou "2033" quando não sei se o campeonato desse país segue o ano civil.
    pub ano: String,
    pub equipa: String,
    /// Como chegou: "12M €", "Empréstimo", "Livre".
    pub info: Option<String>,
    /// Aqui os jogos são todos, a titular e a suplente.
    pub numeros: Numeros,
    /// De antes da carreira: só se sabem os jogos e os golos.
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    pub so_jogos_e_golos: bool,
}

#[derive(Debug, Clone, Serialize)]
pub struct Historico {
    /// Da mais recente para a mais antiga, só com os jogos do campeonato, como o jogo o mostra.
    pub epocas: Vec<EpocaNoClube>,
    /// As mesmas épocas com liga, taças e provas continentais. O jogo não mostra isto em lado nenhum.
    pub oficiais: Vec<EpocaNoClube>,
    /// Só quando estão cá as épocas todas da carreira.
    pub total: Option<Numeros>,
}

fn milhares(n: u32) -> String {
    let t = n.to_string();
    let grupos: Vec<&str> = t.as_bytes().rchunks(3).rev().map(|c| std::str::from_utf8(c).unwrap()).collect();
    grupos.join(".")
}

/// `n` em `de`, em percentagem; 62,5 dá 63.
fn percentagem(n: u32, de: u32) -> Option<String> {
    (de > 0).then(|| format!("{}%", (200 * n + de) / (2 * de)))
}

pub fn estatisticas(e: &Epoca) -> Estatisticas {
    let t = e.oficiais();
    let jogou = t.jogos() > 0;
    let n = |v: u32| jogou.then(|| v.to_string());
    let jogos = if t.suplente > 0 { format!("{} ({})", t.titular, t.suplente) } else { t.titular.to_string() };
    let colunas = [
        ("Jogos", jogou.then_some(jogos)),
        ("Mins", jogou.then(|| milhares(t.minutos))),
        ("Gls", n(t.golos)),
        ("Ast", n(t.assistencias)),
        ("Cl Med", t.nota()),
        ("HdJ", n(t.homem_do_jogo)),
        ("% Remates", percentagem(t.remates_a_baliza, t.remates)),
        ("% Passe", percentagem(t.passes_certos, t.passes)),
        ("Fnt/90", (t.fintas > 0 && t.minutos > 0).then(|| format!("{:.2}", 90.0 * t.fintas as f64 / t.minutos as f64).replace('.', ","))),
        ("Des G", (t.desarmes > 0).then(|| t.desarmes_ganhos.to_string())),
        ("Pens", n(t.penaltis)),
        ("Amr", n(t.amarelos)),
        ("Vermelhos", n(t.vermelhos)),
    ];
    let provas = [("Liga", LIGA), ("Taça", TACA), ("Continental", CONTINENTAL), ("Internacional (selecção)", SELECCAO), ("Não Oficiais", PARTICULARES)];
    let parcial = |mut n: Numeros| {
        n.parcial = e.parcial;
        n
    };
    Estatisticas {
        // o jogo escreve um traço no que não há
        colunas: colunas.into_iter().filter(|(k, _)| !e.parcial || !["HdJ", "Pens", "Vermelhos"].contains(k)).map(|(k, v)| (k, v.unwrap_or_else(|| "-".into()))).collect(),
        por_prova: provas.into_iter().filter_map(|(k, p)| Some((k, parcial(e.de(p).filter(|l| l.jogos() > 0)?.into())))).collect(),
        total: parcial(t.into()),
    }
}

/// O que é preciso para escrever o historial.
pub struct Escrita<'a> {
    /// Nome da equipa e se o campeonato dela vai de um ano ao outro.
    pub equipa: &'a dyn Fn(u32) -> Option<(String, bool)>,
    pub euros_por_libra: Option<f32>,
    /// Primeiro ano que o save guarda. Quem já jogava nessa altura tem épocas anteriores, que não sei ler.
    pub primeiro_ano: u16,
}

/// As épocas de antes da carreira, da mais recente para a mais antiga. Em `x`, `equipa` recebe aqui o ID do
/// clube. A época em que a carreira começa fica de fora: essa já vem no historial do save.
/// O que se pagou está na linha do clube de onde saiu e o jogo mostra-o na seguinte.
pub fn anteriores(l: &[Anterior], x: &Escrita) -> Vec<EpocaNoClube> {
    let mut v = vec![];
    for (i, a) in l.iter().enumerate().rev().filter(|(_, a)| a.ano < x.primeiro_ano) {
        let (Some((equipa, de_um_ano_ao_outro)), Some((jogos, golos))) = ((x.equipa)(a.clube), a.numeros) else { continue };
        let antes = i.checked_sub(1).map(|i| l[i]).filter(|b| b.clube != a.clube);
        let info = match antes.map(|b| b.saida) {
            // não há prova de como o jogo escreve aqui o preço de um empréstimo, nem uma saída a zero
            _ if a.emprestado => Some("Empréstimo".into()),
            Some(Saida::Desconhecida) => Some("Descon.".into()),
            Some(Saida::Libras(v)) if v > 0 => x.euros_por_libra.map(|t| valor_no_ecra(v, t)),
            _ => None,
        };
        v.push(EpocaNoClube {
            ano: escrever_ano(a.ano, de_um_ano_ao_outro),
            equipa,
            info,
            numeros: Numeros { jogos, golos, ..Default::default() },
            so_jogos_e_golos: true,
        });
    }
    v
}

fn escrever_ano(ano: u16, de_um_ano_ao_outro: bool) -> String {
    if de_um_ano_ao_outro { format!("{ano}/{:02}", (ano + 1) % 100) } else { ano.to_string() }
}

struct Junta {
    ano: u16,
    equipa: u32,
    linha: Linha,
    /// Há uma linha em que saiu da equipa.
    saiu: bool,
    chegada: Option<(u32, bool)>,
}

/// `passadas` da mais antiga para a mais recente, já com a época actual no fim.
pub fn historico(passadas: &[Passada], x: &Escrita) -> Historico {
    let (epocas, total) = por_epocas(passadas, x, &[LIGA]);
    Historico { epocas, oficiais: por_epocas(passadas, x, &[LIGA, TACA, CONTINENTAL]).0, total }
}

/// Um empréstimo que acaba no fim da época deixa uma linha a zeros na época seguinte, antes do regresso. O jogo não a mostra.
fn resto_de_emprestimo(antes: &Passada, p: &Passada, depois: &Passada) -> bool {
    p.linha.jogos() == 0 && p.saida.is_none() && antes.emprestado && antes.saida.is_none() && antes.equipa == p.equipa && antes.ano < p.ano && depois.equipa != p.equipa
}

fn por_epocas(passadas: &[Passada], x: &Escrita, provas: &[usize]) -> (Vec<EpocaNoClube>, Option<Numeros>) {
    let mut completo = passadas.first().is_none_or(|p| p.ano > x.primeiro_ano);
    let mut l: Vec<Junta> = vec![];
    // o que se pagou fica na linha da equipa de onde saiu, e o jogo mostra-o na equipa para onde foi
    let mut saida: Option<(u32, (u32, bool))> = None;
    let destas: Vec<&Passada> = passadas.iter().filter(|p| provas.contains(&p.tipo)).collect();
    for (i, p) in destas.iter().enumerate() {
        if i > 0 && destas.get(i + 1).is_some_and(|d| resto_de_emprestimo(destas[i - 1], p, d)) {
            continue;
        }
        let Some(equipa) = p.equipa else {
            completo &= p.linha.jogos() == 0;
            continue;
        };
        let chegada = saida.take_if(|s| s.0 != equipa).map(|s| s.1);
        match l.iter_mut().find(|j| (j.ano, j.equipa) == (p.ano, equipa)) {
            Some(j) => {
                j.linha = j.linha.mais(p.linha);
                j.saiu |= p.saida.is_some();
                j.chegada = j.chegada.or(chegada);
            }
            None => l.push(Junta { ano: p.ano, equipa, linha: p.linha, saiu: p.saida.is_some(), chegada }),
        }
        saida = p.saida.map(|v| (equipa, (v, p.emprestado))).or(saida);
    }
    // quem saiu sem jogar não aparece nessa equipa
    l.retain(|j| j.linha.jogos() > 0 || !j.saiu);
    let em_numeros = |l: Linha| Numeros { jogos: l.jogos(), suplente: 0, ..l.into() };
    let total = l.iter().fold(Linha::default(), |t, j| t.mais(j.linha));
    let mut epocas = vec![];
    for j in l.iter().rev() {
        let Some((equipa, de_um_ano_ao_outro)) = (x.equipa)(j.equipa) else {
            completo = false;
            continue;
        };
        let info = j.chegada.and_then(|(libras, emprestado)| {
            let valor = if libras == 0 { None } else { Some(valor_no_ecra(libras, x.euros_por_libra?)) };
            Some(match (emprestado, valor) {
                (true, None) => "Empréstimo".into(),
                (true, Some(v)) => format!("Empréstimo - {v}"),
                (false, None) => "Livre".into(),
                (false, Some(v)) => v,
            })
        });
        let ano = escrever_ano(j.ano, de_um_ano_ao_outro);
        epocas.push(EpocaNoClube { ano, equipa, info, numeros: em_numeros(j.linha), so_jogos_e_golos: false });
    }
    let total = (completo && !epocas.is_empty()).then(|| em_numeros(total));
    (epocas, total)
}

#[cfg(test)]
mod testes {
    use super::*;

    fn passada(ano: u16, equipa: u32, titular: u32, golos: u32, saida: Option<(u32, bool)>) -> Passada {
        let linha = Linha { titular, golos, avaliados: titular, classificacoes: titular * 70, ..Default::default() };
        Passada { equipa: Some(equipa), ano, tipo: LIGA, saida: saida.map(|s| s.0), emprestado: saida.is_some_and(|s| s.1), linha }
    }

    #[test]
    fn numeros_como_no_jogo() {
        assert_eq!([milhares(608), milhares(1216), milhares(12_005)], ["608", "1.216", "12.005"]);
        assert_eq!((percentagem(5, 8), percentagem(0, 3), percentagem(0, 0)), (Some("63%".into()), Some("0%".into()), None));
        assert_eq!(Linha { classificacoes: 530, avaliados: 8, ..Default::default() }.nota().as_deref(), Some("6.62"));
    }

    #[test]
    fn epocas_de_antes_da_carreira() {
        let clube = |c: u32| (c != 7).then(|| (format!("Clube {c}"), c != 9));
        let x = Escrita { equipa: &clube, euros_por_libra: Some(1.25), primeiro_ano: 2023 };
        let a = |ano, clube, emprestado, jogos: u32, saida| Anterior { ano, clube, emprestado, numeros: (jogos < 255).then_some((jogos, 4)), saida };
        let v = anteriores(&[
            a(2018, 9, false, 0, Saida::Desconhecida),
            a(2019, 1, false, 20, Saida::Nada),
            a(2020, 1, false, 255, Saida::Libras(8_000_000)), // sem números: não sai, mas o preço passa
            a(2020, 2, false, 20, Saida::Nada),
            a(2021, 7, false, 20, Saida::Libras(0)),
            a(2022, 1, true, 20, Saida::Nada),
            a(2023, 1, false, 20, Saida::Nada),
        ], &x);
        let v: Vec<_> = v.iter().map(|e| (e.ano.as_str(), e.equipa.as_str(), e.info.as_deref(), e.numeros.jogos, e.so_jogos_e_golos)).collect();
        // a de 2023 já vem no historial do save, e um clube sem nome não sai
        assert_eq!(v, [
            ("2022/23", "Clube 1", Some("Empréstimo"), 20, true),
            ("2020/21", "Clube 2", Some("10M €"), 20, true),
            ("2019/20", "Clube 1", Some("Descon."), 20, true),
            ("2018", "Clube 9", None, 0, true),
        ]);
    }

    #[test]
    fn fim_de_emprestimo_nao_deixa_linha() {
        let equipa = |e: u32| Some((format!("Equipa {e}"), true));
        let x = Escrita { equipa: &equipa, euros_por_libra: None, primeiro_ano: 2023 };
        let emprestimo = Passada { emprestado: true, ..passada(2024, 2, 20, 8, None) };
        let anos = |l: &[Passada]| historico(l, &x).epocas.iter().map(|e| (e.ano.clone(), e.numeros.jogos)).collect::<Vec<_>>();
        let l = [emprestimo, passada(2025, 2, 0, 0, None), passada(2025, 1, 30, 9, None)];
        assert_eq!(anos(&l), [("2025/26".to_string(), 30), ("2024/25".to_string(), 20)]);
        // sem empréstimo, ou se lá continua, a época a zeros aparece
        assert_eq!(anos(&[passada(2024, 2, 20, 8, None), l[1], l[2]]).len(), 3);
        assert_eq!(anos(&l[..2]).len(), 2);
    }

    #[test]
    fn historial_como_no_jogo() {
        let equipa = |e: u32| Some((format!("Equipa {e}"), e != 9));
        let x = Escrita { equipa: &equipa, euros_por_libra: Some(1.25), primeiro_ano: 2023 };
        let l = [
            passada(2025, 1, 10, 2, None),
            passada(2026, 1, 0, 0, Some((8_000_000, false))), // vendido sem jogar: não aparece
            passada(2026, 2, 0, 0, Some((0, true))),          // emprestado a meio da época e de volta
            passada(2026, 9, 5, 1, None),
            passada(2026, 2, 3, 0, None),
            passada(2027, 2, 0, 0, None),
        ];
        let taca = Passada { tipo: TACA, ..passada(2025, 1, 4, 3, None) };
        let selecao = Passada { tipo: SELECCAO, ..passada(2025, 1, 7, 7, None) };
        let l: Vec<_> = l.into_iter().chain([taca, selecao]).collect();
        let h = historico(&l, &x);
        // as taças só contam nos oficiais, e a selecção em nenhum
        let o: Vec<_> = h.oficiais.iter().map(|e| (e.ano.as_str(), e.numeros.jogos, e.numeros.golos)).collect();
        assert_eq!(o, [("2027/28", 0, 0), ("2026", 5, 1), ("2026/27", 3, 0), ("2025/26", 14, 5)]);
        let v: Vec<_> = h.epocas.iter().map(|e| (e.ano.as_str(), e.equipa.as_str(), e.info.as_deref(), e.numeros.jogos)).collect();
        assert_eq!(v, [("2027/28", "Equipa 2", None, 0), ("2026", "Equipa 9", Some("Empréstimo"), 5), ("2026/27", "Equipa 2", Some("10M €"), 3), ("2025/26", "Equipa 1", None, 10)]);
        assert_eq!(h.total.map(|t| (t.jogos, t.golos, t.nota)), Some((18, 3, Some("7.00".into()))));
        // já jogava quando a carreira começou: falta o que está para trás, e por isso não há total
        assert_eq!(historico(&l, &Escrita { primeiro_ano: 2025, ..x }).total, None);
    }
}
