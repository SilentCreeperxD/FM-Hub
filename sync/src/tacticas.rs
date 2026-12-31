//! As tácticas da equipa principal e quem está escolhido para jogar.
//!
//! `tactics_man.dat`: a estrutura foi decifrada pelo projecto fmsave (MIT, ver `LICENCA-fmsave.txt`) para o FM26.
//! No FM24 mudam as marcas e cada lugar tem uma fase em vez de duas:
//!
//! ```text
//! bloco     u32 equipa · 09 03 · u32 n · texto · 26 × u32 pessoa · …
//! táctica   22 3a 00 18 02 00 00 · u8 · u32 n · nome · u8 · 12 bytes · 19 bytes de instruções (o 3.º é a mentalidade) · … · 11 lugares
//! lugar     3a 00 02 · u16 posição (um bit) · u16 lado · 8 bytes de papel e tarefa (um bit cada) · 01 01 · …
//! ```
//!
//! No FM20 (conferido no ecrã) o ficheiro começa por `02 01`; o bloco é marcado por `06 02` e tem 23 lugares; a táctica é
//! `22 21 00 f8 07 00 · u32 n · nome · 13 bytes · instruções (o 6.º é a mentalidade)`; o lugar começa por `21 00 02`; e a
//! lista dos capitães é `21 00 · u32 n · n × (01 · u32 pessoa · u32)`.
//!
//! No FM27 (conferido no ecrã) a táctica é `22 44 00 1b 02 00 01`, a mentalidade está 14 bytes depois do nome e cada
//! lugar tem duas entradas seguidas, com e sem posse de bola: `44 00 02 · u16 posição · u16 lado · 00 01 01 · …`,
//! de tamanho variável. O papel com bola são os últimos 8 bytes da primeira, com outra numeração. Na segunda, o papel vem depois do
//! último bloco fechado por `02 02 02 · 8 zeros · ff`.
//!
//! Os escolhidos estão pela ordem dos lugares e valem para todas as tácticas da equipa.

use fm_save_parser::bytes::{u16_at, u32_at};
use serde::Serialize;

/// O que muda de um FM para o outro.
struct Formato {
    bloco: &'static [u8],
    tactica: &'static [u8],
    /// Onde está o tamanho do nome, a contar da marca da táctica.
    nome: usize,
    /// Do fim do nome ao byte da mentalidade.
    mentalidade: usize,
    lugar: &'static [u8],
    /// Quantos lugares tem a lista dos escolhidos.
    no_bloco: usize,
    /// A marca da lista dos capitães, o primeiro byte de cada um e o tamanho de cada entrada.
    capitaes: ([u8; 2], u8, usize),
    /// Papéis que se conferiram neste FM e que passam à frente dos comuns.
    papeis: &'static [(u8, &'static str, &'static str)],
}

const FM24: Formato = Formato { bloco: &[9, 3], tactica: &[0x22, 0x3a, 0, 0x18, 2, 0, 0], nome: 8, mentalidade: 15, lugar: &[0x3a, 0, 2], no_bloco: 26, capitaes: ([0x3a, 0], 2, 5), papeis: &[] };
const FM20: Formato = Formato { bloco: &[6, 2], tactica: &[0x22, 0x21, 0, 0xf8, 7, 0], nome: 6, mentalidade: 18, lugar: &[0x21, 0, 2], no_bloco: 23, capitaes: ([0x21, 0], 1, 9), papeis: &[(20, "AC", "Avançado Completo")] };

const FM27: Formato = Formato { tactica: &[0x22, 0x44, 0, 0x1b, 2, 0, 1], mentalidade: 14, lugar: &[0x44, 0, 2], capitaes: ([0x44, 0], 2, 5), ..FM24 };

