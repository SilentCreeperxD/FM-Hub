//! Que equipa do clube é cada uma: a principal, a B, a sub-23, a sub-21, a sub-19 ou a sub-18.
//!
//! O jogador guarda o número da equipa em que está (e o contrato, o daquela a que foi entregue: `contratos::outra_equipa`), e o clube a lista das suas, mas a ordem dessa lista
//! muda de clube para clube. O que cada uma é está no registo da equipa em `game_db.dat`:
//!
//! ```text
//! u8 tipo · 00 · u8 (0 se for a principal ou tiver nome próprio, 1 nas outras) · u8 idade máxima (100 ou 255 sem limite) · FF · u8
//! u32 índice do clube, a contar do 1 · nome · nome curto · u32 equipa · u32 · u32 · 0A
//! ```
//!
//! Cada nome é `u32 tamanho · texto · 00`. Quase todas o têm vazio; uma equipa B que joga nas ligas dos seniores tem o
//! dela. A idade máxima é a da prova em que joga e falta em muitas; o tipo está sempre lá.

use fm_save_parser::bytes::u32_at;
use fm_save_parser::clubs::Club;
use std::collections::HashMap;

/// Do início do registo até ao índice do clube.
const ATE_AO_CLUBE: usize = 6;
const MAIOR_NOME: usize = 120;

/// Os únicos que a app distingue. Os outros (sub-20, amadores…) ficam por dizer. Os tipos da equipa B são os que o save
/// dá às que se chamam Reservas (1), B (3), II (15) e 2 (16).
fn nome(tipo: u8, com_nome: bool, secundaria: u8) -> Option<&'static str> {
    if secundaria == 0 && !com_nome {
        return (tipo == 0).then_some("Equipa A");
    }
    match tipo {
        1 | 3 | 15 | 16 => Some("Equipa B"),
        9 => Some("U-23"),
        10 => Some("U-21"),
        11 => Some("U-19"),
        12 => Some("U-18"),
        _ => None,
    }
}

/// Se há lá um texto, se está vazio e onde acaba.
fn texto(d: &[u8], o: usize) -> Option<(bool, usize)> {
    let n = u32_at(d, o).filter(|n| *n as usize <= MAIOR_NOME)? as usize;
    let fim = o + 4 + n;
    std::str::from_utf8(d.get(o + 4..fim)?).ok()?;
    (*d.get(fim)? == 0).then_some((n > 0, fim + 1))
}

/// Número da equipa → como a app lhe chama. Só as que o save diz ao certo: com um só registo que sirva.
pub fn do_clube(d: &[u8], clube: &Club) -> HashMap<u32, &'static str> {
    lidas(d, clube.index, &clube.teams)
}

fn lidas(d: &[u8], clube: u32, equipas: &[u32]) -> HashMap<u32, &'static str> {
    let mut l: HashMap<u32, Vec<Option<&'static str>>> = HashMap::new();
    for k in memchr::memmem::find_iter(d, &(clube + 1).to_le_bytes()) {
        let mut registo = || {
            let r = d.get(k.checked_sub(ATE_AO_CLUBE)?..k)?;
            if r[1] != 0 || r[2] > 1 || r[4] != 255 {
                return None;
            }
            let (com_nome, o) = texto(d, k + 4)?;
            let (_, o) = texto(d, o)?;
            let e = u32_at(d, o).filter(|e| equipas.contains(e))?;
            if *d.get(o + 12)? == 0x0a {
                l.entry(e).or_default().push(nome(r[0], com_nome, r[2]));
            }
            Some(())
        };
        registo();
    }
    l.into_iter().filter(|x| x.1.len() == 1).filter_map(|(e, n)| Some((e, n[0]?))).collect()
}

#[cfg(test)]
mod testes {
    use super::*;

    fn com_nome(tipo: u8, secundaria: u8, idade: u8, clube: u32, equipa: u32, nome: &str) -> Vec<u8> {
        let t = [&(nome.len() as u32).to_le_bytes()[..], nome.as_bytes(), &[0]].concat();
        [&[tipo, 0, secundaria, idade, 255, 4][..], &(clube + 1).to_le_bytes(), &t, &t, &equipa.to_le_bytes(), &[7; 8], &[0x0a, 0, 0]].concat()
    }
    fn registo(tipo: u8, secundaria: u8, idade: u8, clube: u32, equipa: u32) -> Vec<u8> {
        com_nome(tipo, secundaria, idade, clube, equipa, "")
    }

    #[test]
    fn o_tipo_e_que_diz_a_equipa_e_nao_a_ordem_nem_a_idade() {
        let d = [registo(0, 0, 100, 5, 40), registo(11, 1, 255, 5, 41), registo(9, 1, 23, 5, 42), registo(12, 1, 18, 5, 43), registo(10, 1, 21, 5, 44), registo(44, 1, 100, 5, 45), registo(1, 1, 100, 5, 46)].concat();
        let l = lidas(&d, 5, &[40, 41, 42, 43, 44, 45, 46]);
        assert_eq!([40, 41, 42, 43, 44, 45, 46].map(|e| l.get(&e).copied()), [Some("Equipa A"), Some("U-19"), Some("U-23"), Some("U-18"), Some("U-21"), None, Some("Equipa B")]);
    }

    #[test]
    fn uma_equipa_com_nome_proprio_nao_e_a_principal() {
        let d = [registo(0, 0, 100, 5, 40), com_nome(3, 0, 100, 5, 41, "Jovens do Clube"), com_nome(11, 0, 19, 5, 42, "Escola Ção"), com_nome(0, 0, 100, 5, 43, "Outra")].concat();
        let l = lidas(&d, 5, &[40, 41, 42, 43]);
        assert_eq!([40, 41, 42, 43].map(|e| l.get(&e).copied()), [Some("Equipa A"), Some("Equipa B"), Some("U-19"), None]);
    }

    #[test]
    fn sem_um_so_registo_certo_nao_diz_nada() {
        let r = registo(9, 1, 23, 5, 42);
        assert!(lidas(&r, 6, &[42]).is_empty(), "outro clube");
        assert!(lidas(&r, 5, &[43]).is_empty(), "equipa de outro");
        assert!(lidas(&[r.clone(), r.clone()].concat(), 5, &[42]).is_empty(), "repetido");
        for n in 0..r.len() - 2 {
            assert!(lidas(&r[..n], 5, &[42]).is_empty(), "cortado");
        }
        assert!(lidas(&r[1..], 5, &[42]).is_empty(), "sem início");
    }
}
