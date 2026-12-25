//! Transferências do clube, de `transfer_man.dat`: as da época actual e as da anterior.
//!
//! ```text
//! 0   06 · u32 pessoa · 00 · u32 para · 00 · u32 de · 00 · u32 equipa
//! 20  i32 valor · i32 (igual ao valor) · i32 valor com os objectivos, em libras
//! 32  u8 tipo (1 compra, 3 empréstimo, 4 livre) · data · 01 01 · 38 bytes
//! ```

use fm_save_parser::bytes::{i32_at, u32_at, FmDate};

const TAMANHO: usize = 77;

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

fn em(d: &[u8], o: usize) -> Option<Movimento> {
    let r = d.get(o..o + TAMANHO)?;
    if r[0] != 6 || r[5] != 0 || r[10] != 0 || r[15] != 0 || r[37..39] != [1, 1] {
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
pub fn do_clube(d: &[u8], nossa: impl Fn(u32) -> bool) -> Vec<Movimento> {
    let mut v = vec![];
    let mut o = 0;
    while let Some(k) = d.get(o..).and_then(|z| memchr::memchr(6, z)) {
        o += k;
        match em(d, o) {
            Some(m) => {
                if m.de.is_some_and(&nossa) != m.para.is_some_and(&nossa) {
                    v.push(m);
                }
                o += TAMANHO;
            }
            None => o += 1,
        }
    }
    v
}
