//! Classificações e troféus do clube.
//!
//! ```text
//! comp_history_dt.cmt       03 01 "tmc." 03 00 · n × 55 bytes, um pódio por prova e época:
//!                           u32 prova · u16 ano em que acaba · u16 ano em que começa (0 antes da carreira) · 3 × u32 equipa (1.º, 2.º, 3.º)
//! tc_league_history_*       índice e linhas de 24 bytes: u16 ano em que acaba · u16 prova · u8 lugar, a contar do 0 · u8 equipas ·
//!                           u16 grupo · i32 · u8 jogos marcados · u8 jogos · u8 V · u8 E · u16 D · u16 GM · u16 GS · u16 pontos
//! tc_cup_history_*          índice e linhas de 18 bytes: u32 fase · u16 ano em que começa · u16 ano em que acaba ·
//!                           u8 resultado (3 ganha, 2 perdida, 0 grupo) · 5 bytes · u32 adversário
//! tc_record_man.dat         por equipa: 8 ou mais vezes o número dela em 260 bytes · u32 (não sei o que é) · u32 lista das ligas · u32 lista das taças
//! ```
//!
//! O save não tem os nomes das provas, e a ligação entre a equipa e as listas não está provada em todos os
//! casos. Por isso há duas provas: uma competição só se nomeia se os vencedores reais de antes da carreira
//! forem os dela, e as listas só valem se baterem certo com os pódios da equipa, os da carreira ou, à falta
//! deles, os reais de antes. Sem isso não sai nada.

use crate::estatisticas::apontadas;
use crate::leitura::Save;
use fm_save_parser::bytes::{u16_at, u32_at};
use serde::Serialize;
use std::collections::{BTreeMap, BTreeSet, HashMap, HashSet};

const PODIOS: &[u8] = b"\x03\x01tmc.\x03\x00";
const PODIO: usize = 55;
/// No FM20 o cabeçalho tem um byte a mais e cada pódio um byte a menos.
const PODIOS_FM20: &[u8] = b"\x02\x01tmc.\x02\x00\x00";
const PODIO_FM20: usize = 54;
const LIGA: usize = 24;
const TACA: usize = 18;
const NENHUMA: u32 = u32::MAX;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Tipo {
    /// O primeiro da tabela é o campeão.
    Liga,
    /// Tem grupos: o campeão só se sabe pelo pódio.
    LigaPorGrupos,
    Taca,
    /// Só o pódio conta: as linhas das séries têm outro número.
    PorPodio,
}

/// Quem ganhou a prova, na realidade, nas épocas que acabaram de 2019 a 2022, e quem perdeu a final ou ficou em
/// segundo em 2022: o número do clube na base do FM, e 0 se não houve. O segundo distingue as provas com os mesmos
/// vencedores, como a liga e a supertaça.
struct Prova {
    nome: &'static str,
    tipo: Tipo,
    vencedores: [u32; 4],
    segundo: u32,
}

const fn prova(nome: &'static str, tipo: Tipo, vencedores: [u32; 4], segundo: u32) -> Prova {
    Prova { nome, tipo, vencedores, segundo }
}

const PROVAS: [Prova; 22] = [
    prova("Primeira Liga Portuguesa", Tipo::Liga, [1486, 1477, 1488, 1477], 1488),
    prova("Segunda Liga Portuguesa", Tipo::Liga, [2385, 0, 2389, 2378], 2442),
    prova("Liga 3", Tipo::LigaPorGrupos, [0, 0, 0, 2421], 2415),
    prova("Taça de Portugal", Tipo::Taca, [1488, 1477, 1487, 1477], 2423),
    prova("Taça da Liga", Tipo::Taca, [1488, 1487, 1488, 1488], 1486),
    prova("Supertaça", Tipo::Taca, [1486, 1477, 1488, 1477], 2423),
    prova("Premier League", Tipo::Liga, [678, 675, 678, 678], 675),
    prova("Championship", Tipo::Liga, [690, 670, 690, 653], 599),
    prova("League One", Tipo::Liga, [676, 638, 664, 736], 703),
    prova("League Two", Tipo::Liga, [674, 724, 630, 109192], 650),
    prova("National League", Tipo::Liga, [673, 606, 722, 719], 740),
    // a de 2021 não se acabou
    prova("National League North", Tipo::Liga, [719, 90018556, 0, 654], 5100086),
    prova("National League South", Tipo::Liga, [726, 5100216, 0, 8325048], 29106538),
    prova("FA Cup", Tipo::Taca, [678, 601, 672, 675], 629),
    prova("League Cup", Tipo::Taca, [678, 678, 678, 675], 629),
    prova("Community Shield", Tipo::Taca, [678, 601, 672, 675], 678),
    prova("EFL Trophy", Tipo::Taca, [698, 5103841, 721, 703], 722),
    prova("FA Trophy", Tipo::Taca, [8601357, 5100045, 29233953, 5100151], 740),
    prova("Liga dos Campeões", Tipo::Taca, [675, 913, 629, 1733], 675),
    prova("Liga Europa", Tipo::Taca, [629, 1753, 1776, 911], 1569),
    prova("Liga Conferência", Tipo::Taca, [0, 0, 0, 1099], 1012),
    prova("Supertaça Europeia", Tipo::Taca, [675, 913, 629, 1733], 911),
];

