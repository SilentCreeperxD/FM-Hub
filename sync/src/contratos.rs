//! Contratos de um jogador e a taxa de câmbio do save.
//!
//! O leitor de origem só reconhece os contratos mais simples. Aqui lê-se a estrutura inteira:
//!
//! ```text
//! antes    cabeçalho e cláusulas: ver `condicoes`
//! k-28     00 00 · 2 bytes · 03 04 00 00 00 · ... (só nos do clube)
//! k-12     u32 libras do prémio de lealdade por semana
//! k-8      u32 libras por semana antes de subir ou descer de divisão, ou FF FF FF FF · u32 outra equipa do clube por onde joga, ou FF FF FF FF
//! k        data do fim · data do início · u8 estatuto acordado · 5 bytes · u32 n
//! k+18     n acontecimentos de 29 bytes, cada um a começar por 07
//! +1       data da última renovação, que é o início mostrado no ecrã; sem renovação, a mesma do início
//! +20      w: data · tipo · u32 · u32 equipa · u32 0 · u32 libras por semana · 01 xx 00 · 4 bytes de situação
//! ```
//!
//! No FM20 (20.4.4) há menos um byte antes de `n` (`k+13`), os acontecimentos começam por 02 e, em `w`, faltam o tipo
//! e o zero: data · u32 · u32 equipa · u32 libras por semana · 01 00 · 4 bytes de situação.

use fm_save_parser::bytes::FmDate;
use fm_save_parser::clubs::ClubTable;

const ACONTECIMENTO: usize = 29;
const MAIS_ACONTECIMENTOS: usize = 60;
const MARCA: [u8; 5] = [3, 4, 0, 0, 0];
const MARCA_FM20: [u8; 5] = [1, 4, 0, 0, 0];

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
    /// O do primeiro contrato. É por ele que se juntam os do clube e da equipa B.
    pub inicio: String,
    /// O que o jogo mostra como início: a última renovação ou, sem ela, o primeiro contrato.
    pub renovado: String,
    pub fim: String,
    pub libras_por_semana: u32,
    pub situacao: Situacao,
    /// Tempo de jogo acordado, em código: ver `estatuto`.
    pub estatuto: u8,
    /// No FM27, o contrato de quem o clube emprestou vem marcado assim: ver `recuperar_emprestados`.
    cedido: bool,
    /// Posição da data do fim, de onde se lêem as condições.
    onde: usize,
    fm20: bool,
}