/// Papéis com bola no FM27, os que se viram no ecrã. Já não há tarefas. Onde não vi o nome por extenso fica a sigla.
const PAPEIS_FM27: [(u8, &str, &str); 12] = [
    (1, "DC", "Defesa Central"),
    (2, "DL", "Defesa Lateral"),
    (3, "AI", "Ala Invertido"),
    (4, "MD", "MD"),
    (10, "AvR", "Avançado Recuado"),
    (11, "AC", "AC"),
    (12, "GRC", "GRC"),
    (15, "CJR", "Construtor de Jogo Recuado"),
    (24, "CC", "Central de Construção"),
    (27, "AI", "Avançado Interior"),
    (41, "SA", "SA"),
    (49, "EAI", "Extremo de Apoio Interior"),
];

/// Papéis sem bola no FM27, pela sigla que o ecrã mostra.
const SEM_BOLA_FM27: [(u8, &str); 7] = [(1, "GRL"), (3, "DC"), (9, "DL"), (20, "MC"), (32, "MOT"), (36, "MAE"), (43, "AE")];
/// Fecha cada bloco da entrada sem bola; o papel vem 8 bytes depois do último.
const FECHO: [u8; 12] = [2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0xff];

/// O papel da entrada sem bola que começa em `o`. Os blocos vêm seguidos.
fn sem_bola(b: &[u8], o: usize) -> Option<&'static str> {
    let mut fim = None;
    let mut de = o;
    while let Some(k) = b.get(de..(de + 40).min(b.len())).and_then(|z| memchr::memmem::find(z, &FECHO)) {
        de += k + FECHO.len();
        fim = Some(de);
    }
    let papel = u64::from_le_bytes(b.get(fim? + 8..fim? + 16)?.try_into().ok()?);
    unico(papel, SEM_BOLA_FM27.into_iter())
}

fn formato(b: &[u8]) -> &'static Formato {
    if b.starts_with(&[2, 1]) { &FM20 } else { &FM24 }
}

const LUGARES: usize = 11;
const NINGUEM: u32 = u32::MAX;

/// Pelo bit da posição: como a app lhe chama. O segundo não existe no jogo actual.
const POSICOES: [Option<&str>; 15] = [
    Some("GR-C"), None, Some("D-D"), Some("D-E"), Some("D-C"), Some("DA-D"), Some("DA-E"), Some("MD-C"), Some("M-D"), Some("M-E"), Some("M-C"), Some("MO-D"), Some("MO-E"), Some("MO-C"), Some("PL-C"),
];
/// Ordem em que a app desenha o onze.
const ORDEM: [&str; 14] = ["GR-C", "D-E", "D-C", "D-D", "DA-E", "DA-D", "MD-C", "M-E", "M-C", "M-D", "MO-E", "MO-C", "MO-D", "PL-C"];

/// Bit, sigla e papel. Só os que se confirmaram no ecrã do jogo: os outros ficam sem nome.
const PAPEIS: [(u8, &str, &str); 13] = [
    (0, "GR", "Guarda-Redes"),
    (1, "DC", "Defesa Central"),
    (2, "DL", "Defesa Lateral"),
    (3, "Al", "Ala"),
    (5, "MC", "Médio Centro"),
    (7, "Ex", "Extremo"),
    (11, "PL", "Ponta de Lança"),
    (12, "GRL", "Guarda-Redes Líbero"),
    (15, "CJ", "Construtor de Jogo Recuado"),
    (24, "DBI", "Defesa Com Bola"),
    (27, "AI", "Avançado Interior"),
    (33, "Tri", "Trinco"),
    (41, "AS", "Avançado Sombra"),
];
const TAREFAS: [(u8, &str); 4] = [(21, "De"), (22, "Ap"), (23, "At"), (34, "Au")];

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Lugar {
    pub pos: &'static str,
    pub sigla: Option<&'static str>,
    pub papel: Option<&'static str>,
    pub tarefa: Option<&'static str>,
    /// Sigla do papel sem posse de bola; só no FM27.
    #[serde(rename = "semBola", skip_serializing_if = "Option::is_none")]
    pub sem_bola: Option<&'static str>,
    /// Descaído para a esquerda ou para a direita, se estiver sozinho na posição.
    pub lado: Option<Lado>,
    #[serde(skip)]
    pub pessoa: Option<u32>,
    /// IDU de quem está escolhido.
    pub titular: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize)]
