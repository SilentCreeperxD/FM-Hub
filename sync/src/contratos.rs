//! Contratos de um jogador e a taxa de câmbio do save.
//!
//! O leitor de origem só reconhece os contratos mais simples. Aqui lê-se a estrutura inteira:
//!
//! ```text
//! k-8      FF FF FF FF + 4 bytes
//! k        data do fim · data do início · 6 bytes · u32 n
//! k+18     n cláusulas de 29 bytes, cada uma a começar por 07
//! +20      w: data · tipo · u32 · u32 equipa · u32 0 · u32 libras por semana · 01 xx 00 · 4 bytes de situação
//! ```

use fm_save_parser::bytes::FmDate;
use fm_save_parser::clubs::ClubTable;

const CLAUSULA: usize = 29;
const MAIS_CLAUSULAS: usize = 60;

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Situacao {
    /// Com o clube a que pertence, esteja ou não emprestado.
    DoClube,
    Emprestimo,
    /// Com a equipa B, que para o jogo é outro clube. Fica no registo mesmo depois de o jogador subir.
    EquipaB,
    /// Propostas, contratos antigos e tudo o que ainda não sei ler.
    Outra,
}

#[derive(Debug, Clone)]
pub struct Contrato {
    pub equipa: u32,
    pub inicio: String,
    pub fim: String,
    pub libras_por_semana: u32,
    pub situacao: Situacao,
}

fn u32_em(d: &[u8], o: usize) -> Option<u32> {
    Some(u32::from_le_bytes(d.get(o..o + 4)?.try_into().ok()?))
}

/// Data com sentido: o jogo usa 1900 para "não há".
fn data(d: &[u8], o: usize) -> Option<String> {
    FmDate::read(d, o).filter(|x| (1950..2200).contains(&x.year))?.iso()
}

fn situacao(b: &[u8]) -> Situacao {
    match b {
        [255, 255, 255, 255] | [255, 3, _, _] | [1, 0 | 1, 0 | 1, 1 | 3] => Situacao::DoClube,
        [255, 255, _, _] if b[2] != 255 => Situacao::EquipaB,
        [255, 255, 255, 0..=7] | [3, _, _, 0] => Situacao::Emprestimo,
        _ => Situacao::Outra,
    }
}

fn contrato_em(d: &[u8], k: usize) -> Option<Contrato> {
    if d.get(k.checked_sub(8)?..k - 4)? != [255; 4] {
        return None;
    }
    let (fim, inicio) = (data(d, k)?, data(d, k + 4)?);
    let n = u32_em(d, k + 14)? as usize;
    if n > MAIS_CLAUSULAS || (0..n).any(|i| d.get(k + 18 + i * CLAUSULA) != Some(&7)) {
        return None;
    }
    let w = k + 18 + n * CLAUSULA + 20;
    let r = d.get(w..w + 28)?;
    if FmDate::read(d, w).is_none() || u32_em(d, w + 13)? != 0 || r[21] != 1 || r[23] != 0 {
        return None;
    }
    Some(Contrato { equipa: u32_em(d, w + 9)?, inicio, fim, libras_por_semana: u32_em(d, w + 17)?, situacao: situacao(&r[24..]) })
}

/// Contratos entre `de` e `ate` que já começaram e ainda não acabaram.
pub fn em_vigor(d: &[u8], de: usize, ate: usize, hoje: &str) -> Vec<Contrato> {
    (de + 8..ate.min(d.len())).filter_map(|k| contrato_em(&d[..ate.min(d.len())], k)).filter(|c| c.inicio.as_str() <= hoje && c.fim.as_str() >= hoje).collect()
}

/// O contrato com o clube a que o jogador pertence. Se houver mais do que um, não se adivinha.
pub fn do_clube<'a>(l: &'a [Contrato], clube: u32, clubes: Option<&ClubTable>) -> Option<&'a Contrato> {
    unico(l.iter().filter(|c| c.situacao == Situacao::DoClube && clubes.and_then(|t| t.team(c.equipa)).is_some_and(|x| x.0.uid == clube)))
}

