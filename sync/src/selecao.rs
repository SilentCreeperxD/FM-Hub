//! Internacionalizações e golos pela selecção. Só FM24.
//!
//! Dentro do registo do jogador, depois dos atributos e antes do bloco do nome:
//!
//! ```text
//! u8 10 ou 00 · u8 00, 40, 80 ou c0 (não os dois a zero) · u16 · 6 zeros ·
//! u8 jogos A · u8 golos A · u8 jogos jovem · u8 golos jovem · data de 1900
//! ```
//!
//! Conferido em dois saves: os jogadores conhecidos saem certos e, no plantel de um deles, todos os que
//! jogaram fases finais têm internacionalizações. Quem não tem o bloco fica sem nada, que não é o mesmo que zero.

use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
pub struct Selecao {
    pub jogos: u8,
    pub golos: u8,
    pub jovem_jogos: u8,
    pub jovem_golos: u8,
}

const SEM_DATA: [u8; 4] = [1, 0, 0x6c, 7];
/// Do fim dos 6 zeros para trás: os dois bytes da marca e o `u16`.
const CABECA: usize = 10;

/// `trecho`: do primeiro atributo até ao bloco do nome, só deste jogador. Com mais de um bloco diferente, nada.
pub fn ler(trecho: &[u8]) -> Option<Selecao> {
    let mut achado = None;
    for w in trecho.windows(CABECA + 8) {
        let marca = matches!((w[0], w[1]), (0x10, 0 | 0x40 | 0x80 | 0xc0) | (0, 0x40 | 0x80 | 0xc0));
        if !marca || w[4..CABECA] != [0; 6] || w[CABECA + 4..] != SEM_DATA {
            continue;
        }
        let s = Selecao { jogos: w[CABECA], golos: w[CABECA + 1], jovem_jogos: w[CABECA + 2], jovem_golos: w[CABECA + 3] };
        if achado.is_some_and(|a| a != s) {
            return None;
        }
        achado = Some(s);
    }
    achado
}

#[cfg(test)]
mod testes {
    use super::*;

    fn bloco(marca: [u8; 2], v: [u8; 4]) -> Vec<u8> {
        [&marca[..], &[0xd6, 5], &[0; 6], &v, &SEM_DATA].concat()
    }

    #[test]
    fn le_o_bloco_e_nada_quando_ha_duvida() {
        let um = bloco([0x10, 0xc0], [78, 14, 4, 1]);
        let esperado = Some(Selecao { jogos: 78, golos: 14, jovem_jogos: 4, jovem_golos: 1 });
        assert_eq!(ler(&[vec![9; 40], um.clone(), vec![9; 40]].concat()), esperado);
        assert_eq!(ler(&[um.clone(), um.clone()].concat()), esperado);
        assert_eq!(ler(&[um.clone(), bloco([0, 0x40], [7, 1, 0, 0])].concat()), None);
        assert_eq!(ler(&bloco([0, 0], [7, 1, 0, 0])), None);
        assert_eq!(ler(&um[..um.len() - 1]), None);
    }
}
