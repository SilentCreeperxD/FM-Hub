//! Recordes de jogadores do clube, época a época (o separador Historial → Jogadores do jogo).
//!
//! As épocas acabadas estão em `tc_extended_club_records_history_dt.cmt` e a actual em `tc_record_man.dat`, com a
//! mesma forma: uma fila de registos, cada um começado pelo número da equipa, sempre pela mesma ordem. Não há
//! marca do tipo: a fila reconhece-se por cinco sequências seguidas (15 bytes, a começar por 00 03), e cada
//! recorde está num lugar fixo a contar da primeira.
//!
//! ```text
//! +5  golos na época                 00 · u8 valor · u32 pessoa · FF FF · u16 ano · u16 jogos
//! +6  golos num jogo                 …  u8 valor · u32 pessoa · 01 · data · u32 prova · u16
//! +7  golos num jogo do campeonato   igual
//! +8  assistências                   …  u8 valor · u32 pessoa · u16 ano · u8
//! +9  classificação e melhor em campo  u16 · f32 · u32 pessoa · u8 · u16 ano · 00 · FF×4 · 00 · u8 · u32 pessoa · u16 ano · u8
//! +11 mais novo, +12 mais velho      …  nascimento · u32 pessoa · 01 · data · u32 prova · u16
//! +13 e +14 goleador mais novo e mais velho   igual
//! +15 golo mais rápido               …  u32 pessoa · u16 segundos · 01 · data · u32 prova · u16
//! +26 golos no campeonato            como +5
//! +27 jogos sem sofrer               00 · u8 valor · u32 pessoa · u16 ano · u8
//! ```
//!
//! Conferido num save de FM24 contra as listas do jogo (golos num jogo, mais novo, mais velho e golo mais rápido)
//! e contra os totais do historial dos jogadores. A disciplina e o jogador do ano dos adeptos não se lêem.

use fm_save_parser::bytes::{u16_at, u32_at, FmDate};
use fm_save_parser::names::NameTables;
use fm_save_parser::players::{self, NameLimits};

const SEQUENCIAS: usize = 5;
/// Um registo não passa disto; o que vier depois já é outra coisa.
const MAIOR: usize = 64;

#[derive(Debug, Clone, PartialEq)]
pub struct Recorde {
    /// O ano em que a época começa.
    pub ano: u16,
    pub tipo: &'static str,
    /// O número da pessoa no save.
    pub pessoa: u32,
    /// Golos, assistências, jogos, classificação ou segundos. Nos de idade, nada.
    pub valor: Option<f64>,
    /// Dia do jogo, nos recordes de um só jogo.
    pub data: Option<String>,
}

fn registos<'a>(d: &'a [u8], equipa: u32) -> Vec<&'a [u8]> {
    let marca = equipa.to_le_bytes();
    let onde: Vec<usize> = memchr::memmem::find_iter(d, &marca).collect();
    onde.iter()
        .enumerate()
        .map(|(i, &p)| {
            let fim = onde.get(i + 1).copied().unwrap_or(d.len()).min(p + 4 + MAIOR);
            &d[p + 4..fim.max(p + 4)]
        })
        .collect()
}

fn sequencia(r: &[u8]) -> bool {
    r.len() == 15 && r[..2] == [0, 3]
}

