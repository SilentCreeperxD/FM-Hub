//! Quem jogou cada jogo recente. Cada jogador traz, dentro de `game_db.dat`, os últimos jogos (20 por equipa):
//!
//! ```text
//! lista   14 01 ou 3c 01 · u32 equipa · u32 quantos · registos
//! registo 01 · data · u32 adversário · u32 prova · u8 · u8 tem corpo          (15 bytes sem corpo, 54 com ele)
//! corpo   … a +39 os minutos
//! ```
//!
//! A estrutura veio do projecto fmsave (MIT, ver `LICENCA-fmsave.txt`), feito para o FM26; no FM24 é igual.
//! Conferido num save de FM24: os minutos de três jogadores somam os da época que o jogo mostra.

use fm_save_parser::bytes::{u16_at, u32_at, FmDate};
use serde::Serialize;
use std::collections::{BTreeMap, BTreeSet, HashMap, HashSet};

const MARCAS: [[u8; 2]; 2] = [[0x14, 1], [0x3c, 1]];
const CABECA: usize = 15;
const REGISTO: usize = 54;
const MINUTOS: usize = 39;
/// A lista guarda 20: acima disto não é uma lista.
const MAIS_JOGOS: u32 = 100;
/// O registo de um jogador começa um pouco antes da posição que o leitor dá.
const RECUO: usize = 30;
const EM_CAMPO: std::ops::RangeInclusive<usize> = 11..=23;

/// A final ganha, com quem a jogou.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Jogaram {
    /// `AAAA-MM-DD`.
    pub data: String,
    /// IDU de quem esteve em campo.
    pub quem: Vec<u32>,
}

/// As fases finais de selecções que se reconhecem, pelo número da prova, igual nos dois saves onde se conferiu.
/// A qualificação é outra prova.
const TORNEIOS: [(u32, &str); 6] =
    [(633, "Mundial"), (635, "Europeu"), (636, "Copa América"), (637, "CAN"), (116, "Taça Asiática"), (316, "Gold Cup")];

/// Uma fase final em que o jogador esteve.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Serialize)]
pub struct Torneio {
    pub ano: u16,
    pub nome: &'static str,
    /// Em quantos jogos esteve em campo. Pode ser 0: foi convocado e não entrou.
    pub jogos: u8,
}

/// Os torneios de cada IDU de `quem`. A lista só guarda os últimos 20 jogos por equipa, por isso os torneios
/// de há mais de uns dois anos já lá não estão: quem os recebe tem de os juntar aos que já tinha.
pub fn torneios(d: &[u8], quem: &HashSet<u32>, jogadores: &[(usize, Option<u32>)]) -> HashMap<u32, Vec<Torneio>> {
    // o mesmo jogo não conta duas vezes
    let mut jogos: BTreeMap<(u32, u16, &str), BTreeMap<String, bool>> = BTreeMap::new();
    for marca in MARCAS {
        for o in memchr::memmem::find_iter(d, &marca) {
            let i = jogadores.partition_point(|j| j.0 <= o + RECUO);
            let Some(idu) = i.checked_sub(1).and_then(|i| jogadores[i].1).filter(|i| quem.contains(i)) else { continue };
            let Some(l) = lista(d, o) else { continue };
            for (data, prova, minutos) in l.into_iter().map(|j| (j.0, j.3, j.2)) {
                let (Some(t), Some(iso)) = (TORNEIOS.iter().find(|t| t.0 == prova), data.iso()) else { continue };
                *jogos.entry((idu, data.year, t.1)).or_default().entry(iso).or_default() |= minutos > 0;
            }
        }
    }
    let mut m: HashMap<u32, Vec<Torneio>> = HashMap::new();
    for ((idu, ano, nome), datas) in jogos {
        let jogos = datas.values().filter(|j| **j).count() as u8;
        m.entry(idu).or_default().push(Torneio { ano, nome, jogos });
    }
    m
}

/// A maior série de jogos seguidos sem sofrer golos de cada IDU de `quem`. `nossos` são os jogos oficiais já jogados
/// pela equipa, por data, com os golos sofridos. Só conta o jogo em que esteve pelo menos 60 minutos; os jogos em que
/// não entrou não partem a série.
pub fn sem_sofrer(d: &[u8], nossos: &BTreeMap<String, u8>, quem: &HashSet<u32>, jogadores: &[(usize, Option<u32>)]) -> HashMap<u32, u32> {
    let mut jogou: HashMap<u32, BTreeSet<String>> = HashMap::new();
    for marca in MARCAS {
        for o in memchr::memmem::find_iter(d, &marca) {
            let i = jogadores.partition_point(|j| j.0 <= o + RECUO);
            let Some(idu) = i.checked_sub(1).and_then(|i| jogadores[i].1).filter(|i| quem.contains(i)) else { continue };
            let Some(l) = lista(d, o) else { continue };
            jogou.entry(idu).or_default().extend(l.into_iter().filter(|j| j.2 >= 60).filter_map(|j| j.0.iso()).filter(|iso| nossos.contains_key(iso)));
        }
    }
    jogou.into_iter().map(|(idu, datas)| (idu, maior_serie(datas.iter().map(|x| nossos[x] == 0)))).collect()
}

fn maior_serie(limpos: impl Iterator<Item = bool>) -> u32 {
    limpos.fold((0, 0), |(agora, maior), limpo| if limpo { (agora + 1, maior.max(agora + 1)) } else { (0, maior) }).1
}