/// Uma classificação na liga.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Classificacao {
    pub prova: &'static str,
    /// Ano em que a época começa.
    pub ano: u16,
    pub lugar: u8,
    pub equipas: u8,
    pub jogos: u8,
    pub vitorias: u8,
    pub empates: u8,
    pub derrotas: u16,
    pub marcados: u16,
    pub sofridos: u16,
    pub pontos: u16,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Trofeu {
    pub prova: &'static str,
    /// Ano em que a época começa. Uma supertaça é da época que abre.
    pub ano: u16,
    /// A equipa a quem se ganhou ou perdeu a final, quando é uma taça.
    #[serde(skip)]
    pub adversario: Option<u32>,
}

/// Da época mais antiga para a mais recente, só desde o início da carreira.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize)]
pub struct Palmares {
    pub classificacoes: Vec<Classificacao>,
    pub trofeus: Vec<Trofeu>,
    pub finais_perdidas: Vec<Trofeu>,
    /// Anos em que começam as épocas numa liga que não sei nomear: podem faltar troféus.
    pub sem_nome: BTreeSet<u16>,
    /// As classificações em ligas que não reconheço pelos resultados, com o número delas: o nome vem da base do jogo.
    #[serde(skip)]
    pub por_nomear: Vec<(u32, Classificacao)>,
    /// As taças que reconheci mas de que não sei qual é a final.
    pub tacas_por_ler: Vec<&'static str>,
}

struct Podio {
    /// 0 antes da carreira.
    inicio: u16,
    equipas: [u32; 3],
}

/// Por prova e pelo ano em que a época acaba.
type Podios = HashMap<u32, BTreeMap<u16, Podio>>;

fn podios(b: &[u8]) -> Option<Podios> {
    let (corpo, tamanho) = match b.strip_prefix(PODIOS_FM20) {
        Some(c) => (c, PODIO_FM20),
        None => (b.strip_prefix(PODIOS)?, PODIO),
    };
    if corpo.len() % tamanho != 0 {
        return None;
    }
    let mut m = Podios::new();
    for r in corpo.chunks_exact(tamanho) {
        let p = Podio { inicio: u16_at(r, 6)?, equipas: [u32_at(r, 8)?, u32_at(r, 12)?, u32_at(r, 16)?] };
        m.entry(u32_at(r, 0)?).or_default().insert(u16_at(r, 4)?, p);
    }
    Some(m)
}

/// No FM20 os resultados reais param em 2019 e não chegam para reconhecer as provas; vão pelo número delas, que é
/// o da base de dados do jogo.
static PROVAS_FM20: [(u32, Prova); 19] = [
    (45, prova("Primeira Liga Portuguesa", Tipo::Liga, [0; 4], 0)),
    (46, prova("Segunda Liga Portuguesa", Tipo::Liga, [0; 4], 0)),
    (4085, prova("Campeonato de Portugal", Tipo::PorPodio, [0; 4], 0)),
    (664, prova("Taça de Portugal", Tipo::Taca, [0; 4], 0)),
    (4072, prova("Taça da Liga", Tipo::Taca, [0; 4], 0)),
    (158, prova("Supertaça", Tipo::Taca, [0; 4], 0)),
    (643, prova("Liga dos Campeões", Tipo::Taca, [0; 4], 0)),
    (645, prova("Liga Europa", Tipo::Taca, [0; 4], 0)),
    (646, prova("Supertaça Europeia", Tipo::Taca, [0; 4], 0)),
    (7, prova("Premier League", Tipo::Liga, [0; 4], 0)),
    (8, prova("Championship", Tipo::Liga, [0; 4], 0)),
    (9, prova("League One", Tipo::Liga, [0; 4], 0)),
    (10, prova("League Two", Tipo::Liga, [0; 4], 0)),
    (150, prova("National League", Tipo::Liga, [0; 4], 0)),
    (668, prova("FA Cup", Tipo::Taca, [0; 4], 0)),
    (669, prova("League Cup", Tipo::Taca, [0; 4], 0)),
    (670, prova("Community Shield", Tipo::Taca, [0; 4], 0)),
    (671, prova("EFL Trophy", Tipo::Taca, [0; 4], 0)),
    (151, prova("FA Trophy", Tipo::Taca, [0; 4], 0)),
];