impl Contrato {
    fn vigora(&self, hoje: &str) -> bool {
        self.inicio.as_str() <= hoje && self.fim.as_str() >= hoje
    }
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

/// `sem_fim`: aceitar também os que não têm data de fim (o jogo escreve 1900), que ficam com o fim vazio.
fn contrato_em(d: &[u8], k: usize, sem_fim: bool, fm20: bool) -> Option<Contrato> {
    if d.get(k.checked_sub(8)?..k - 4)? != [255; 4] {
        // os do clube têm a marca; o da equipa B vem logo a seguir ao fecho do principal
        let antes = d.get(k.checked_sub(25)?..k - 8)?;
        let marca = if fm20 { antes[2..7] == MARCA_FM20 } else { antes[..5] == MARCA || matches!(antes[8..], [1, _, 0, 255, 3, ..]) };
        if !marca {
            return None;
        }
    }
    let marcado = data(d, k);
    let aberto = sem_fim && FmDate::read(d, k).is_some_and(|x| x.year == 1900);
    let (fim, inicio) = (marcado.or_else(|| aberto.then(String::new))?, data(d, k + 4)?);
    let (contagem, primeiro, marca) = if fm20 { (13, 17, 2) } else { (14, 18, 7) };
    let n = u32_em(d, k + contagem)? as usize;
    if n > MAIS_ACONTECIMENTOS || (0..n).any(|i| d.get(k + primeiro + i * ACONTECIMENTO) != Some(&marca)) {
        return None;
    }
    let depois = k + primeiro + n * ACONTECIMENTO;
    let w = depois + 20;
    // onde estão a equipa, o salário e a situação
    let (tamanho, equipa, libras, situ) = if fm20 { (22, 8, 12, 18) } else { (28, 9, 17, 24) };
    let r = d.get(w..w + tamanho)?;
    let fecho = if fm20 { r[16] == 1 && r[17] == 0 } else { u32_em(d, w + 13)? == 0 && r[21] == 1 && r[23] == 0 };
    if FmDate::read(d, w).is_none() || !fecho {
        return None;
    }
    let renovado = data(d, depois + 1).unwrap_or_else(|| inicio.clone());
    let situ = &r[situ..situ + 4];
    Some(Contrato { equipa: u32_em(d, w + equipa)?, inicio, renovado, fim, libras_por_semana: u32_em(d, w + libras)?, situacao: situacao(situ), estatuto: d[k + 8], cedido: situ == if fm20 { [1, 255, 255, 255] } else { [1, 0, 0, 0] }, onde: k, fm20 })
}

/// Todos os contratos entre `de` e `ate`, também os que já acabaram e os que ainda não começaram.
pub fn todos(d: &[u8], de: usize, ate: usize, fm20: bool) -> Vec<Contrato> {
    (de + 8..ate.min(d.len())).filter_map(|k| contrato_em(&d[..ate.min(d.len())], k, false, fm20)).collect()
}

/// O contrato já começado e sem data de fim com este clube, se for um só. O jogo mostra "-" em "Expira" e, no salário,
/// o que o save tem ou "N/D" quando é zero.
pub fn sem_termo(d: &[u8], de: usize, ate: usize, hoje: &str, clube: u32, clubes: Option<&ClubTable>, fm20: bool) -> Option<Contrato> {
    let d = &d[..ate.min(d.len())];
    let mut l = (de + 8..d.len()).filter_map(|k| contrato_em(d, k, true, fm20)).filter(|c| {
        c.fim.is_empty() && c.inicio.as_str() <= hoje && c.situacao == Situacao::DoClube && clubes.and_then(|t| t.team(c.equipa)).is_some_and(|x| x.0.uid == clube)
    });
    l.next().filter(|_| l.next().is_none())
}

/// Os que já começaram e ainda não acabaram.
pub fn em_vigor(d: &[u8], de: usize, ate: usize, hoje: &str, fm20: bool) -> Vec<Contrato> {
    todos(d, de, ate, fm20).into_iter().filter(|c| c.vigora(hoje)).collect()
}

/// FM27: o contrato com o clube de um jogador emprestado a outro conta como do clube.
pub fn recuperar_emprestados(l: &mut [Contrato]) {
    l.iter_mut().filter(|c| c.cedido && c.situacao == Situacao::Outra).for_each(|c| c.situacao = Situacao::DoClube);
}

/// O contrato com o clube a que o jogador pertence. Se houver mais do que um, não se adivinha.
pub fn do_clube<'a>(l: &'a [Contrato], clube: u32, clubes: Option<&ClubTable>) -> Option<&'a Contrato> {
    unico(l.iter().filter(|c| c.situacao == Situacao::DoClube && clubes.and_then(|t| t.team(c.equipa)).is_some_and(|x| x.0.uid == clube)))
}

/// A sub-23 ou a sub-19 a que o clube o entregou, mesmo que seja da principal ou esteja emprestado: é a etiqueta
/// S-23 ou S-19 do jogo, e põe-no na lista dessa equipa. `None` se só joga pela sua.
pub fn outra_equipa(d: &[u8], c: &Contrato) -> Option<u32> {
    u32_em(d, c.onde - 4).filter(|e| *e != u32::MAX)
}

/// O jogador é da equipa B, e não do plantel: assinou pelos dois no mesmo dia. Quem subiu da equipa B
/// tem com o clube um contrato mais recente.
pub fn e_da_equipa_b(l: &[Contrato], nosso: &Contrato) -> bool {
    l.iter().any(|c| c.situacao == Situacao::EquipaB && c.equipa != nosso.equipa && c.inicio == nosso.inicio)
}

pub fn emprestimo(l: &[Contrato]) -> Option<&Contrato> {
    unico(l.iter().filter(|c| c.situacao == Situacao::Emprestimo))
}

/// O contrato de quem é de outro clube: o que se sabe e, no que ficar vazio, porquê.
#[derive(Debug, Default, PartialEq)]
pub struct DeFora {
    pub fim: Option<String>,
    pub libras_por_semana: Option<u32>,
    pub motivo: Option<&'static str>,
}

/// `clube` é onde o jogador joga. Um emprestado e um da equipa B têm dois contratos, e o jogo mostra o do clube a
/// que pertencem. `l` traz também os que já não vigoram; `clube_de` dá o clube de uma equipa.
pub fn de_fora(l: &[Contrato], clube: Option<u32>, clube_de: impl Fn(u32) -> Option<u32>, hoje: &str) -> DeFora {
    let falta = |motivo| DeFora { motivo: Some(motivo), ..Default::default() };
    let todo = |c: &Contrato| DeFora { fim: Some(c.fim.clone()), libras_por_semana: Some(c.libras_por_semana), motivo: None };
    let Some(clube) = clube else { return falta("Sem clube") };
    let em_vigor: Vec<Contrato> = l.iter().filter(|c| c.vigora(hoje)).cloned().collect();
    let dele = |c: &&Contrato| clube_de(c.equipa) == Some(clube);
    let do_clube = || em_vigor.iter().filter(|c| c.situacao == Situacao::DoClube);
    if let Some(c) = unico(do_clube().filter(dele)) {
        return todo(c);
    }
    let Some(principal) = unico(do_clube()) else { return falta("O save não traz um só contrato em vigor com fim marcado") };
    // o da equipa B pode já ter acabado com o jogador ainda lá
    let da_b = || l.iter().filter(|c| c.situacao == Situacao::EquipaB && c.inicio == principal.inicio).any(|c| dele(&c));
    if emprestimo(&em_vigor).filter(dele).is_some() || da_b() {
        return todo(principal);
    }
    falta("O contrato em vigor é com outro clube")
}