/// Os jogos de uma lista, ou nada se ela não se ler até ao fim.
fn lista(d: &[u8], o: usize) -> Option<Vec<(FmDate, u32, u8, u32)>> {
    let quantos = u32_at(d, o + 6).filter(|n| (1..=MAIS_JOGOS).contains(n))?;
    let mut x = o + 10;
    (0..quantos)
        .map(|_| {
            let corpo = *d.get(x + 14)?;
            if *d.get(x)? != 1 || corpo > 1 {
                return None;
            }
            let data = FmDate::read(d, x + 1).filter(|a| (2000..2200).contains(&a.year))?;
            let minutos = if corpo == 1 { *d.get(x + MINUTOS)? } else { 0 };
            let r = (data, u32_at(d, x + 5)?, minutos, u32_at(d, x + 9)?);
            x += if corpo == 1 { REGISTO } else { CABECA };
            Some(r)
        })
        .collect()
}

/// A final entre `equipa` e `adversario` na época que acaba em `ano`: o último jogo entre as duas em Maio ou Junho.
/// `jogadores` são a posição de cada registo em `game_db.dat`, por ordem, e o IDU. `None` se não se souber de um onze
/// inteiro: a lista já pode ter deixado cair o jogo em alguns, e meia equipa não serve.
pub fn final_de(d: &[u8], equipa: u32, adversario: u32, ano: u16, jogadores: &[(usize, Option<u32>)]) -> Option<Jogaram> {
    let mut jogos: BTreeMap<String, Vec<u32>> = BTreeMap::new();
    for marca in MARCAS {
        let procura = [&marca[..], &equipa.to_le_bytes()].concat();
        for o in memchr::memmem::find_iter(d, &procura) {
            let Some(l) = lista(d, o) else { continue };
            let i = jogadores.partition_point(|j| j.0 <= o + RECUO);
            let Some(idu) = i.checked_sub(1).and_then(|i| jogadores[i].1) else { continue };
            for (data, contra, minutos, _) in l {
                let Some(iso) = data.iso() else { continue };
                let no_fim = data.year == ano && matches!(u16_at(iso.get(5..7).map(str::as_bytes).unwrap_or_default(), 0).map(u16::to_le_bytes), Some([b'0', b'5' | b'6']));
                if contra == adversario && minutos > 0 && no_fim {
                    jogos.entry(iso).or_default().push(idu);
                }
            }
        }
    }
    let (data, mut quem) = jogos.pop_last()?;
    quem.sort_unstable();
    quem.dedup();
    EM_CAMPO.contains(&quem.len()).then_some(Jogaram { data, quem })
}

#[cfg(test)]
mod testes {
    use super::*;

    fn data(dia: u16, ano: u16) -> [u8; 4] {
        let (d, a) = (dia.to_le_bytes(), ano.to_le_bytes());
        [d[0], d[1], a[0], a[1]]
    }

    fn registo(dia: u16, ano: u16, contra: u32, minutos: Option<u8>) -> Vec<u8> {
        let mut r = [&[1][..], &data(dia, ano), &contra.to_le_bytes(), &7u32.to_le_bytes(), &[0, minutos.is_some() as u8]].concat();
        if let Some(m) = minutos {
            r.resize(REGISTO, 0);
            r[MINUTOS] = m;
        }
        r
    }

    /// Cada jogador com um jogo de Outubro e a final a 30 de Maio de 2031 (dia 150).
    fn save(quantos: u32) -> (Vec<u8>, Vec<(usize, Option<u32>)>) {
        let (mut d, mut j) = (vec![], vec![]);
        for i in 0..quantos {
            j.push((d.len() + RECUO, Some(1000 + i)));
            d.extend([0; 40]);
            d.extend([&MARCAS[0][..], &55u32.to_le_bytes(), &3u32.to_le_bytes()].concat());
            d.extend(registo(280, 2030, 66, Some(90)));
            d.extend(registo(150, 2031, 66, Some(if i == 11 { 1 } else { 90 })));
            d.extend(registo(153, 2031, 77, None));
        }
        (d, j)
    }

    #[test]
    fn a_serie_sem_sofrer_parte_quando_sofre() {
        assert_eq!(maior_serie([true, true, false, true, true, true, false].into_iter()), 3);
        assert_eq!(maior_serie([false].into_iter()), 0);
    }

    #[test]
    fn os_torneios_de_quem_interessa() {
        // prova 633, o Mundial: dois jogos, um sem entrar; a qualificação (351) não conta
        let com = |dia, prova: u32, minutos| {
            let mut r = registo(dia, 2034, 9, minutos);
            r[9..13].copy_from_slice(&prova.to_le_bytes());
            r
        };
        let mut d = vec![0; 40];
        d.extend([&MARCAS[0][..], &593u32.to_le_bytes(), &3u32.to_le_bytes()].concat());
        d.extend(com(170, 633, Some(90)));
        d.extend(com(174, 633, None));
        d.extend(com(90, 351, Some(90)));
        let j = [(RECUO, Some(7))];
        assert_eq!(torneios(&d, &HashSet::from([7]), &j)[&7], [Torneio { ano: 2034, nome: "Mundial", jogos: 1 }]);
        assert!(torneios(&d, &HashSet::from([8]), &j).is_empty());
    }

    #[test]
    fn da_quem_jogou_a_final() {
        let (d, j) = save(12);
        assert_eq!(final_de(&d, 55, 66, 2031, &j), Some(Jogaram { data: "2031-05-30".into(), quem: (1000..1012).collect() }));
    }

    #[test]
    fn meio_onze_outra_equipa_ou_outra_epoca_nao_dao_nada() {
        let (d, j) = save(12);
        assert_eq!(final_de(&d, 55, 66, 2032, &j), None);
        assert_eq!(final_de(&d, 56, 66, 2031, &j), None);
        assert_eq!(final_de(&d, 55, 77, 2031, &j), None, "no banco não conta");
        let (d, j) = save(10);
        assert_eq!(final_de(&d, 55, 66, 2031, &j), None);
    }
}