pub enum Lado {
    Esquerda,
    Direita,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Tactica {
    pub nome: String,
    pub mentalidade: Option<&'static str>,
    pub onze: Vec<Lugar>,
}

fn unico<T: Copy>(bits: u64, l: impl Iterator<Item = (u8, T)>) -> Option<T> {
    let mut v = l.filter(|x| bits >> x.0 & 1 == 1).map(|x| x.1);
    v.next().filter(|_| v.next().is_none())
}

fn montar(posicao: u16, lado: u16, nome: Option<&(u8, &'static str, &'static str)>, tarefa: Option<&'static str>, pessoa: u32) -> Option<Lugar> {
    if posicao.count_ones() != 1 {
        return None;
    }
    Some(Lugar {
        pos: (*POSICOES.get(posicao.trailing_zeros() as usize)?)?,
        sigla: nome.map(|p| p.1),
        papel: nome.map(|p| p.2),
        tarefa,
        sem_bola: None,
        lado: match lado {
            0x10 => Some(Lado::Esquerda),
            0x20 => Some(Lado::Direita),
            _ => None,
        },
        pessoa: (pessoa != NINGUEM && pessoa != 0).then_some(pessoa),
        titular: None,
    })
}

fn lugar(b: &[u8], o: usize, pessoa: u32, f: &Formato) -> Option<Lugar> {
    if b.get(o + 15..o + 17)? != [1, 1] {
        return None;
    }
    let papel = u64::from_le_bytes(b.get(o + 7..o + 15)?.try_into().ok()?);
    let comuns = PAPEIS.iter().filter(|p| f.papeis.iter().all(|x| x.0 != p.0));
    let nome = unico(papel, f.papeis.iter().chain(comuns).map(|p| (p.0, p)));
    montar(u16_at(b, o + 3)?, u16_at(b, o + 5)?, nome, unico(papel, TAREFAS.into_iter()), pessoa)
}

/// Os onze lugares do FM27: a entrada com bola e, a seguir, a sem bola.
fn lugares_fm27(b: &[u8], escolhidos: &[u32], f: &Formato) -> Option<Vec<Lugar>> {
    let entradas: Vec<usize> = memchr::memmem::find_iter(b, f.lugar).filter(|&o| b.get(o + 8..o + 10) == Some(&[1, 1][..])).collect();
    entradas
        .chunks_exact(2)
        .take(LUGARES)
        .zip(escolhidos)
        .map(|(e, p)| {
            let papel = u64::from_le_bytes(b.get(e[1].checked_sub(8)?..e[1])?.try_into().ok()?);
            let nome = unico(papel, PAPEIS_FM27.iter().map(|p| (p.0, p)));
            let mut l = montar(u16_at(b, e[0] + 3)?, u16_at(b, e[0] + 5)?, nome, None, *p)?;
            l.sem_bola = sem_bola(b, e[1]);
            Some(l)
        })
        .collect()
}

fn tactica(b: &[u8], escolhidos: &[u32], f: &Formato) -> Option<Tactica> {
    let n = u32_at(b, f.nome).filter(|n| (1..=60).contains(n))? as usize;
    let de = f.nome + 4;
    let nome = std::str::from_utf8(b.get(de..de + n)?).ok()?.trim().to_string();
    let fm27 = f.lugar == FM27.lugar;
    let mentalidade = match b.get(de + n + f.mentalidade)? {
        4 => Some("Equilibrada"),
        5 => Some("Positiva"),
        _ => None, // as outras ainda não se viram no jogo
    };
    let mut onze: Vec<Lugar> = if fm27 {
        lugares_fm27(b, escolhidos, f)?
    } else {
        memchr::memmem::find_iter(b, f.lugar).filter_map(|o| Some((b.get(o + 15..o + 17)? == [1, 1]).then_some(o)?)).zip(escolhidos).map(|(o, p)| lugar(b, o, *p, f)).collect::<Option<_>>()?
    };
    if onze.len() != LUGARES || onze[0].pos != "GR-C" || nome.is_empty() {
        return None;
    }
    // a app põe quem repete a posição da esquerda para a direita
    onze.sort_by_key(|l| {
        let lado = match l.lado {
            Some(Lado::Esquerda) => 0,
            None => 1,
            Some(Lado::Direita) => 2,
        };
        (ORDEM.iter().position(|p| *p == l.pos), lado)
    });
    let quantos: Vec<usize> = onze.iter().map(|l| onze.iter().filter(|x| x.pos == l.pos).count()).collect();
    for (l, n) in onze.iter_mut().zip(quantos) {
        l.lado = l.lado.filter(|_| n == 1);
    }
    Some(Tactica { nome, mentalidade, onze })
}

/// O número de pessoa do capitão e do subcapitão desta equipa, por esta ordem. A seguir aos escolhidos vem a lista:
/// `3a 00 · u32 n · n × (02 · u32 pessoa)`.
pub fn capitaes(b: &[u8], equipa: u32, fm27: bool) -> Vec<u32> {
    let f = if fm27 { &FM27 } else { formato(b) };
    let Some(bloco) = bloco(b, equipa) else { return vec![] };
    let Some(o) = u32_at(bloco, 2).map(|t| 6 + t as usize + 4 * f.no_bloco) else { return vec![] };
    let (marca, primeiro, tamanho) = f.capitaes;
    if bloco.get(o..o + 2) != Some(&marca[..]) {
        return vec![];
    }
    let n = u32_at(bloco, o + 2).filter(|n| *n as usize <= f.no_bloco).unwrap_or(0) as usize;
    let l: Option<Vec<u32>> = (0..n).map(|i| (*bloco.get(o + 6 + tamanho * i)? == primeiro).then(|| u32_at(bloco, o + 7 + tamanho * i))?).collect();
    l.unwrap_or_default().into_iter().take(2).collect()
}

/// O bloco de uma equipa, da marca até à seguinte.
fn bloco(b: &[u8], equipa: u32) -> Option<&[u8]> {
    if b.get(2..6) != Some(b"tad.".as_slice()) {
        return None;
    }
    let f = formato(b);
    // a seguir à marca de um bloco vem o tamanho do texto
    let blocos: Vec<usize> = memchr::memmem::find_iter(b, f.bloco).filter(|o| *o >= 23 && u32_at(b, o + 2).is_some_and(|n| n <= 40)).collect();
    let i = blocos.iter().position(|o| u32_at(b, o - 4) == Some(equipa))?;
    // no FM20 a marca é curta e aparece noutros sítios: o bloco acaba no seguinte que tenha um número de equipa antes
    let fim = blocos[i + 1..].iter().copied().find(|o| f.no_bloco == 26 || u32_at(b, o - 4).is_some_and(|e| (1..3_000_000).contains(&e) && u32_at(b, o + 2) == Some(0) && u32_at(b, o + 6).is_some_and(|p| p < 3_000_000)));
    Some(&b[blocos[i]..fim.unwrap_or(b.len())])
}

/// As tácticas guardadas para esta equipa, pela ordem do jogo. Vazio se o ficheiro não for o que conheço.
pub fn ler(b: &[u8], equipa: u32, fm27: bool) -> Vec<Tactica> {
    let f = if fm27 { &FM27 } else { formato(b) };
    let Some(bloco) = bloco(b, equipa) else { return vec![] };
    let texto = u32_at(bloco, 2).unwrap_or(0) as usize;
    let Some(escolhidos) = (0..LUGARES).map(|k| u32_at(bloco, 6 + texto + 4 * k)).collect::<Option<Vec<_>>>() else { return vec![] };
    let onde: Vec<usize> = memchr::memmem::find_iter(bloco, f.tactica).collect();
    let fins = onde.iter().skip(1).copied().chain([bloco.len()]);
    onde.iter().zip(fins).filter_map(|(a, z)| tactica(&bloco[*a..z], &escolhidos, f)).collect()
}

#[cfg(test)]
mod testes {
    use super::*;