/// O jogador é da equipa B, e não do plantel: assinou pelos dois no mesmo dia. Quem subiu da equipa B
/// tem com o clube um contrato mais recente.
pub fn e_da_equipa_b(l: &[Contrato], nosso: &Contrato) -> bool {
    l.iter().any(|c| c.situacao == Situacao::EquipaB && c.equipa != nosso.equipa && c.inicio == nosso.inicio)
}

pub fn emprestimo(l: &[Contrato]) -> Option<&Contrato> {
    unico(l.iter().filter(|c| c.situacao == Situacao::Emprestimo))
}

fn unico<'a>(mut l: impl Iterator<Item = &'a Contrato>) -> Option<&'a Contrato> {
    l.next().filter(|_| l.next().is_none())
}

/// Número da camisola no clube a que pertence, com ou sem empréstimo. Está na ligação do jogador à equipa:
///
/// ```text
/// p-24     data · 3 bytes · i8 camisola · 11 bytes · data 1/1/1900 · 1 byte
/// p        u32 número da pessoa · u32 equipa
/// ```
///
/// -1 é sem número. Abaixo disso o número vem escrito como -2 menos ele; o jogo mostra-o da mesma maneira.
pub fn camisola(registo: &[u8], pessoa: u32, equipa: u32) -> Option<u8> {
    const SEM_DATA: [u8; 4] = [1, 0, 0x6c, 7];
    let par = [pessoa.to_le_bytes(), equipa.to_le_bytes()].concat();
    let mut l = memchr::memmem::find_iter(registo, &par).filter(|&p| p >= 24 && registo[p - 5..p - 1] == SEM_DATA && data(registo, p - 24).is_some());
    let p = l.next()?;
    if l.next().is_some() {
        return None;
    }
    let v = registo[p - 17] as i8 as i16;
    u8::try_from(if v < -1 { -2 - v } else { v }).ok().filter(|n| (1..=99).contains(n))
}

/// Euros por libra neste save, tal como está na tabela de moedas do jogo.
pub fn euros_por_libra(d: &[u8]) -> Option<f32> {
    const MOEDA: &[u8] = b"\x0d\0\0\0European Euro\x04\0\0\0Euro";
    const SIMBOLO: &[u8] = b"\x03\0\0\0\xe2\x82\xac";
    let mut l = memchr::memmem::find_iter(d, MOEDA);
    let o = l.next()? + MOEDA.len() + 4;
    if l.next().is_some() || d.get(o..o + SIMBOLO.len())? != SIMBOLO {
        return None;
    }
    let o = o + SIMBOLO.len();
    Some(f32::from_le_bytes(d.get(o..o + 4)?.try_into().ok()?)).filter(|t| (0.5..3.0).contains(t))
}

/// Arredondamento dos salários no ecrã: de, até e de quanto em quanto, em euros.
/// São só os intervalos confirmados com valores do jogo.
const PASSOS: [(f64, f64, f64); 8] = [
    (0.0, 65.0, 5.0),
    (900.0, 1_000.0, 25.0),
    (2_400.0, 4_500.0, 100.0),
    (6_750.0, 20_000.0, 250.0),
    (20_000.0, 50_000.0, 500.0),
    (50_000.0, 100_000.0, 1_000.0),
    (100_000.0, 172_500.0, 5_000.0),
    (250_000.0, 450_000.0, 25_000.0),
];

