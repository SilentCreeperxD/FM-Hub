//! Prémios individuais.
//!
//! `award_year_hist_ls.dat` e `award_year_hist_dt.cmt`, da mesma família do historial, com uma lista por prémio e 82 bytes por ano:
//!
//! ```text
//! u16 ano · u16 prémio · 3 × 26 bytes, do primeiro ao terceiro: u32 pessoa · u32 equipa · números da época
//! ```
//!
//! O número do prémio é o mesmo em dois saves diferentes. O nome não está no save: só se nomeiam os que se
//! reconheceram pelos vencedores reais de 2017 a 2023.

use crate::estatisticas::apontadas;
use crate::leitura::Save;
use fm_save_parser::bytes::{u16_at, u32_at};
use serde::Serialize;
use std::collections::HashMap;

const UNIDADE: usize = 82;
const POR_LUGAR: usize = 26;

/// Número e nome.
const PREMIOS: [(u16, &str); 15] = [
    (0, "Bola de Ouro"),
    (2, "Melhor Jogador do Mundo da FIFA"),
    (73, "Melhor Marcador da Primeira Liga"),
    (174, "Jogador do Ano da Primeira Liga"),
    (383, "Melhor Marcador da Liga dos Campeões"),
    (405, "Bota de Ouro Europeia"),
    (1236, "Jovem do Ano da Primeira Liga"),
    (1243, "Mais assistências da Primeira Liga"),
    (1335, "Melhor Guarda-Redes do Mundo da FIFA"),
    (2195, "Jogador do Ano da UEFA"),
    (2197, "Golden Boy"),
    (2647, "Guarda-Redes do Ano da Primeira Liga"),
    (2987, "Troféu Kopa"),
    (3183, "Troféu Yashin"),
    (3355, "Jovem do Ano da Liga dos Campeões"),
];

#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Serialize)]
pub struct Premio {
    pub ano: u16,
    pub nome: &'static str,
    /// 1, 2 ou 3.
    pub lugar: u8,
}

fn das_listas(listas: &[Vec<&[u8]>]) -> HashMap<u32, Vec<Premio>> {
    let mut m: HashMap<u32, Vec<Premio>> = HashMap::new();
    for r in listas.iter().flatten() {
        let (Some(ano), Some(id)) = (u16_at(r, 0), u16_at(r, 2)) else { continue };
        let Some((_, nome)) = PREMIOS.iter().find(|p| p.0 == id) else { continue };
        for lugar in 0..3u8 {
            if let Some(p) = u32_at(r, 4 + lugar as usize * POR_LUGAR).filter(|p| *p != u32::MAX) {
                m.entry(p).or_default().push(Premio { ano, nome, lugar: lugar + 1 });
            }
        }
    }
    for l in m.values_mut() {
        l.sort();
        l.dedup();
    }
    m
}

/// Os prémios de cada pessoa, pelo número dela.
pub fn ler(s: &Save) -> Option<HashMap<u32, Vec<Premio>>> {
    let (i, d) = (s.interno("award_year_hist_ls.dat").ok()?, s.interno("award_year_hist_dt.cmt").ok()?);
    Some(das_listas(&apontadas(&i, &d, UNIDADE)?))
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn so_os_premios_conhecidos_e_por_ordem() {
        let ano = |a: u16, id: u16, p: [u32; 3]| {
            let lugares: Vec<u8> = p.iter().flat_map(|p| [p.to_le_bytes().to_vec(), vec![0; 22]].concat()).collect();
            [a.to_le_bytes().to_vec(), id.to_le_bytes().to_vec(), lugares].concat()
        };
        let (a, b, c) = (ano(2031, 0, [7, 8, u32::MAX]), ano(2030, 2197, [7, u32::MAX, u32::MAX]), ano(2031, 9999, [7, 7, 7]));
        let m = das_listas(&[vec![&a[..]], vec![&b[..], &c[..]]]);
        assert_eq!(m[&7], [Premio { ano: 2030, nome: "Golden Boy", lugar: 1 }, Premio { ano: 2031, nome: "Bola de Ouro", lugar: 1 }]);
        assert_eq!(m[&8][0].lugar, 2);
        assert_eq!(m.len(), 2);
    }
}
