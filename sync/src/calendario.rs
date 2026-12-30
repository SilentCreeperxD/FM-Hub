//! O calendário da época: os jogos do clube, com o resultado dos que já se jogaram e os que estão marcados.
//!
//! Vem de `rgman/fix_man.dat`. O registo é o do
//! fmsave (MIT, ver `LICENCA-fmsave.txt`), feito para o FM26, com outro marcador no FM24:
//!
//! ```text
//! r-12  0x18 · u32 fase · …
//! r     u32 equipa da casa · FF · … · r+7 u32 equipa de fora · FF · … · r+13 data
//! ```
//!
//! O resultado de um jogo jogado vem antes do registo: `01 · 18 · … · +5 golos da casa · FF FF FF · golos de fora ·
//! FF FF FF · … · +25 u32 n · n × 8 bytes`, a acabar onde começa o registo. A fase diz-se em `game_db`, numa linha `fase anterior · fase · fase · 00 ·
//! prova`, e a prova tem aí também o número que dá o nome ao seu `comp_N.dat`.
//!
//! Conferido no FM24: os jogos da liga dão os mesmos J, V, E, D e golos que a tabela. Não sei ler prolongamentos nem
//! desempates por penáltis.
//!
//! No FM20 o marcador é 0x14. Conferido contra o ecrã do jogo.
//!
//! No FM27 (27.2.1) o marcador é 0x1f e cada golo da lista tem 16 bytes. Conferido contra o fmsave 0.26.2, não contra o jogo.

use crate::leitura::Save;
use fm_save_parser::bytes::{u32_at, FmDate};
use std::collections::{BTreeMap, BTreeSet};

/// O que muda de um FM para o outro: o marcador do registo e o tamanho de cada golo na lista do resultado.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Formato {
    marca: u8,
    golo: usize,
    /// A distância do registo ao primeiro byte onde pode começar o resultado do jogo seguinte.
    corpo: usize,
    /// Onde estão os golos de fora, a contar do marcador do resultado. Os da casa estão sempre em +5.
    fora: usize,
}

pub const FM20: Formato = Formato { marca: 0x14, golo: 8, corpo: 40, fora: 10 };
pub const FM24: Formato = Formato { marca: 0x18, golo: 8, corpo: REGISTO, fora: 9 };
pub const FM27: Formato = Formato { marca: 0x1f, golo: 16, corpo: 54, fora: 9 };
/// Bytes do registo que se exigem a seguir à equipa da casa.
const REGISTO: usize = 55;
/// Dois registos mais afastados do que isto são de listas diferentes.
const INTERVALO: usize = 1 << 20;
/// Quanto se procura para trás o resultado de um jogo.
const RECUO: usize = 2000;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Jogo {
    /// `AAAA-MM-DD`.
    pub data: String,
    /// Número da fase em que se joga.
    pub fase: u32,
    pub casa: u32,
    pub fora: u32,
    /// Golos da casa e de fora. `None` se não se jogou ou não se conseguiu ler.
    pub golos: Option<(u8, u8)>,
}

fn registo(d: &[u8], r: usize, f: Formato) -> Option<Jogo> {
    let x = d.get(r.checked_sub(12)?..r + REGISTO)?;
    if x[0] != f.marca || x[12 + 4] != 0xff || x[12 + 11] != 0xff {
        return None;
    }
    let equipa = |o: usize| u32_at(d, o).filter(|e| *e > 0 && *e < 3_000_000);
    let data = FmDate::read(d, r + 13).filter(|d| (2000..2200).contains(&d.year))?.iso()?;
    Some(Jogo { data, fase: u32_at(d, r - 11)?, casa: equipa(r)?, fora: equipa(r + 7)?, golos: None })
}

/// O resultado que está imediatamente antes do registo em `r`, sem passar para antes de `desde`.
fn resultado(d: &[u8], desde: usize, r: usize, f: Formato) -> Option<(u8, u8)> {
    let nucleo = r.checked_sub(12)?;
    let de = desde.max(r.saturating_sub(RECUO));
    (de..=nucleo.checked_sub(29)?).rev().find_map(|o| {
        // no FM20 há um byte 0xff a mais depois dos golos da casa
        if d[o] != f.marca || d[o + 6..o + f.fora].iter().chain(&d[o + f.fora + 1..o + f.fora + 4]).any(|b| *b != 255) {
            return None;
        }
        let fim = o + 29 + f.golo * u32_at(d, o + 25).filter(|n| *n <= 100)? as usize;
        // a lista de golos acaba onde começa o registo
        (fim == nucleo && d[o + 5] <= 40 && d[o + f.fora] <= 40).then_some((d[o + 5], d[o + f.fora]))
    })
}

