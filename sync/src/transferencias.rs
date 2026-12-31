//! Transferências do clube, de `transfer_man.dat`: as da época actual e as da anterior.
//!
//! ```text
//! 0   06 · u32 pessoa · 00 · u32 para · 00 · u32 de · 00 · u32 equipa
//! 20  i32 valor · i32 (igual ao valor) · i32 valor com os objectivos, em libras
//! 32  u8 tipo (1 compra, 3 empréstimo, 4 livre) · data · 01 01 · 38 bytes
//! ```
//!
//! No FM27 o registo começa por `07` e é igual até ao `01 01`; conferido no ecrã com uma venda e um empréstimo.
//! No FM20 (conferido no ecrã) o registo começa por `02` e tem 56 bytes; o resto é igual.

use fm_save_parser::bytes::{i32_at, u32_at, FmDate};

/// O primeiro byte e o tamanho do registo.
const FM24: (u8, usize) = (6, 77);
const FM20: (u8, usize) = (2, 56);
/// No FM27 só muda o primeiro byte; do registo só se lê até ao `01 01`.
const FM27: (u8, usize) = (7, 39);

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Tipo {
    Compra,
    Emprestimo,
    Livre,
}

#[derive(Debug, Clone)]
pub struct Movimento {
    pub pessoa: u32,
    /// Números de equipa; `None` quando o jogador estava sem clube.
    pub de: Option<u32>,
    pub para: Option<u32>,
    pub data: String,
    pub tipo: Tipo,
    pub libras: u32,
    pub libras_com_objectivos: u32,
}

fn em(d: &[u8], o: usize, (marca, tamanho): (u8, usize)) -> Option<Movimento> {
    let r = d.get(o..o + tamanho)?;
    if r[0] != marca || r[5] != 0 || r[10] != 0 || r[15] != 0 || r[37..39] != [1, 1] {
        return None;
    }
    let tipo = match r[32] {
        1 => Tipo::Compra,
        3 => Tipo::Emprestimo,
        4 => Tipo::Livre,
        _ => return None,
    };
    let equipa = |o| u32_at(r, o).map(|e| Some(e).filter(|e| *e != u32::MAX));
    let libras = |o| i32_at(r, o).and_then(|v| u32::try_from(v).ok());
    Some(Movimento {
        pessoa: u32_at(r, 1)?,
        para: equipa(6)?,
        de: equipa(11)?,
        data: FmDate::read(r, 33).filter(|x| (1950..2200).contains(&x.year))?.iso()?,
        tipo,
        libras: libras(20)?,
        libras_com_objectivos: libras(28)?,
    })
}

/// Os movimentos em que `nossa` diz que sim a uma das equipas, e só a uma.
pub fn do_clube(d: &[u8], fm27: bool, nossa: impl Fn(u32) -> bool) -> Vec<Movimento> {
    let mut v = vec![];
    let formato = match () {
        _ if fm27 => FM27,
        _ if d.starts_with(&[2, 1]) => FM20,
        _ => FM24,
    };
    let mut o = 0;
    while let Some(k) = d.get(o..).and_then(|z| memchr::memchr(formato.0, z)) {
        o += k;
        match em(d, o, formato) {
            Some(m) => {
                if m.de.is_some_and(&nossa) != m.para.is_some_and(&nossa) {
                    v.push(m);
                }
                o += formato.1;
            }
            None => o += 1,
        }
    }
    v
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn le_o_registo_do_fm20() {
        let mut r = vec![0u8; FM20.1];
        r[0] = 2;
        for (o, v) in [(1, 9u32), (6, 70), (11, 55), (20, 1000), (28, 2000)] {
            r[o..o + 4].copy_from_slice(&v.to_le_bytes());
        }
        r[32] = 1;
        r[33..37].copy_from_slice(&[243, 0, 0xe7, 7]);
        r[37..39].copy_from_slice(&[1, 1]);
        let d = [&[2, 1][..], b"tad.", &r].concat();
        let m = do_clube(&d, false, |e| e == 55);
        assert_eq!((m.len(), m[0].pessoa, m[0].data.as_str(), m[0].libras, m[0].libras_com_objectivos), (1, 9, "2023-08-31", 1000, 2000));
    }

    #[test]
    fn le_o_registo_do_fm27() {
        let mut r = vec![0u8; FM27.1];
        r[0] = 7;
        for (o, v) in [(1, 9u32), (6, 70), (11, 55), (20, 1000), (28, 2000)] {
            r[o..o + 4].copy_from_slice(&v.to_le_bytes());
        }
        r[32] = 1;
        r[33..37].copy_from_slice(&[13, 0, 0xeb, 7]);
        r[37..39].copy_from_slice(&[1, 1]);
        let m = do_clube(&r, true, |e| e == 55);
        assert_eq!((m.len(), m[0].pessoa, m[0].data.as_str(), m[0].libras_com_objectivos), (1, 9, "2027-01-13", 2000));
        assert!(do_clube(&r, false, |e| e == 55).is_empty());
    }
}
