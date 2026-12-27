//! Que equipa do clube é cada uma: a principal, a sub-23, a sub-21, a sub-19 ou a sub-18.
//!
//! O jogador guarda o número da equipa em que está (e o contrato, o daquela a que foi entregue: `contratos::outra_equipa`), e o clube a lista das suas, mas a ordem dessa lista
//! muda de clube para clube. O que cada uma é está no registo da equipa em `game_db.dat`:
//!
//! ```text
//! 0    u8 tipo · 00 · u8 (0 na principal, 1 nas outras) · u8 idade máxima (100 ou 255 sem limite) · FF · u8
//! 6    u32 índice do clube, a contar do 1 · 10 × 00
//! 20   u32 equipa · u32 · u32 · 0A
//! ```
//!
//! A idade máxima é a da prova em que joga e falta em muitas; o tipo está sempre lá.

use fm_save_parser::clubs::Club;
use std::collections::HashMap;

/// Do início do registo até ao número da equipa.
const ATE_AO_NUMERO: usize = 20;

/// Os únicos que a app distingue. Os outros (reservas, sub-20…) ficam por dizer.
fn nome(tipo: u8, secundaria: u8) -> Option<&'static str> {
    match (tipo, secundaria) {
        (0, 0) => Some("Equipa A"),
        (9, 1) => Some("U-23"),
        (10, 1) => Some("U-21"),
        (11, 1) => Some("U-19"),
        (12, 1) => Some("U-18"),
        _ => None,
    }
}

/// O tipo da equipa e se não é a principal. `None` se não houver um só registo que sirva.
fn tipo(d: &[u8], clube: u32, equipa: u32) -> Option<(u8, u8)> {
    let marca = [&(clube + 1).to_le_bytes()[..], &[0; 10], &equipa.to_le_bytes()].concat();
    let mut l = memchr::memmem::find_iter(d, &marca).filter_map(|k| {
        let r = d.get(k.checked_sub(6)?..k + marca.len() + 9)?;
        (r[1] == 0 && r[2] < 2 && r[4] == 255 && r[ATE_AO_NUMERO + 12] == 0x0a).then_some((r[0], r[2]))
    });
    l.next().filter(|_| l.next().is_none())
}

/// Número da equipa → como a app lhe chama. Só as que o save diz ao certo.
pub fn do_clube(d: &[u8], clube: &Club) -> HashMap<u32, &'static str> {
    clube.teams.iter().filter_map(|&e| tipo(d, clube.index, e).and_then(|(t, s)| Some((e, nome(t, s)?)))).collect()
}

#[cfg(test)]
mod testes {
    use super::*;

    fn registo(tipo: u8, secundaria: u8, idade: u8, clube: u32, equipa: u32) -> Vec<u8> {
        [&[tipo, 0, secundaria, idade, 255, 4][..], &(clube + 1).to_le_bytes(), &[0; 10], &equipa.to_le_bytes(), &[7; 8], &[0x0a, 0, 0]].concat()
    }

    #[test]
    fn o_tipo_e_que_diz_a_equipa_e_nao_a_ordem_nem_a_idade() {
        let d = [registo(0, 0, 100, 5, 40), registo(11, 1, 255, 5, 41), registo(9, 1, 23, 5, 42), registo(12, 1, 18, 5, 43), registo(10, 1, 21, 5, 44), registo(44, 1, 100, 5, 45)].concat();
        let l: Vec<_> = [40, 41, 42, 43, 44, 45].iter().map(|e| tipo(&d, 5, *e).and_then(|(t, s)| nome(t, s))).collect();
        assert_eq!(l, [Some("Equipa A"), Some("U-19"), Some("U-23"), Some("U-18"), Some("U-21"), None]);
    }

    #[test]
    fn sem_um_so_registo_certo_nao_diz_nada() {
        let r = registo(9, 1, 23, 5, 42);
        assert_eq!(tipo(&r, 6, 42), None, "outro clube");
        assert_eq!(tipo(&[r.clone(), r.clone()].concat(), 5, 42), None, "repetido");
        assert_eq!(tipo(&r[1..], 5, 42), None, "sem início");
        assert_eq!(tipo(&r[..30], 5, 42), None, "cortado");
    }
}