fn provas_do_save(b: &[u8], podios: &Podios, clube: &dyn Fn(u32) -> Option<u32>) -> BTreeMap<u32, &'static Prova> {
    if !b.starts_with(PODIOS_FM20) {
        return reconhecer(podios, clube);
    }
    PROVAS_FM20.iter().filter(|(id, _)| podios.contains_key(id)).map(|(id, p)| (*id, p)).collect()
}

/// As provas que se reconhecem pelos resultados reais. Se duas servirem para o mesmo nome, nenhuma serve.
fn reconhecer(podios: &Podios, clube: &dyn Fn(u32) -> Option<u32>) -> BTreeMap<u32, &'static Prova> {
    let numero = |p: &BTreeMap<u16, Podio>, ano: u16, lugar: usize| p.get(&ano).filter(|p| p.inicio == 0).and_then(|p| clube(p.equipas[lugar])).unwrap_or(0);
    PROVAS
        .iter()
        .filter_map(|prova| {
            let mut l = podios.iter().filter(|(_, p)| [2019, 2020, 2021, 2022].map(|a| numero(p, a, 0)) == prova.vencedores && numero(p, 2022, 1) == prova.segundo);
            let (id, _) = l.next()?;
            l.next().is_none().then_some((*id, prova))
        })
        .collect()
}

/// Um campeão que o save guarda, de antes da carreira ou dela.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Titulo {
    /// O número da prova na base do jogo.
    pub prova: u32,
    /// O ano em que a época começa; o próprio ano, nas provas de ano civil.
    pub ano: u16,
    pub ano_civil: bool,
    /// De antes da carreira.
    pub antigo: bool,
}

/// Os títulos de uma equipa em qualquer país, e os números de todas as provas do save.
pub fn titulos(s: &Save, equipa: u32) -> Option<(Vec<Titulo>, HashSet<u32>)> {
    let podios = podios(&s.interno("comp_history_dt.cmt").ok()?)?;
    Some((titulos_de(&podios, equipa), podios.keys().copied().collect()))
}

fn titulos_de(podios: &Podios, equipa: u32) -> Vec<Titulo> {
    let mut v = vec![];
    for (&prova, epocas) in podios {
        // os pódios de antes não dizem quando a época começou: valem os da carreira, e à falta deles é de um ano ao outro
        let ano_civil = epocas.iter().any(|(fim, p)| p.inicio == *fim);
        for (&fim, p) in epocas.iter().filter(|x| x.1.equipas[0] == equipa) {
            let ano = if ano_civil { fim } else { fim.saturating_sub(1) };
            v.push(Titulo { prova, ano, ano_civil, antigo: p.inicio == 0 });
        }
    }
    v.sort_by_key(|t| (t.prova, t.ano));
    v
}

/// O nome das provas que se reconhecem, pelo número delas.
pub fn nomes(s: &Save, clube: &dyn Fn(u32) -> Option<u32>) -> BTreeMap<u32, &'static str> {
    let b = s.interno("comp_history_dt.cmt").unwrap_or_default();
    let podios = podios(&b).unwrap_or_default();
    let provas = provas_do_save(&b, &podios, clube);
    provas.into_iter().map(|(id, p)| (id, p.nome)).collect()
}

/// Uma linha da lista das taças.
struct Jogo {
    fase: u32,
    inicio: u16,
    fim: u16,
    ganho: bool,
    adversario: u32,
}

/// Uma linha sem adversário é de uma fase de grupos. Um resultado desconhecido também não conta.
fn jogo(r: &[u8]) -> Option<Jogo> {
    let j = Jogo { fase: u32_at(r, 0)?, inicio: u16_at(r, 4)?, fim: u16_at(r, 6)?, ganho: r[8] == 3, adversario: u32_at(r, 14)? };
    (matches!(r[8], 2 | 3) && j.adversario != NENHUMA).then_some(j)
}

/// Que fase é a final de cada taça: aquela em que o vencido é sempre o segundo do pódio, em pelo menos duas épocas.
fn finais(tacas: &[Vec<&[u8]>], podios: &Podios, provas: &BTreeMap<u32, &'static Prova>) -> BTreeMap<u32, u32> {
    let mut vencidos: BTreeMap<u32, BTreeSet<(u16, u32)>> = BTreeMap::new();
    for j in tacas.iter().flatten().filter_map(|r| jogo(r)).filter(|j| j.ganho) {
        vencidos.entry(j.fase).or_default().insert((j.fim, j.adversario));
    }
    let serve = |prova: u32, v: &BTreeSet<(u16, u32)>| {
        let p = &podios[&prova];
        let iguais = v.iter().filter(|(ano, quem)| p.get(ano).is_some_and(|p| p.equipas[1] == *quem)).count();
        let anos: BTreeSet<u16> = v.iter().map(|x| x.0).collect();
        iguais >= 2 && anos.len() == v.len() && v.iter().all(|(ano, quem)| p.get(ano).is_none_or(|p| p.equipas[1] == *quem))
    };
    let mut m = BTreeMap::new();
    for prova in provas.iter().filter(|p| p.1.tipo == Tipo::Taca).map(|p| *p.0) {
        let fases: Vec<u32> = vencidos.iter().filter(|(_, v)| serve(prova, v)).map(|x| *x.0).collect();
        if let [fase] = fases[..] {
            m.insert(fase, prova);
        }
    }
    m
}