fn unico<'a>(mut l: impl Iterator<Item = &'a Contrato>) -> Option<&'a Contrato> {
    l.next().filter(|_| l.next().is_none())
}

/// Número da camisola no clube a que pertence, com ou sem empréstimo. Está na ligação do jogador à equipa:
///
/// ```text
/// p-24     data · 3 bytes · i8 camisola · 11 bytes · data 1/1/1900 (no FM27 pode ser outra) · 1 byte
/// p        u32 número da pessoa · u32 equipa
/// ```
///
/// -1 é sem número. Abaixo disso o número vem escrito como -2 menos ele; o jogo mostra-o da mesma maneira.
///
/// No FM20 falta o byte a seguir à data 1/1/1900.
pub fn camisola(registo: &[u8], pessoa: u32, equipa: u32, fm27: bool, fm20: bool) -> Option<u8> {
    const SEM_DATA: [u8; 4] = [1, 0, 0x6c, 7];
    let par = [pessoa.to_le_bytes(), equipa.to_le_bytes()].concat();
    let falta = usize::from(fm20);
    let mut l = memchr::memmem::find_iter(registo, &par).filter(|&p| p >= 24 && if fm27 { FmDate::read(registo, p - 5).is_some() } else { registo[p + falta - 5..p + falta - 1] == SEM_DATA } && data(registo, p + falta - 24).is_some());
    let p = l.next()?;
    if l.next().is_some() {
        return None;
    }
    let v = registo[p + falta - 17] as i8 as i16;
    u8::try_from(if v < -1 { -2 - v } else { v }).ok().filter(|n| (1..=99).contains(n))
}

