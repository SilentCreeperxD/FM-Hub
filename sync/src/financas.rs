//! Finanças do clube: saldo, orçamentos, receitas e despesas.
//!
//! No registo do clube em `game_db.dat`, logo a seguir ao nome curto. Valores em libras, i32:
//!
//! ```text
//! +0    3 bytes · u32 · u8 · u8 n · n × u32 pessoa
//! f     01 · orçamento de transferências original · actual · mínimo da próxima época · 5 bytes · 4 bytes
//! f+22  salários por semana
//! f+67  orçamento de salários por semana
//! f+71  4 blocos: este mês, mês passado, época passada, esta época
//! ```
//!
//! Cada bloco: `01 · u32 · 02 · 10 despesas · 02 · 47 valores · 2 listas (u8 n, n × (valor, competição))`.
//! No FM27 há 4 bytes a menos antes do orçamento de salários: está em f+63 e os blocos começam em f+67.
//!
//! No FM20 não vem depois do nome: `f` está perto do início do registo do clube, os salários em f+18 e os blocos em
//! f+67. Cada bloco é `01 · u32 · 01 · 10 despesas · 01 · 43 valores · 2 listas`, e os valores são os do FM24 uma casa
//! antes. O orçamento de salários só o encontrei no último mês fechado.
//!
//! Mais à frente vem o histórico, `u32 n` e n meses de 49 bytes, e depois o saldo.

use fm_save_parser::bytes::{i32_at, u32_at};
use fm_save_parser::clubs::Club;
use serde::Serialize;

const DESPESAS: usize = 10;
const VALORES: usize = 47;
/// Dos 47 valores, os que contam como receita e como despesa. O 30 repete outros e não conta.
/// O 43 nunca apareceu preenchido: com ele, os totais não saem.
const RECEITAS: [usize; 15] = [20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 31, 38, 39, 40, 41];
const RECEITA_FINAL: usize = 46;
const SEM_CONTA: usize = 30;
const DESCONHECIDO: usize = 43;
const MES: usize = 49;
/// Distância máxima entre os blocos e o saldo. Num save com 60 meses de histórico foram 17 mil bytes.
const ATE_AO_SALDO: usize = 128 * 1024;

#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
pub struct Totais {
    pub receita: i64,
    pub despesa: i64,
}

impl Totais {
    pub fn lucro(&self) -> i64 {
        self.receita - self.despesa
    }
}

/// Tudo em libras, como está no save.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Financas {
    pub saldo: Option<i64>,
    pub orcamento_transferencias: i64,
    pub orcamento_salarios: i64,
    pub salarios: i64,
    pub mes: Option<Totais>,
    pub epoca: Option<Totais>,
    pub epoca_passada: Option<Totais>,
    pub bilheteira: i64,
    pub bilhetes_anuais: i64,
    pub televisao: i64,
    pub salarios_de_jogadores: i64,
    pub premios: i64,
    pub bonus_de_fidelidade: i64,
    /// Meses fechados, do mais antigo para o mais recente, que é o mês antes do actual. Até 60.
    pub meses: Vec<Mes>,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Mes {
    /// No fim do mês.
    pub saldo: i64,
    pub orcamento_transferencias: i64,
    pub orcamento_salarios: i64,
    pub salarios: i64,
    pub totais: Totais,
}

const MAIS_MESES: usize = 60;

fn mes(d: &[u8], o: usize) -> Option<Mes> {
    let v = |i: usize| i32_at(d, o + 1 + 4 * i).map(i64::from);
    let m = Mes { saldo: v(0)?, orcamento_transferencias: v(2)?, orcamento_salarios: v(3)?, salarios: v(4)?, totais: Totais { receita: v(10)?, despesa: v(11)? } };
    (d[o] == 1 && m.totais.lucro() == v(8)?).then_some(m)
}

