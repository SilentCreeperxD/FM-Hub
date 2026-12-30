//! Estatísticas da época e historial de carreira.
//!
//! A estrutura foi decifrada pelo projecto fmsave (MIT, ver `LICENCA-fmsave.txt`) para o FM26 e confirmada
//! aqui no FM24. A época está em `rgman/player_stats.dat` e o índice em `rgman/player_stats_hist_ls.dat`:
//!
//! ```text
//! ficheiro   03 01 "tad." 0f 00 · registos · 00 · resto
//! registo    01 · u32 pessoa · 16 bytes · 8 linhas · 20 bytes · u32 n · n × equipa · u32 n · n × 8 bytes · u8 n · n × 3 bytes
//! equipa     1 byte · u32 equipa · 6 linhas
//! linha      00, se não há, ou 139 bytes que começam por 01; por ordem: particulares, liga, taça, continental, selecção, totais
//!
//! índice     03 01 "tad." 04 00 · u32 n · n × u32 · u32 n · n × lista · u32 n · n × u32 · u32 152 · 06 00
//! lista      u32 n · n × u32: cada posição é o valor mais o valor anterior tal como está
//! ```
//!
//! O índice aponta para `player_stats_hist_dt.cmt`, com 152 bytes por época, equipa e tipo de prova.

use crate::leitura::Save;
use fm_save_parser::bytes::{i32_at, u16_at, u32_at};
use std::collections::{BTreeMap, BTreeSet, HashMap};
use std::ops::Range;

const EPOCA: &[u8] = b"\x03\x01tad.\x0f\x00";
const INDICE: &[u8] = b"\x03\x01tad.\x04\x00";
/// O FM20 tem um byte a mais no cabeçalho dos índices e das linhas.
const INDICE_FM20: &[u8] = b"\x02\x01tad.\x03\x00\x00";

/// O que muda de uma versão do jogo para outra: o FM27 acrescentou 16 bytes ao fim de cada linha.
struct Formato {
    /// Bytes de uma linha da época.
    linha: usize,
    /// Bytes de uma linha do historial, e a versão que o índice e o ficheiro trazem.
    unidade: usize,
    versao: u8,
    /// O FM20: um byte a mais no cabeçalho.
    antigo: bool,
}

const FM20: Formato = Formato { linha: 0, unidade: 96, versao: 2, antigo: true };

fn formato(fm27: bool) -> Formato {
    if fm27 {
        Formato { linha: 155, unidade: 168, versao: 7, antigo: false }
    } else {
        Formato { linha: 139, unidade: 152, versao: 6, antigo: false }
    }
}

/// Tipos de prova, pela ordem do save.
pub const PARTICULARES: usize = 0;
pub const LIGA: usize = 1;
pub const TACA: usize = 2;
pub const CONTINENTAL: usize = 3;
pub const SELECCAO: usize = 4;
const TIPOS: usize = 5;

#[derive(Debug, Clone, Copy, Default, PartialEq)]
pub struct Linha {
    /// Soma das classificações, vezes dez.
    pub classificacoes: u32,
    pub minutos: u32,
    pub titular: u32,
    pub suplente: u32,
    /// Jogos com classificação.
    pub avaliados: u32,
    pub golos: u32,
    pub assistencias: u32,
    pub sofridos: u32,
    pub penaltis: u32,
    pub homem_do_jogo: u32,
    pub vermelhos: u32,
    pub amarelos: u32,
    pub sem_sofrer: u32,
    pub passes: u32,
    pub passes_certos: u32,
    pub desarmes: u32,
    pub desarmes_ganhos: u32,
    pub fintas: u32,
    pub remates: u32,
    pub remates_a_baliza: u32,
}

impl Linha {
    /// `r` tem os 139 bytes de uma linha da época.
    fn da_epoca(r: &[u8]) -> Option<Linha> {
        let c = |o: usize| r.get(o).map(|v| *v as u32);
        let u = |o| u16_at(r, o).map(u32::from);
        Some(Linha {
            classificacoes: u(2)?,
            minutos: u(4)?,
            titular: c(6)?,
            suplente: c(7)?,
            avaliados: c(8)?,
            golos: c(9)?,
            assistencias: c(10)?,
            sofridos: c(11)?,
            penaltis: c(12)?,
            homem_do_jogo: c(14)?,
            vermelhos: c(15)?,
            amarelos: c(16)?,
            sem_sofrer: c(17)?,
            passes: u(27)?,
            passes_certos: u(29)?,
            desarmes: u(31)?,
            desarmes_ganhos: u(33)?,
            fintas: u(39)?,
            remates: u(45)?,
            remates_a_baliza: u(47)?,
        })
    }