    fn lugar(pos: u16, lado: u16, papel: u64) -> Vec<u8> {
        [FM24.lugar, &pos.to_le_bytes(), &lado.to_le_bytes(), &papel.to_le_bytes(), &[1, 1, 1], &[0; 20]].concat()
    }

    fn ficheiro(marca_do_lugar: u8) -> Vec<u8> {
        let nome = "4-3-3 inventada";
        let (marca_do_bloco, marca_da_tactica) = (FM24.bloco, FM24.tactica);
        let mut b = [&[3, 1][..], b"tad.", &[26, 0, 2, 0, 12], &[0; 8]].concat();
        b.extend([&55u32.to_le_bytes()[..], marca_do_bloco, &3u32.to_le_bytes(), b"abc"].concat());
        b.extend((101u32..127).flat_map(u32::to_le_bytes));
        b.extend([marca_da_tactica, &[0], &(nome.len() as u32).to_le_bytes(), nome.as_bytes(), &[0; 13], &[4, 1, 5], &[0; 20]].concat());
        // papel por conhecer no médio centro
        let papeis = [(1u16, 0u16, 1u64 << 12 | 1 << 21), (4, 0, 1 << 2 | 1 << 22), (16, 32, 1 << 24 | 1 << 21), (16, 16, 1 << 1 | 1 << 21), (8, 0, 1 << 2 | 1 << 23), (1024, 32, 1 << 47 | 1 << 22)];
        for (p, l, f) in papeis.into_iter().chain([(128, 16, 1 << 33 | 1 << 21), (1024, 0, 1 << 5 | 1 << 34), (2048, 0, 1 << 7 | 1 << 22), (4096, 0, 1 << 27 | 1 << 22), (16384, 0, 1 << 11 | 1 << 23)]) {
            b.extend(lugar(p, l, f));
        }
        let o = memchr::memmem::rfind(&b, FM24.lugar).unwrap();
        b[o + 15] = marca_do_lugar;
        b
    }

