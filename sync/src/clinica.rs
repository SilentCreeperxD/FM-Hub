//! Quem está lesionado, com o quê e até quando.
//!
//! `injury_manager.dat`, versão 7: a estrutura foi decifrada pelo projecto fmsave (MIT, ver `LICENCA-fmsave.txt`)
//! para o FM26, que não diz para que servem as duas primeiras listas. No FM24 são os lesionados de agora:
//!
//! ```text
//! 03 01 "tad." 07 00 · 4 bytes · 4 listas (u32 n · n linhas de 14, 14, 13 e 15 bytes) · 3 listas (4, 4 e 5 bytes)
//! linhas das duas primeiras   01 · data em que volta a treinar · data em que recupera · u32 pessoa · 1 byte
//! ```
//!
//! Na primeira estão os que ainda não treinam, na segunda os que já treinam mas não recuperaram.
//! Quem se lesiona outra vez antes de recuperar está nas duas, e conta a que o deixa de fora até mais tarde.
//! O nome da lesão está no registo do jogador (`game_db.dat`):
//!
//! ```text
//! 01 · u8 n · n lesões, que ainda não passaram
//! lesão   02 (03 no FM27) · u16 tipo · u8 foi num jogo · 26 bytes do jogo, se foi · data · u16 dias até treinar · u16 dias até recuperar · 21 bytes
//! ```
//!
//! No FM20 (conferido no ecrã) a lesão começa por `01`, há dois bytes entre o tipo e o «foi num jogo» e os bytes do
//! jogo são 23.
//!
//! e o texto de cada tipo, na língua do jogo, nos ficheiros `.apm` dos jogos: `01 · u16 tipo · u32 n · texto · u8 · u32`.

use crate::pessoa::dias;
use fm_save_parser::bytes::{u16_at, u32_at, FmDate};
use serde::Serialize;
use std::collections::HashMap;

const CABECALHO: &[u8] = b"\x03\x01tad.\x07\x00";
/// O FM20 tem a mesma versão, com outra marca no início.
const CABECALHO_FM20: &[u8] = b"\x02\x01tad.\x07\x00";
/// O FM27 é a versão 8 e acaba com estes bytes.
const CABECALHO_FM27: &[u8] = b"\x03\x01tad.\x08\x00";
const FECHO_FM27: &[u8] = b"\x01\0\0\0\0\0\xff\xff";
const MAIS_LESOES: u8 = 9;
/// O tamanho de uma lesão que foi num jogo, a mais comprida.
const MAIOR_LESAO: usize = 59;
const BYTES_DO_JOGO: usize = 26;
/// Uma tabela completa tem 93 nomes; duas ou três sequências ao acaso não servem.
const NOMES_NO_MINIMO: usize = 40;

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Lesao {
    /// Como o jogo lhe chama. `None` se não a consegui provar.
    pub nome: Option<String>,
    pub desde: Option<String>,
    /// Quando volta aos treinos. Pode já ter passado.
    pub treino: String,
    /// Quando fica recuperado.
    pub volta: String,
}

/// As datas de regresso de cada pessoa lesionada. `None` se o ficheiro não acabar onde devia.
pub fn lesionados(b: &[u8]) -> Option<HashMap<u32, (String, String)>> {
    let fm27 = b.starts_with(CABECALHO_FM27);
    let b = if fm27 { b.strip_suffix(FECHO_FM27)? } else { b };
    if !fm27 && !b.starts_with(CABECALHO) && !b.starts_with(CABECALHO_FM20) {
        return None;
    }
    // o FM20 tem mais um byte antes da primeira lista
    let mut o = CABECALHO.len() + 4 + usize::from(b.starts_with(CABECALHO_FM20));
    let mut m = HashMap::new();
    for (i, linha) in [14usize, 14, 13, 15, 4, 4, 5].into_iter().enumerate() {
        let corpo = o + 4..(o + 4).checked_add((u32_at(b, o)? as usize).checked_mul(linha)?)?;
        o = corpo.end;
        let corpo = b.get(corpo)?;
        if i < 2 {
            for r in corpo.chunks_exact(linha) {
                let (treino, volta) = (FmDate::read(r, 1)?.iso()?, FmDate::read(r, 5)?.iso()?);
                if r[0] != 1 || treino > volta {
                    return None;
                }
                let nova = (treino, volta);
                let l = m.entry(u32_at(r, 9)?).or_insert_with(|| nova.clone());
                if nova.1 > l.1 {
                    *l = nova;
                }
            }
        }
    }
    (o == b.len()).then_some(m)
}