/// As listas (ligas, taças) que podem ser de uma equipa.
fn candidatas(b: &[u8], equipa: u32, ligas: usize, tacas: usize) -> BTreeSet<(u32, u32)> {
    const PERTO: usize = 260;
    const VEZES: usize = 8;
    let numero = equipa.to_le_bytes();
    let onde: Vec<usize> = b.windows(4).enumerate().filter(|x| x.1 == numero).map(|x| x.0).collect();
    let mut v = BTreeSet::new();
    let cabe = |n: u32, quantas: usize| n == NENHUMA || (n as usize) < quantas;
    for g in onde.windows(VEZES) {
        for o in g[VEZES - 1] + 4..=g[0] + PERTO {
            let (Some(0), Some(liga), Some(taca)) = (u16_at(b, o + 2), u32_at(b, o + 4), u32_at(b, o + 8)) else { continue };
            if liga != NENHUMA && cabe(liga, ligas) && cabe(taca, tacas) {
                v.insert((liga, taca));
            }
        }
    }
    v
}

/// O que se leu do save, antes de saber de quem é cada lista.
struct Tabelas<'a> {
    /// No FM27 as taças saem só dos pódios e a lista das ligas acha-se pelos resultados reais.
    fm27: bool,
    podios: Podios,
    provas: BTreeMap<u32, &'static Prova>,
    finais: BTreeMap<u32, u32>,
    ligas: Vec<Vec<&'a [u8]>>,
    tacas: Vec<Vec<&'a [u8]>>,
}