    #[test]
    fn le_o_onze_pela_ordem_da_app() {
        let t = ler(&ficheiro(1), 55, false).remove(0);
        assert_eq!((t.nome.as_str(), t.mentalidade), ("4-3-3 inventada", Some("Positiva")));
        let l: Vec<_> = t.onze.iter().map(|l| (l.pos, l.sigla.unwrap_or("?"), l.tarefa.unwrap_or("?"), l.pessoa.unwrap())).collect();
        assert_eq!(l[..5], [("GR-C", "GRL", "De", 101), ("D-E", "DL", "At", 105), ("D-C", "DC", "De", 104), ("D-C", "DBI", "De", 103), ("D-D", "DL", "Ap", 102)]);
        assert_eq!(l[5..8], [("MD-C", "Tri", "De", 107), ("M-C", "MC", "Au", 108), ("M-C", "?", "Ap", 106)]);
        assert_eq!((t.onze[5].lado, t.onze[2].lado), (Some(Lado::Esquerda), None), "o lado só interessa a quem está sozinho");
    }

    #[test]
    fn no_fm27_o_papel_com_bola_fecha_a_primeira_de_duas_entradas() {
        let nome = "4-3-3 inventada";
        let mut b = [&[3, 1][..], b"tad.", &[27, 0, 2, 0, 12], &[0; 8]].concat();
        b.extend([&55u32.to_le_bytes()[..], FM27.bloco, &0u32.to_le_bytes()].concat());
        b.extend((101u32..127).flat_map(u32::to_le_bytes));
        b.extend([FM27.tactica, &[0], &(nome.len() as u32).to_le_bytes(), nome.as_bytes(), &[0; 12], &[4, 1, 5], &[0; 20]].concat());
        let posicoes = [1u16, 4, 16, 16, 8, 8192, 128, 128, 2048, 4096, 16384];
        let papeis = [12u8, 3, 24, 1, 2, 60, 4, 15, 49, 27, 11];
        for (p, r) in posicoes.into_iter().zip(papeis) {
            for (bit, extra) in [(r, 3usize), (9, 30)] {
                b.extend([FM27.lugar, &p.to_le_bytes(), &[0, 0, 0, 1, 1], &vec![0; extra], &(1u64 << bit | 1 << 22).to_le_bytes()].concat());
            }
        }
        let t = ler(&b, 55, true).remove(0);
        assert_eq!((t.nome.as_str(), t.mentalidade), (nome, Some("Positiva")));
        assert_eq!(t.onze.iter().find(|l| l.pessoa == Some(102)).and_then(|l| l.sigla), Some("AI"));
        assert_eq!(t.onze.iter().find(|l| l.pessoa == Some(103)).and_then(|l| l.papel), Some("Central de Construção"));
        assert_eq!(t.onze.iter().find(|l| l.pessoa == Some(106)).map(|l| (l.pos, l.sigla)), Some(("MO-C", None)));
        assert!(ler(&b, 55, false).is_empty());
    }

