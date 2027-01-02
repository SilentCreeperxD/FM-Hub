//! Épocas de antes do início da carreira, que vêm da base de dados do jogo.
//!
//! As linhas estão em `pl_hist_dt.cmt` e o índice, em `pl_hist_ls.dat`, é igual ao de [`crate::estatisticas`].
//! A ligação ao jogador não está no registo dele: é uma tabela à parte em `game_db.dat`.
//!
//! ```text
//! tabela   u32 n · n × (u32 IDU · u32 lista), com os IDU a subir
//! linha    u16 época · u16 ano em que acabou · u8 tipo (0 principal, 1 empréstimo, 2 formação; no FM27 mais 0x40) · u8 jogos · u8 golos
//!          i32 libras por que saiu (-1 não saiu, -2 valor desconhecido) · u32 ID do clube · … (40 bytes)
//! ```
//!
//! Há outra tabela igual a seguir, para o historial de quem não é jogador. Quem foi criado pelo jogo não está em nenhuma.
//! Nos primeiros meses da carreira o ficheiro está vazio (FM24) ou quase (FM27): o jogo vai buscar o resto à base de dados.
//! 255 jogos ou golos quer dizer que não se sabe. Uma lista que o índice dá como livre já não é de quem lá aponta.

use crate::estatisticas::{listas, posicoes};
use crate::leitura::Save;
use fm_save_parser::bytes::{i32_at, u16_at, u32_at};
use std::collections::{BTreeMap, HashMap, HashSet};

const LINHAS: &[u8] = b"\x03\x01tmc.\x03\x00";
const UNIDADE: usize = 40;
const VERSAO: u16 = 3;
/// Quantos pares se vêem antes de ler a tabela toda.
const AMOSTRA: usize = 8;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Anterior {
    /// Ano em que a época começa.
    pub ano: u16,
    /// ID do clube, o que o jogo mostra.
    pub clube: u32,
    pub emprestado: bool,
    /// Jogos e golos, se o jogo os sabe.
    pub numeros: Option<(u32, u32)>,
    pub saida: Saida,
}

/// Como saiu do clube nessa linha.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Saida {
    /// Ficou, ou o save não o diz.
    Nada,
    Desconhecida,
    Libras(u32),
}

pub(crate) fn linha(r: &[u8]) -> Option<Anterior> {
    let (tipo, jogos, golos) = (r[4], r[5], r[6]);
    Some(Anterior {
        ano: u16_at(r, 0)?,
        clube: u32_at(r, 11)?,
        emprestado: tipo & 0x3f == 1,
        numeros: (jogos < 255 && golos < 255).then_some((jogos.into(), golos.into())),
        saida: match i32_at(r, 7)? {
            -2 => Saida::Desconhecida,
            v => u32::try_from(v).map_or(Saida::Nada, Saida::Libras),
        },
    })
}

/// Os pares da tabela que começa em `o`, se os IDU subirem sempre.
fn tabela(db: &[u8], o: usize, maximo: usize) -> Option<Vec<(u32, u32)>> {
    let n = u32_at(db, o)? as usize;
    if n == 0 || n > maximo {
        return None;
    }
    let par = |i: usize| Some((u32_at(db, o + 4 + 8 * i)?, u32_at(db, o + 8 + 8 * i)?));
    let sobe = |ate: usize| {
        let mut anterior = 0;
        (0..ate).all(|i| par(i).is_some_and(|p| std::mem::replace(&mut anterior, p.0) < p.0))
    };
    if !sobe(n.min(AMOSTRA)) || !sobe(n) {
        return None;
    }
    (0..n).map(par).collect()
}

/// As épocas de cada jogador, por IDU, da mais antiga para a mais recente. Quem tem duas pessoas na mesma lista não entra.
fn ligar(db: &[u8], indice: &[u8], linhas: &[u8]) -> Option<HashMap<u32, Vec<Anterior>>> {
    let corpo = linhas.strip_prefix(LINHAS)?;
    let l = listas(indice, UNIDADE, VERSAO)?;
    if corpo.is_empty() || corpo.len() != l.referidas * UNIDADE {
        return None;
    }
    let livres: HashSet<u32> = indice[l.livres].chunks_exact(4).map(|c| u32::from_le_bytes(c.try_into().unwrap())).collect();
    let usadas: Vec<u32> = (0..l.listas.len() as u32).filter(|n| !livres.contains(n) && !l.listas[*n as usize].is_empty()).collect();
    // é a primeira tabela que fala de todas as listas com linhas; um conjunto assim não aparece por acaso
    let t = (0..db.len()).find_map(|o| {
        // o IDU mais baixo cabe em três bytes: evita ler quase tudo
        if usadas.len() < 2 || *db.get(o + 7)? != 0 || *db.get(o + 3)? != 0 {
            return None;
        }
        let t = tabela(db, o, 1 << 24)?;
        let faladas: HashSet<u32> = (t.len() >= usadas.len()).then(|| t.iter().map(|p| p.1).collect())?;
        usadas.iter().all(|n| faladas.contains(n)).then_some(t)
    })?;
    let mut donos: BTreeMap<u32, Vec<u32>> = BTreeMap::new();
    for (idu, n) in t {
        donos.entry(n).or_default().push(idu);
    }
    let mut m = HashMap::new();
    for n in usadas {
        let [idu] = donos.get(&n)?[..] else { continue };
        let v = posicoes(indice, &l.listas[n as usize]).map(|o| corpo.get(o..o + UNIDADE).filter(|_| o % UNIDADE == 0)).collect::<Option<Vec<_>>>()?;
        m.insert(idu, v.into_iter().map(linha).collect::<Option<_>>()?);
    }
    Some(m)
}