impl Tabelas<'_> {
    /// Os lugares reais, de antes da carreira, dizem de quem é a lista. A história do jogo tem enganos: basta que
    /// acerte em duas épocas e mais vezes do que falha. A lista de outra equipa falha sempre.
    fn do_passado(&self, equipa: u32, liga: &[&[u8]]) -> bool {
        let (mut certos, mut errados) = (0, 0);
        for r in liga {
            let (Some(fim), Some(id)) = (u16_at(r, 0), u16_at(r, 2)) else { continue };
            let Some(p) = self.podios.get(&(id as u32)).and_then(|p| p.get(&fim)).filter(|p| p.inicio == 0 && p.equipas.iter().any(|e| *e != 0 && *e != NENHUMA)) else { continue };
            let no_podio = p.equipas.iter().position(|e| *e == equipa);
            match (r[4] as usize, no_podio) {
                (l, Some(p)) if l == p => certos += 1,
                (l, None) if l > 2 => {}
                _ => errados += 1,
            }
        }
        certos >= 2 && certos > errados
    }

    /// No FM27 o `tc_record_man.dat` não diz de quem é cada lista, mas só uma lista das ligas pode ter os resultados
    /// reais da equipa. A das taças não se sabe achar, e não é precisa: o pódio diz quem ganhou e quem perdeu.
    fn lista_pelo_passado(&self, equipa: u32) -> Option<(u32, u32)> {
        let mut ligas = (0..self.ligas.len()).filter(|&i| self.do_passado(equipa, &self.ligas[i]));
        let liga = ligas.next().filter(|_| ligas.next().is_none())?;
        Some((liga as u32, NENHUMA))
    }

    /// O palmarés de duas listas, se elas disserem o mesmo que os pódios da equipa: tudo o que lá está, e nada ao contrário.
    fn confirmar(&self, equipa: u32, (liga, taca): (u32, u32), desde: u16) -> Option<Palmares> {
        let mut p = Palmares::default();
        let mut provados = 0;
        // (prova, ano em que acaba, lugar) que as listas dizem
        let mut ditos: BTreeSet<(u32, u16, usize)> = BTreeSet::new();
        let linhas = self.ligas.get(liga as usize)?;
        for r in linhas {
            let (fim, id, lugar) = (u16_at(r, 0)?, u16_at(r, 2)? as u32, r[4] as usize);
            if fim > desde && r[13] > 0 && !self.provas.contains_key(&id) {
                p.sem_nome.insert(fim - 1);
            }
            if fim <= desde || r[13] == 0 {
                continue; // as épocas reais, de antes da carreira, não têm os jogos
            }
            let Some(prova) = self.provas.get(&id) else {
                let c = classificacao("", fim - 1, r)?;
                if c.lugar <= c.equipas && c.vitorias as u16 + c.empates as u16 + c.derrotas == c.jogos as u16 {
                    p.por_nomear.push((id, c));
                }
                continue;
            };
            let podio = self.podios[&id].get(&fim);
            if prova.tipo == Tipo::LigaPorGrupos {
                // o primeiro de um grupo não é o campeão
                if lugar > 0 || podio.is_none_or(|x| x.equipas[0] != equipa) {
                    continue;
                }
            } else if podio.is_some_and(|x| (0..3).any(|i| (x.equipas[i] == equipa) != (lugar == i))) {
                return None;
            }
            if lugar < 3 {
                ditos.insert((id, fim, lugar));
            }
            let c = classificacao(prova.nome, fim - 1, r)?;
            if c.lugar > c.equipas || c.vitorias as u16 + c.empates as u16 + c.derrotas != c.jogos as u16 {
                return None;
            }
            if lugar == 0 {
                p.trofeus.push(Trofeu { prova: prova.nome, ano: c.ano, adversario: None });
            }
            p.classificacoes.push(c);
        }
        let jogos = self.tacas.get(taca as usize).into_iter().flatten().filter_map(|r| jogo(r));
        for j in jogos.filter(|j| j.inicio >= desde) {
            let Some(id) = self.finais.get(&j.fase) else { continue };
            if self.podios[id].get(&j.fim).is_some_and(|x| x.equipas[..2] != if j.ganho { [equipa, j.adversario] } else { [j.adversario, equipa] }) {
                return None;
            }
            ditos.insert((*id, j.fim, !j.ganho as usize));
            let final_ = Trofeu { prova: self.provas[id].nome, ano: j.inicio, adversario: Some(j.adversario) };
            if j.ganho { &mut p.trofeus } else { &mut p.finais_perdidas }.push(final_);
        }
        for (id, prova) in &self.provas {
            if prova.tipo == Tipo::Taca && self.fm27 {
                for (fim, podio) in self.podios[id].iter().filter(|x| x.1.inicio >= desde) {
                    let trofeu = |adversario: u32| Trofeu { prova: prova.nome, ano: fim - 1, adversario: Some(adversario) };
                    if podio.equipas[0] == equipa {
                        p.trofeus.push(trofeu(podio.equipas[1]));
                    } else if podio.equipas[1] == equipa {
                        p.finais_perdidas.push(trofeu(podio.equipas[0]));
                    }
                }
                continue;
            }
            if prova.tipo == Tipo::Taca && !self.finais.values().any(|x| x == id) {
                p.tacas_por_ler.push(prova.nome);
                continue; // não sei qual é a final: não se pode comparar
            }
            let lugares = match prova.tipo {
                Tipo::Liga => 3,
                Tipo::LigaPorGrupos => 1,
                Tipo::Taca => 2,
                Tipo::PorPodio => {
                    let ganhas = self.podios[id].iter().filter(|x| x.1.inicio >= desde && x.1.equipas[0] == equipa);
                    p.trofeus.extend(ganhas.map(|x| Trofeu { prova: prova.nome, ano: x.0 - 1, adversario: None }));
                    continue;
                }
            };
            for (fim, podio) in self.podios[id].iter().filter(|x| x.1.inicio >= desde) {
                if let Some(lugar) = podio.equipas[..lugares].iter().position(|e| *e == equipa) {
                    if !ditos.contains(&(*id, *fim, lugar)) {
                        return None;
                    }
                    provados += 1;
                }
            }
        }
        p.classificacoes.sort_by_key(|c| (c.ano, c.prova));
        p.trofeus.sort_by_key(|t| (t.ano, t.prova));
        p.finais_perdidas.sort_by_key(|t| (t.ano, t.prova));
        (provados > 0 || self.do_passado(equipa, linhas)).then_some(p)
    }
}

/// Uma linha da lista das ligas.
fn classificacao(prova: &'static str, ano: u16, r: &[u8]) -> Option<Classificacao> {
    Some(Classificacao {
        prova,
        ano,
        lugar: r[4].checked_add(1)?,
        equipas: r[5],
        jogos: r[13],
        vitorias: r[14],
        empates: r[15],
        derrotas: u16_at(r, 16)?,
        marcados: u16_at(r, 18)?,
        sofridos: u16_at(r, 20)?,
        pontos: u16_at(r, 22)?,
    })
}