    #[test]
    fn o_papel_sem_bola_vem_depois_do_ultimo_fecho() {
        let bloco = |papel: u64| [&FECHO[..], &[0; 8], &papel.to_le_bytes(), &[9]].concat();
        let d = [&[0; 20][..], &bloco(1 << 3 | 1 << 21), &bloco(1 << 36 | 1 << 21), &[0; 60]].concat();
        assert_eq!(sem_bola(&d, 0), Some("MAE"));
        assert_eq!(sem_bola(&[0; 50], 0), None);
    }

    #[test]
    fn no_fm27_a_marca_dos_capitaes_e_outra() {
        let mut b = [&[3, 1][..], b"tad.", &[26, 0, 2, 0, 12], &[0; 8]].concat();
        b.extend([&55u32.to_le_bytes()[..], FM24.bloco, &0u32.to_le_bytes()].concat());
        b.extend([u32::MAX; 26].iter().flat_map(|n| n.to_le_bytes()));
        b.extend([0x44, 0, 2, 0, 0, 0]);
        b.extend([205u32, 209].iter().flat_map(|n| [&[2][..], &n.to_le_bytes()].concat()));
        assert_eq!(capitaes(&b, 55, true), [205, 209]);
        assert!(capitaes(&b, 55, false).is_empty());
    }

    #[test]
    fn o_capitao_e_o_sub_sao_os_dois_primeiros_da_lista() {
        let mut b = [&[3, 1][..], b"tad.", &[26, 0, 2, 0, 12], &[0; 8]].concat();
        b.extend([&55u32.to_le_bytes()[..], FM24.bloco, &0u32.to_le_bytes()].concat());
        b.extend((101u32..127).flat_map(u32::to_le_bytes));
        b.extend([0x3a, 0, 3, 0, 0, 0]);
        b.extend([205u32, 209, 201].iter().flat_map(|n| [&[2][..], &n.to_le_bytes()].concat()));
        assert_eq!(capitaes(&b, 55, false), [205, 209]);
        assert!(capitaes(&b, 56, false).is_empty());
        b.truncate(b.len() - 3);
        assert!(capitaes(&b, 55, false).is_empty());
    }

    #[test]
    fn outra_equipa_ou_onze_incompleto_nao_dao_nada() {
        assert!(ler(&ficheiro(1), 56, false).is_empty());
        assert!(ler(&ficheiro(9), 55, false).is_empty());
        assert!(ler(b"nada", 55, false).is_empty());
    }
}