/// Prémios e cláusulas de um contrato, em libras.
#[derive(Debug, Clone, PartialEq)]
pub struct Condicoes {
    /// Prestação semanal do prémio de lealdade, paga até ao fim do contrato.
    pub lealdade_por_semana: u32,
    pub clausulas: Vec<Clausula>,
    /// Prémio por vencer uma competição. O número dela é interno do save e não sei o nome.
    pub por_competicao: Vec<u32>,
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Clausula {
    pub tipo: u16,
    /// Percentagem, jogos, golos ou anos, conforme o tipo.
    pub numero: Option<u16>,
    pub libras: Option<u32>,
}

/// As condições vêm logo antes do contrato e lêem-se de trás para a frente, a acabar em `k-28`:
///
/// ```text
/// 05 00 · u8 tipo · u32 lealdade · 2 × u32 (comissão do agente, total e por pagar) · data
/// 8 × FF (ou u32 equipa · 4 × 00) · 00 00 00 · u8 n · n × (u32 libras · u16 número · u16 tipo)
/// u8 m · m × 31 bytes (01 00 01 00 6c 07 · u32 competição · u32 libras · ...) · 00 · 00
/// ```
///
/// A estrutura vem do fmsave (FM26); no FM24 o fecho tem menos um byte. Se houver mais do que uma leitura
/// possível, ou uma lista que nunca vi preenchida, não sai nada.
pub fn condicoes(d: &[u8], c: &Contrato, fm27: bool) -> Option<Condicoes> {
    const POR_COMPETICAO: usize = 31;
    const PREFIXO: [u8; 6] = [1, 0, 1, 0, 0x6c, 7];
    const MAIS_LISTAS: usize = 32;
    if c.fm20 {
        return condicoes_fm20(d, c);
    }
    let fim = c.onde.checked_sub(28)?;
    if d.get(fim..fim + 2)? != [0, 0] || d[fim + 3..fim + 8] != MARCA || d[fim.checked_sub(2)?..fim] != [0, 0] {
        return None;
    }
    // o FM27 tem mais um zero entre as cláusulas e a lista por competição
    let folga = if fm27 { 1 } else { 0 };
    let mut achadas = vec![];
    for m in 0..=MAIS_LISTAS {
        let Some(lista) = (fim - 2).checked_sub(m * POR_COMPETICAO + 1) else { break };
        let itens = || d[lista + 1..fim - 2].chunks_exact(POR_COMPETICAO);
        // no FM27 ainda não vi a lista por competição preenchida: só se aceita vazia
        if d[lista] as usize != m || itens().any(|i| i[..6] != PREFIXO) || fm27 && m != 0 {
            continue;
        }
        for n in 0..=MAIS_LISTAS {
            let Some(acaba) = lista.checked_sub(folga).filter(|a| d[*a..lista].iter().all(|z| *z == 0)) else { break };
            let Some(b) = acaba.checked_sub(8 * n).filter(|b| *b >= 31) else { break };
            let (marca, zeros) = (&d[b - 12..b - 4], &d[b - 4..b - 1]);
            let equipa = marca[4..] == [0; 4] && marca[..4] != [0; 4] && marca[..4] != [255; 4];
            if d[b - 1] as usize != n || zeros != [0; 3] || !(marca == [255; 8] || equipa) || d[b - 31..b - 29] != [5, 0] {
                continue;
            }
            let clausulas = d[b..acaba].chunks_exact(8).map(|x| Clausula {
                libras: u32_em(x, 0).filter(|v| *v != u32::MAX),
                numero: Some(u16::from_le_bytes([x[4], x[5]])).filter(|v| *v != u16::MAX),
                tipo: u16::from_le_bytes([x[6], x[7]]),
            });
            achadas.push(Condicoes { lealdade_por_semana: u32_em(d, c.onde - 12)?, clausulas: clausulas.collect(), por_competicao: itens().filter_map(|i| u32_em(i, 10)).collect() });
        }
    }
    achadas.pop().filter(|_| achadas.is_empty())
}

/// FM20: a mesma lista de cláusulas, `u8 n · n × 8 bytes`, depois de `4 × FF · 00 00` (no lugar das 8 × FF) e a acabar em
/// `k-29`. Seguem-se `6 × 00 · FF · 01 04 00 00 00`. A lista por competição ainda não a vi preenchida.
fn condicoes_fm20(d: &[u8], c: &Contrato) -> Option<Condicoes> {
    let fim = c.onde.checked_sub(29)?;
    if d.get(fim..fim + 5)? != [0; 5] || d[fim + 6..fim + 11] != MARCA_FM20 {
        return None;
    }
    let mut achadas = vec![];
    for n in 0..=32 {
        let Some(b) = fim.checked_sub(8 * n).filter(|b| *b >= 7) else { break };
        if d[b - 1] as usize != n || d[b - 3..b - 1] != [0; 2] || d[b - 7..b - 3] != [255; 4] {
            continue;
        }
        let clausulas = d[b..fim].chunks_exact(8).map(|x| Clausula {
            libras: u32_em(x, 0).filter(|v| *v != u32::MAX),
            numero: Some(u16::from_le_bytes([x[4], x[5]])).filter(|v| *v != u16::MAX),
            tipo: u16::from_le_bytes([x[6], x[7]]),
        });
        achadas.push(Condicoes { lealdade_por_semana: u32_em(d, c.onde - 12)?, clausulas: clausulas.collect(), por_competicao: vec![] });
    }
    achadas.pop().filter(|_| achadas.is_empty())
}

/// Tempo de jogo acordado, com as palavras do jogo. Os dos mais novos (10, 11 e 13) ainda não vi escritos.
pub fn estatuto(codigo: u8, fm27: bool) -> Option<&'static str> {
    // o FM27 mudou um nome e trouxe os dos guarda-redes; só entram os que vi escritos por inteiro no ecrã
    if fm27 {
        match codigo {
            7 => return Some("Jogador Secundário"),
            9 => return Some("Reserva de Emergência"),
            15 => return Some("Guarda-redes Titular"),
            _ => {}
        }
    }
    Some(match codigo {
        1 => "Estrela",
        2 => "Jogador Importante",
        3 => "Titular Regular",
        4 => "Jogador do Plantel",
        5 => "Suplente de Impacto",
        7 => "Jogador de Grupo",
        20 => "Suplente",
        _ => return None,
    })
}

/// Uma linha dos prémios ou das cláusulas, como no ecrã do contrato.
#[derive(Debug, Clone, PartialEq, serde::Serialize)]
pub struct Linha {
    pub premio: bool,
    pub nome: &'static str,
    pub valor: String,
}

const INVISIVEL: Clausula = Clausula { tipo: 63, numero: None, libras: None };