/// `equipa` é a principal do clube, `clube` diz o número do clube de uma equipa e `desde` é o ano em que a carreira começou.
/// `None` se não houver exactamente uma leitura que bata certo.
pub fn ler(s: &Save, equipa: u32, clube: &dyn Fn(u32) -> Option<u32>, desde: u16, fm27: bool) -> Option<Palmares> {
    let f = |nome: &str| s.interno(nome).ok();
    let historia = f("comp_history_dt.cmt")?;
    let podios = podios(&historia)?;
    let provas = provas_do_save(&historia, &podios, clube);
    // há saves com historiais de um ano antes: as provas dizem qual foi a primeira época jogada
    let desde = provas.keys().flat_map(|id| podios[id].values()).map(|p| p.inicio).filter(|a| *a > 0).min().map_or(desde, |a| a.max(desde));
    let (il, dl) = (f("tc_league_history_ls.dat")?, f("tc_league_history_dt.cmt")?);
    let (it, dt) = (f("tc_cup_history_ls.dat")?, f("tc_cup_history_dt.cmt")?);
    let (ligas, tacas) = (apontadas(&il, &dl, LIGA)?, apontadas(&it, &dt, TACA)?);
    let finais = finais(&tacas, &podios, &provas);
    let t = Tabelas { fm27, podios, provas, finais, ligas, tacas };
    let listas = match fm27 {
        true => t.lista_pelo_passado(equipa).into_iter().collect(),
        false => candidatas(&f("tc_record_man.dat")?, equipa, t.ligas.len(), t.tacas.len()),
    };
    let mut l = listas.into_iter().filter_map(|x| t.confirmar(equipa, x, desde));
    let p = l.next()?;
    l.next().is_none().then_some(p)
}

#[cfg(test)]
mod testes {
    #[test]
    fn titulos_de_qualquer_pais_antigos_e_da_carreira() {
        let p = |inicio, campeao| Podio { inicio, equipas: [campeao, 0, 0] };
        let podios: Podios = HashMap::from([
            (1, BTreeMap::from([(2024, p(0, 9)), (2025, p(0, 8)), (2027, p(2026, 9))])),
            // uma prova de ano civil percebe-se pelos pódios da carreira
            (2, BTreeMap::from([(2025, p(0, 9)), (2027, p(2027, 8))])),
        ]);
        let t = |prova, ano, ano_civil, antigo| Titulo { prova, ano, ano_civil, antigo };
        assert_eq!(titulos_de(&podios, 9), vec![t(1, 2023, false, true), t(1, 2026, false, false), t(2, 2025, true, true)]);
    }

    #[test]
    fn no_fm20_as_provas_vao_pelo_numero() {
        let mut b = super::PODIOS_FM20.to_vec();
        let mut r = vec![0; super::PODIO_FM20];
        r[..4].copy_from_slice(&45u32.to_le_bytes());
        r[4..6].copy_from_slice(&2020u16.to_le_bytes());
        b.extend(r);
        let podios = super::podios(&b).unwrap();
        let provas = super::provas_do_save(&b, &podios, &|e| Some(e));
        assert_eq!(provas.iter().map(|(id, p)| (*id, p.nome)).collect::<Vec<_>>(), [(45, "Primeira Liga Portuguesa")]);
    }

    use super::*;

    const NOSSA: u32 = 300;
    const RIVAL: u32 = 301;
    const DESDE: u16 = 2030;
    const TABELA: u16 = 71;
    const FINAL: u32 = 9;
    const MEIA: u32 = 8;

    /// Nas épocas reais, a equipa é o próprio número do clube.
    fn clube(e: u32) -> Option<u32> {
        (e != 0).then_some(e)
    }

    fn podio(prova: u32, fim: u16, inicio: u16, equipas: [u32; 2]) -> Vec<u8> {
        let mut r = vec![0; PODIO];
        r[..4].copy_from_slice(&prova.to_le_bytes());
        r[4..6].copy_from_slice(&fim.to_le_bytes());
        r[6..8].copy_from_slice(&inicio.to_le_bytes());
        r[8..12].copy_from_slice(&equipas[0].to_le_bytes());
        r[12..16].copy_from_slice(&equipas[1].to_le_bytes());
        r[16..20].copy_from_slice(&NENHUMA.to_le_bytes());
        r
    }

    /// Uma liga (71) e uma taça (72) com o passado das verdadeiras. Falta o pódio da última época, como nos saves.
    fn passado() -> Vec<u8> {
        let mut b = PODIOS.to_vec();
        for (prova, p) in [(TABELA as u32, &PROVAS[0]), (72, &PROVAS[3])] {
            for (i, v) in p.vencedores.iter().enumerate() {
                b.extend(podio(prova, 2019 + i as u16, 0, [*v, if i == 3 { p.segundo } else { 5 }]));
            }
        }
        b.extend(podio(TABELA as u32, 2031, 2030, [RIVAL, NOSSA]));
        b.extend(podio(TABELA as u32, 2032, 2031, [NOSSA, RIVAL]));
        b.extend(podio(72, 2031, 2030, [NOSSA, RIVAL]));
        b.extend(podio(72, 2032, 2031, [RIVAL, NOSSA]));
        b
    }

