//! As listas preferenciais do treinador e o que os olheiros observaram (`scout_man.dat`).
//!
//! Cada bloco começa por `04 · u32 pessoa do dono · 01 · u32 tipo` (no FM27, `07` em vez de `04`). O tipo 0 é uma lista preferencial; o 3, o que uma
//! pessoa da equipa técnica observou, e a seguir vêm as tarefas dela, com o nome do foco de recrutamento. O nome vem 33 bytes depois do `04`, com o tamanho antes. Seguem-se os filtros da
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

const LISTA: u32 = 0;
const OLHEIRO: u32 = 3;
/// Onde começa o nome do foco, a contar do fim dos jogadores que o olheiro observou.
const FOCO: usize = 82;

fn texto(d: &[u8], o: usize) -> Option<(String, usize)> {
    let n = u32_at(d, o).filter(|n| *n <= 200)? as usize;
    let fim = o + 4 + n;
    Some((std::str::from_utf8(d.get(o + 4..fim)?).ok()?.trim().to_string(), fim))
}

/// Os blocos de um tipo com jogadores: posição, nome, jogadores e onde eles acabam.
fn blocos(d: &[u8], fm27: bool, dono: u32, tipo: u32) -> Vec<(usize, Lista, usize)> {
    let cabeca = [&[if fm27 { 7u8 } else { 4 }][..], &dono.to_le_bytes(), &[1]].concat();
    let inicios: Vec<usize> = memchr::memmem::find_iter(d, &cabeca).collect();
    let bloco = |i: usize| {
        let o = inicios[i];
        if u32_at(d, o + cabeca.len())? != tipo {
            return None;
        }
        let (nome, de) = texto(d, o + NOME)?;
        let ate = inicios.get(i + 1).copied().unwrap_or(d.len()).min(de + FILTROS);
        let (onde, pessoas) = (de..ate).find_map(|o| Some((o, linhas(d, o)?)))?;
        let fim = onde + 4 + pessoas.len() * LINHA;
        Some((o, Lista { nome, pessoas }, fim))
    };
    (0..inicios.len()).filter_map(bloco).collect()
}

/// As listas preferenciais de uma pessoa que têm jogadores, pela ordem do save.
pub fn listas(d: &[u8], fm27: bool, dono: u32) -> Vec<Lista> {
    blocos(d, fm27, dono, LISTA).into_iter().map(|b| b.1).collect()
}

/// Quem cada olheiro observou, com o nome do foco em que ele está agora. Os jogadores são os do olheiro, e não os do
/// foco: há quem já lá estivesse antes, com outra idade ou posição. Um foco com vários olheiros sai uma só vez.
pub fn olheiros(d: &[u8], fm27: bool, dono: u32) -> Vec<Lista> {
    let mut l: Vec<Lista> = vec![];
    for (o, lista, fim) in blocos(d, fm27, dono, OLHEIRO) {
        // 1: é um olheiro com uma tarefa dada; os outros são relatórios da equipa técnica
        if d.get(o + 23) != Some(&1) {
            continue;
        }
        let nome = match (u32_at(d, fim), u32_at(d, fim + 4)) {
            (Some(0), Some(1)) => texto(d, fim + FOCO).map(|t| t.0).filter(|t| !t.chars().any(char::is_control)),
            _ => None,
        }
        .unwrap_or_default();
        match l.iter_mut().find(|x| x.nome == nome) {
            Some(x) => x.pessoas.extend(lista.pessoas),
            None => l.push(Lista { nome, ..lista }),
        }
    }
    l
}

#[cfg(test)]
mod testes {
    use super::*;

    const DONO: u32 = 43;

    fn uma(tipo: u8, nome: &str, pessoas: &[u32]) -> Vec<u8> {
        let nula = [1, 0, 0x6c, 7];
        let mut v = [&[4][..], &DONO.to_le_bytes(), &[1], &(tipo as u32).to_le_bytes(), &[0; 13], &[(tipo == 3) as u8], &[0xff; 4], &[0; 1]].concat();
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
        let l = listas(&d, false, DONO);
        assert_eq!(l.iter().map(|l| (l.nome.as_str(), l.pessoas.iter().map(|p| p.0).collect::<Vec<_>>())).collect::<Vec<_>>(), [("Miúdos", vec![7, 9]), ("", vec![8])]);
        assert_eq!(l[0].pessoas[0].1, "2030-01-01");
        assert!(listas(&d, false, 44).is_empty());
    }

    #[test]
    fn no_fm27_o_bloco_comeca_por_7() {
        let mut d = uma(0, "Alvos", &[7]);
        d[0] = 7;
        assert_eq!(listas(&d, true, DONO)[0].pessoas[0].0, 7);
        assert!(listas(&d, false, DONO).is_empty());
    }

    #[test]
    fn olheiros_pelo_foco_em_que_estao() {
        let com = |foco: &str, activo: u32, pessoas: &[u32]| {
            let mut v = uma(3, "", pessoas);
            v.truncate(v.len() - 40);
            v.extend([0u32.to_le_bytes(), activo.to_le_bytes()].concat());
            v.extend([0; FOCO - 8]);
            v.extend((foco.len() as u32).to_le_bytes());
            v.extend(foco.as_bytes());
            v.extend([0; 40]);
            v
        };
        let mut tecnico = com("", 0, &[1]);
        tecnico[23] = 0;
        let d = [com("Sub-19", 1, &[7]), com("Pontas", 1, &[8]), com("Sub-19", 1, &[9]), com("", 0, &[4]), tecnico].concat();
        let l = olheiros(&d, false, DONO);
        assert_eq!(l.iter().map(|l| (l.nome.as_str(), l.pessoas.iter().map(|p| p.0).collect::<Vec<_>>())).collect::<Vec<_>>(), [("Sub-19", vec![7, 9]), ("Pontas", vec![8]), ("", vec![4])]);
        assert!(listas(&d, false, DONO).is_empty());
    }

    #[test]
    fn uma_lista_estragada_nao_sai() {
        let mut d = uma(0, "Alvos", &[7, 9]);
        let fim = d.len() - 40;
        d[fim - LINHA] = 9;
        assert!(listas(&d, false, DONO).is_empty());
        for n in 0..d.len() {
            listas(&d[..n], false, DONO);
            olheiros(&d[..n], false, DONO);
        }
    }
}