    pub fn mais(self, o: Linha) -> Linha {
        Linha {
            classificacoes: self.classificacoes + o.classificacoes,
            minutos: self.minutos + o.minutos,
            titular: self.titular + o.titular,
            suplente: self.suplente + o.suplente,
            avaliados: self.avaliados + o.avaliados,
            golos: self.golos + o.golos,
            assistencias: self.assistencias + o.assistencias,
            sofridos: self.sofridos + o.sofridos,
            penaltis: self.penaltis + o.penaltis,
            homem_do_jogo: self.homem_do_jogo + o.homem_do_jogo,
            vermelhos: self.vermelhos + o.vermelhos,
            amarelos: self.amarelos + o.amarelos,
            sem_sofrer: self.sem_sofrer + o.sem_sofrer,
            passes: self.passes + o.passes,
            passes_certos: self.passes_certos + o.passes_certos,
            desarmes: self.desarmes + o.desarmes,
            desarmes_ganhos: self.desarmes_ganhos + o.desarmes_ganhos,
            fintas: self.fintas + o.fintas,
            remates: self.remates + o.remates,
            remates_a_baliza: self.remates_a_baliza + o.remates_a_baliza,
        }
    }

    pub fn jogos(&self) -> u32 {
        self.titular + self.suplente
    }

    /// Classificação média com duas casas, como no jogo: 6,625 dá 6,62.
    pub fn nota(&self) -> Option<String> {
        (self.avaliados > 0).then(|| format!("{:.2}", self.classificacoes as f64 / (10 * self.avaliados) as f64))
    }
}

/// Uma linha por tipo de prova.
pub type PorProva = [Option<Linha>; TIPOS];

#[derive(Debug, Clone, Default)]
pub struct Epoca {
    /// Pela equipa onde joga agora.
    pub propria: PorProva,
    /// Por outras equipas na mesma época.
    pub outras: Vec<(u32, PorProva)>,
    /// No FM20 não sei ler o homem do jogo, os vermelhos, os penáltis nem os golos sofridos.
    pub parcial: bool,
}

impl Epoca {
    /// A linha de um tipo de prova, somando todas as equipas.
    pub fn de(&self, tipo: usize) -> Option<Linha> {
        std::iter::once(&self.propria).chain(self.outras.iter().map(|x| &x.1)).filter_map(|l| l[tipo]).reduce(Linha::mais)
    }

    /// Jogos oficiais pelos clubes: liga, taças e provas continentais.
    pub fn oficiais(&self) -> Linha {
        [LIGA, TACA, CONTINENTAL].into_iter().filter_map(|t| self.de(t)).fold(Linha::default(), Linha::mais)
    }
}

/// Uma linha do historial, da mais antiga para a mais recente.
#[derive(Debug, Clone, Copy)]
pub struct Passada {
    pub equipa: Option<u32>,
    /// Ano em que a época começa.
    pub ano: u16,
    pub tipo: usize,
    /// Por quanto saiu desta equipa, em libras. `None` se não saiu.
    pub saida: Option<u32>,
    pub emprestado: bool,
    pub linha: Linha,
}

/// Cabeçalho do ficheiro das linhas do historial: `03 01 "tmc."` e a versão.
const CABECALHO: usize = 8;

fn cabecalho(versao: u8) -> [u8; CABECALHO] {
    [3, 1, b't', b'm', b'c', b'.', versao, 0]
}

/// Lê todos os registos da época e guarda os de quem interessa. `None` se algum não tiver a forma esperada.
fn epocas(b: &[u8], quem: &BTreeSet<u32>, f: &Formato) -> Option<HashMap<u32, Epoca>> {
    let mut o = b.strip_prefix(EPOCA).map(|_| EPOCA.len())?;
    let mut m = HashMap::new();
    let linhas = |o: &mut usize, quantas: usize, ler: bool| -> Option<PorProva> {
        let mut l = PorProva::default();
        for i in 0..quantas {
            match *b.get(*o)? {
                0 => *o += 1,
                1 => {
                    let r = b.get(*o..*o + f.linha)?;
                    if ler && i < TIPOS {
                        l[i] = Some(Linha::da_epoca(r)?);
                    }
                    *o += f.linha;
                }
                _ => return None,
            }
        }
        Some(l)
    };
    let contar = |o: &mut usize, maximo: u32| {
        let n = u32_at(b, *o).filter(|n| *n <= maximo)?;
        *o += 4;
        Some(n as usize)
    };
    loop {
        match *b.get(o)? {
            0 => return (!m.is_empty()).then_some(m),
            1 => {}
            _ => return None,
        }
        let pessoa = u32_at(b, o + 1)?;
        let ler = quem.contains(&pessoa);
        o += 21;
        let mut e = Epoca { propria: linhas(&mut o, 8, ler)?, outras: vec![], parcial: false };
        o += 20;
        for _ in 0..contar(&mut o, 16)? {
            let equipa = u32_at(b, o + 1)?;
            o += 5;
            e.outras.push((equipa, linhas(&mut o, 6, ler)?));
        }
        o += contar(&mut o, 256)? * 8;
        o += 1 + *b.get(o)? as usize * 3;
        if ler && m.insert(pessoa, e).is_some() {
            return None;
        }
    }
}