/// O tipo e o dia da lesão que dá exactamente as duas datas de regresso. `None` se não houver uma e uma só.
fn tipo(registo: &[u8], treino: &str, volta: &str, fm27: bool, fm20: bool) -> Option<(u16, String)> {
    // o byte com que começa cada lesão, a distância ao «foi num jogo» e o tamanho dos dados do jogo
    let (marca, salto, do_jogo) = if fm20 { (1, 5, 23) } else { (if fm27 { 3 } else { 2 }, 3, BYTES_DO_JOGO) };
    let listas = registo.windows(3).enumerate().filter(|(_, x)| x[0] == 1 && (1..=MAIS_LESOES).contains(&x[1]) && x[2] == marca);
    let mut l: Vec<_> = listas
        .flat_map(|(k, x)| k + 2..=k + 2 + (x[1] as usize - 1) * MAIOR_LESAO)
        .filter(|&k| registo.get(k) == Some(&marca))
        .filter_map(|k| {
            let num_jogo = *registo.get(k + salto)? as usize;
            let o = k + salto + 1 + (num_jogo <= 1).then_some(num_jogo * do_jogo)?;
            let desde = FmDate::read(registo, o)?.iso()?;
            let faltam = |ate: &str| Some(dias(ate)? - dias(&desde)?);
            let certo = faltam(treino)? == u16_at(registo, o + 4)? as i64 && faltam(volta)? == u16_at(registo, o + 6)? as i64;
            certo.then_some((u16_at(registo, k + 1)?, desde))
        })
        .collect();
    l.sort();
    l.dedup();
    (l.len() == 1).then(|| l.remove(0))
}

pub fn lesao(registo: &[u8], (treino, volta): &(String, String), nomes: &HashMap<u16, String>, fm27: bool, fm20: bool) -> Lesao {
    let t = tipo(registo, treino, volta, fm27, fm20);
    Lesao { nome: t.as_ref().and_then(|t| nomes.get(&t.0).cloned()), desde: t.map(|t| t.1), treino: treino.clone(), volta: volta.clone() }
}

/// Os nomes das lesões que vêm num ficheiro de um jogo.
pub fn nomes(b: &[u8]) -> Option<HashMap<u16, String>> {
    let ler = |o: usize| -> Option<(u16, String, usize)> {
        let n = u32_at(b, o + 3)? as usize;
        if b[o] != 1 || !(3..=255).contains(&n) {
            return None;
        }
        let t = std::str::from_utf8(b.get(o + 7..o + 7 + n)?).ok()?;
        (*b.get(o + 7 + n)? <= 1 && !t.chars().any(char::is_control)).then(|| (u16_at(b, o + 1).unwrap_or(0), t.into(), o + 12 + n))
    };
    let mut o = 0;
    while o < b.len() {
        let (mut m, mut fim) = (HashMap::new(), o);
        while let Some((tipo, texto, seguinte)) = b.get(fim).and_then(|_| ler(fim)) {
            m.insert(tipo, texto);
            fim = seguinte;
        }
        if m.len() >= NOMES_NO_MINIMO {
            return Some(m);
        }
        o = fim.max(o + 1);
    }
    None
}

#[cfg(test)]
mod testes {
    use super::*;

    fn data(dia: u16, ano: u16) -> Vec<u8> {
        [(dia | 0x60 << 9).to_le_bytes(), ano.to_le_bytes()].concat()
    }

    fn ficheiro() -> Vec<u8> {
        let linha = |t, v, p: u32| [vec![1], data(t, 2031), data(v, 2031), p.to_le_bytes().to_vec(), vec![0]].concat();
        let mut b = [CABECALHO, &[0; 4]].concat();
        for l in [vec![linha(50, 65, 7)], vec![linha(30, 45, 8)], vec![vec![0; 13]], vec![], vec![vec![0; 4]], vec![], vec![]] {
            b.extend((l.len() as u32).to_le_bytes());
            b.extend(l.concat());
        }
        b
    }