/// O que não sei ler não aparece; quantas ficaram por ler vem no segundo valor.
pub fn escrever(c: &Condicoes, semanas: u32, taxa: f32) -> (Vec<Linha>, usize) {
    let euros = |v: u32| euros_no_ecra(v as f64 * taxa as f64);
    let premio = |nome, v| Linha { premio: true, nome, valor: euros(v) };
    let mut l = vec![];
    let resto = c.lealdade_por_semana as f64 * semanas as f64;
    if resto > 0.0 {
        l.push(Linha { premio: true, nome: "Prémio de lealdade por pagar", valor: euros_no_ecra(resto * taxa as f64) });
    }
    l.extend(c.por_competicao.iter().map(|&v| premio("Vencer uma competição", v)));
    let mut por_ler = 0;
    for x in &c.clausulas {
        // vem sem número nem valor, e o ecrã do contrato não mostra nada por ela
        if *x == INVISIVEL {
            continue;
        }
        let clausula = |nome, valor| Some(Linha { premio: false, nome, valor });
        let linha = match (x.tipo, x.numero, x.libras) {
            (32, None, Some(v)) => Some(premio("Bónus por presença", v)),
            (33, None, Some(v)) => Some(premio("Bónus por golo marcado", v)),
            (34, None, Some(v)) => Some(premio("Jogo sem sofrer golos", v)),
            (35, None, Some(v)) => Some(premio("Equipa do ano (divisão)", v)),
            (38, None, Some(v)) => Some(premio("Suplente não utilizado", v)),
            (39, None, Some(v)) => Some(premio("Prémio por assistência", v)),
            (0, None, Some(v)) => clausula("Cláusula de rescisão", euros(v)),
            (3, Some(n), _) => clausula("Aumento salarial anual", format!("{n}%")),
            (8, Some(n), _) => clausula("Percentagem de uma venda futura", format!("{n}%")),
            (10, Some(n), Some(v)) => clausula("Bónus de época por golos", format!("{n} ({})", euros(v))),
            (13, Some(n), Some(v)) => clausula("Salário após jogos", format!("{} p/s depois de {n} jogos", euros(v))),
            (19, Some(n), Some(v)) => clausula("Salário após jogos pela selecção", format!("{} p/s depois de {n} jogos", euros(v))),
            (15, Some(n), None) => clausula("Redução salarial por descida", format!("{n}%")),
            (22, Some(n), _) => clausula("Opção de prolongar pelo clube", format!("{n} {}", if n == 1 { "ano" } else { "anos" })),
            (40, Some(n), Some(v)) => clausula("Bónus de época por assistências", format!("{n} ({})", euros(v))),
            (41, Some(n), Some(v)) => clausula("Bónus de época por golos e assistências", format!("{n} ({})", euros(v))),
            _ => None,
        };
        por_ler += linha.is_none() as usize;
        l.extend(linha);
    }
    l.sort_by_key(|x| !x.premio);
    (l, por_ler)
}

/// Euros por libra neste save, tal como está na tabela de moedas do jogo.
pub fn euros_por_libra(d: &[u8]) -> Option<f32> {
    // o nome comprido muda («European Euro» no FM24, «Euro» no FM27): vale o nome curto
    const MOEDA: &[u8] = b"\x04\0\0\0Euro\0\0\0\0";
    const SIMBOLO: &[u8] = b"\x03\0\0\0\xe2\x82\xac";
    let mut l = memchr::memmem::find_iter(d, MOEDA);
    let o = l.next()? + MOEDA.len();
    if l.next().is_some() || d.get(o..o + SIMBOLO.len())? != SIMBOLO {
        return None;
    }
    let o = o + SIMBOLO.len();
    Some(f32::from_le_bytes(d.get(o..o + 4)?.try_into().ok()?)).filter(|t| (0.5..3.0).contains(t))
}

/// Arredondamento do dinheiro no ecrã: de, até e de quanto em quanto, em euros. É o mesmo nos salários, nas
/// cláusulas e nas transferências. De mil em mil vezes é parecido, mas não igual: 233 € dá 230 e 203.952 € dá 205.000.
/// Cada passo foi visto no jogo; o limite é o número redondo entre os últimos valores vistos com um e com outro.
const PASSOS: [(f64, f64, f64); 14] = [
    (0.0, 100.0, 5.0),       // até 65
    (100.0, 250.0, 10.0),    // de 146 a 241
    (250.0, 1_000.0, 25.0),
    (1_000.0, 5_000.0, 100.0),
    (5_000.0, 20_000.0, 250.0),
    (20_000.0, 50_000.0, 500.0),
    (50_000.0, 100_000.0, 1_000.0),
    (100_000.0, 250_000.0, 5_000.0),
    (250_000.0, 1_000_000.0, 25_000.0),
    (1_180_000.0, 4_300_000.0, 100_000.0),
    (6_000_000.0, 20_000_000.0, 250_000.0),
    (20_000_000.0, 50_000_000.0, 500_000.0),
    (50_000_000.0, 85_000_000.0, 1_000_000.0),
    (100_000_000.0, 140_000_000.0, 5_000_000.0),
];