/// O índice e as linhas do historial.
pub struct Historial {
    unidade: usize,
    /// Onde começam as linhas.
    inicio: usize,
    indice: Vec<u8>,
    /// Onde estão, no índice, os valores de cada lista.
    listas: Vec<Range<usize>>,
    linhas: Vec<u8>,
}

/// Uma lista do índice: quantos valores e, a seguir, os valores.
fn valores(b: &[u8], o: &mut usize) -> Option<Range<usize>> {
    let n = u32_at(b, *o)? as usize;
    let r = *o + 4..n.checked_mul(4)?.checked_add(*o + 4)?;
    *o = r.end;
    (r.end <= b.len()).then_some(r)
}

/// O que um índice traz.
pub(crate) struct Listas {
    pub listas: Vec<Range<usize>>,
    /// Onde estão os números das listas que já não são de ninguém.
    pub livres: Range<usize>,
    /// A quantas linhas se referem ao todo.
    pub referidas: usize,
}

pub(crate) fn listas(b: &[u8], unidade: usize, versao: u16) -> Option<Listas> {
    let mut o = [INDICE, INDICE_FM20].iter().find(|c| b.starts_with(c))?.len();
    let soltas = valores(b, &mut o)?;
    let quantas = u32_at(b, o)?;
    o += 4;
    let v: Vec<_> = (0..quantas).map(|_| valores(b, &mut o)).collect::<Option<_>>()?;
    let livres = valores(b, &mut o)?;
    let referidas = (soltas.len() + v.iter().map(Range::len).sum::<usize>()) / 4;
    (u32_at(b, o)? as usize == unidade && u16_at(b, o + 4)? == versao).then_some(Listas { listas: v, livres, referidas })
}

/// Em que byte começa a linha de cada valor de uma lista: cada valor guarda-se menos o anterior. No FM20 guarda-se o
/// próprio byte.
pub(crate) fn posicoes<'a>(indice: &'a [u8], lista: &Range<usize>) -> impl Iterator<Item = usize> + 'a {
    let (mut anterior, soma) = (0u32, !indice.starts_with(INDICE_FM20));
    indice[lista.clone()].chunks_exact(4).map(move |c| {
        let v = u32::from_le_bytes(c.try_into().unwrap());
        let antes = std::mem::replace(&mut anterior, v);
        v.wrapping_add(if soma { antes } else { 0 }) as usize
    })
}

/// As linhas de cada lista, noutro par de ficheiros da mesma família. `None` se não baterem certo um com o outro.
pub fn apontadas<'a>(indice: &[u8], linhas: &'a [u8], unidade: usize) -> Option<Vec<Vec<&'a [u8]>>> {
    let corpo = linhas.strip_prefix(b"\x03\x01tmc.\x01\x00").or_else(|| linhas.strip_prefix(b"\x02\x01tmc.\x01\x00\x00"))?;
    let Listas { listas, referidas, .. } = listas(indice, unidade, 1)?;
    if corpo.len() != referidas * unidade {
        return None;
    }
    listas.iter().map(|l| posicoes(indice, l).map(|o| corpo.get(o..o + unidade).filter(|_| o % unidade == 0)).collect()).collect()
}

impl Historial {
    /// `None` se o índice não falar de todas as linhas, uma vez cada.
    fn novo(indice: Vec<u8>, linhas: Vec<u8>, f: &Formato) -> Option<Historial> {
        let Listas { listas, referidas, .. } = listas(&indice, f.unidade, f.versao.into())?;
        let inicio = if f.antigo { CABECALHO + 1 } else { CABECALHO };
        let comeco = cabecalho(f.versao);
        let certo = if f.antigo { linhas.first() == Some(&2) && linhas.get(1..inicio - 1) == Some(&comeco[1..]) && linhas.get(inicio - 1) == Some(&0) } else { linhas.starts_with(&comeco) };
        let corpo = linhas.len().checked_sub(inicio)?;
        (certo && corpo == referidas * f.unidade).then_some(Historial { unidade: f.unidade, inicio, indice, listas, linhas })
    }