    #[test]
    fn a_lista_do_fm20_tem_um_byte_a_mais() {
        let mut b = [CABECALHO_FM20, &[0; 5]].concat();
        b.extend([&1u32.to_le_bytes()[..], &[1], &data(270, 2023), &data(280, 2023), &77u32.to_le_bytes(), &[0]].concat());
        b.extend([0u8; 24]);
        assert_eq!(lesionados(&b).unwrap().keys().collect::<Vec<_>>(), [&77]);
    }

    #[test]
    fn le_as_duas_listas_e_exige_o_fim_certo() {
        let mut b = ficheiro();
        let m = lesionados(&b).unwrap();
        assert_eq!(m[&7], ("2031-02-19".into(), "2031-03-06".into()));
        assert_eq!(m.len(), 2);
        b.push(0);
        assert!(lesionados(&b).is_none());
    }

    #[test]
    fn com_duas_lesoes_conta_a_que_demora_mais() {
        let nomes = HashMap::from([(94, "antiga".to_string()), (22, "nova".to_string())]);
        let uma = |tipo: u8, dia, dias: [u8; 2], resto: usize| [vec![2, tipo, 0, 0], data(dia, 2031), vec![dias[0], 0, dias[1], 0], vec![3; resto]].concat();
        let registo = [vec![9, 1, 2], uma(94, 26, [21, 36], 21), uma(22, 59, [10, 18], 21)].concat();
        for (volta, nome, desde) in [(("2031-02-16", "2031-03-03"), "antiga", "2031-01-26"), (("2031-03-10", "2031-03-18"), "nova", "2031-02-28")] {
            let l = lesao(&registo, &(volta.0.into(), volta.1.into()), &nomes, false, false);
            assert_eq!((l.nome.as_deref(), l.desde.as_deref()), (Some(nome), Some(desde)));
        }
        let linha = |t, v| [vec![1], data(t, 2031), data(v, 2031), 7u32.to_le_bytes().to_vec(), vec![0]].concat();
        for (a, b) in [((47, 62), (69, 77)), ((69, 77), (47, 62))] {
            let l = [CABECALHO, &[0; 4], &1u32.to_le_bytes(), &linha(a.0, a.1), &1u32.to_le_bytes(), &linha(b.0, b.1), &[0; 20]].concat();
            assert_eq!(lesionados(&l).unwrap()[&7], ("2031-03-10".into(), "2031-03-18".into()));
        }
    }

    #[test]
    fn a_lesao_so_tem_nome_se_as_contas_baterem_certo() {
        let nomes = HashMap::from([(94, "estiramento inventado".to_string())]);
        let volta = ("2031-02-19".to_string(), "2031-03-06".to_string());
        let registo = |jogo: bool, dias: u16| {
            let meio = if jogo { vec![1; 27] } else { vec![0] };
            [vec![9, 9, 1, 1, 2], vec![94, 0], meio, data(40, 2031), dias.to_le_bytes().to_vec(), 25u16.to_le_bytes().to_vec(), vec![3; 9]].concat()
        };
        for jogo in [false, true] {
            let l = lesao(&registo(jogo, 10), &volta, &nomes, false, false);
            assert_eq!((l.nome.as_deref(), l.desde.as_deref()), (Some("estiramento inventado"), Some("2031-02-09")));
        }
        assert_eq!(lesao(&registo(false, 11), &volta, &nomes, false, false).nome, None);
    }

    #[test]
    fn a_tabela_de_nomes_tem_de_ser_comprida() {
        let linha = |i: u16| [&[1][..], &i.to_le_bytes(), &9u32.to_le_bytes(), format!("lesão {i:02}").as_bytes(), &[0; 5]].concat();
        let b = |n| [vec![7; 30], (0..n).flat_map(linha).collect(), vec![0; 9]].concat();
        assert_eq!(nomes(&b(50)).unwrap()[&12], "lesão 12");
        assert!(nomes(&b(5)).is_none());
    }
}