/// Os recordes de uma fila que começa em `l[0]`. O que não tiver a forma esperada fica de fora.
fn fila(l: &[&[u8]]) -> Option<(u16, Vec<Recorde>)> {
    let de_epoca = |r: &[u8]| (r.len() == 12 && r[0] == 0 && r[6..8] == [255, 255]).then(|| (r[1], u32_at(r, 2), u16_at(r, 8)));
    let (golos, quem, marcado) = de_epoca(l.get(5)?)?;
    let marcado = marcado?;
    let mut v = vec![];
    let mut juntar = |tipo, pessoa: Option<u32>, valor: Option<f64>, data: Option<String>| {
        // um valor a zero é o registo por preencher
        if let Some(pessoa) = pessoa.filter(|_| valor != Some(0.0)) {
            v.push(Recorde { ano: 0, tipo, pessoa, valor, data });
        }
    };
    let data = |r: &[u8], o: usize| FmDate::read(r, o).filter(|x| x.is_plausible()).and_then(|x| x.iso());
    // o fim de um registo de jogo: …antes · 01 · data · prova · u16
    let de_jogo = |r: &[u8], antes: usize| -> Option<(usize, String)> {
        let um = r.len().checked_sub(11)?;
        (um >= antes && r[um] == 1).then_some(())?;
        Some((um - antes, data(r, um + 1)?))
    };
    juntar("golos_epoca", quem, Some(golos.into()), None);
    for (i, tipo) in [(6, "golos_jogo"), (7, "golos_jogo_liga")] {
        if let Some((r, (o, d))) = l.get(i).and_then(|r| Some((r, de_jogo(r, 5)?))) {
            juntar(tipo, u32_at(r, o + 1), Some(r[o].into()), Some(d));
        }
    }
    if let Some(r) = l.get(8).filter(|r| r.len() >= 9) {
        let o = r.len() - 8;
        juntar("assistencias_epoca", u32_at(r, o + 1), Some(r[o].into()), None);
    }
    if let Some(r) = l.get(9).filter(|r| r.len() == 27) {
        let nota = r.get(2..6).and_then(|b| b.try_into().ok()).map(f32::from_le_bytes).filter(|n| (1.0..=10.0).contains(n));
        if let Some(n) = nota {
            juntar("classificacao_media", u32_at(r, 6), Some((f64::from(n) * 100.0).round() / 100.0), None);
        }
        juntar("homem_do_jogo", u32_at(r, 20), Some(r[19].into()), None);
    }
    for (i, tipo) in [(11, "mais_novo"), (12, "mais_velho"), (13, "goleador_mais_novo"), (14, "goleador_mais_velho")] {
        if let Some((r, (o, d))) = l.get(i).and_then(|r| Some((r, de_jogo(r, 8)?))) {
            juntar(tipo, u32_at(r, o + 4), None, Some(d));
        }
    }
    if let Some((r, (o, d))) = l.get(15).and_then(|r| Some((r, de_jogo(r, 6)?))) {
        juntar("golo_mais_rapido", u32_at(r, o), u16_at(r, o + 4).map(f64::from), Some(d));
    }
    if let Some((g, quem, _)) = l.get(26).and_then(|r| de_epoca(r)) {
        juntar("golos_liga_epoca", quem, Some(g.into()), None);
    }
    if let Some(r) = l.get(27).filter(|r| r.len() == 9 && r[0] == 0) {
        juntar("sem_sofrer_epoca", u32_at(r, 2), Some(r[1].into()), None);
    }
    let ano = epoca(marcado, v.iter().filter_map(|r| r.data.as_deref()));
    v.iter_mut().for_each(|r| r.ano = ano);
    Some((ano, v))
}

/// O ano em que a época começa. O ano escrito no recorde de golos é às vezes o seguinte; percebe-se porque há
/// jogos do ano anterior e nenhum depois de Junho. Numa prova de ano civil as datas ficam todas no mesmo ano.
fn epoca<'a>(marcado: u16, datas: impl Iterator<Item = &'a str>) -> u16 {
    let (mut primeira, mut ultima) = ("9999", "0000");
    for d in datas {
        primeira = primeira.min(d);
        ultima = ultima.max(d);
    }
    let antes = primeira < format!("{marcado}-01-01").as_str();
    if antes && ultima < format!("{marcado}-07-01").as_str() { marcado - 1 } else { marcado }
}