/// Os jogos da maior lista de registos em que entra uma das equipas, de `de` (incluído) a `ate` (excluído). `hoje` é a data do save.
fn jogos(d: &[u8], f: Formato, equipas: &BTreeSet<u32>, de: &str, ate: &str, hoje: &str) -> Vec<Jogo> {
    let todos: Vec<(usize, Jogo)> = memchr::memchr_iter(f.marca, d).filter_map(|m| Some((m + 12, registo(d, m + 12, f)?))).collect();
    let mut maior = 0..0;
    let mut inicio = 0;
    for i in 1..=todos.len() {
        if i == todos.len() || todos[i].0 - todos[i - 1].0 > INTERVALO {
            if i - inicio > maior.len() {
                maior = inicio..i;
            }
            inicio = i;
        }
    }
    let mut saida: BTreeMap<(String, u32, u32), Jogo> = BTreeMap::new();
    for i in maior.clone() {
        let (r, j) = &todos[i];
        if (!equipas.contains(&j.casa) && !equipas.contains(&j.fora)) || j.data.as_str() < de || j.data.as_str() >= ate {
            continue;
        }
        let desde = if i > maior.start { todos[i - 1].0 + f.corpo } else { 0 };
        let golos = (j.data.as_str() <= hoje).then(|| resultado(d, desde, *r, f)).flatten();
        let x = saida.entry((j.data.clone(), j.casa, j.fora)).or_insert_with(|| j.clone());
        x.golos = x.golos.or(golos);
    }
    saida.into_values().collect()
}

pub fn ler(s: &Save, f: Formato, equipas: &BTreeSet<u32>, de: &str, ate: &str, hoje: &str) -> Vec<Jogo> {
    s.interno("fix_man.dat").map(|d| jogos(&d, f, equipas, de, ate, hoje)).unwrap_or_default()
}

/// A prova de uma fase.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Prova {
    /// O número por que a conhecem os pódios ([`crate::palmares`]).
    pub entidade: u32,
    /// O número na base do FM, o do seu `comp_N.dat`.
    pub numero: Option<u32>,
}