    fn liga(fim: u16, lugar: u8) -> Vec<u8> {
        let mut r = vec![0; LIGA];
        r[..2].copy_from_slice(&fim.to_le_bytes());
        r[2..4].copy_from_slice(&TABELA.to_le_bytes());
        r[4..6].copy_from_slice(&[lugar, 18]);
        r[12..16].copy_from_slice(&[34, 34, 20, 10]);
        r[16] = 4;
        r[18] = 60;
        r[20] = 25;
        r[22] = 70;
        r
    }

    fn taca(fase: u32, fim: u16, resultado: u8, adversario: u32) -> Vec<u8> {
        let mut r = fase.to_le_bytes().to_vec();
        r.extend((fim - 1).to_le_bytes());
        r.extend(fim.to_le_bytes());
        r.extend([resultado, 1, 255, 255, 255, 0]);
        r.extend(adversario.to_le_bytes());
        r
    }

    /// O índice e as linhas, com cada posição menos a anterior.
    fn par(listas: &[Vec<Vec<u8>>], unidade: usize) -> (Vec<u8>, Vec<u8>) {
        let (mut ls, mut dt) = (b"\x03\x01tad.\x04\x00".to_vec(), b"\x03\x01tmc.\x01\x00".to_vec());
        let mut u = |v: u32| ls.extend(v.to_le_bytes());
        u(0);
        u(listas.len() as u32);
        let mut o = 0u32;
        for l in listas {
            u(l.len() as u32);
            let mut anterior = 0;
            for r in l {
                let v = o.wrapping_sub(anterior);
                u(v);
                anterior = v;
                o += r.len() as u32;
                dt.extend(r);
            }
        }
        u(0);
        u(unidade as u32);
        ls.extend([1, 0]);
        (ls, dt)
    }

    fn ligas() -> Vec<Vec<Vec<u8>>> {
        vec![vec![liga(2031, 7)], vec![liga(2029, 0), liga(2031, 1), liga(2032, 0), liga(2033, 0)]]
    }

    /// A lista 0 é do rival. Nas duas, a fase 8 é uma meia-final contra outros.
    fn tacas() -> Vec<Vec<Vec<u8>>> {
        vec![vec![taca(FINAL, 2031, 2, NOSSA), taca(MEIA, 2032, 3, 77), taca(FINAL, 2032, 3, NOSSA)], vec![taca(MEIA, 2031, 3, 78), taca(FINAL, 2031, 3, RIVAL), taca(FINAL, 2032, 2, RIVAL), taca(FINAL, 2033, 3, 80)]]
    }

    fn com<T>(ligas: &[Vec<Vec<u8>>], tacas: &[Vec<Vec<u8>>], f: impl Fn(&Tabelas) -> T) -> T {
        let ((il, dl), (it, dt)) = (par(ligas, LIGA), par(tacas, TACA));
        let podios = podios(&passado()).unwrap();
        let provas = reconhecer(&podios, &clube);
        let (ligas, tacas) = (apontadas(&il, &dl, LIGA).unwrap(), apontadas(&it, &dt, TACA).unwrap());
        let finais = finais(&tacas, &podios, &provas);
        f(&Tabelas { fm27: false, podios, provas, finais, ligas, tacas })
    }

    #[test]
    fn le_lugares_e_trofeus_so_desde_o_inicio_da_carreira() {
        let p = com(&ligas(), &tacas(), |t| {
            assert_eq!(t.finais, BTreeMap::from([(FINAL, 72)]));
            t.confirmar(NOSSA, (1, 1), DESDE)
        })
        .unwrap();
        assert_eq!(p.classificacoes.iter().map(|c| (c.ano, c.lugar, c.pontos)).collect::<Vec<_>>(), [(2030, 2, 70), (2031, 1, 70), (2032, 1, 70)]);
        // as de 2032 ainda não têm pódio no save
        assert_eq!(p.trofeus.iter().map(|t| (t.ano, t.prova)).collect::<Vec<_>>(), [(2030, "Taça de Portugal"), (2031, PROVAS[0].nome), (2032, PROVAS[0].nome), (2032, "Taça de Portugal")]);
    }

    #[test]
    fn no_fm27_as_tacas_saem_dos_podios_e_a_lista_da_liga_dos_resultados_reais() {
        let esperado = com(&ligas(), &tacas(), |t| t.confirmar(NOSSA, (1, 1), DESDE)).unwrap();
        let p = com(&ligas(), &tacas(), |t| {
            let t = Tabelas { fm27: true, podios: podios(&passado()).unwrap(), provas: t.provas.clone(), finais: BTreeMap::new(), ligas: t.ligas.clone(), tacas: vec![] };
            // sem resultados reais que cheguem, nenhuma lista é escolhida
            assert_eq!(t.lista_pelo_passado(RIVAL + 1000), None);
            t.confirmar(NOSSA, (1, NENHUMA), DESDE)
        })
        .unwrap();
        assert_eq!(p.classificacoes, esperado.classificacoes);
        // a taça de 2032 ainda não tem pódio: no FM27 só sai quando o tiver
        assert_eq!(p.trofeus.len(), esperado.trofeus.len() - 1);
        assert!(p.tacas_por_ler.is_empty());
    }

