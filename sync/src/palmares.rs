//! Classificações e troféus do clube.
//!
//! ```text
//! comp_history_dt.cmt       03 01 "tmc." 03 00 · n × 55 bytes, um pódio por prova e época:
//!                           u32 prova · u16 ano em que acaba · u16 ano em que começa (0 antes da carreira) · 3 × u32 equipa (1.º, 2.º, 3.º)
//! tc_league_history_*       índice e linhas de 24 bytes: u16 ano em que acaba · u16 prova · u8 lugar, a contar do 0 · u8 equipas ·
//!                           u16 grupo · i32 · u8 jogos marcados · u8 jogos · u8 V · u8 E · u16 D · u16 GM · u16 GS · u16 pontos
//! tc_cup_history_*          índice e linhas de 18 bytes: u32 fase · u16 ano em que começa · u16 ano em que acaba ·
//!                           u8 resultado (3 ganha, 2 perdida, 0 grupo) · 5 bytes · u32 adversário
//! tc_record_man.dat         por equipa: 8 ou mais vezes o número dela em 260 bytes · u16 ano · 00 00 · u32 lista das ligas · u32 lista das taças
//! ```
//!
//! O save não tem os nomes das provas, e a ligação entre a equipa e as listas não está provada em todos os
//! casos. Por isso há duas provas: uma competição só se nomeia se os vencedores reais de antes da carreira
//! forem os dela, e as listas só valem se baterem certo com todos os pódios da equipa. Sem isso não sai nada.

use crate::estatisticas::apontadas;
use crate::leitura::Save;
use fm_save_parser::bytes::{u16_at, u32_at};
use serde::Serialize;
use std::collections::{BTreeMap, BTreeSet, HashMap};

const PODIOS: &[u8] = b"\x03\x01tmc.\x03\x00";
const PODIO: usize = 55;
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

const PROVAS: [Prova; 10] = [
    prova("Primeira Liga Portuguesa", Tipo::Liga, [1486, 1477, 1488, 1477], 1488),
    prova("Segunda Liga Portuguesa", Tipo::Liga, [2385, 0, 2389, 2378], 2442),
    prova("Liga 3", Tipo::LigaPorGrupos, [0, 0, 0, 2421], 2415),
    prova("Taça de Portugal", Tipo::Taca, [1488, 1477, 1487, 1477], 2423),
    prova("Taça da Liga", Tipo::Taca, [1488, 1487, 1488, 1488], 1486),
    prova("Supertaça", Tipo::Taca, [1486, 1477, 1488, 1477], 2423),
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
}

/// Da época mais antiga para a mais recente, só desde o início da carreira.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize)]
pub struct Palmares {
    pub classificacoes: Vec<Classificacao>,
    pub trofeus: Vec<Trofeu>,
    pub finais_perdidas: Vec<Trofeu>,
}

struct Podio {
    /// 0 antes da carreira.
    inicio: u16,
    equipas: [u32; 3],
}

/// Por prova e pelo ano em que a época acaba.
type Podios = HashMap<u32, BTreeMap<u16, Podio>>;

fn podios(b: &[u8]) -> Option<Podios> {
    let corpo = b.strip_prefix(PODIOS).filter(|c| c.len() % PODIO == 0)?;
    let mut m = Podios::new();
    for r in corpo.chunks_exact(PODIO) {
        let p = Podio { inicio: u16_at(r, 6)?, equipas: [u32_at(r, 8)?, u32_at(r, 12)?, u32_at(r, 16)?] };
        m.entry(u32_at(r, 0)?).or_default().insert(u16_at(r, 4)?, p);
    }
    Some(m)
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
            let (Some(ano), Some(0), Some(liga), Some(taca)) = (u16_at(b, o), u16_at(b, o + 2), u32_at(b, o + 4), u32_at(b, o + 8)) else { continue };
            if (1851..2100).contains(&ano) && liga != NENHUMA && cabe(liga, ligas) && cabe(taca, tacas) {
                v.insert((liga, taca));
            }
        }
    }
    v
}