/// A lista dos meses: tem de se ler inteira, e cada saldo tem de ser o anterior mais o lucro do mês. Em 2 de 60 meses
/// o saldo mudou por fora do lucro, por isso aceita-se até um em cada dez.
/// No FM20 há quase todos os meses pequenas mexidas fora do lucro, e não se conta isso.
/// O último tem de levar ao saldo de hoje. Se não, não sai nenhum.
fn meses(d: &[u8], de: usize, saldo: i64, lucro_do_mes: i64, fm20: bool) -> Vec<Mes> {
    let ate = (de + ATE_AO_SALDO).min(d.len());
    let perto = |a: i64, b: i64| (a - b).abs() <= 2;
    (de..ate)
        .find_map(|o| {
            let n = u32_at(d, o).map(|n| n as usize).filter(|n| (1..=MAIS_MESES).contains(n))?;
            let l: Vec<Mes> = (0..n).map(|i| mes(d, o + 4 + i * MES)).collect::<Option<_>>()?;
            let soltos = l.windows(2).filter(|x| !perto(x[0].saldo + x[1].totais.lucro(), x[1].saldo)).count();
            ((fm20 || soltos * 10 <= n) && perto(l[n - 1].saldo + lucro_do_mes, saldo)).then_some(l)
        })
        .unwrap_or_default()
}

struct Bloco {
    despesas: [i64; DESPESAS],
    valores: [i64; VALORES],
}

impl Bloco {
    fn ler(d: &[u8], o: &mut usize, fm20: bool) -> Option<Bloco> {
        let (marca, antes, quantos) = if fm20 { (1, 1, VALORES - 4) } else { (2, 0, VALORES) };
        if *d.get(*o)? != 1 || *d.get(*o + 5)? != marca || *d.get(*o + 6 + 4 * DESPESAS)? != marca {
            return None;
        }
        let (a, b) = (*o + 6, *o + 7 + 4 * DESPESAS);
        let (mut despesas, mut valores) = ([0; DESPESAS], [0; VALORES]);
        for (i, v) in despesas.iter_mut().enumerate() {
            *v = i32_at(d, a + 4 * i)? as i64;
        }
        for (i, v) in valores.iter_mut().skip(antes).take(quantos).enumerate() {
            *v = i32_at(d, b + 4 * i)? as i64;
        }
        *o = b + 4 * quantos;
        for _ in 0..2 {
            *o += 1 + 8 * *d.get(*o)? as usize;
        }
        Some(Bloco { despesas, valores })
    }

    fn totais(&self) -> Option<Totais> {
        let mut t = Totais { receita: 0, despesa: self.despesas.iter().sum() };
        for (i, v) in self.valores.iter().enumerate() {
            match i {
                SEM_CONTA => {}
                DESCONHECIDO if *v != 0 => return None,
                _ if RECEITAS.contains(&i) || i == RECEITA_FINAL => t.receita += v,
                _ => t.despesa += v,
            }
        }
        Some(t)
    }
}

/// Saldo e lucro do último mês fechado, que está imediatamente antes de `fim`.
fn mes_fechado(d: &[u8], fim: usize) -> Option<(i64, i64)> {
    let o = fim.checked_sub(MES)?;
    let v = |i: usize| i32_at(d, o + 1 + 4 * i).map(i64::from);
    let (saldo, lucro, receita, despesa) = (v(0)?, v(8)?, v(10)?, v(11)?);
    (d[o] == 1 && receita - despesa == lucro && (saldo, receita, despesa) != (0, 0, 0)).then_some((saldo, lucro))
}

/// No FM27 há uma data vazia a mais antes do valor.
///
/// O saldo só sai se for igual ao do último mês mais o que entrou e saiu desde então.
fn saldo(d: &[u8], de: usize, mes: i64, fm27: bool, fm20: bool) -> Option<i64> {
    const DEPOIS: [u8; 16] = [0, 0, 0, 0, 1, 0, 0x6c, 7, 1, 0, 0x6c, 7, 1, 0, 0x6c, 7];
    let zona = d.get(de..(de + ATE_AO_SALDO).min(d.len()))?;
    let o = de + memchr::memmem::find_iter(zona, &DEPOIS).find(|&o| o >= 6 && o >= 11 && if fm20 { zona[o - 5] == 255 } else if fm27 { zona[o - 11..o - 4] == [255, 0, 0, 1, 0, 0x6c, 7] } else { zona[o - 6..o - 4] == [255, 0] })? - 4;
    let valor = i32_at(d, o)? as i64;
    // no primeiro mês da carreira, o saldo guardado ainda não tem o lucro desse mês
    let bate = |(antes, lucro): (i64, i64)| [antes + mes, antes + lucro + mes].iter().any(|x| (x - valor).abs() <= 2);
    (de + MES..o).rev().take(1000).filter_map(|fim| mes_fechado(d, fim)).any(bate).then_some(valor)
}

