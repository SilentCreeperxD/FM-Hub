//! Fins de carreira anunciados, de `retirement_manager.dat`. A estrutura é a que o projecto fmsave (MIT, ver
//! `LICENCA-fmsave.txt`) descreve para o FM26 e o FM27; no FM24 é igual.
//!
//! ```text
//! 03 01 "tad." u16 2 · 5 listas (u32 quantos · registos de 10, 10, 24, 24 e 24 bytes)
//! quarta lista   02 · u32 pessoa · 8 bytes · data em que deixa de jogar (+13) · data do anúncio (+17) · 3 bytes
//! ```
//!
//! Só a quarta lista, e só o que já foi anunciado na data do jogo. A terceira tem os que o jogo já decidiu
//! que vão anunciar mais tarde: não se lê, porque o jogo ainda não o mostrou a ninguém.

use fm_save_parser::bytes::{u32_at, FmDate};
use std::collections::HashMap;

const CABECA: &[u8] = b"\x03\x01tad.\x02\x00";
const LISTAS: [usize; 5] = [10, 10, 24, 24, 24];
const ANUNCIADAS: usize = 3;

/// (anúncio, fim), em "AAAA-MM-DD", pelo número da pessoa no save. `hoje` no mesmo formato.
/// `None` se o ficheiro não tiver a forma conhecida.
pub fn anunciadas(d: &[u8], hoje: &str) -> Option<HashMap<u32, (String, String)>> {
    if !d.starts_with(CABECA) {
        return None;
    }
    let mut k = CABECA.len();
    let mut l = HashMap::new();
    for (i, tamanho) in LISTAS.into_iter().enumerate() {
        let n = u32_at(d, k)? as usize;
        let fim = n.checked_mul(tamanho)?.checked_add(k + 4)?;
        let registos = d.get(k + 4..fim)?;
        k = fim;
        if i != ANUNCIADAS {
            continue;
        }
        for r in registos.chunks_exact(tamanho) {
            if r[0] != 2 {
                return None;
            }
            let data = |o| FmDate::read(r, o).filter(|x| x.is_plausible()).and_then(|x| x.iso());
            let (Some(quando), Some(anuncio)) = (data(13), data(17)) else { continue };
            if anuncio.as_str() <= hoje && hoje < quando.as_str() {
                l.insert(u32_at(r, 1)?, (anuncio, quando));
            }
        }
    }
    Some(l)
}

#[cfg(test)]
mod testes {
    use super::*;

    fn registo(pessoa: u32, fim: (u16, u16), anuncio: (u16, u16)) -> Vec<u8> {
        let data = |(dia, ano): (u16, u16)| [dia.to_le_bytes(), ano.to_le_bytes()].concat();
        [vec![2], pessoa.to_le_bytes().to_vec(), vec![0; 8], data(fim), data(anuncio), vec![0; 3]].concat()
    }

    #[test]
    fn so_o_que_ja_foi_anunciado() {
        let lista = |l: &[Vec<u8>]| [(l.len() as u32).to_le_bytes().to_vec(), l.concat()].concat();
        let d = [
            CABECA.to_vec(),
            lista(&[]),
            lista(&[vec![1; 10]]),
            lista(&[registo(9, (180, 2035), (100, 2035))]), // ainda por anunciar
            lista(&[registo(1, (180, 2035), (1, 2035)), registo(2, (180, 2035), (90, 2035)), registo(3, (10, 2035), (1, 2034))]),
            lista(&[]),
            vec![7; 20],
        ]
        .concat();
        let l = anunciadas(&d, "2035-03-03").unwrap();
        assert_eq!(l.len(), 1);
        assert_eq!(l[&1], ("2035-01-01".to_string(), "2035-06-29".to_string()));
        assert_eq!(anunciadas(&d[..40], "2035-03-03"), None);
        assert_eq!(anunciadas(b"outra coisa", "2035-03-03"), None);
    }
}
