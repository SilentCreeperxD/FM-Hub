//! A classificação da liga na época em curso. Cada prova tem o seu `comp_N.dat`, com N o número dela na base do FM.
//! Nas ligas, lá dentro há a tabela tal como está no dia do save:
//!
//! ```text
//! cabeçalho  u32 quantas linhas · u32 (não sei o que é) · u8 0
//! linha      36 bytes: u32 equipa · 18 bytes (assistências e o que não sei) · u8 J · u8 V · u8 D · u8 GM · u8 GS ·
//!            4 bytes da forma recente · 5 bytes que não sei ler
//! ```
//!
//! Uma equipa pode ter duas linhas (visto em saves reais): somam-se. A tabela só vale se as vitórias forem tantas como
//! as derrotas e os golos marcados tantos como os sofridos. Os pontos são 3 por vitória e 1 por empate: o castigo de
//! pontos, se houver, ainda não sei onde está.

use crate::leitura::Save;
use fm_save_parser::bytes::u32_at;
use serde::Serialize;
use std::collections::{BTreeMap, BTreeSet};

const LINHA: usize = 36;
const CABECA: usize = 9;
const LIGAS: &[u8] = b"/leagues/";
/// O FM20 escreve o caminho da prova com barras ao contrário.
const LIGAS_FM20: &[u8] = b"\\leagues\\";