/// O mesmo para os valores das transferências, confirmado com as de uma época inteira.
const PASSOS_DE_TRANSFERENCIAS: [(f64, f64, f64); 10] = [
    (600.0, 1_000.0, 25.0),
    (2_700.0, 4_800.0, 100.0),
    (26_000.0, 50_000.0, 500.0),
    (50_000.0, 100_000.0, 1_000.0),
    (550_000.0, 1_000_000.0, 25_000.0),
    (1_400_000.0, 4_300_000.0, 100_000.0),
    (6_000_000.0, 20_000_000.0, 250_000.0),
    (20_000_000.0, 50_000_000.0, 500_000.0),
    (50_000_000.0, 85_000_000.0, 1_000_000.0),
    (100_000_000.0, 140_000_000.0, 5_000_000.0),
];

/// Entre dois intervalos confirmados só sai se ambos derem o mesmo.
fn arredondar(euros: f64, passos: &[(f64, f64, f64)]) -> Option<u64> {
    let a = |passo: f64| ((euros / passo + 0.5).floor() * passo) as u64;
    let i = passos.iter().position(|p| euros <= p.1)?;
    let v = a(passos[i].2);
    (euros >= passos[i].0 || i > 0 && a(passos[i - 1].2) == v).then_some(v)
}

/// Salário por semana como o jogo o mostra.
pub fn como_no_ecra(libras: u32, taxa: f32) -> Option<String> {
    let v = arredondar(libras as f64 * taxa as f64, &PASSOS).filter(|v| *v > 0)?;
    Some(format!("{}\u{a0}€ p/s", com_pontos(v)))
}

/// Valor de uma transferência como o jogo o mostra: "13,75M €", "825m €", "625 €".
/// Fora do que está confirmado sai o valor exacto, "5.100.000 €", que também é verdadeiro.
pub fn valor_no_ecra(libras: u32, taxa: f32) -> String {
    let euros = libras as f64 * taxa as f64;
    let Some(v) = arredondar(euros, &PASSOS_DE_TRANSFERENCIAS) else { return format!("{} €", com_pontos(euros.round() as u64)) };
    let (escala, letra) = match v {
        0..=999 => (1, ""),
        1_000..=999_999 => (1_000, "m"),
        _ => (1_000_000, "M"),
    };
    let mil = v * 1000 / escala;
    let decimais = format!("{:03}", mil % 1000);
    let decimais = decimais.trim_end_matches('0');
    let virgula = if decimais.is_empty() { "" } else { "," };
    format!("{}{virgula}{decimais}{letra} €", mil / 1000)
}

fn com_pontos(v: u64) -> String {
    let t = v.to_string();
    let mut s = String::new();
    for (i, c) in t.chars().enumerate() {
        if i > 0 && (t.len() - i) % 3 == 0 {
            s.push('.');
        }
        s.push(c);
    }
    s
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn salarios_arredondados_como_no_jogo() {
        let l = |v: u32| como_no_ecra(v, 1.0);
        for (v, t) in [(64, "65"), (967, "975"), (2_438, "2.400"), (9_378, "9.500"), (20_939, "21.000"), (69_317, "69.000"), (112_501, "115.000"), (287_294, "275.000"), (100_000, "100.000")] {
            assert_eq!(l(v), Some(format!("{t}\u{a0}€ p/s")));
        }
        assert_eq!(l(0), None);
        // sem confirmação: só quando os dois arredondamentos possíveis concordam
        assert_eq!(l(200_000).as_deref(), Some("200.000\u{a0}€ p/s"));
        assert_eq!(l(210_000), None);
        assert_eq!(l(900_000), None);
    }

    #[test]
    fn valores_de_transferencias_como_no_jogo() {
        for (v, t) in [(636, "625 €"), (2_776, "2,8m €"), (38_770, "39m €"), (560_858, "550m €"), (1_451_372, "1,5M €"), (13_838_315, "13,75M €"), (20_264_002, "20,5M €"), (139_765_434, "140M €"), (10_063_596, "10M €")] {
            assert_eq!(valor_no_ecra(v, 1.0), t);
        }
        // sem confirmação, o exacto
        assert_eq!((valor_no_ecra(300, 1.0), valor_no_ecra(5_123_456, 1.0)), ("300 €".into(), "5.123.456 €".into()));
    }
}
