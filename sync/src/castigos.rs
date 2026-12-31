//! Castigos por cumprir, do `game_db.dat`. O formato foi decifrado pelo projecto fmsave (MIT, ver `LICENCA-fmsave.txt`).
//!
//! ```text
//! 4   ff ff
//! 9   data em que foi aplicado
//! 13  05 · u8 âmbito · ff · u16 · ff
//! ```
//!
//! A entrada é do último registo de pessoa que começa antes do byte 30 dela. O save só guarda os que faltam cumprir.
//! As formas com um jogo anexo, que o fmsave também lê, não se lêem.

use fm_save_parser::bytes::{u16_at, FmDate};
use std::collections::HashMap;

const DONO: usize = 30;

/// O dia do castigo mais recente de cada registo, pelo índice em `inicios` (a subir).
pub fn ler(db: &[u8], inicios: &[usize]) -> HashMap<usize, String> {
    let mut m: HashMap<usize, String> = HashMap::new();
    let de = inicios.first().map_or(db.len(), |i| i.saturating_sub(DONO));
    for k in memchr::memmem::find_iter(&db[de.min(db.len())..], &[0xff, 0xff]) {
        let Some(o) = (de + k).checked_sub(4) else { continue };
        let Some(r) = db.get(o..o + 19) else { continue };
        if r[13] != 5 || r[15] != 0xff || r[18] != 0xff || !matches!(u16_at(r, 16), Some(1..=59_999)) {
            continue;
        }
        let Some(dia) = FmDate::read(r, 9).filter(|d| d.year >= 2000).and_then(|d| d.iso()) else { continue };
        let Some(dono) = inicios.partition_point(|i| *i <= o + DONO).checked_sub(1) else { continue };
        let d = m.entry(dono).or_default();
        if dia > *d {
            *d = dia;
        }
    }
    m
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn o_castigo_e_do_registo_que_vem_antes() {
        let mut r = [0u8; 19];
        r[4..6].copy_from_slice(&[0xff, 0xff]);
        r[9..13].copy_from_slice(&[0x69, 1, 0xea, 7]);
        r[13..19].copy_from_slice(&[5, 6, 0xff, 0xa2, 0, 0xff]);
        let d = [&[0u8; 100][..], &r, &[0; 100]].concat();
        let m = ler(&d, &[40, 180]);
        assert_eq!((m.len(), m[&0].as_str()), (1, "2026-12-27"));
        assert!(ler(&d, &[180]).is_empty());
    }
}