fn de_liga(d: &[u8]) -> bool {
    [LIGAS, LIGAS_FM20].iter().any(|x| memchr::memmem::find(d, x).is_some())
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Atual {
    /// Número da prova na base do FM.
    pub prova: u32,
    /// A contar do 1.
    pub lugar: u32,
    pub equipas: u32,
    pub jogos: u32,
    pub vitorias: u32,
    pub empates: u32,
    pub derrotas: u32,
    pub marcados: u32,
    pub sofridos: u32,
    pub pontos: u32,
    /// A tabela toda, pela ordem.
    pub linhas: Vec<Linha>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Linha {
    pub equipa: u32,
    pub jogos: u32,
    pub vitorias: u32,
    pub empates: u32,
    pub derrotas: u32,
    pub marcados: u32,
    pub sofridos: u32,
    pub pontos: u32,
}

fn escrita(equipa: u32, s: Soma, pontos: u32) -> Linha {
    Linha { equipa, jogos: s.j, vitorias: s.v, empates: s.j - s.v - s.d, derrotas: s.d, marcados: s.gm, sofridos: s.gs, pontos }
}

/// Por pontos, diferença de golos e golos marcados.
fn por_ordem(mut l: Vec<Linha>) -> Vec<Linha> {
    l.sort_by_key(|x| (std::cmp::Reverse((x.pontos, i64::from(x.marcados) - i64::from(x.sofridos), x.marcados)), x.equipa));
    l
}

#[derive(Debug, Default, Clone, Copy)]
struct Soma {
    j: u32,
    v: u32,
    d: u32,
    gm: u32,
    gs: u32,
}

impl Soma {
    fn pontos(&self) -> u32 {
        3 * self.v + (self.j - self.v - self.d)
    }
    /// Pontos, diferença de golos e golos marcados.
    fn chave(&self) -> (u32, i64, u32) {
        (self.pontos(), i64::from(self.gm) - i64::from(self.gs), self.gm)
    }
}

fn linha(d: &[u8], o: usize) -> Option<(u32, Soma)> {
    let r = d.get(o..o + LINHA)?;
    let equipa = u32_at(r, 0).filter(|e| *e > 0 && *e < 100_000_000)?;
    let [j, v, p, gm, gs] = [22, 23, 24, 25, 26].map(|i| u32::from(r[i]));
    (j <= 100 && v + p <= j).then_some((equipa, Soma { j, v, d: p, gm, gs }))
}

/// As tabelas de um `comp_N.dat` onde entra a equipa, cada uma por equipa.
fn tabelas(d: &[u8], equipa: u32) -> Vec<BTreeMap<u32, Soma>> {
    let mut saida = vec![];
    let mut fim = 0;
    for h in 0..d.len().saturating_sub(CABECA) {
        if h < fim || d[h + 8] != 0 {
            continue;
        }
        let Some(n) = u32_at(d, h).map(|n| n as usize).filter(|n| (4..=200).contains(n)) else { continue };
        let Some(linhas) = (0..n).map(|i| linha(d, h + CABECA + i * LINHA)).collect::<Option<Vec<_>>>() else { continue };
        let mut t: BTreeMap<u32, Soma> = BTreeMap::new();
        for (e, s) in linhas {
            let x = t.entry(e).or_default();
            *x = Soma { j: x.j + s.j, v: x.v + s.v, d: x.d + s.d, gm: x.gm + s.gm, gs: x.gs + s.gs };
        }
        let total = |f: fn(&Soma) -> u32| t.values().map(f).sum::<u32>();
        if t.contains_key(&equipa) && t.len() >= 4 && total(|s| s.j) > 0 && total(|s| s.v) == total(|s| s.d) && total(|s| s.gm) == total(|s| s.gs) {
            saida.push(t);
            fim = h + CABECA + n * LINHA;
        }
    }
    saida
}

fn lugar(prova: u32, t: &BTreeMap<u32, Soma>, equipa: u32) -> Option<Atual> {
    let s = t.get(&equipa)?;
    Some(Atual {
        prova,
        lugar: 1 + t.values().filter(|x| x.chave() > s.chave()).count() as u32,
        equipas: t.len() as u32,
        jogos: s.j,
        vitorias: s.v,
        empates: s.j - s.v - s.d,
        derrotas: s.d,
        marcados: s.gm,
        sofridos: s.gs,
        pontos: s.pontos(),
        linhas: por_ordem(t.iter().map(|(e, x)| escrita(*e, *x, x.pontos())).collect()),
    })
}

/// No FM27 cada equipa tem o seu bloco: cinco resumos seguidos (o primeiro é o total), com a equipa 23 bytes
/// antes e, depois deles, as jornadas em casa. A estrutura vem do fmsave (MIT, ver `LICENCA-fmsave.txt`).
///
/// ```text
/// h-23  u32 equipa
/// h     5 × 17 bytes: u32 -1 · u8 J · u8 J · u8 V · u8 E · u8 D · u8 0 · u16 GM · u16 GS · i16 pontos · u8
/// h+84  u8 1 se vierem os jogos · u16 jornadas em casa
/// ```
const RESUMO: usize = 17;
const ANTES: usize = 23;
const BLOCO: usize = 5 * RESUMO + 2;

fn bloco_fm27(d: &[u8], h: usize) -> Option<(u32, Soma, u32, u32)> {
    let b = d.get(h.checked_sub(ANTES)?..h + BLOCO)?;
    let (antes, r) = b.split_at(ANTES);
    let certo = |x: &[u8]| x[..4] == [255; 4] && x[4] == x[5] && u32::from(x[4]) == u32::from(x[6]) + u32::from(x[7]) + u32::from(x[8]) && x[9] == 0;
    if !r.chunks_exact(RESUMO).take(5).all(certo) || r[4] == 0 || r[84] != 1 || r[4] != r[RESUMO + 4].wrapping_add(r[2 * RESUMO + 4]) {
        return None;
    }
    let equipa = u32_at(antes, 0).filter(|e| *e > 0 && *e < 100_000_000)?;
    let n = |o: usize| u32::from(u16::from_le_bytes([r[o], r[o + 1]]));
    let pontos = u32::try_from(i16::from_le_bytes([r[14], r[15]])).ok()?;
    let soma = Soma { j: r[4].into(), v: r[6].into(), d: r[8].into(), gm: n(10), gs: n(12) };
    Some((equipa, soma, pontos, n(85)))
}

/// A tabela de um `comp_N.dat` do FM27 onde entra a equipa. Só contam as ligas, em que cada equipa joga em casa pelo
/// menos uma vez com cada uma das outras: assim ficam de fora as fases de liga das provas europeias. O FM27 guarda os
/// pontos, por isso aqui já contam os castigos.
fn tabela_fm27(prova: u32, d: &[u8], equipa: u32) -> Option<Atual> {
    let mut t: BTreeMap<u32, (Soma, u32)> = BTreeMap::new();
    let mut jornadas = 0;
    for h in memchr::memmem::find_iter(d, &[255; 4]) {
        if let Some((e, s, pontos, r)) = bloco_fm27(d, h) {
            t.insert(e, (s, pontos));
            if e == equipa {
                jornadas = r;
            }
        }
    }
    let (s, pontos) = *t.get(&equipa)?;
    if t.len() < 4 || jornadas as usize + 1 < t.len() {
        return None;
    }
    let chave = |x: &(Soma, u32)| (x.1, i64::from(x.0.gm) - i64::from(x.0.gs), x.0.gm);
    Some(Atual {
        prova,
        lugar: 1 + t.values().filter(|x| chave(x) > chave(&(s, pontos))).count() as u32,
        equipas: t.len() as u32,
        jogos: s.j,
        vitorias: s.v,
        empates: s.j - s.v - s.d,
        derrotas: s.d,
        marcados: s.gm,
        sofridos: s.gs,
        pontos,
        linhas: por_ordem(t.iter().map(|(e, x)| escrita(*e, x.0, x.1)).collect()),
    })
}

/// O lugar na liga de cada uma das equipas. Quem estiver em duas tabelas, ou em nenhuma, fica de fora.
pub fn lugares(s: &Save, equipas: &BTreeSet<u32>, fm27: bool) -> BTreeMap<u32, u32> {
    let mut achados: BTreeMap<u32, Vec<u32>> = BTreeMap::new();
    for e in &s.conteudo.entries {
        let ficheiro = e.file_name();
        if !ficheiro.strip_prefix("comp_").and_then(|x| x.strip_suffix(".dat")).is_some_and(|x| x.parse::<u32>().is_ok()) {
            continue;
        }
        let Ok(d) = s.conteudo.read_entry(e) else { continue };
        if fm27 {
            for (equipa, l) in equipas.iter().filter_map(|e| Some((*e, tabela_fm27(0, &d, *e)?.lugar))) {
                achados.entry(equipa).or_default().push(l);
            }
            continue;
        }
        if !de_liga(&d) {
            continue;
        }
        let mut vistas: Vec<BTreeMap<u32, Soma>> = vec![];
        for equipa in equipas {
            if !vistas.iter().any(|t| t.contains_key(equipa)) {
                vistas.extend(tabelas(&d, *equipa));
            }
        }
        for t in &vistas {
            for equipa in equipas {
                if let Some(a) = lugar(0, t, *equipa) {
                    achados.entry(*equipa).or_default().push(a.lugar);
                }
            }
        }
    }
    achados.into_iter().filter(|x| x.1.len() == 1).map(|(e, l)| (e, l[0])).collect()
}

/// A tabela de liga em que a equipa está. `None` se não houver nenhuma, ou houver mais do que uma e não se souber qual vale.
pub fn ler(s: &Save, equipa: u32, fm27: bool) -> Option<Atual> {
    let mut achadas = vec![];
    for e in &s.conteudo.entries {
        let ficheiro = e.file_name();
        let Some(prova) = ficheiro.strip_prefix("comp_").and_then(|x| x.strip_suffix(".dat")).and_then(|x| x.parse().ok()) else { continue };
        let Ok(d) = s.conteudo.read_entry(e) else { continue };
        if fm27 {
            achadas.extend(tabela_fm27(prova, &d, equipa));
        } else if de_liga(&d) {
            achadas.extend(tabelas(&d, equipa).iter().filter_map(|t| lugar(prova, t, equipa)));
        }
    }
    (achadas.len() == 1).then(|| achadas.remove(0))
}

#[cfg(test)]
mod testes {
    use super::*;

    fn registo(equipa: u32, [j, v, p, gm, gs]: [u8; 5]) -> Vec<u8> {
        let mut r = vec![0; LINHA];
        r[..4].copy_from_slice(&equipa.to_le_bytes());
        r[20..27].copy_from_slice(&[0xff, 0xff, j, v, p, gm, gs]);
        r
    }

    fn tabela(linhas: &[(u32, [u8; 5])]) -> Vec<u8> {
        let mut d = vec![0xff; 30];
        d.extend((linhas.len() as u32).to_le_bytes());
        d.extend([7, 7, 0, 0, 0]);
        for (e, x) in linhas {
            d.extend(registo(*e, *x));
        }
        d.extend([0; 40]);
        d
    }

    #[test]
    fn soma_as_duas_linhas_e_ordena_por_pontos_e_golos() {
        let d = tabela(&[(1, [2, 2, 0, 3, 0]), (2, [2, 0, 2, 0, 3]), (3, [1, 1, 0, 5, 1]), (4, [2, 0, 1, 1, 5]), (3, [1, 0, 0, 1, 1])]);
        let t = tabelas(&d, 3);
        assert_eq!(t.len(), 1);
        let a = lugar(9, &t[0], 3).unwrap();
        assert_eq!((a.lugar, a.equipas, a.jogos, a.vitorias, a.empates, a.marcados, a.pontos), (2, 4, 2, 1, 1, 6, 4));
        assert_eq!(lugar(9, &t[0], 1).unwrap().lugar, 1);
        assert_eq!(lugar(9, &t[0], 8), None);
    }

    #[test]
    fn o_fm20_escreve_o_caminho_ao_contrario() {
        assert!(de_liga(b".\\europe\\xxx\\leagues\\"));
        assert!(de_liga(b"./europe/xxx/leagues/"));
        assert!(!de_liga(b".\\europe\\xxx\\cups\\"));
    }

    #[test]
    fn contas_que_nao_batem_nao_sao_uma_tabela() {
        let d = tabela(&[(1, [2, 2, 0, 3, 0]), (2, [2, 0, 1, 0, 3]), (3, [0; 5]), (4, [0; 5])]);
        assert!(tabelas(&d, 1).is_empty());
    }
}
