//! Estatísticas da época num save do FM20, somadas do registo jogo a jogo que cada ficha traz.
//!
//! ```text
//! lista    14 01 · u32 equipa · u32 n · n entradas
//! entrada  01 · data · u32 adversário · u32 prova · u8 · u8 jogou; se jogou, mais 37 bytes (52 ao todo; senão 15)
//! jogou    a contar do 16.º byte da entrada: 6 golos · 8 remates · 9 à baliza · 10 assistências · 11 fintas · 15 amarelos ·
//!          17 minuto em que entrou · 21 minutos · 22 nota×10 · 23 passes · 24 certos · 26 desarmes · 27 ganhos
//! ```
//!
//! Conferido com o ecrã do plantel de um FM20 (jogos, golos, assistências, amarelos, passes, desarmes, fintas,
//! remates e nota). Homem do jogo, vermelhos, penáltis e golos sofridos não sei onde estão: não saem.
//!
//! O jogo só guarda os **últimos 20 jogos** de cada equipa. Se a lista estiver cheia e já não chegar ao início da
//! época, os totais ficariam a menos: nesse caso não sai nada.

use crate::estatisticas::{Epoca, Linha, CONTINENTAL, LIGA, PARTICULARES, TACA};
use fm_save_parser::bytes::{u32_at, FmDate};
use std::collections::BTreeMap;

const CHEIA: u32 = 20;
const JOGADO: usize = 52;
const EM_BRANCO: usize = 15;
/// Números das provas na base do jogo.
const PARTICULAR: u32 = 131;
const TACA_DOS_CAMPEOES: u32 = 643;

struct Jogo<'a> {
    data: String,
    prova: u32,
    /// Os bytes do jogo, se jogou.
    dados: Option<&'a [u8]>,
}

/// Os jogos pela equipa, de todas as listas dela na ficha, e se alguma cheia começa depois de `inicio`.
fn jogos<'a>(ficha: &'a [u8], equipa: u32, inicio: &str) -> Option<Vec<Jogo<'a>>> {
    let marca = [&[0x14u8, 1][..], &equipa.to_le_bytes()].concat();
    let mut todos = BTreeMap::new();
    for k in memchr::memmem::find_iter(ficha, &marca) {
        let Some(n) = u32_at(ficha, k + 6).filter(|n| (1..=CHEIA).contains(n)) else { continue };
        let mut o = k + 10;
        let mut primeiro = None;
        for _ in 0..n {
            let r = ficha.get(o..o + EM_BRANCO - 1)?;
            let data = FmDate::read(r, 1).filter(|d| (2000..2200).contains(&d.year))?.iso()?;
            if r[0] != 1 {
                return None;
            }
            let dados = match *ficha.get(o + 14)? {
                0 => None,
                1 => Some(ficha.get(o + 16..o + JOGADO)?),
                _ => return None,
            };
            primeiro.get_or_insert_with(|| data.clone());
            o += if dados.is_some() { JOGADO } else { EM_BRANCO };
            todos.insert(data.clone(), Jogo { data, prova: u32_at(r, 9)?, dados });
        }
        if n == CHEIA && primeiro.is_some_and(|d| d.as_str() >= inicio) {
            return None;
        }
    }
    Some(todos.into_values().filter(|j| j.data.as_str() >= inicio).collect())
}

/// A prova do campeonato: a que mais jogos oficiais tem no plantel.
pub fn liga<'a>(fichas: impl Iterator<Item = &'a [u8]>, equipa: u32, inicio: &str) -> Option<u32> {
    let mut m = BTreeMap::new();
    for j in fichas.filter_map(|f| jogos(f, equipa, inicio)).flatten().filter(|j| j.prova != PARTICULAR) {
        *m.entry(j.prova).or_insert(0u32) += 1;
    }
    m.into_iter().max_by_key(|x| x.1).map(|x| x.0)
}

fn linha(d: &[u8]) -> Linha {
    let c = |i: usize| d[i] as u32;
    let entrou = d[17] > 0;
    Linha {
        classificacoes: c(22),
        minutos: c(21),
        titular: !entrou as u32,
        suplente: entrou as u32,
        avaliados: (d[22] > 0) as u32,
        golos: c(6),
        assistencias: c(10),
        amarelos: c(15),
        passes: c(23),
        passes_certos: c(24),
        desarmes: c(26),
        desarmes_ganhos: c(27),
        fintas: c(11),
        remates: c(8),
        remates_a_baliza: c(9),
        ..Linha::default()
    }
}

/// A época pela equipa. `None` sem jogos ou se a lista já não a apanha toda.
pub fn epoca(ficha: &[u8], equipa: u32, inicio: &str, liga: u32) -> Option<Epoca> {
    let mut e = Epoca { parcial: true, ..Epoca::default() };
    for j in jogos(ficha, equipa, inicio)? {
        let Some(d) = j.dados else { continue };
        let tipo = match j.prova {
            PARTICULAR => PARTICULARES,
            TACA_DOS_CAMPEOES => CONTINENTAL,
            p if p == liga => LIGA,
            _ => TACA,
        };
        let l = linha(d);
        e.propria[tipo] = Some(e.propria[tipo].map_or(l, |x| x.mais(l)));
    }
    e.propria.iter().any(Option::is_some).then_some(e)
}

#[cfg(test)]
mod testes {
    use super::*;

    fn entrada(dia: u8, prova: u32, jogo: Option<(u8, u8, u8)>) -> Vec<u8> {
        let mut r = vec![0u8; if jogo.is_some() { JOGADO } else { EM_BRANCO }];
        r[0] = 1;
        r[1..5].copy_from_slice(&[dia, 0, 0xe7, 7]);
        r[9..13].copy_from_slice(&prova.to_le_bytes());
        if let Some((golos, entrou, nota)) = jogo {
            (r[14], r[15]) = (1, 1);
            (r[16 + 6], r[16 + 17], r[16 + 22]) = (golos, entrou, nota);
        }
        r
    }

    fn ficha(n: u32, l: &[Vec<u8>]) -> Vec<u8> {
        [&[0x14, 1][..], &77u32.to_le_bytes(), &n.to_le_bytes(), &l.concat(), &[0; 4]].concat()
    }

    #[test]
    fn soma_os_jogos_da_epoca_por_prova() {
        let f = ficha(4, &[entrada(200, 45, Some((1, 0, 70))), entrada(210, 45, None), entrada(220, 45, Some((2, 60, 80))), entrada(230, 131, Some((3, 0, 60)))]);
        let e = epoca(&f, 77, "2023-07-01", 45).unwrap();
        let l = e.de(LIGA).unwrap();
        assert_eq!((l.titular, l.suplente, l.golos, l.nota().as_deref()), (1, 1, 3, Some("7.50")));
        assert_eq!(e.de(PARTICULARES).unwrap().golos, 3);
        assert_eq!(liga([&f[..]].into_iter(), 77, "2023-07-01"), Some(45));
    }

    #[test]
    fn lista_cheia_que_ja_nao_chega_ao_inicio_nao_da_nada() {
        let l: Vec<_> = (0..20).map(|i| entrada(200 + i, 45, Some((0, 0, 70)))).collect();
        assert!(epoca(&ficha(20, &l), 77, "2023-07-01", 45).is_none());
        assert!(epoca(&ficha(20, &l), 77, "2023-07-25", 45).is_some());
    }
}