/// Entre dois intervalos confirmados só sai se ambos derem o mesmo.
/// Arredonda-se primeiro ao euro: 4.249,7 € aparece no jogo como 4.300 €.
fn arredondar(euros: f64) -> Option<u64> {
    let euros = euros.round();
    let a = |passo: f64| ((euros / passo + 0.5).floor() * passo) as u64;
    let i = PASSOS.iter().position(|p| euros <= p.1)?;
    let v = a(PASSOS[i].2);
    (euros >= PASSOS[i].0 || i > 0 && a(PASSOS[i - 1].2) == v).then_some(v)
}

/// "47.500 €". Onde não sei como o jogo arredonda sai o valor exacto.
fn euros_no_ecra(euros: f64) -> String {
    format!("{} €", com_pontos(arredondar(euros).unwrap_or(euros.round() as u64)))
}

/// Salário por semana como o jogo o mostra.
pub fn como_no_ecra(libras: u32, taxa: f32) -> Option<String> {
    let v = arredondar(libras as f64 * taxa as f64).filter(|v| *v > 0)?;
    Some(format!("{}\u{a0}€ p/s", com_pontos(v)))
}

/// Valor de uma transferência como o jogo o mostra: "13,75M €", "825m €", "625 €".
/// Fora do que está confirmado sai o valor exacto, "5.100.000 €", que também é verdadeiro.
pub fn valor_no_ecra(libras: u32, taxa: f32) -> String {
    let euros = libras as f64 * taxa as f64;
    arredondar(euros).map_or_else(|| format!("{} €", com_pontos(euros.round() as u64)), abreviado)
}

/// Valor estimado do jogador. No jogo é um intervalo; aqui sai um só número, por isso onde não sei
/// como o jogo arredonda ficam dois algarismos, para não parecer mais certo do que é.
pub fn valor_estimado(libras: u32, taxa: f32) -> String {
    let euros = libras as f64 * taxa as f64;
    let passo = 10f64.powi(euros.max(1.0).log10() as i32 - 1).max(1.0);
    abreviado(arredondar(euros).unwrap_or(((euros / passo).round() * passo) as u64))
}

