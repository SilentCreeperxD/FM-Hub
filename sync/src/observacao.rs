//! As listas preferenciais do treinador (`scout_man.dat`).
//!
//! Cada lista começa por `04 · u32 pessoa do dono · u32 1 · u8 tipo`; o tipo 0 é uma lista preferencial, os outros são
//! focos de recrutamento e relatórios. O nome vem 33 bytes depois do `04`, com o tamanho antes. Seguem-se os filtros da
//! lista, de tamanho variável, e a contagem dos jogadores, cada um com 22 bytes:
//! `02 · u32 pessoa · data em que entrou · u32 · data · u32 · u8`.

use fm_save_parser::bytes::{u32_at, FmDate};

const NOME: usize = 33;
const LINHA: usize = 22;
/// Os filtros nunca passaram de 300 bytes.
const FILTROS: usize = 4096;

#[derive(Debug, PartialEq, Eq)]
pub struct Lista {
    /// Vazio na lista que o jogo cria sozinho.
    pub nome: String,
    /// Número da pessoa e dia em que entrou na lista.
    pub pessoas: Vec<(u32, String)>,
}

fn linha(d: &[u8]) -> Option<(u32, String)> {
    FmDate::read(d, 13).filter(|x| (1900..2200).contains(&x.year))?;
    let entrou = FmDate::read(d, 5).filter(|x| (1950..2200).contains(&x.year))?.iso()?;
    (d[0] == 2).then_some((u32_at(d, 1)?, entrou))
}

/// A contagem e os jogadores, se tudo ali bater certo.
fn linhas(d: &[u8], o: usize) -> Option<Vec<(u32, String)>> {
    let n = u32_at(d, o).filter(|n| (1..=20_000).contains(n))? as usize;
    d.get(o + 4..o + 4 + n * LINHA)?.chunks(LINHA).map(linha).collect()
}

/// As listas preferenciais de uma pessoa que têm jogadores, pela ordem do save.
pub fn listas(d: &[u8], dono: u32) -> Vec<Lista> {
    let cabeca = [&[4u8][..], &dono.to_le_bytes(), &1u32.to_le_bytes()].concat();
    let inicios: Vec<usize> = memchr::memmem::find_iter(d, &cabeca).collect();
    let lista = |i: usize| {
        let o = inicios[i];
        if *d.get(o + cabeca.len())? != 0 {
            return None;
        }
        let n = u32_at(d, o + NOME).filter(|n| *n <= 200)? as usize;
        let de = o + NOME + 4 + n;
        let nome = std::str::from_utf8(d.get(de - n..de)?).ok()?.trim().to_string();
        let ate = inicios.get(i + 1).copied().unwrap_or(d.len()).min(de + FILTROS);
        Some(Lista { nome, pessoas: (de..ate).find_map(|o| linhas(d, o))? })
    };
    (0..inicios.len()).filter_map(lista).collect()
}

#[cfg(test)]
mod testes {
    use super::*;

    const DONO: u32 = 43;

    fn uma(tipo: u8, nome: &str, pessoas: &[u32]) -> Vec<u8> {
        let nula = [1, 0, 0x6c, 7];
        let mut v = [&[4][..], &DONO.to_le_bytes(), &1u32.to_le_bytes(), &[tipo], &[0; 13], &[0xff; 4], &[1, 1]].concat();
        v.resize(NOME - 4, 0);
        v.extend(nula);
        v.extend((nome.len() as u32).to_le_bytes());
        v.extend(nome.as_bytes());
        v.extend(b"\x01\0\x01frlptlif\0\x0d\0\0\0\0\0\0rSrP\0");
        v.extend((pessoas.len() as u32).to_le_bytes());
        for p in pessoas {
            // 1 de Janeiro de 2030
            v.extend([&[2][..], &p.to_le_bytes(), &[1, 0, 0xee, 7], &[0; 4], &nula, &[0xff; 4], &[0]].concat());
        }
        v.extend([0; 40]);
        v
    }

    #[test]
    fn so_as_listas_do_dono_e_com_jogadores() {
        let d = [uma(0, "Miúdos", &[7, 9]), uma(0, "Vazia", &[]), uma(3, "", &[5]), uma(0, "", &[8])].concat();
        let l = listas(&d, DONO);
        assert_eq!(l.iter().map(|l| (l.nome.as_str(), l.pessoas.iter().map(|p| p.0).collect::<Vec<_>>())).collect::<Vec<_>>(), [("Miúdos", vec![7, 9]), ("", vec![8])]);
        assert_eq!(l[0].pessoas[0].1, "2030-01-01");
        assert!(listas(&d, 44).is_empty());
    }

    #[test]
    fn uma_lista_estragada_nao_sai() {
        let mut d = uma(0, "Alvos", &[7, 9]);
        let fim = d.len() - 40;
        d[fim - LINHA] = 9;
        assert!(listas(&d, DONO).is_empty());
        for n in 0..d.len() {
            listas(&d[..n], DONO);
        }
    }
}
