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
use std::collections::BTreeMap;

const LINHA: usize = 36;
const CABECA: usize = 9;
const LIGAS: &[u8] = b"/leagues/";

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
    })
}

/// A tabela de liga em que a equipa está. `None` se não houver nenhuma, ou houver mais do que uma e não se souber qual vale.
pub fn ler(s: &Save, equipa: u32) -> Option<Atual> {
    let mut achadas = vec![];
    for e in &s.conteudo.entries {
        let ficheiro = e.file_name();
        let Some(prova) = ficheiro.strip_prefix("comp_").and_then(|x| x.strip_suffix(".dat")).and_then(|x| x.parse().ok()) else { continue };
        let Ok(d) = s.conteudo.read_entry(e) else { continue };
        if memchr::memmem::find(&d, LIGAS).is_some() {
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
    fn contas_que_nao_batem_nao_sao_uma_tabela() {
        let d = tabela(&[(1, [2, 2, 0, 3, 0]), (2, [2, 0, 1, 0, 3]), (3, [0; 5]), (4, [0; 5])]);
        assert!(tabelas(&d, 1).is_empty());
    }
}