/// Quem já não é jogador no save: os retirados. Continuam na lista de pessoas, entre a identificação da pessoa
/// anterior e a sua (ver `identidade.rs`). Uns mantêm o registo com o nome e o nascimento; de outros fica um
/// resumo só com os números dos nomes:
///
/// ```text
/// 10 00 · u32 nome · u32 apelido · 8 bytes              (18)
/// 10 01 · u32 nome por que é conhecido · 8 bytes        (14)
/// ```
#[derive(Debug, Clone, PartialEq)]
pub struct Fora {
    pub idu: u32,
    pub nome: String,
    pub nascimento: Option<String>,
}

/// As identificações `n · IDU · IDU` da pessoa `n` em `d[de..ate]`.
fn marcas(d: &[u8], n: u32, de: usize, ate: usize) -> Vec<(usize, u32)> {
    let ate = ate.min(d.len());
    memchr::memmem::find_iter(&d[de.min(ate)..ate], &n.to_le_bytes())
        .filter_map(|o| {
            let o = de + o;
            let (a, b) = (u32_at(d, o + 4)?, u32_at(d, o + 8)?);
            (a == b && a != 0 && a != u32::MAX).then_some((o, a))
        })
        .collect()
}

pub fn pessoa_fora(d: &[u8], n: u32, de: usize, ate: usize, nomes: &NameTables, nacao: Option<usize>, limites: &NameLimits) -> Option<Fora> {
    let fim = marcas(d, n, de, ate);
    // os mesmos números aparecem seguidos noutras listas: só conta o que se lê como uma pessoa, e só se for uma
    let mut lidas = marcas(d, n.checked_sub(1)?, de, ate).into_iter().filter_map(|(a, _)| {
        let a = a + 12;
        let &(b, idu) = fim.iter().find(|(b, _)| *b >= a && *b - a < 8000)?;
        let (nome, nascimento) = ler_pessoa(d, a, b, nomes, nacao, limites)?;
        Some(Fora { idu, nome, nascimento })
    });
    let primeira = lidas.next()?;
    lidas.all(|x| x == primeira).then_some(primeira)
}

fn ler_pessoa(d: &[u8], a: usize, b: usize, nomes: &NameTables, nacao: Option<usize>, limites: &NameLimits) -> Option<(String, Option<String>)> {
    let r = &d[a..b];
    let id = |o| u32_at(r, o);
    Some(match r {
        [0x10, 0, ..] if r.len() == 18 => (junto(nomes.first.get(id(2)?), nomes.last.get(id(6)?))?, None),
        [0x10, 1, ..] if r.len() == 14 => (nomes.common.get(id(2)?)?.to_string(), None),
        _ => {
            let bloco = players::find_name_block(d, a, b, nomes, nacao, limites)?;
            let nome = bloco.common.clone().or_else(|| junto(bloco.first.as_deref(), bloco.last.as_deref())).or(bloco.full.clone())?;
            (nome, bloco.dob.iso())
        }
    })
}

fn junto(nome: Option<&str>, apelido: Option<&str>) -> Option<String> {
    let v: Vec<&str> = [nome, apelido].into_iter().flatten().filter(|x| !x.is_empty()).collect();
    (!v.is_empty()).then(|| v.join(" "))
}

fn filas(d: &[u8], equipa: u32) -> Vec<(u16, Vec<Recorde>)> {
    let r = registos(d, equipa);
    (0..r.len())
        .filter(|&i| {
            r.get(i..i + SEQUENCIAS).is_some_and(|l| l.iter().all(|x| sequencia(x))) && (i == 0 || !sequencia(r[i - 1]))
        })
        .filter_map(|i| fila(&r[i..]))
        .collect()
}

/// As épocas acabadas e a actual. No ficheiro da actual há também a fila dos recordes de sempre, que repete uma
/// época: só conta a que for posterior a todas as acabadas e da época que está a correr (`hoje`, o ano do jogo).
pub fn ler(historia: &[u8], actual: &[u8], equipa: u32, hoje: u16) -> Vec<Recorde> {
    let mut epocas = filas(historia, equipa);
    let ultima = epocas.iter().map(|e| e.0).max();
    epocas.extend(filas(actual, equipa).into_iter().filter(|e| e.0 + 1 >= hoje && ultima.is_none_or(|u| e.0 > u)).max_by_key(|e| e.0));
    epocas.sort_by_key(|e| e.0);
    epocas.dedup_by_key(|e| e.0);
    epocas.into_iter().flat_map(|e| e.1).collect()
}