pub fn ler(d: &[u8], clube: &Club, fm27: bool, fm20: bool) -> Option<Financas> {
    if fm20 {
        return ler_fm20(d, clube);
    }
    let mut marca = vec![];
    for t in [clube.name.as_ref()?, clube.short_name.as_ref()?] {
        marca.extend((t.len() as u32).to_le_bytes());
        marca.extend(t.as_bytes());
    }
    let zona = d.get(clube.offset..(clube.offset + 400).min(d.len()))?;
    let o = clube.offset + memchr::memmem::find(zona, &marca)? + marca.len();
    let f = o + 9 + 4 * *d.get(o + 8)? as usize;
    if *d.get(f)? != 1 {
        return None;
    }
    let menos = if fm27 { 4 } else { 0 };
    let mut b = f + 71 - menos;
    let [mes, _, passada, epoca] = [Bloco::ler(d, &mut b, false)?, Bloco::ler(d, &mut b, false)?, Bloco::ler(d, &mut b, false)?, Bloco::ler(d, &mut b, false)?];
    let v = |o: usize| u32_at(d, o).map(|v| v as i32 as i64);
    let saldo = mes.totais().and_then(|t| saldo(d, b, t.lucro(), fm27, false));
    Some(Financas {
        saldo,
        meses: saldo.zip(mes.totais()).map(|(s, t)| meses(d, b, s, t.lucro(), false)).unwrap_or_default(),
        orcamento_transferencias: v(f + 5)?,
        orcamento_salarios: v(f + 67 - menos)?,
        salarios: v(f + 22)?,
        mes: mes.totais(),
        epoca: epoca.totais(),
        epoca_passada: passada.totais(),
        bilheteira: mes.valores[20],
        bilhetes_anuais: mes.valores[21],
        televisao: mes.valores[40],
        salarios_de_jogadores: mes.despesas[4],
        premios: mes.despesas[7],
        bonus_de_fidelidade: mes.despesas[8],
    })
}

fn ler_fm20(d: &[u8], clube: &Club) -> Option<Financas> {
    let (f, [mes, _, passada, epoca], b) = (clube.offset + 30..clube.offset + 200).filter(|&f| d.get(f) == Some(&1)).find_map(|f| {
        let mut b = f + 67;
        let l = [Bloco::ler(d, &mut b, true)?, Bloco::ler(d, &mut b, true)?, Bloco::ler(d, &mut b, true)?, Bloco::ler(d, &mut b, true)?];
        Some((f, l, b))
    })?;
    let v = |o: usize| u32_at(d, o).map(|v| v as i32 as i64);
    let saldo = mes.totais().and_then(|t| saldo(d, b, t.lucro(), false, true));
    let meses = saldo.zip(mes.totais()).map(|(s, t)| meses(d, b, s, t.lucro(), true)).unwrap_or_default();
    let orcamento_salarios = meses.last()?.orcamento_salarios;
    Some(Financas {
        saldo,
        orcamento_transferencias: v(f + 5)?,
        orcamento_salarios,
        salarios: v(f + 18)?,
        meses,
        mes: mes.totais(),
        epoca: epoca.totais(),
        epoca_passada: passada.totais(),
        bilheteira: mes.valores[20],
        // só entram as parcelas conferidas no ecrã
        bilhetes_anuais: 0,
        televisao: 0,
        salarios_de_jogadores: mes.despesas[4],
        premios: mes.despesas[7],
        bonus_de_fidelidade: 0,
    })
}