/// O que se leu do save, antes de saber de quem é cada lista.
struct Tabelas<'a> {
    podios: Podios,
    provas: BTreeMap<u32, &'static Prova>,
    finais: BTreeMap<u32, u32>,
    ligas: Vec<Vec<&'a [u8]>>,
    tacas: Vec<Vec<&'a [u8]>>,
}

impl Tabelas<'_> {
    /// O palmarés de duas listas, se elas disserem o mesmo que os pódios da equipa: tudo o que lá está, e nada ao contrário.
    fn confirmar(&self, equipa: u32, (liga, taca): (u32, u32), desde: u16) -> Option<Palmares> {
        let mut p = Palmares::default();
        let mut provados = 0;
        // (prova, ano em que acaba, lugar) que as listas dizem
        let mut ditos: BTreeSet<(u32, u16, usize)> = BTreeSet::new();
        for r in self.ligas.get(liga as usize)? {
            let (fim, id, lugar) = (u16_at(r, 0)?, u16_at(r, 2)? as u32, r[4] as usize);
            let Some(prova) = self.provas.get(&id).filter(|_| fim > desde) else { continue };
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
            let c = Classificacao {
                prova: prova.nome,
                ano: fim - 1,
                lugar: r[4].checked_add(1)?,
                equipas: r[5],
                jogos: r[13],
                vitorias: r[14],
                empates: r[15],
                derrotas: u16_at(r, 16)?,
                marcados: u16_at(r, 18)?,
                sofridos: u16_at(r, 20)?,
                pontos: u16_at(r, 22)?,
            };
            if c.lugar > c.equipas || c.vitorias as u16 + c.empates as u16 + c.derrotas != c.jogos as u16 {
                return None;
            }
            if lugar == 0 {
                p.trofeus.push(Trofeu { prova: prova.nome, ano: c.ano });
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
            let final_ = Trofeu { prova: self.provas[id].nome, ano: j.inicio };
            if j.ganho { &mut p.trofeus } else { &mut p.finais_perdidas }.push(final_);
        }
        for (id, prova) in &self.provas {
            if prova.tipo == Tipo::Taca && !self.finais.values().any(|x| x == id) {
                continue; // não sei qual é a final: não se pode comparar
            }
            let lugares = match prova.tipo {
                Tipo::Liga => 3,
                Tipo::LigaPorGrupos => 1,
                Tipo::Taca => 2,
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
        (provados > 0).then_some(p)
    }
}

/// `equipa` é a principal do clube, `clube` diz o número do clube de uma equipa e `desde` é o ano em que a carreira começou.
/// `None` se não houver exactamente uma leitura que bata certo.
pub fn ler(s: &Save, equipa: u32, clube: &dyn Fn(u32) -> Option<u32>, desde: u16) -> Option<Palmares> {
    let f = |nome: &str| s.interno(nome).ok();
    let podios = podios(&f("comp_history_dt.cmt")?)?;
    let provas = reconhecer(&podios, clube);
    let (il, dl) = (f("tc_league_history_ls.dat")?, f("tc_league_history_dt.cmt")?);
    let (it, dt) = (f("tc_cup_history_ls.dat")?, f("tc_cup_history_dt.cmt")?);
    let (ligas, tacas) = (apontadas(&il, &dl, LIGA)?, apontadas(&it, &dt, TACA)?);
    let finais = finais(&tacas, &podios, &provas);
    let t = Tabelas { podios, provas, finais, ligas, tacas };
    let mut l = candidatas(&f("tc_record_man.dat")?, equipa, t.ligas.len(), t.tacas.len()).into_iter().filter_map(|x| t.confirmar(equipa, x, desde));
    let p = l.next()?;
    l.next().is_none().then_some(p)
}

#[cfg(test)]
mod testes {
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
        f(&Tabelas { podios, provas, finais, ligas, tacas })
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
}