/// A prova de cada fase. Uma fase com duas respostas fica de fora.
pub fn provas(db: &[u8], f: Formato, fases: impl IntoIterator<Item = u32>) -> BTreeMap<u32, Prova> {
    let unico = |mut v: Vec<u32>| {
        v.sort_unstable();
        v.dedup();
        (v.len() == 1).then(|| v[0])
    };
    let mut numeros: BTreeMap<u32, Option<u32>> = BTreeMap::new();
    fases
        .into_iter()
        .filter_map(|fase| {
            // a linha começa pelo número da fase anterior
            let linha = [fase.checked_sub(1)?.to_le_bytes(), fase.to_le_bytes(), fase.to_le_bytes()].concat();
            let entidade = unico(memchr::memmem::find_iter(db, &linha).filter_map(|o| (*db.get(o + 12)? == 0).then(|| u32_at(db, o + 13))?.filter(|e| *e < 200_000)).collect())?;
            let numero = *numeros.entry(entidade).or_insert_with(|| {
                let marca = entidade.to_le_bytes();
                let achadas = memchr::memmem::find_iter(db, &marca).filter_map(|o| {
                    let r = db.get(o..o + 61)?;
                    let forma = if f == FM20 {
                        // o registo do FM20 é mais curto e traz o número duas vezes
                        r[31] == 2 && r[4..8] == r[8..12]
                    } else {
                        [r[32], r[40], r[55], r[60]] == [2, 3, 6, 7]
                    };
                    (r[22..27] == [0, 0, 0, 0, 1] && forma).then(|| u32_at(r, 8))?
                });
                unico(achadas.collect())
            });
            Some((fase, Prova { entidade, numero }))
        })
        .collect()
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn no_fm20_ha_um_byte_a_mais_entre_os_golos() {
        let mut d = vec![0; 29 + 12];
        (d[0], d[5], d[10], d[25]) = (FM20.marca, 3, 1, 0);
        d[6..10].fill(255);
        d[11..15].fill(255);
        assert_eq!(resultado(&d, 0, 29 + 12, FM20), Some((3, 1)));
        assert_eq!(resultado(&d, 0, 29 + 12, FM24), None);
    }

    /// Um registo com o resultado antes, como no save.
    fn jogo(fase: u32, casa: u32, fora: u32, dia: u16, golos: Option<(u8, u8)>) -> Vec<u8> {
        let mut d = vec![0; 8];
        if let Some((a, b)) = golos {
            let mut p = vec![0; 29];
            (p[0], p[5], p[9]) = (FM24.marca, a, b);
            p[6..9].fill(255);
            p[10..13].fill(255);
            p[25] = 1;
            d.push(1);
            d.extend(p);
            d.extend([0; 8]);
        }
        let mut r = vec![0; 12 + REGISTO];
        r[0] = FM24.marca;
        r[1..5].copy_from_slice(&fase.to_le_bytes());
        r[12..16].copy_from_slice(&casa.to_le_bytes());
        r[19..23].copy_from_slice(&fora.to_le_bytes());
        (r[16], r[23]) = (255, 255);
        r[25..27].copy_from_slice(&dia.to_le_bytes());
        r[27..29].copy_from_slice(&2035u16.to_le_bytes());
        d.extend(r);
        d
    }

    #[test]
    fn so_os_jogos_da_equipa_com_o_resultado_dos_jogados() {
        let d = [jogo(7, 10, 11, 32, Some((3, 1))), jogo(7, 12, 13, 33, Some((9, 9))), jogo(8, 14, 10, 40, None), jogo(7, 10, 15, 90, None)].concat();
        let l = jogos(&d, FM24, &BTreeSet::from([10]), "2034-07-01", "2035-07-01", "2035-03-01");
        assert_eq!(l.iter().map(|j| (j.data.as_str(), j.fase, j.casa, j.fora, j.golos)).collect::<Vec<_>>(),
            [("2035-02-01", 7, 10, 11, Some((3, 1))), ("2035-02-09", 8, 14, 10, None), ("2035-03-31", 7, 10, 15, None)]);
    }

    #[test]
    fn um_zero_a_zero_nao_tem_lista() {
        let mut d = jogo(7, 10, 11, 32, Some((0, 0)));
        // sem golos, o registo vem logo a seguir
        let fim = d.len() - (12 + REGISTO);
        d.drain(fim - 8..fim);
        d[8 + 1 + 25] = 0;
        assert_eq!(jogos(&d, FM24, &BTreeSet::from([10]), "2034-07-01", "2035-07-01", "2035-03-01")[0].golos, Some((0, 0)));
    }

    #[test]
    fn no_fm27_o_marcador_e_o_tamanho_dos_golos_sao_outros() {
        // o mesmo jogo, com o marcador e os 16 bytes por golo do FM27
        let mut d = jogo(7, 10, 11, 32, Some((1, 0)));
        d[8 + 1] = FM27.marca;
        let r = d.len() - (12 + REGISTO);
        d.splice(r..r, [0; 8]);
        d[r + 8] = FM27.marca;
        assert_eq!(jogos(&d, FM27, &BTreeSet::from([10]), "2034-07-01", "2035-07-01", "2035-03-01")[0].golos, Some((1, 0)));
    }

    #[test]
    fn a_fase_diz_a_prova() {
        let mut db = [&6u32.to_le_bytes()[..], &7u32.to_le_bytes(), &7u32.to_le_bytes(), &[0], &45u32.to_le_bytes(), &[255; 40]].concat();
        let mut e = vec![0; 61];
        e[..4].copy_from_slice(&45u32.to_le_bytes());
        e[8..12].copy_from_slice(&60u32.to_le_bytes());
        e[26] = 1;
        (e[32], e[40], e[55], e[60]) = (2, 3, 6, 7);
        db.extend(e);
        assert_eq!(provas(&db, FM24, [7, 9]), BTreeMap::from([(7, Prova { entidade: 45, numero: Some(60) })]));
    }
}