#[cfg(test)]
mod testes {
    use super::*;
    use fm_save_parser::clubs::Resolution;

    fn bloco(v: &mut Vec<u8>, despesas: [i32; 10], valores: &[(usize, i32)]) {
        v.extend([1, 0, 0, 0, 0, 2]);
        despesas.iter().for_each(|x| v.extend(x.to_le_bytes()));
        v.push(2);
        let mut l = [0i32; VALORES];
        valores.iter().for_each(|&(i, x)| l[i] = x);
        l.iter().for_each(|x| v.extend(x.to_le_bytes()));
        v.extend([1, 7, 0, 0, 0, 9, 0, 0, 0, 0]); // uma lista com um valor e outra vazia
    }

    fn save(saldo: i32, desconhecido: i32) -> (Vec<u8>, Club) {
        let mut v = vec![0x55; 40];
        for t in ["Clube Inventado", "Inventado"] {
            v.extend((t.len() as u32).to_le_bytes());
            v.extend(t.as_bytes());
        }
        v.extend([1, 2, 3, 255, 255, 255, 255, 0, 1, 8, 0, 0, 0]); // uma pessoa
        let f = v.len();
        v.push(1);
        v.resize(f + 71, 0);
        for (o, x) in [(1, 900), (5, 800), (9, 700), (22, 60), (67, 70)] {
            v[f + o..f + o + 4].copy_from_slice(&i32::to_le_bytes(x));
        }
        bloco(&mut v, [0, 0, 0, 0, 50, 0, 0, 5, 3, 0], &[(20, 100), (40, 30), (30, -999), (32, 12), (DESCONHECIDO, desconhecido)]);
        bloco(&mut v, [0; 10], &[]);
        bloco(&mut v, [1000; 10], &[(26, 4000), (37, 1)]);
        bloco(&mut v, [0; 10], &[(46, 77), (45, 7)]);
        v.extend([0; 30]);
        v.extend(1u32.to_le_bytes());
        v.push(1);
        for x in [5000, 0, 0, 0, 0, 0, 0, 0, -20, 0, 10, 30] {
            v.extend(i32::to_le_bytes(x));
        }
        v.extend([9; 90]);
        v.extend([255, 0]);
        v.extend(saldo.to_le_bytes());
        v.extend([0; 4]);
        (0..3).for_each(|_| v.extend([1, 0, 0x6c, 7]));
        let clube = Club { index: 0, uid: 1, name: Some("Clube Inventado".into()), short_name: Some("Inventado".into()), nation_index: None, teams: vec![], resolution: Resolution::Structural, offset: 0 };
        (v, clube)
    }

    #[test]
    fn totais_e_saldo_que_batem_certo() {
        let (d, c) = save(5060, 0);
        let f = ler(&d, &c, false, false).unwrap();
        assert_eq!((f.orcamento_transferencias, f.salarios, f.orcamento_salarios), (800, 60, 70));
        assert_eq!(f.mes, Some(Totais { receita: 130, despesa: 70 }));
        assert_eq!((f.epoca.map(|t| t.lucro()), f.epoca_passada.map(|t| t.lucro())), (Some(70), Some(-6001)));
        assert_eq!((f.saldo, f.bilheteira, f.televisao, f.premios), (Some(5060), 100, 30, 5));
        assert_eq!(f.meses, [Mes { saldo: 5000, orcamento_transferencias: 0, orcamento_salarios: 0, salarios: 0, totais: Totais { receita: 10, despesa: 30 } }]);
    }

    #[test]
    fn na_duvida_fica_vazio() {
        let (d, c) = save(4000, 0);
        assert_eq!(ler(&d, &c, false, false).unwrap().saldo, None);
        let (d, c) = save(5060, 1);
        let f = ler(&d, &c, false, false).unwrap();
        assert_eq!((f.mes, f.saldo), (None, None));
        assert!(f.epoca.is_some());
        assert_eq!(ler(&d[..300], &c, false, false), None);
    }
}