/// "13,75M €", "825m €", "625 €".
fn abreviado(v: u64) -> String {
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
        assert_eq!(l(1_100_000).as_deref(), Some("1.100.000\u{a0}€ p/s"));
        assert_eq!(l(1_140_000), None);
        assert_eq!(l(150_000_000), None);
        // dos dois lados de cada limite
        for (v, t) in [(146, "150"), (155, "160"), (233, "230"), (4_926, "4.900"), (5_096, "5.000"), (5_248, "5.250"), (203_952, "205.000"), (240_979, "240.000")] {
            assert_eq!(l(v), Some(format!("{t}\u{a0}€ p/s")));
        }
        // primeiro ao euro: 4.249,7 passa a 4.250
        assert_eq!(como_no_ecra(3_644, 1.166_228_9).as_deref(), Some("4.300\u{a0}€ p/s"));
        // de 250 a 2.400
        for (v, t) in [(289, "300"), (1_092, "1.100"), (1_165, "1.200"), (1_459, "1.500"), (479, "475"), (559, "550"), (1_373, "1.400"), (1_749, "1.700")] {
            assert_eq!(l(v), Some(format!("{t}\u{a0}€ p/s")));
        }
    }

    #[test]
    fn valores_de_transferencias_como_no_jogo() {
        for (v, t) in [(636, "625 €"), (2_776, "2,8m €"), (38_770, "39m €"), (560_858, "550m €"), (1_451_372, "1,5M €"), (13_838_315, "13,75M €"), (20_264_002, "20,5M €"), (139_765_434, "140M €"), (10_063_596, "10M €")] {
            assert_eq!(valor_no_ecra(v, 1.0), t);
        }
        // sem confirmação, o exacto
        assert_eq!(valor_no_ecra(5_223_456, 1.0), "5.223.456 €");
        // o estimado nunca sai ao euro
        for (v, t) in [(13_838_315, "13,75M €"), (5_223_456, "5,2M €"), (94_349_349, "94M €"), (212_345_678, "210M €"), (212, "210 €")] {
            assert_eq!(valor_estimado(v, 1.0), t);
        }
    }

    /// Cabeçalho, 3 cláusulas (uma que não conheço), `m` prémios por competição e o princípio do contrato.
    fn bloco(m: u8) -> (Vec<u8>, Contrato) {
        let mut v = vec![9; 50];
        v.extend([5, 0, 1]);
        [8_000_000u32, 7, 7].iter().for_each(|x| v.extend(x.to_le_bytes()));
        v.extend([1, 0, 0xf0, 7]);
        v.extend([255; 8]);
        v.extend([0, 0, 0, 3]);
        for (l, n, t) in [(47_486u32, u16::MAX, 32u16), (u32::MAX, 10, 3), (5, 5, 999)] {
            v.extend(l.to_le_bytes());
            v.extend(n.to_le_bytes());
            v.extend(t.to_le_bytes());
        }
        v.push(m);
        for _ in 0..m {
            v.extend([1, 0, 1, 0, 0x6c, 7, 127, 2, 0, 0]);
            v.extend(1_187_170u32.to_le_bytes());
            v.extend([255; 17]);
        }
        v.extend([0, 0]);
        let onde = v.len() + 28;
        v.extend([0, 0, 0, 3, 4, 0, 0, 0]);
        v.resize(onde + 20, 0);
        v[onde - 12..onde - 8].copy_from_slice(&40_000u32.to_le_bytes());
        let c = Contrato { equipa: 1, inicio: String::new(), renovado: String::new(), fim: String::new(), libras_por_semana: 1, situacao: Situacao::DoClube, estatuto: 1, cedido: false, onde, fm20: false };
        (v, c)
    }

    #[test]
    fn no_fm27_ha_um_zero_a_mais_antes_da_lista_por_competicao() {
        let (mut d, mut c) = bloco(0);
        // o zero vai entre a última cláusula e a contagem da lista, que são os três bytes antes do fecho
        d.insert(c.onde - 28 - 3, 0);
        c.onde += 1;
        assert_eq!(condicoes(&d, &c, true).unwrap().clausulas.len(), 3);
        assert_eq!(condicoes(&d, &c, false), None);
        assert_eq!((estatuto(7, false), estatuto(7, true), estatuto(15, false)), (Some("Jogador de Grupo"), Some("Jogador Secundário"), None));
    }

    #[test]
    fn premios_e_clausulas_do_contrato() {
        for m in [0, 2] {
            let (d, c) = bloco(m);
            let x = condicoes(&d, &c, false).unwrap();
            assert_eq!((x.lealdade_por_semana, x.clausulas.len(), x.por_competicao.len()), (40_000, 3, m as usize));
            let (l, por_ler) = escrever(&x, 100, 1.0);
            let t: Vec<_> = l.iter().map(|x| (x.premio, x.nome, x.valor.as_str())).collect();
            assert_eq!(t[0], (true, "Prémio de lealdade por pagar", "4.000.000 €"));
            assert_eq!(t[t.len() - 2..], [(true, "Bónus por presença", "47.500 €"), (false, "Aumento salarial anual", "10%")]);
            assert_eq!((t.iter().filter(|x| x.2 == "1.200.000 €").count(), por_ler), (m as usize, 1));
        }
        // uma lista que nunca vi preenchida, ou um fecho diferente: não sai nada
        let (mut d, c) = bloco(0);
        d[c.onde - 30] = 1;
        assert_eq!(condicoes(&d, &c, false), None);
    }

    fn um(equipa: u32, fim: &str, libras_por_semana: u32, situacao: Situacao) -> Contrato {
        Contrato { equipa, inicio: "2030-01-01".into(), renovado: "2030-01-01".into(), fim: fim.into(), libras_por_semana, situacao, estatuto: 1, cedido: false, onde: 0, fm20: false }
    }

    #[test]
    fn contrato_de_quem_e_de_outro_clube() {
        use Situacao::*;
        // cada equipa é o seu clube
        let ler = |l: &[Contrato], clube| {
            let x = de_fora(l, clube, Some, "2032-02-01");
            (x.fim, x.libras_por_semana, x.motivo)
        };
        let tudo = |fim: &str, v| (Some(fim.to_string()), Some(v), None);
        assert_eq!(ler(&[um(1, "2034-06-30", 100, DoClube)], Some(1)), tudo("2034-06-30", 100));
        // emprestado: o do clube a que pertence, e não o do empréstimo
        assert_eq!(ler(&[um(1, "2034-06-30", 100, DoClube), um(2, "2032-06-30", 50, Emprestimo)], Some(2)), tudo("2034-06-30", 100));
        // da equipa B: o do clube principal, mesmo que o outro já tenha acabado
        for fim in ["2034-06-30", "2033-06-30", "2031-06-30"] {
            assert_eq!(ler(&[um(1, "2034-06-30", 100, DoClube), um(2, fim, 50, EquipaB)], Some(2)), tudo("2034-06-30", 100));
        }
        // o que não se sabe fica vazio, com o motivo
        for (l, clube) in [
            (vec![um(1, "2034-06-30", 100, DoClube)], None),
            (vec![um(1, "2034-06-30", 100, DoClube)], Some(2)),
            (vec![um(2, "2032-06-30", 50, Emprestimo)], Some(2)),
            (vec![um(1, "2034-06-30", 100, DoClube), um(1, "2035-06-30", 90, DoClube)], Some(1)),
            (vec![um(1, "2031-06-30", 100, DoClube)], Some(1)),
        ] {
            let (fim, libras, motivo) = ler(&l, clube);
            assert!(fim.is_none() && libras.is_none() && motivo.is_some());
        }
    }

    #[test]
    fn contrato_com_o_salario_de_antes_de_mudar_de_divisao() {
        let mut d = vec![0; 60];
        d[60 - 25..60 - 20].copy_from_slice(&MARCA);
        d[60 - 8..60 - 4].copy_from_slice(&133u32.to_le_bytes());
        let dia = |d: &mut Vec<u8>, n: u16, ano: u16| [n, ano].iter().for_each(|x| d.extend(x.to_le_bytes()));
        dia(&mut d, 181, 2033);
        dia(&mut d, 183, 2029);
        d.extend([0; 30]);
        dia(&mut d, 1, 1900);
        d.extend([0; 5]);
        [7u32, 0, 100].iter().for_each(|x| d.extend(x.to_le_bytes()));
        d.extend([1, 0, 0, 255, 255, 255, 255]);
        let c = todos(&d, 0, d.len(), false);
        assert_eq!(c.iter().map(|c| (c.fim.as_str(), c.libras_por_semana, c.situacao)).collect::<Vec<_>>(), [("2033-06-30", 100, Situacao::DoClube)]);
        assert_eq!((c[0].inicio.as_str(), c[0].renovado.as_str()), ("2029-07-02", "2029-07-02"));
        // renovado depois: o início do ecrã muda, o do primeiro contrato fica
        d[60 + 19..60 + 23].copy_from_slice(&[1, 0, 0xef, 7]);
        let c = todos(&d, 0, d.len(), false);
        assert_eq!((c[0].inicio.as_str(), c[0].renovado.as_str()), ("2029-07-02", "2031-01-01"));
        // sem data de fim não conta como contrato lido, mas sabe-se que existe
        let mut s = d.clone();
        s[60..64].copy_from_slice(&[1, 0, 0x6c, 7]);
        assert!(todos(&s, 0, s.len(), false).is_empty());
        assert_eq!(contrato_em(&s, 60, true, false).map(|c| (c.fim, c.libras_por_semana)), Some((String::new(), 100)));
        // o da equipa B não a tem: vem logo depois do fecho do principal
        d[60 - 25] = 0;
        d[60 - 17..60 - 12].copy_from_slice(&[1, 0, 0, 255, 3]);
        assert_eq!(todos(&d, 0, d.len(), false).len(), 1);
        // sem a marca nem os FF não é um contrato
        d[60 - 17] = 0;
        assert!(todos(&d, 0, d.len(), false).is_empty());
    }

    #[test]
    fn contrato_e_clausulas_do_fm20() {
        let u = |v: u32| v.to_le_bytes();
        let data = |dia: u16, ano: u16| [dia.to_le_bytes(), ano.to_le_bytes()].concat();
        let mut d = vec![0x55u8; 40];
        // cláusulas: 4 × FF · 00 00 · n · lista, e o resto até à data do fim
        d.extend([255, 255, 255, 255, 0, 0, 1]);
        d.extend([u(700).as_slice(), &[255, 255, 32, 0]].concat());
        d.extend([0, 0, 0, 0, 0, 255, 1, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
        d.extend(u(300));
        d.extend([255; 8]);
        let k = d.len();
        d.extend(data(180, 2027));
        d.extend(data(182, 2022));
        d.extend([1, 1, 4, 0, 0]);
        d.extend(u(1));
        d.push(2);
        d.extend([0; 28]);
        d.push(0);
        d.extend(data(359, 2022));
        d.extend([0; 15]);
        d.extend(data(1, 1900));
        d.extend(u(9000));
        d.extend(u(777));
        d.extend(u(3700));
        d.extend([1, 0, 255, 255, 255, 255]);
        d.extend([0; 8]);
        let c = todos(&d, 0, d.len(), true);
        assert_eq!(c.len(), 1);
        assert_eq!(c[0].onde, k);
        assert_eq!((c[0].equipa, c[0].libras_por_semana, c[0].estatuto, c[0].situacao), (777, 3700, 1, Situacao::DoClube));
        let x = condicoes(&d, &c[0], false).unwrap();
        assert_eq!(x.lealdade_por_semana, 300);
        assert_eq!(x.clausulas, [Clausula { tipo: 32, numero: None, libras: Some(700) }]);
        assert!(todos(&d, 0, d.len(), false).is_empty());
    }
}