    /// O ano em que a carreira começou: o mais antigo do save, sem contar uma ou outra linha perdida.
    pub fn primeiro_ano(&self) -> Option<u16> {
        let linhas = self.linhas[self.inicio..].chunks_exact(self.unidade);
        let todas = linhas.len();
        let mut anos: BTreeMap<u16, usize> = BTreeMap::new();
        for a in linhas.filter_map(|r| u16_at(r, 11)) {
            *anos.entry(a).or_default() += 1;
        }
        anos.into_iter().find(|a| a.1 * 10_000 >= todas).map(|a| a.0)
    }

    /// As linhas da lista `n`. `None` se alguma apontar para fora.
    pub fn lista(&self, n: u32) -> Option<Vec<Passada>> {
        posicoes(&self.indice, self.listas.get(n as usize)?)
            .map(|o| {
                let r = self.linhas.get(self.inicio..)?.get(o..o + self.unidade).filter(|r| o % self.unidade == 0 && r[0] == 0)?;
                // os mesmos campos da época, com os primeiros por outra ordem
                let mut l = vec![0; self.unidade - 13];
                l[0] = 1;
                l[2..6].copy_from_slice(&r[13..17]);
                l[6..11].copy_from_slice(&r[24..29]);
                l[11..14].copy_from_slice(&r[17..20]);
                l[14] = r[29];
                l[15..19].copy_from_slice(&r[20..24]);
                l[19..].copy_from_slice(&r[32..]);
                Some(Passada {
                    equipa: u32_at(r, 1).filter(|e| *e != u32::MAX),
                    ano: u16_at(r, 11)?,
                    tipo: Some(r[31] as usize).filter(|t| *t < TIPOS)?,
                    saida: i32_at(r, 7).and_then(|v| u32::try_from(v).ok()),
                    emprestado: r[30] == 1,
                    linha: Linha::da_epoca(&l)?,
                })
            })
            .collect()
    }
}

/// Número da lista do historial, 21 bytes antes do bloco dos nomes de uma pessoa.
pub fn lista_da_pessoa(d: &[u8], nomes: usize) -> Option<u32> {
    u32_at(d, nomes.checked_sub(21)?).filter(|n| *n != u32::MAX)
}

/// O historial de todos. `None` se não tiver a forma conhecida.
pub fn historial(s: &Save, fm27: bool, fm20: bool) -> Option<Historial> {
    Historial::novo(s.interno("player_stats_hist_ls.dat").ok()?, s.interno("player_stats_hist_dt.cmt").ok()?, &if fm20 { FM20 } else { formato(fm27) })
}

/// A época em curso de quem interessa. `None` se não tiver a forma conhecida.
pub fn epoca(s: &Save, quem: &BTreeSet<u32>, fm27: bool) -> Option<HashMap<u32, Epoca>> {
    epocas(&s.interno("player_stats.dat").ok()?, quem, &formato(fm27))
}

#[cfg(test)]
mod testes_fm20 {
    use super::*;

    fn v(n: u32) -> [u8; 4] {
        n.to_le_bytes()
    }

    #[test]
    fn o_indice_do_fm20_guarda_o_proprio_byte() {
        let valores = [v(48), v(72), v(96)].concat();
        let de = |cabecalho: &[u8]| {
            let indice = [cabecalho, &valores].concat();
            posicoes(&indice, &(cabecalho.len()..indice.len())).collect::<Vec<_>>()
        };
        assert_eq!(de(INDICE_FM20), [48, 72, 96]);
        assert_eq!(de(INDICE), [48, 120, 168]);
    }

    #[test]
    fn o_historial_do_fm20_tem_linhas_mais_curtas() {
        // uma lista com uma linha, que começa no byte 0
        let indice = [INDICE_FM20, &v(0), &v(1), &v(1), &v(0), &v(0), &v(96), &[2, 0]].concat();
        let mut r = vec![0; 96];
        r[1..5].copy_from_slice(&v(7));
        r[7..11].fill(255);
        r[11..13].copy_from_slice(&2021u16.to_le_bytes());
        r[31] = LIGA as u8;
        let linhas = [&b"\x02\x01tmc.\x02\x00\x00"[..], &r].concat();
        let h = Historial::novo(indice, linhas, &FM20).unwrap();
        let l = h.lista(0).unwrap();
        assert_eq!((l[0].equipa, l[0].ano, h.primeiro_ano()), (Some(7), 2021, Some(2021)));
    }
}