#[cfg(test)]
mod testes {
    use super::*;

    const EQUIPA: u32 = 77;

    fn data(dia: u16, ano: u16) -> Vec<u8> {
        [dia.to_le_bytes(), ano.to_le_bytes()].concat()
    }

    fn fila_de(ano: u16, golos: u8) -> Vec<u8> {
        let sequencia = [vec![0, 3], vec![1; 13]].concat();
        let mut l = vec![vec![0; 6]; 28];
        l[..5].fill(sequencia);
        l[5] = [vec![0, golos], 500u32.to_le_bytes().to_vec(), vec![255, 255], ano.to_le_bytes().to_vec(), vec![30, 0]].concat();
        l[6] = [vec![0, 3], 501u32.to_le_bytes().to_vec(), vec![1], data(100, ano), vec![0; 6]].concat();
        l[15] = [vec![0], 502u32.to_le_bytes().to_vec(), vec![15, 0, 1], data(200, ano), vec![0; 6]].concat();
        l[27] = [vec![0, 9], 503u32.to_le_bytes().to_vec(), ano.to_le_bytes().to_vec(), vec![0]].concat();
        l.iter().flat_map(|r| [EQUIPA.to_le_bytes().to_vec(), r.clone()].concat()).collect()
    }

    #[test]
    fn ano_da_epoca_pelas_datas() {
        assert_eq!(epoca(2031, ["2030-10-10", "2031-05-02"].into_iter()), 2030);
        assert_eq!(epoca(2030, ["2030-10-10", "2031-05-02"].into_iter()), 2030);
        assert_eq!(epoca(2030, ["2030-02-10", "2030-05-02"].into_iter()), 2030);
        assert_eq!(epoca(2030, std::iter::empty()), 2030);
    }

    #[test]
    fn retirado_resumido() {
        let mut nomes = NameTables::default();
        nomes.common.names = vec!["Zero".into(), "Tal".into()];
        let marca = |n: u32, u: u32| [n, u, u].iter().flat_map(|x| x.to_le_bytes()).collect::<Vec<_>>();
        let d = [marca(8, 900), vec![0x10, 1, 1, 0, 0, 0, 1, 1, 2, 3, 4, 0, 0, 0], marca(9, 901)].concat();
        let fora = pessoa_fora(&d, 9, 0, d.len(), &nomes, None, &NameLimits::default()).unwrap();
        assert_eq!((fora.idu, fora.nome.as_str()), (901, "Tal"));
    }

    #[test]
    fn epocas_acabadas_e_a_actual() {
        let historia = [fila_de(2030, 20), fila_de(2031, 21)].concat();
        // a actual e a dos recordes de sempre, que repete 2030
        let actual = [fila_de(2032, 8), fila_de(2030, 20)].concat();
        let l = ler(&historia, &actual, EQUIPA, 2033);
        let de = |tipo| l.iter().filter(|r| r.tipo == tipo).map(|r| (r.ano, r.pessoa, r.valor)).collect::<Vec<_>>();
        assert_eq!(de("golos_epoca"), [(2030, 500, Some(20.0)), (2031, 500, Some(21.0)), (2032, 500, Some(8.0))]);
        assert_eq!(de("golos_jogo")[0], (2030, 501, Some(3.0)));
        assert_eq!(de("golo_mais_rapido")[0], (2030, 502, Some(15.0)));
        assert_eq!(de("sem_sofrer_epoca")[0], (2030, 503, Some(9.0)));
        assert!(ler(&historia, &actual, EQUIPA + 1, 2033).is_empty());
        // sem época a correr, os de sempre não passam por uma
        assert!(ler(&[], &fila_de(2016, 20), EQUIPA, 2026).is_empty());
    }
}