    #[test]
    fn listas_que_contradizem_os_podios_nao_servem() {
        com(&ligas(), &tacas(), |t| {
            for (l, equipa) in [((0, 1), NOSSA), ((1, 0), NOSSA), ((1, 1), RIVAL), ((1, NENHUMA), NOSSA)] {
                assert_eq!(t.confirmar(equipa, l, DESDE), None, "{l:?}");
            }
            // sem nenhum pódio não há como provar
            assert_eq!(t.confirmar(999, (1, 1), 2032), None);
        });
        // falta a época de um pódio
        let mut l = ligas();
        l[1].remove(2);
        assert_eq!(com(&l, &tacas(), |t| t.confirmar(NOSSA, (1, 1), DESDE)), None);
        // vitórias, empates e derrotas que não somam os jogos
        let mut l = ligas();
        l[1][3][14] = 21;
        assert_eq!(com(&l, &tacas(), |t| t.confirmar(NOSSA, (1, 1), DESDE)), None);
    }

    #[test]
    fn prova_com_outro_passado_fica_sem_nome() {
        let mut b = passado();
        b[PODIOS.len() + 8] ^= 1;
        assert_eq!(reconhecer(&podios(&b).unwrap(), &clube).into_keys().collect::<Vec<_>>(), [72]);
        b.pop();
        assert!(podios(&b).is_none());
    }

    #[test]
    fn as_listas_da_equipa_vem_depois_do_numero_dela() {
        let mut b = vec![9; 50];
        (0..8).for_each(|_| b.extend(NOSSA.to_le_bytes()));
        b.extend([7; 40]);
        for x in [2033, 1, 2, NENHUMA] {
            b.extend(u32::to_le_bytes(x));
        }
        assert_eq!(candidatas(&b, NOSSA, 2, 3), BTreeSet::from([(1, 2)]));
        assert!(candidatas(&b, NOSSA, 1, 3).is_empty() && candidatas(&b, RIVAL, 2, 3).is_empty());
        b.drain(50..54);
        assert!(candidatas(&b, NOSSA, 2, 3).is_empty());
    }

    /// Um clube que não ganhou nada desde que a carreira começou, com os lugares reais de antes a dizerem de quem é a lista.
    #[test]
    fn sem_podios_na_carreira_vale_o_passado() {
        let real = |fim, lugar| {
            let mut r = liga(fim, lugar);
            r[12..14].copy_from_slice(&[0, 0]);
            r
        };
        let mut b = PODIOS.to_vec();
        for (fim, inicio, e) in [(2010, 0, [NOSSA, RIVAL]), (2012, 0, [RIVAL, NOSSA]), (2031, 2030, [RIVAL, 5])] {
            b.extend(podio(TABELA as u32, fim, inicio, e));
        }
        let ler = |lista: Vec<Vec<u8>>, com_nome: bool| {
            let podios = podios(&b).unwrap();
            let provas = if com_nome { BTreeMap::from([(TABELA as u32, &PROVAS[0])]) } else { BTreeMap::new() };
            let lista: Vec<&[u8]> = lista.iter().map(|r| &r[..]).collect();
            Tabelas { fm27: false, podios, provas, finais: BTreeMap::new(), ligas: vec![lista], tacas: vec![] }.confirmar(NOSSA, (0, NENHUMA), DESDE)
        };
        let nossa = vec![real(2010, 0), real(2012, 1), real(2030, 0), liga(2031, 6)];
        let p = ler(nossa.clone(), true).unwrap();
        assert_eq!((p.classificacoes.iter().map(|c| (c.ano, c.lugar)).collect::<Vec<_>>(), p.trofeus.len(), p.sem_nome.len()), (vec![(2030, 7)], 0, 0));
        // a mesma lista numa prova que não reconheço: diz-se a época em que falta
        let p = ler(nossa, false).unwrap();
        assert_eq!((p.classificacoes.len(), p.sem_nome), (0, BTreeSet::from([2030])));
        // uma época certa não chega, e a lista do rival falha
        assert_eq!(ler(vec![real(2010, 0), liga(2031, 6)], true), None);
        assert_eq!(ler(vec![real(2010, 1), real(2012, 0), liga(2031, 6)], true), None);
    }

    #[test]
    fn duas_provas_nunca_tem_o_mesmo_passado() {
        let l: BTreeSet<_> = PROVAS.iter().map(|p| (p.vencedores, p.segundo)).collect();
        let nomes: BTreeSet<_> = PROVAS.iter().map(|p| p.nome).collect();
        assert_eq!((l.len(), nomes.len()), (PROVAS.len(), PROVAS.len()));
    }
}