/// `None` num save que não as tenha, como o do primeiro dia, ou que não tenha a forma conhecida.
pub fn ler(s: &Save, db: &[u8]) -> Option<HashMap<u32, Vec<Anterior>>> {
    ligar(db, &s.interno("pl_hist_ls.dat").ok()?, &s.interno("pl_hist_dt.cmt").ok()?)
}

#[cfg(test)]
mod testes {
    use super::*;

    fn u32s(l: &[u32]) -> Vec<u8> {
        l.iter().flat_map(|v| v.to_le_bytes()).collect()
    }

    fn registo(ano: u16, tipo: u8, jogos: u8, golos: u8, clube: u32, libras: i32) -> Vec<u8> {
        let mut r = vec![0; UNIDADE];
        r[..2].copy_from_slice(&ano.to_le_bytes());
        r[4..7].copy_from_slice(&[tipo, jogos, golos]);
        r[7..11].copy_from_slice(&libras.to_le_bytes());
        r[11..15].copy_from_slice(&clube.to_le_bytes());
        r
    }

    /// Cinco listas: a 0 com três linhas, a 1 vazia, a 2 com uma, a 3 livre mas com uma, a 4 com uma.
    fn ficheiros() -> (Vec<u8>, Vec<u8>) {
        let mut i = b"\x03\x01tad.\x04\x00".to_vec();
        i.extend(u32s(&[0, 5, 3, 0, 40, 40, 0, 1, 120, 1, 160, 1, 200, 1, 3, 40]));
        i.extend([3, 0]);
        let mut d = LINHAS.to_vec();
        for r in [registo(2019, 2, 0, 0, 70, -2), registo(2020, 0x41, 12, 3, 71, -1), registo(2021, 0, 255, 255, 70, 5000), registo(2022, 0, 30, 9, 70, -1), registo(2015, 0, 8, 8, 72, -1), registo(2022, 0, 5, 1, 73, -1)] {
            d.extend(r);
        }
        (i, d)
    }

    fn base(pares: &[(u32, u32)]) -> Vec<u8> {
        let mut b = vec![9; 33]; // a tabela não está alinhada
        b.extend(u32s(&[pares.len() as u32]));
        b.extend(pares.iter().flat_map(|p| u32s(&[p.0, p.1])));
        b.extend([255; 12]);
        b
    }

    #[test]
    fn liga_as_epocas_ao_jogador() {
        let (i, d) = ficheiros();
        let m = ligar(&base(&[(500, 1), (600, 3), (700, 2), (800, 0), (900, 4), (950, 4)]), &i, &d).unwrap();
        let a = |ano, clube, emprestado, numeros, saida| Anterior { ano, clube, emprestado, numeros, saida };
        assert_eq!(m[&800], [
            a(2019, 70, false, Some((0, 0)), Saida::Desconhecida),
            a(2020, 71, true, Some((12, 3)), Saida::Nada),
            a(2021, 70, false, None, Saida::Libras(5000)), // 255 é não saber
        ]);
        assert_eq!(m[&700], [a(2022, 70, false, Some((30, 9)), Saida::Nada)]);
        // lista vazia, livre, ou de duas pessoas
        assert!([500, 600, 900, 950].iter().all(|i| !m.contains_key(i)));
    }

    #[test]
    fn recusa_o_que_nao_bate_certo() {
        let (i, d) = ficheiros();
        assert!(ligar(&base(&[(500, 1), (700, 2), (800, 0)]), &i, &d).is_none()); // falta uma lista
        assert!(ligar(&base(&[(700, 2), (500, 0), (900, 4)]), &i, &d).is_none()); // fora de ordem
        assert!(ligar(&base(&[(700, 2), (800, 0), (900, 4)]), &i, &d[..d.len() - 1]).is_none());
        assert!(ligar(&[], &i, &d).is_none());
    }
}
