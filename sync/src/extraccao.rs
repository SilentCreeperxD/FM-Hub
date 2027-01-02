//! Do save para uma extracção neutra, sem nada que o jogo esconda.

use crate::anteriores::{self, Anterior};
use crate::base_do_jogo;
use crate::calendario;
use crate::carreira::{self, Treinador};
use crate::castigos;
use crate::clinica::{self, Lesao};
use crate::contratos;
use crate::equipas;
use crate::estatisticas::{self, Epoca, Historial, Passada};
use crate::estrelas::{self, Estrelas};
use crate::hub;
use crate::contratos::{Contrato, Linha};
use crate::financas::{self, Financas, Totais};
use crate::identidade::{self, Identidade, Motivo};
use crate::leitura::Save;
use crate::observacao;
use crate::palmares::{self, Palmares};
use crate::tabela;
use crate::percurso::{self, EpocaNoClube, Escrita, Estatisticas, Historico};
use crate::pessoa;
use crate::premios::{self, Premio};
use crate::jogos_fm20;
use crate::jogos;
use crate::tacticas::{self, Tactica};
use crate::transferencias::{self, Tipo};
use crate::{erro, Erro, Resultado};
use fm_save_parser::bytes::u32_at;
use fm_save_parser::players::{self, NameLimits, Player};
use fm_save_parser::{clubs, layout, names, nations, version};
use serde::Serialize;
use std::collections::{BTreeMap, BTreeSet, HashMap};

pub const ESQUEMA: &str = "fmhub.sync.extraccao.v1";

/// Versões cujo registo da pessoa já foi confirmado. As outras só se abrem para investigar.
pub const VERSOES: &[u16] = &[20, 24, 27];

/// Atributo no leitor → coluna do FM HUB. O que não está aqui não sai do programa.
pub const ATRIBUTOS: [(&str, &str); 47] = [
    ("crossing", "Cruz"),
    ("dribbling", "Fnt"),
    ("finishing", "Fnl"),
    ("heading", "Cab"),
    ("long_shots", "Rem Lo"),
    ("marking", "Mar"),
    ("off_the_ball", "SB"),
    ("passing", "Pas"),
    ("penalty_taking", "Pen"),
    ("tackling", "Des"),
    ("vision", "Vis"),
    ("handling", "Jg Mãos"),
    ("aerial_reach", "Aer"),
    ("command_of_area", "Cmd"),
    ("communication", "Com"),
    ("kicking", "Pont"),
    ("throwing", "Lan"),
    ("anticipation", "Ant"),
    ("decisions", "Decis"),
    ("one_on_ones", "1x1"),
    ("positioning", "Pos"),
    ("reflexes", "Ref"),
    ("first_touch", "Pri"),
    ("technique", "Téc"),
    ("flair", "Imp"),
    ("corners", "Cnt"),
    ("teamwork", "Tr Eq"),
    ("work_rate", "In Tr"),
    ("long_throws", "LnçL"),
    ("eccentricity", "Exc"),
    ("rushing_out", "TSB"),
    ("tendency_to_punch", "Soc"),
    ("acceleration", "Acl"),
    ("free_kicks", "Liv"),
    ("strength", "For"),
    ("stamina", "Res"),
    ("pace", "Vel"),
    ("jumping_reach", "Imp#2"),
    ("leadership", "Lid"),
    ("balance", "Eql"),
    ("bravery", "Bra"),
    ("aggression", "Agr"),
    ("agility", "Agi"),
    ("natural_fitness", "AF"),
    ("determination", "Det"),
    ("composure", "Cmp"),
    ("concentration", "Cnc"),
];

#[derive(Debug, Serialize)]
pub struct Origem {
    pub sha256: String,
    pub bytes: u64,
    pub gravado_em: u64,
    pub titulo: String,
    pub versao_criacao: Option<String>,
    pub versao_gravacao: Option<String>,
    pub data_jogo: String,
}

/// Lidos do save mas ainda por validar contra o jogo. Nunca passam para a app.
#[derive(Debug, Serialize)]
pub struct Provisorio {
    pub entrada_clube: Option<String>,
    pub inicio_contrato: Option<String>,
    /// Libras por semana, como está no save.
    pub salario_gbp: Option<u32>,
    pub clube_do_emprestimo: Option<String>,
    pub fim_emprestimo: Option<String>,
    /// Só com `investigar`: o jogo mostra cores e palavras, não estes números.
    #[serde(rename = "posicoes_1_a_20", skip_serializing_if = "Option::is_none")]
    pub posicoes: Option<BTreeMap<&'static str, u8>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pes: Option<[u8; 2]>,
}

/// Uma final ganha e quem a jogou.
#[derive(Debug, Serialize)]
pub struct Final {
    pub prova: &'static str,
    /// Ano em que a época começa.
    pub ano: u16,
    pub data: String,
    pub jogaram: Vec<String>,
    pub capitao: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct Jogador {
    pub idu: String,
    /// 1 se for o capitão do plantel, 2 se for o subcapitão.
    pub capitao: Option<u8>,
    /// O nome verdadeiro.
    pub nome: Option<String>,
    /// O que o treinador lhe deu no jogo, e que o jogo mostra em vez do verdadeiro.
    pub alcunha: Option<String>,
    pub nascimento: Option<String>,
    pub idade: Option<u32>,
    pub nacionalidade: Option<&'static str>,
    /// Preferido, esquerdo e direito.
    pub pes: Option<[&'static str; 3]>,
    pub altura_cm: Option<u8>,
    pub peso_kg: Option<u8>,
    /// Como o jogo a escreve em português: "D/DA (DE), M (D)".
    pub posicao: String,
    pub clube: Option<String>,
    /// Pertence ao clube da carreira ou joga nele.
    pub do_plantel: bool,
    /// Tem contrato com o clube, mas é da equipa B, que o jogo mostra à parte.
    pub equipa_b: bool,
    /// Em que lista do clube o jogo o mostra, com o nome que a app lhe dá: a da sub-23 ou da sub-19 a que foi entregue ou,
    /// sem isso, a da equipa em que está. `None` se está emprestado sem equipa destinada ou se é outra equipa das camadas jovens.
    pub equipa: Option<&'static str>,
    /// Do contrato com o clube a que pertence, mesmo que esteja emprestado.
    pub fim_contrato: Option<String>,
    /// Porque é que o fim do contrato ou o salário de alguém do plantel ficou vazio.
    pub falta_no_contrato: Option<&'static str>,
    /// Euros por semana, arredondados como o jogo os mostra: "32.500 € p/s".
    pub salario: Option<String>,
    /// Tempo de jogo acordado no contrato, nas palavras do jogo.
    pub estatuto: Option<&'static str>,
    /// Prémios e cláusulas do mesmo contrato, em euros. Vazio também quando não os consegui ler.
    pub condicoes: Vec<Linha>,
    /// Cláusulas de um tipo que ainda não sei ler.
    pub clausulas_por_ler: usize,
    /// No clube a que pertence.
    pub camisola: Option<u8>,
    /// Quanto o jogo diz que vale, arredondado como ele. O ecrã mostra um intervalo que o contém, ou o preço que o clube pediu.
    pub valor: Option<String>,
    /// À-vontade em cada posição, como a app o guarda: 5 é natural, 1 é desajeitado.
    pub posicoes: BTreeMap<&'static str, u8>,
    /// Características, nas palavras do jogo. `None` se não as consegui ler.
    pub caracteristicas: Option<Vec<&'static str>>,
    /// Características que tem e ainda não sei nomear.
    pub caracteristicas_por_ler: u32,
    /// Estimativa das que o jogo mostra. Só quem é do plantel.
    pub estrelas: Option<Estrelas>,
    /// Só o plantel no FM27: `Some(None)` é sem castigo; com castigo, o dia em que foi aplicado.
    pub castigo: Option<Option<String>>,
    pub lesao: Option<Lesao>,
    pub premios: Vec<Premio>,
    /// As fases finais de selecções dos últimos jogos. Só quem é do plantel.
    pub torneios: Vec<jogos::Torneio>,
    /// Só guarda-redes do plantel: a maior série recente sem sofrer golos, e o ano em que essa época começa.
    pub seguidos: Option<(u32, u16)>,
    pub atributos: BTreeMap<&'static str, u8>,
    /// Da época actual.
    pub estatisticas: Option<Estatisticas>,
    /// Desde que a carreira começou.
    pub historico: Option<Historico>,
    pub provisorio: Provisorio,
}

/// Quem já jogou pelo clube e saiu. Só há os que o jogo ainda guarda: dos retirados pode não ficar registo.
#[derive(Debug, Serialize)]
pub struct Antigo {
    pub idu: String,
    pub nome: String,
    pub nascimento: Option<String>,
    pub nacionalidade: Option<&'static str>,
    pub posicao: String,
    /// Onde está agora.
    pub clube: Option<String>,
    /// Todos os jogos oficiais pelo clube, da época mais recente para a mais antiga.
    pub oficiais: Vec<EpocaNoClube>,
    pub premios: Vec<Premio>,
}

/// Quem está nas listas preferenciais do treinador ou já foi observado pelos olheiros dele. Só o que é público: nem atributos, nem salário.
#[derive(Debug, Serialize)]
pub struct Observado {
    pub idu: String,
    pub nome: String,
    pub nascimento: Option<String>,
    pub idade: Option<u32>,
    pub nacionalidade: Option<&'static str>,
    pub posicao: String,
    pub clube: Option<String>,
    pub fim_contrato: Option<String>,
    pub valor: Option<String>,
    pub salario: Option<String>,
    /// Porque é que o fim do contrato ou o salário ficou vazio, quando é por causa do contrato.
    pub falta_no_contrato: Option<&'static str>,
    /// Os 47 atributos à vista. A app só os mostra a quem joga com eles todos à vista.
    pub atributos: BTreeMap<&'static str, u8>,
    /// Nome da lista e dia em que lá entrou.
    pub listas: Vec<(String, String)>,
}

/// Uma entrada ou saída, escrita como no histórico de transferências do jogo.
#[derive(Debug, Clone, Serialize)]
pub struct Transferencia {
    pub idu: String,
    pub nome: String,
    pub data: String,
    pub entrada: bool,
    /// De onde veio ou para onde foi.
    pub clube: String,
    /// "70M €", "42M € (58M €)", "Empréstimo - 1,5M €", "Livre".
    pub valor: String,
}

/// Finanças em euros inteiros.
#[derive(Debug, Clone, Serialize)]
pub struct FinancasEmEuros {
    pub saldo: Option<i64>,
    pub lucro_mes: Option<i64>,
    pub lucro_epoca: Option<i64>,
    pub lucro_epoca_passada: Option<i64>,
    pub receita_mes: Option<i64>,
    pub despesa_mes: Option<i64>,
    pub orcamento_transferencias: i64,
    pub orcamento_salarios: i64,
    pub salarios: i64,
    pub receitas: [(&'static str, i64); 3],
    pub despesas: [(&'static str, i64); 3],
    pub meses: Vec<MesEmEuros>,
}

#[derive(Debug, Clone, Serialize)]
pub struct MesEmEuros {
    /// Último dia do mês.
    pub data: String,
    pub saldo: i64,
    pub lucro: i64,
    pub receita: i64,
    pub despesa: i64,
    pub orcamento_transferencias: i64,
    pub orcamento_salarios: i64,
    pub salarios: i64,
}

fn em_euros(f: &Financas, taxa: f32, hoje: &str) -> FinancasEmEuros {
    // o save guarda libras inteiras: face ao jogo, alguns valores ficam com 1 € de diferença
    let e = |v: i64| (v as f64 * taxa as f64).round() as i64;
    FinancasEmEuros {
        saldo: f.saldo.map(e),
        lucro_mes: f.mes.map(|t| e(t.lucro())),
        lucro_epoca: f.epoca.map(|t| e(t.lucro())),
        lucro_epoca_passada: f.epoca_passada.map(|t| e(t.lucro())),
        receita_mes: f.mes.map(|t| e(t.receita)),
        despesa_mes: f.mes.map(|t| e(t.despesa)),
        orcamento_transferencias: e(f.orcamento_transferencias),
        orcamento_salarios: e(f.orcamento_salarios),
        salarios: e(f.salarios),
        receitas: [("Receitas de Bilheteira", e(f.bilheteira)), ("Bilhetes Anuais", e(f.bilhetes_anuais)), ("Receitas Televisivas", e(f.televisao))],
        despesas: [("Salários de Jogadores", e(f.salarios_de_jogadores)), ("Prémios", e(f.premios)), ("Bónus de Fidelidade", e(f.bonus_de_fidelidade))],
        // no primeiro dia do mês, só sei que o jogo já fechou o anterior se as contas deste estiverem a zeros
        meses: if hoje.ends_with("-01") && f.mes != Some(Totais { receita: 0, despesa: 0 }) { vec![] } else { f.meses.iter().rev().zip(1..).filter_map(|(m, atras)| {
            Some(MesEmEuros {
                data: pessoa::fim_do_mes(hoje, atras)?,
                saldo: e(m.saldo),
                lucro: e(m.totais.lucro()),
                receita: e(m.totais.receita),
                despesa: e(m.totais.despesa),
                orcamento_transferencias: e(m.orcamento_transferencias),
                orcamento_salarios: e(m.orcamento_salarios),
                salarios: e(m.salarios),
            })
        }).collect::<Vec<_>>().into_iter().rev().collect() },
    }
}

#[derive(Debug, Default, Serialize)]
pub struct Diagnostico {
    pub jogadores_no_save: usize,
    /// Jogadores do save com IDU provado.
    pub com_identidade: usize,
    pub sem_registo: usize,
    pub ambiguas: usize,
    pub repetidas: usize,
    pub do_clube_sem_identidade: usize,
    /// Transferências do clube de quem não consegui saber o nome ou o outro clube.
    pub transferencias_incompletas: usize,
    /// Estão numa lista preferencial, mas não consegui saber quem são.
    pub observados_por_identificar: usize,
}

/// Material para decifrar o que falta sem precisar outra vez do save inteiro. Só com `investigar`.
/// Os registos vão em bruto, tal como estão no save, e por isso trazem também o que o jogo esconde.
#[derive(Debug, Serialize)]
pub struct Investigacao {
    /// Ficheiros da raiz do save e o seu tamanho.
    pub ficheiros: BTreeMap<String, u64>,
    /// IDU → bytes em hexadecimal, do início do bloco até ao jogador seguinte.
    pub registos: BTreeMap<String, String>,
    /// ID em falta → sítios onde aparece duas vezes seguidas.
    pub em_falta: BTreeMap<String, Vec<Ocorrencia>>,
}

#[derive(Debug, Serialize)]
pub struct Ocorrencia {
    /// Distância ao início do bloco de jogador anterior.
    pub distancia: Option<usize>,
    pub bytes: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct Liga {
    /// O ano em que a época começa.
    pub ano: u16,
    /// Se a época vai de um ano ao outro.
    pub cruzado: bool,
    pub tabela: tabela::Atual,
}

/// Uma equipa da tabela da liga.
#[derive(Debug, Clone, Serialize)]
pub struct Classificada {
    pub nome: String,
    pub nossa: bool,
    #[serde(flatten)]
    pub linha: tabela::Linha,
}

/// Um jogo da equipa principal na época em curso.
#[derive(Debug, Clone, Serialize)]
pub struct Marcado {
    pub data: String,
    pub casa: bool,
    pub adversario: String,
    /// Vazio se não reconheço a prova.
    pub prova: &'static str,
    /// Se é um jogo da liga da tabela.
    pub liga: bool,
    /// Os nossos golos e os deles.
    pub golos: Option<(u8, u8)>,
    /// O lugar do adversário na liga dele.
    pub lugar: Option<u32>,
    /// Os últimos jogos oficiais do adversário até à data do save, do mais antigo para o mais recente:
    /// `v`, `e` ou `d`. Vazio se não se conseguirem ler todos.
    pub forma: String,
}

/// Um jogo oficial já jogado, na época em curso, por uma equipa da liga ou por um adversário nosso.
#[derive(Debug, Clone, Serialize)]
pub struct Alheio {
    pub data: String,
    pub casa: String,
    pub fora: String,
    /// Os golos da casa e de fora.
    pub golos: (u8, u8),
    /// Vazio se não reconheço a prova.
    pub prova: &'static str,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, serde::Serialize)]
pub struct Moeda {
    pub libras: bool,
    /// A taxa do save. A app usa-a para somar valores guardados na outra moeda.
    pub euros_por_libra: Option<f32>,
}

/// Os campeonatos e taças do clube que o save guarda, com os nomes da base de dados do jogo.
#[derive(Debug, Clone, Default, Serialize)]
pub struct Titulos {
    /// De antes da carreira: por prova, os anos, do mais antigo para o mais recente.
    pub antigos: Vec<(String, Vec<String>)>,
    /// Da carreira, nas provas que o palmarés não cobre: prova e ano em que a época começa.
    pub carreira: Vec<(String, u16)>,
    /// As classificações nas ligas que o palmarés não sabe nomear.
    pub classificacoes: Vec<(String, palmares::Classificacao)>,
}

/// `com_palmares` diz se as provas que se reconhecem pelos resultados já vêm no palmarés.
fn titulos_do_clube(s: &Save, equipa: u32, clube: &dyn Fn(u32) -> Option<u32>, palmares: Option<&Palmares>) -> Option<Titulos> {
    let (titulos, todas) = palmares::titulos(s, equipa)?;
    let por_nomear = palmares.map(|p| p.por_nomear.as_slice()).unwrap_or_default();
    if titulos.is_empty() && por_nomear.is_empty() {
        return Some(Titulos::default());
    }
    let reconhecidas = palmares::nomes(s, clube);
    let quero = titulos.iter().map(|t| t.prova).chain(por_nomear.iter().map(|x| x.0)).collect();
    let da_base = crate::base_do_jogo::nomes_das_provas(27, &todas, &quero);
    if da_base.is_empty() {
        return None;
    }
    let mut v = Titulos::default();
    let mut antigos: BTreeMap<&str, BTreeSet<String>> = BTreeMap::new();
    for t in &titulos {
        // os nomes que a app já conhece ficam como estão
        let Some(nome) = reconhecidas.get(&t.prova).copied().or_else(|| da_base.get(&t.prova).map(String::as_str)) else { continue };
        // os das camadas jovens vêm no número da equipa principal, mas não são do palmarés do clube
        if nome.contains("Sub-") {
            continue;
        }
        if t.antigo {
            let epoca = if t.ano_civil { t.ano.to_string() } else { format!("{}/{:02}", t.ano, (t.ano + 1) % 100) };
            antigos.entry(nome).or_default().insert(epoca);
        } else if !(palmares.is_some() && reconhecidas.contains_key(&t.prova)) {
            v.carreira.push((nome.to_string(), t.ano));
        }
    }
    for (id, c) in por_nomear {
        let Some(nome) = da_base.get(id) else { continue };
        // o jogo nem sempre guarda o campeão da liga nos pódios: o 1.º lugar na tabela também é um título
        if c.lugar == 1 && !v.carreira.iter().any(|x| &x.0 == nome && x.1 == c.ano) {
            v.carreira.push((nome.clone(), c.ano));
        }
        v.classificacoes.push((nome.clone(), c.clone()));
    }
    v.antigos = antigos.into_iter().map(|(n, e)| (n.to_string(), e.into_iter().collect())).collect();
    // primeiro o que o clube mais ganhou
    v.antigos.sort_by(|a, b| b.1.len().cmp(&a.1.len()).then_with(|| a.0.cmp(&b.0)));
    Some(v)
}

#[derive(Debug, Serialize)]
pub struct Extraccao {
    /// A moeda em que o dinheiro foi escrito.
    pub moeda: Moeda,
    pub esquema: &'static str,
    pub programa: &'static str,
    pub origem: Origem,
    /// De quem é o save. `None` se não o consegui ler com certeza.
    pub treinador: Option<Treinador>,
    /// Igual em todos os saves da mesma carreira.
    pub carreira: Option<String>,
    pub clube: Option<String>,
    /// O ID dele na base do FM, e o de cada clube pelo nome. Um nome que dois clubes tenham fica com `None`.
    #[serde(skip)]
    pub clube_uid: Option<u32>,
    #[serde(skip)]
    pub clubes: HashMap<String, Option<u32>>,
    pub diagnostico: Diagnostico,
    /// IDs pedidos que não foram encontrados com identidade provada.
    pub em_falta: Vec<String>,
    pub jogadores: Vec<Jogador>,
    /// Do que tem mais jogos para o que tem menos.
    pub antigos: Vec<Antigo>,
    /// Pela ordem das listas do save. `None` se não as consegui procurar.
    pub observados: Option<Vec<Observado>>,
    /// Classificações e troféus do clube. `None` se não os consegui provar.
    pub palmares: Option<Palmares>,
    /// Os títulos do clube em qualquer país, no FM27. `None` sem a base de dados do jogo neste PC.
    pub titulos: Option<Titulos>,
    /// A liga da época em curso, tal como está no dia do save.
    pub liga: Option<Liga>,
    /// A tabela toda dessa liga. Vazia se não se souber o nome de alguma equipa.
    pub classificacao: Vec<Classificada>,
    /// Os jogos da época, pela data.
    pub calendario: Vec<Marcado>,
    pub outros: Vec<Alheio>,
    /// As da equipa principal.
    pub tacticas: Vec<Tactica>,
    /// As finais da Liga dos Campeões ganhas de que ainda se sabe quem jogou.
    pub finais: Vec<Final>,
    /// Consegui ler a lista de lesionados: quem não tem lesão está bom.
    pub lesoes_lidas: bool,
    pub transferencias: Vec<Transferencia>,
    pub financas: Option<FinancasEmEuros>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub investigacao: Option<Investigacao>,
}

#[derive(Debug, Default)]
pub struct Pedido {
    /// IDs que já estão no FM HUB.
    pub ids: BTreeSet<String>,
    /// Nome do clube no save. Sem ele, é o do treinador; sem esse, o da maioria dos `ids`.
    pub clube: Option<String>,
    pub investigar: bool,
    /// A carreira joga em libras: o dinheiro sai como o save o guarda, sem converter.
    pub libras: bool,
}

pub fn versao(s: &Save) -> Resultado<version::SaveVersion> {
    version::detect(&s.conteudo).map_err(|e| Erro(format!("Não reconheço a versão deste save ({e}).")))
}

fn clube_uid(p: &Player) -> Option<u32> {
    p.club.as_ref().map(|c| c.uid)
}

/// Clube de mais de metade dos jogadores pedidos.
fn clube_da_maioria<'a>(l: impl Iterator<Item = &'a Player>) -> Option<u32> {
    let mut m: BTreeMap<u32, usize> = BTreeMap::new();
    let mut n = 0;
    for c in l.filter_map(clube_uid) {
        *m.entry(c).or_default() += 1;
        n += 1;
    }
    m.into_iter().max_by_key(|x| x.1).filter(|x| x.1 * 2 > n).map(|x| x.0)
}

/// O valor em libras, depois do bloco do jogador.
const VALOR: usize = 92;
/// No FM27 está um byte mais à frente. O ecrã mostra um intervalo à volta dele.
const VALOR_FM27: usize = 93;
const VALOR_FM20: usize = 88;
/// O preço pedido pelo clube, em libras, ou `0xFFFFFFFF` se não há. O ecrã mostra-o no lugar do valor.
const PRECO_PEDIDO: usize = 149;

/// O campo só se aceita com os dois bytes que se lhe seguem: há registos mais curtos, onde isto seria outra coisa.
fn preco_pedido(d: &[u8], registo: usize) -> Option<u32> {
    let o = registo + PRECO_PEDIDO;
    (d.get(o + 4..o + 6)? == [7, 6]).then(|| u32_at(d, o))?
}

/// 300 milhões de libras, às vezes menos uns trocos, é o limite do jogo, para quem o clube não quer vender: não é um valor.
const LIMITE_DO_VALOR: u32 = 299_000_000;

fn valor_em_libras(p: &Player, x: &Contexto) -> Option<u32> {
    // no FM27 ainda não sei onde está o preço pedido
    // no FM20 também não
    let (pedido, valor) = if x.fm27 {
        (None, VALOR_FM27)
    } else if x.fm20 {
        (None, VALOR_FM20)
    } else {
        (preco_pedido(x.db, p.db_offset), VALOR)
    };
    [pedido, u32_at(x.db, p.db_offset + valor)].into_iter().flatten().find(|v| (1..1_000_000_000).contains(v))
}

/// Como o jogo o mostra, com o preço pedido à frente do estimado.
fn valor(p: &Player, x: &Contexto) -> Option<String> {
    Some(contratos::valor_estimado(valor_em_libras(p, x)?, x.euros_por_libra?))
}

/// Posição do leitor → posição da app.
const NO_CAMPO: [(&str, &str); 14] = [
    ("GK", "GR-C"), ("DL", "D-E"), ("DC", "D-C"), ("DR", "D-D"), ("WBL", "DA-E"), ("WBR", "DA-D"), ("DM", "MD-C"), ("ML", "M-E"), ("MC", "M-C"), ("MR", "M-D"), ("AML", "MO-E"), ("AMC", "MO-C"), ("AMR", "MO-D"), ("ST", "PL-C"),
];

/// As cores do jogo. Ele tem duas para o que a app chama desajeitado: laranja de 5 a 8 e vermelho de 2 a 4.
fn a_vontade(v: u8) -> Option<u8> {
    match v {
        18..=20 => Some(5),
        15..=17 => Some(4),
        12..=14 => Some(3),
        9..=11 => Some(2),
        2..=8 => Some(1),
        _ => None,
    }
}

/// Todos os ficheiros dos jogos trazem a mesma tabela; se o primeiro falhar, tenta mais alguns.
fn nomes_das_lesoes(s: &Save) -> HashMap<u16, String> {
    let jogos = s.conteudo.entries.iter().map(|e| e.file_name()).filter(|n| n.ends_with(".apm"));
    jogos.take(4).find_map(|n| clinica::nomes(&s.interno(&n).ok()?)).unwrap_or_default()
}

/// O jogo só escreve as posições com 15 ou mais, e junta com "/" as linhas seguidas com os mesmos lados.
pub fn posicao(valor: impl Fn(&str) -> u8) -> String {
    const LINHAS: [(&str, &str, &str, &str); 6] = [("D", "DR", "DL", "DC"), ("DA", "WBR", "WBL", ""), ("MD", "", "", "DM"), ("M", "MR", "ML", "MC"), ("MO", "AMR", "AML", "AMC"), ("PL", "", "", "ST")];
    let ha = |k: &str| !k.is_empty() && valor(k) >= 15;
    let mut grupos: Vec<(String, String)> = vec![];
    for (nome, d, e, c) in LINHAS {
        let lados: String = [(d, 'D'), (e, 'E'), (c, 'C')].into_iter().filter(|x| ha(x.0)).map(|x| x.1).collect();
        if lados.is_empty() {
            continue;
        }
        // MD e PL escrevem-se sempre à parte
        let sozinha = |n: &str| n == "MD" || n == "PL";
        match grupos.last_mut() {
            Some(g) if g.1 == lados && !sozinha(nome) && !sozinha(&g.0) => g.0 = format!("{}/{nome}", g.0),
            _ => grupos.push((nome.into(), lados)),
        }
    }
    let mut l: Vec<String> = grupos.into_iter().map(|(n, s)| if n == "MD" { n } else { format!("{n} ({s})") }).collect();
    if ha("GK") {
        l.insert(0, "GR".into());
    }
    l.join(", ")
}

/// O que é preciso, além do jogador, para ler os contratos.
struct Contexto<'a> {
    /// Formato do FM27: muda pormenores dos contratos, e o que ainda não foi conferido fica de fora.
    fm27: bool,
    /// Formato do FM20: contratos e valor noutro sítio.
    fm20: bool,
    db: &'a [u8],
    paises: &'a [u32],
    treinador: Option<Treinador>,
    clubes: Option<&'a clubs::ClubTable>,
    clube: Option<u32>,
    /// As equipas do clube da carreira.
    equipas: HashMap<u32, &'static str>,
    hoje: &'a str,
    euros_por_libra: Option<f32>,
    /// Onde começam os nomes de uma pessoa, entre duas posições.
    nomes: &'a dyn Fn(usize, usize) -> Option<usize>,
    epocas: Option<HashMap<u32, Epoca>>,
    historial: Option<Historial>,
    primeiro_ano: u16,
    /// Épocas de antes da carreira, por IDU, e os clubes pelo ID do jogo.
    anteriores: HashMap<u32, Vec<Anterior>>,
    clubes_por_id: HashMap<u32, &'a clubs::Club>,
    lesionados: Option<HashMap<u32, (String, String)>>,
    lesoes: HashMap<u16, String>,
    premios: HashMap<u32, Vec<Premio>>,
}

impl Contexto<'_> {
    /// A equipa é do clube da carreira.
    fn nossa(&self, equipa: u32) -> bool {
        self.clube.is_some() && self.clubes.and_then(|c| c.team(equipa)).map(|c| c.0.uid) == self.clube
    }

    fn nome_da_equipa(&self, equipa: u32) -> Option<String> {
        self.clubes?.team(equipa).and_then(|c| c.0.short_name.clone().or_else(|| c.0.name.clone()))
    }

    fn pais_da_equipa(&self, equipa: u32) -> Option<&'static str> {
        pessoa::pais(*self.paises.get(self.clubes?.team(equipa)?.0.nation_index? as usize)?)
    }
}

/// O número da pessoa de um jogador: o da identificação que está antes dele, mais um.
fn numero(d: &[u8], p: &Player) -> Option<u32> {
    u32_at(d, p.db_offset - identidade::INICIO_DO_BLOCO)?.checked_add(1)
}

/// As linhas do historial guardado e, no fim, as da época em curso.
fn passadas(p: &Player, fim: usize, epoca: Option<&Epoca>, x: &Contexto) -> Option<Vec<Passada>> {
    let mut l = match estatisticas::lista_da_pessoa(x.db, (x.nomes)(p.db_offset, fim)?) {
        Some(n) => x.historial.as_ref()?.lista(n)?,
        None => vec![],
    };
    if let (Some(e), Some(equipa)) = (epoca, p.club_id) {
        let equipa = equipa as u32;
        let (ano, mes) = (x.hoje.get(..4)?.parse::<u16>().ok()?, x.hoje.get(5..7)?.parse::<u8>().ok()?);
        let actual = |e: u32| if mes < 7 && x.pais_da_equipa(e).is_some_and(pessoa::de_um_ano_ao_outro) { ano - 1 } else { ano };
        let nova = |equipa, tipo, linha| Passada { equipa: Some(equipa), ano: actual(equipa), tipo, saida: None, emprestado: false, linha };
        let provas = [estatisticas::LIGA, estatisticas::TACA, estatisticas::CONTINENTAL];
        for (o, prova) in &e.outras {
            l.extend(provas.iter().filter_map(|t| Some(nova(*o, *t, prova[*t].filter(|l| l.jogos() > 0)?))));
        }
        l.extend(provas.iter().map(|t| nova(equipa, *t, e.propria[*t].unwrap_or_default())));
    }
    Some(l)
}

fn historico(l: &[Passada], x: &Contexto) -> Option<Historico> {
    let equipa = |e: u32| Some((x.nome_da_equipa(e)?, x.pais_da_equipa(e).is_some_and(pessoa::de_um_ano_ao_outro)));
    Some(percurso::historico(l, &Escrita { equipa: &equipa, euros_por_libra: x.euros_por_libra, primeiro_ano: x.primeiro_ano })).filter(|h| !h.epocas.is_empty())
}

/// O registo do jogador vai do bloco até à identificação que o fecha: o que vem depois já é de outra pessoa.
fn fim_do_registo(d: &[u8], p: &Player, idu: u32) -> usize {
    let par = [idu.to_le_bytes(), idu.to_le_bytes()].concat();
    memchr::memmem::find(&d[p.db_offset..], &par).map_or(p.db_offset, |x| p.db_offset + x.saturating_sub(4))
}

fn contratos_em_vigor(p: &Player, fim: usize, x: &Contexto) -> Vec<contratos::Contrato> {
    let mut l = contratos::em_vigor(x.db, p.db_offset, fim, x.hoje, x.fm20);
    if x.fm27 || x.fm20 {
        contratos::recuperar_emprestados(&mut l);
    }
    l
}

/// Os emprestados jogam noutro clube, mas pertencem ao nosso.
fn tem_contrato_com(p: &Player, idu: u32, x: &Contexto) -> bool {
    let contratos = contratos_em_vigor(p, fim_do_registo(x.db, p, idu), x);
    x.clube.is_some_and(|c| contratos::do_clube(&contratos, c, x.clubes).is_some())
}

/// Os clubes pelo ID que o jogo mostra. O leitor de origem dá a cada um o ID que fecha o registo anterior, tal como
/// nos jogadores ([`identidade`]): o verdadeiro é o da entrada seguinte.
fn clubes_por_id(t: &clubs::ClubTable) -> HashMap<u32, &clubs::Club> {
    t.clubs.windows(2).filter(|w| w[1].index == w[0].index + 1).map(|w| (w[1].uid, &w[0])).collect()
}

/// O ID que o jogo mostra, por nome: é por ele que se apanham os emblemas. Como em [`clubes_por_id`], é o da entrada
/// seguinte. Um nome que dois clubes tenham é o do que for do nosso país, se só um for; senão fica sem ID.
fn ids_por_nome(l: &[clubs::Club], pais: Option<u32>) -> HashMap<String, Option<u32>> {
    let mut m: HashMap<&str, Vec<usize>> = HashMap::new();
    for (i, c) in l.iter().enumerate() {
        for n in [&c.short_name, &c.name].into_iter().flatten() {
            let v = m.entry(n).or_default();
            if v.last() != Some(&i) {
                v.push(i);
            }
        }
    }
    m.into_iter()
        .map(|(n, v)| {
            let daqui: Vec<usize> = v.iter().copied().filter(|&i| pais.is_some() && l[i].nation_index == pais).collect();
            let um = match (v.len(), daqui.len()) {
                (1, _) => Some(v[0]),
                (_, 1) => Some(daqui[0]),
                _ => None,
            };
            (n.to_string(), um.and_then(|i| id_do_jogo(l, i)))
        })
        .collect()
}

fn id_do_jogo(l: &[clubs::Club], i: usize) -> Option<u32> {
    l.get(i + 1).filter(|s| s.index == l[i].index + 1).map(|s| s.uid)
}

/// Junta no fim as épocas de antes da carreira. O total fica como estava: dessas não se sabem todas as colunas.
fn com_anteriores(h: Option<Historico>, idu: u32, x: &Contexto) -> Option<Historico> {
    let clube = |id: u32| {
        let c = x.clubes_por_id.get(&id)?;
        let pais = c.nation_index.and_then(|n| pessoa::pais(*x.paises.get(n as usize)?));
        Some((c.short_name.clone().or_else(|| c.name.clone())?, pais.is_some_and(pessoa::de_um_ano_ao_outro)))
    };
    // no FM27 o historial do save pode trazer linhas de 2025, mas as carreiras começam em 2026
    let primeiro_ano = if x.fm27 { 2026 } else { x.primeiro_ano };
    let escrita = Escrita { equipa: &clube, euros_por_libra: x.euros_por_libra, primeiro_ano };
    let mut l: Vec<_> = x.anteriores.get(&idu).into_iter().flat_map(|l| percurso::anteriores(l, &escrita)).collect();
    if l.is_empty() {
        return h;
    }
    // quem ainda não tem nenhuma linha nesta carreira também traz as de antes
    let mut h = h.unwrap_or_else(|| Historico { epocas: vec![], oficiais: vec![], total: None });
    l.retain(|a| !h.epocas.iter().any(|e| (&e.ano, &e.equipa) == (&a.ano, &a.equipa)));
    h.epocas.extend(l);
    Some(h)
}

/// No FM20 não há ficheiro de estatísticas: somam-se os jogos que cada ficha traz, pela equipa principal.
fn epocas_fm20(quem: &[(&Player, u32)], x: &Contexto) -> HashMap<u32, Epoca> {
    let Some(equipa) = x.equipas.iter().find(|e| *e.1 == "Equipa A").map(|e| *e.0) else { return HashMap::new() };
    // a época começa a 1 de julho; num campeonato de ano civil não sei, e a lista cheia protege os totais
    let ano: u16 = x.hoje.get(..4).and_then(|a| a.parse().ok()).unwrap_or(0);
    let inicio = format!("{}-07-01", if x.hoje.get(5..7).is_some_and(|m| m >= "07") { ano } else { ano.saturating_sub(1) });
    let fichas: Vec<(u32, &[u8])> = quem.iter().filter_map(|(p, u)| Some((numero(x.db, p)?, &x.db[p.db_offset..fim_do_registo(x.db, p, *u)]))).collect();
    let Some(liga) = jogos_fm20::liga(fichas.iter().map(|f| f.1), equipa, &inicio) else { return HashMap::new() };
    fichas.iter().filter_map(|(n, f)| Some((*n, jogos_fm20::epoca(f, equipa, &inicio, liga)?))).collect()
}

/// Tem no historial guardado alguma linha pelo clube.
fn jogou_no_clube(p: &Player, idu: u32, x: &Contexto) -> bool {
    passadas(p, fim_do_registo(x.db, p, idu), None, x).is_some_and(|l| l.iter().any(|p| p.equipa.is_some_and(|e| x.nossa(e))))
}

/// Os jogos oficiais pelo clube de quem já lá não está. `None` se não chegou a jogar.
fn antigo(p: &Player, idu: u32, x: &Contexto) -> Option<Antigo> {
    let fim = fim_do_registo(x.db, p, idu);
    let epoca = numero(x.db, p).and_then(|n| x.epocas.as_ref()?.get(&n));
    let mut l = passadas(p, fim, epoca, x)?;
    l.retain(|p| p.equipa.is_some_and(|e| x.nossa(e)));
    let oficiais: Vec<_> = historico(&l, x)?.oficiais.into_iter().filter(|e| e.numeros.jogos > 0).collect();
    (!oficiais.is_empty()).then_some(Antigo {
        idu: idu.to_string(),
        nome: nome_no_jogo(p, idu, x)?,
        nascimento: p.date_of_birth.clone(),
        nacionalidade: p.nation_index.and_then(|n| pessoa::pais(*x.paises.get(n as usize)?)),
        posicao: posicao(|k| p.positions.get(k).unwrap_or(1)),
        clube: p.club.as_ref().and_then(|c| c.short_name.clone().or_else(|| c.name.clone())),
        oficiais,
        premios: premios_de(p, x),
    })
}

fn atributos(p: &Player) -> BTreeMap<&'static str, u8> {
    ATRIBUTOS.iter().filter_map(|&(a, k)| Some((k, p.attributes.get(a)?))).collect()
}

/// `quem` dá o jogador de cada número de pessoa.
fn observados(d: &[u8], dono: u32, quem: &HashMap<u32, (&Player, u32)>, x: &Contexto, dg: &mut Diagnostico) -> Vec<Observado> {
    let mut l: Vec<Observado> = vec![];
    let mut onde: HashMap<u32, usize> = HashMap::new();
    let olheiros = observacao::olheiros(d, x.fm27, dono).into_iter().map(|l| observacao::Lista { nome: format!("Olheiros{}{}", if l.nome.is_empty() { "" } else { ": " }, l.nome), ..l });
    for lista in observacao::listas(d, x.fm27, dono).into_iter().chain(olheiros) {
        for (pessoa, entrou) in lista.pessoas {
            if let Some(&i) = onde.get(&pessoa) {
                if !l[i].listas.iter().any(|x| x.0 == lista.nome) {
                    l[i].listas.push((lista.nome.clone(), entrou));
                }
                continue;
            }
            let Some((p, idu, nome)) = quem.get(&pessoa).and_then(|&(p, u)| Some((p, u, nome_no_jogo(p, u, x)?))) else {
                dg.observados_por_identificar += 1;
                continue;
            };
            let contrato = contratos::de_fora(&contratos::todos(x.db, p.db_offset, fim_do_registo(x.db, p, idu), x.fm20), clube_uid(p), |e| Some(x.clubes?.team(e)?.0.uid), x.hoje);
            onde.insert(pessoa, l.len());
            l.push(Observado {
                idu: idu.to_string(),
                nome,
                nascimento: p.date_of_birth.clone(),
                idade: p.date_of_birth.as_ref().and_then(|n| pessoa::idade(n, x.hoje)),
                nacionalidade: p.nation_index.and_then(|n| pessoa::pais(*x.paises.get(n as usize)?)),
                posicao: posicao(|k| p.positions.get(k).unwrap_or(1)),
                clube: p.club.as_ref().and_then(|c| c.short_name.clone().or_else(|| c.name.clone())),
                fim_contrato: contrato.fim,
                salario: contrato.libras_por_semana.zip(x.euros_por_libra).and_then(|(l, t)| contratos::como_no_ecra(l, t)),
                falta_no_contrato: contrato.motivo,
                valor: valor_em_libras(p, x).filter(|v| *v < LIMITE_DO_VALOR).and_then(|_| valor(p, x)),
                atributos: atributos(p),
                listas: vec![(lista.nome.clone(), entrou)],
            });
        }
    }
    l
}

/// Entradas e saídas do clube, da mais antiga para a mais recente.
fn transferencias(s: &Save, todos: &[Player], ids: &[Identidade], x: &Contexto, dg: &mut Diagnostico) -> Vec<Transferencia> {
    let (Some(clubes), Some(clube), Some(taxa), Ok(d)) = (x.clubes, x.clube, x.euros_por_libra, s.interno("transfer_man.dat")) else { return vec![] };
    let nossa = |e: u32| clubes.team(e).is_some_and(|c| c.0.uid == clube);
    let l = transferencias::do_clube(&d, x.fm27, nossa);
    // cada pessoa tem o número a seguir ao da identificação que está antes dela
    let precisos: BTreeSet<u32> = l.iter().map(|m| m.pessoa).collect();
    let pessoas: HashMap<u32, (&Player, u32)> = todos
        .iter()
        .zip(ids)
        .filter_map(|(p, i)| Some((numero(x.db, p)?, (p, i.ok()?))))
        .filter(|(n, _)| precisos.contains(n))
        .collect();
    let mut v: Vec<Transferencia> = vec![];
    for m in &l {
        let entrada = m.para.is_some_and(nossa);
        let outro = if entrada { m.de } else { m.para };
        let clube = match outro {
            Some(e) => x.nome_da_equipa(e),
            // quem sai sem clube não é uma transferência
            None if entrada => Some("Transferência Livre".into()),
            None => continue,
        };
        let pessoa = pessoas.get(&m.pessoa).and_then(|&(p, u)| Some((u, nome_no_jogo(p, u, x)?)));
        let (Some(clube), Some((idu, nome))) = (clube, pessoa) else {
            dg.transferencias_incompletas += 1;
            continue;
        };
        let euros = |v| contratos::valor_no_ecra(v, taxa);
        let valor = match m.tipo {
            Tipo::Livre => "Livre".into(),
            // no FM27 o ecrã não mostra valor nos empréstimos
            Tipo::Emprestimo if m.libras == 0 || x.fm27 => "Empréstimo".into(),
            Tipo::Emprestimo => format!("Empréstimo - {}", euros(m.libras)),
            Tipo::Compra if m.libras == m.libras_com_objectivos => euros(m.libras),
            Tipo::Compra => format!("{} ({})", euros(m.libras), euros(m.libras_com_objectivos)),
        };
        v.push(Transferencia { idu: idu.to_string(), nome, data: m.data.clone(), entrada, clube, valor });
    }
    v.sort_by(|a, b| (&a.data, !a.entrada, &a.nome).cmp(&(&b.data, !b.entrada, &b.nome)));
    v
}

/// A alcunha dada pelo treinador ou, sem ela, o nome.
fn nome_no_jogo(p: &Player, idu: u32, x: &Contexto) -> Option<String> {
    x.treinador.and_then(|t| pessoa::alcunha(&x.db[p.db_offset..fim_do_registo(x.db, p, idu)], t.numero)).or_else(|| p.name.clone())
}

fn premios_de(p: &Player, x: &Contexto) -> Vec<Premio> {
    numero(x.db, p).and_then(|n| x.premios.get(&n)).cloned().unwrap_or_default()
}

fn converter(p: &Player, idu: u32, investigar: bool, x: &Contexto) -> Jogador {
    let fim = fim_do_registo(x.db, p, idu);
    let contratos = contratos_em_vigor(p, fim, x);
    let nosso = x.clube.and_then(|c| contratos::do_clube(&contratos, c, x.clubes));
    let numero = numero(x.db, p);
    let epoca = numero.and_then(|n| x.epocas.as_ref()?.get(&n));
    let equipa_b = nosso.is_some_and(|c| contratos::e_da_equipa_b(&contratos, c));
    let (condicoes, clausulas_por_ler) = nosso.and_then(|c| condicoes(c, x)).unwrap_or_default();
    let emprestimo = contratos::emprestimo(&contratos);
    let do_plantel = x.clube.is_some() && !equipa_b && (nosso.is_some() || clube_uid(p) == x.clube);
    // FM20: de quem nos está emprestado, o ecrã mostra o salário, o fim e o estatuto do empréstimo
    let cedido_a_nos = emprestimo.filter(|c| x.fm20 && do_plantel && nosso.is_none() && x.nossa(c.equipa));
    let aberto = x.clube.filter(|_| do_plantel && nosso.is_none() && cedido_a_nos.is_none()).and_then(|c| contratos::sem_termo(x.db, p.db_offset, fim, x.hoje, c, x.clubes, x.fm20));
    let salario = nosso.or(cedido_a_nos).or(aberto.as_ref()).zip(x.euros_por_libra).and_then(|(c, t)| contratos::como_no_ecra(c.libras_por_semana, t));
    let falta_no_contrato = match (do_plantel, nosso, x.clube) {
        (true, Some(_), _) if salario.is_none() => Some("Não sei como o jogo mostra este salário"),
        (true, None, _) if cedido_a_nos.is_some_and(|c| c.libras_por_semana == 0) => Some("Emprestado sem salário a cargo do clube, como no jogo (N/D)"),
        (true, None, _) if cedido_a_nos.is_some() => None,
        (true, None, _) if aberto.as_ref().is_some_and(|c| c.libras_por_semana == 0) => Some("Sem data de fim nem salário, como no jogo (N/D)"),
        (true, None, _) if aberto.is_some() => Some("Contrato sem data de fim"),
        (true, None, _) if contratos.iter().any(|c| c.situacao == contratos::Situacao::DoClube) => Some("O contrato é com outro clube"),
        (true, None, _) => Some("Não consegui ler o contrato"),
        _ => None,
    };
    let caracteristicas = (x.nomes)(p.db_offset, fim).and_then(|n| pessoa::caracteristicas(x.db, n));
    Jogador {
        capitao: None,
        idu: idu.to_string(),
        nome: p.name.clone(),
        alcunha: x.treinador.and_then(|t| pessoa::alcunha(&x.db[p.db_offset..fim], t.numero)),
        nascimento: p.date_of_birth.clone(),
        idade: p.date_of_birth.as_ref().and_then(|n| pessoa::idade(n, x.hoje)),
        nacionalidade: p.nation_index.and_then(|n| pessoa::pais(*x.paises.get(n as usize)?)),
        pes: p.attributes.get("left_foot").zip(p.attributes.get("right_foot")).and_then(|(e, d)| pessoa::pes(e, d)),
        altura_cm: p.height_cm,
        peso_kg: p.weight_kg,
        posicao: posicao(|k| p.positions.get(k).unwrap_or(1)),
        clube: p.club.as_ref().and_then(|c| c.short_name.clone().or_else(|| c.name.clone())),
        do_plantel,
        equipa_b,
        equipa: nosso.and_then(|c| contratos::outra_equipa(x.db, c)).or(p.club_id.map(|e| e as u32)).and_then(|e| x.equipas.get(&e).copied()),
        fim_contrato: nosso.or(cedido_a_nos).map(|c| c.fim.clone()),
        salario,
        falta_no_contrato,
        estatuto: nosso.or(cedido_a_nos).and_then(|c| contratos::estatuto(c.estatuto, x.fm27)),
        condicoes,
        clausulas_por_ler,
        // quem não tem data de fim e tem o valor a zero aparece no jogo com "0 €": é um zero verdadeiro
        valor: valor(p, x).or_else(|| (aberto.is_some() && !x.fm20 && u32_at(x.db, p.db_offset + VALOR) == Some(0)).then(|| "0 €".into())),
        posicoes: NO_CAMPO.iter().filter_map(|&(k, c)| Some((c, a_vontade(p.positions.get(k)?)?))).collect(),
        caracteristicas: caracteristicas.as_ref().map(|c| c.0.clone()),
        caracteristicas_por_ler: caracteristicas.map_or(0, |c| c.1),
        estrelas: None,
        castigo: None,
        lesao: numero.and_then(|n| Some(clinica::lesao(&x.db[p.db_offset..fim], x.lesionados.as_ref()?.get(&n)?, &x.lesoes, x.fm27, x.fm20))),
        premios: premios_de(p, x),
        torneios: vec![],
        seguidos: None,
        camisola: nosso.or(cedido_a_nos).zip(numero).and_then(|(c, n)| contratos::camisola(&x.db[p.db_offset..fim], n, c.equipa, x.fm27, x.fm20)),
        atributos: atributos(p),
        estatisticas: epoca.map(percurso::estatisticas),
        historico: com_anteriores(passadas(p, fim, epoca, x).and_then(|l| historico(&l, x)), idu, x),
        provisorio: Provisorio {
            entrada_clube: p.joined_club.clone(),
            inicio_contrato: nosso.map(|c| c.renovado.clone()),
            salario_gbp: nosso.map(|c| c.libras_por_semana),
            clube_do_emprestimo: emprestimo.and_then(|c| x.nome_da_equipa(c.equipa)),
            fim_emprestimo: emprestimo.map(|c| c.fim.clone()),
            posicoes: investigar.then(|| p.positions.names.iter().copied().zip(p.positions.values.iter().copied()).filter(|x| x.1 > 1).collect()),
            pes: if investigar { p.attributes.get("left_foot").zip(p.attributes.get("right_foot")).map(|(e, d)| [e, d]) } else { None },
        },
    }
}

fn condicoes(c: &Contrato, x: &Contexto) -> Option<(Vec<Linha>, usize)> {
    let d = |t: &str| pessoa::dias(t);
    // o prémio de lealdade paga-se todas as semanas; só contam as inteiras que faltam até ao fim do contrato
    let semanas = ((d(&c.fim)? - d(x.hoje)?) / 7).max(0) as u32;
    Some(contratos::escrever(&contratos::condicoes(x.db, c, x.fm27)?, semanas, x.euros_por_libra?))
}

const MAIOR_REGISTO: usize = 16 * 1024;
const MAIS_OCORRENCIAS: usize = 5;

fn hexadecimal(b: &[u8]) -> String {
    b.iter().map(|x| format!("{x:02x}")).collect()
}

fn investigar(s: &Save, d: &[u8], todos: &[Player], ids: &[Identidade], pedidos: &BTreeSet<String>, em_falta: &[String]) -> Investigacao {
    let inicio = |i: usize| todos[i].db_offset - identidade::INICIO_DO_BLOCO;
    let mut registos = BTreeMap::new();
    for (i, u) in ids.iter().enumerate() {
        let Some(u) = u.ok().map(|u| u.to_string()).filter(|u| pedidos.contains(u)) else { continue };
        let fim = if i + 1 < todos.len() { inicio(i + 1) } else { d.len() };
        registos.insert(u, hexadecimal(&d[inicio(i)..fim.min(inicio(i) + MAIOR_REGISTO)]));
    }
    let procurados: HashMap<u32, &String> = em_falta.iter().filter_map(|t| Some((t.parse().ok()?, t))).collect();
    let mut achados: BTreeMap<String, Vec<Ocorrencia>> = em_falta.iter().map(|t| (t.clone(), vec![])).collect();
    if !procurados.is_empty() {
        for (k, w) in d.windows(8).enumerate().filter(|(_, w)| w[..4] == w[4..]) {
            let Some(v) = procurados.get(&u32::from_le_bytes([w[0], w[1], w[2], w[3]])).and_then(|t| achados.get_mut(*t)) else { continue };
            if v.len() == MAIS_OCORRENCIAS {
                continue;
            }
            let antes = todos.partition_point(|p| p.db_offset - identidade::INICIO_DO_BLOCO <= k).checked_sub(1);
            v.push(Ocorrencia {
                distancia: antes.map(|i| k - inicio(i)),
                bytes: hexadecimal(&d[k.saturating_sub(24)..(k + 24).min(d.len())]),
            });
        }
    }
    let ficheiros = s.conteudo.entries.iter().filter(|e| e.path == format!("{}/{}", s.conteudo.title, e.file_name())).map(|e| (e.file_name(), e.uncompressed_size)).collect();
    Investigacao { ficheiros, registos, em_falta: achados }
}

/// O calendário da época em curso. Uma época vai de Julho a Junho ou de Janeiro a Dezembro, conforme o país.
fn marcados(s: &Save, db: &[u8], formato: calendario::Formato, equipa: u32, hoje: &str, liga: Option<&Liga>, nome: &dyn Fn(u32) -> Option<String>, clube: &dyn Fn(u32) -> Option<u32>) -> (Vec<Marcado>, Vec<Alheio>) {
    let Some(l) = liga else { return (vec![], vec![]) };
    let dia = if l.cruzado { "07-01" } else { "01-01" };
    let inicio = format!("{}-{dia}", l.ano);
    let jogos = calendario::ler(s, formato, &BTreeSet::from([equipa]), &inicio, &format!("{}-{dia}", l.ano + 1), hoje);
    let adversarios: BTreeSet<u32> = jogos.iter().map(|j| if j.casa == equipa { j.fora } else { j.casa }).collect();
    let lugares = tabela::lugares(s, &adversarios, formato == calendario::FM27);
    // os adversários e as outras equipas da liga
    let seguidas: BTreeSet<u32> = adversarios.iter().copied().chain(l.tabela.linhas.iter().map(|x| x.equipa)).collect();
    let deles = calendario::ler(s, formato, &seguidas, &format!("{}-01-01", l.ano), "9999", hoje);
    let provas = calendario::provas(db, formato, jogos.iter().chain(&deles).map(|j| j.fase).collect::<BTreeSet<_>>());
    let nomes = palmares::nomes(s, clube);
    // os particulares não têm prova e não contam para a forma
    let forma = |quem: u32| {
        let ultimos: Vec<Option<char>> = deles
            .iter()
            .rev()
            .filter(|j| (j.casa == quem || j.fora == quem) && j.data.as_str() < hoje && provas.contains_key(&j.fase))
            .take(5)
            .map(|j| j.golos.map(|(a, b)| if a == b { 'e' } else if (a > b) == (j.casa == quem) { 'v' } else { 'd' }))
            .collect();
        ultimos.into_iter().rev().collect::<Option<String>>().unwrap_or_default()
    };
    let nome_da_prova = |fase: u32| provas.get(&fase).and_then(|p| nomes.get(&p.entidade).copied().or_else(|| hub::nome_de_liga(p.numero?))).unwrap_or("");
    // sem resultado lido ou sem prova (um particular) fica de fora
    let outros: Vec<Alheio> = deles
        .iter()
        .filter(|j| j.data >= inicio && j.data.as_str() <= hoje && provas.contains_key(&j.fase))
        .filter_map(|j| Some(Alheio { casa: nome(j.casa)?, fora: nome(j.fora)?, golos: j.golos?, prova: nome_da_prova(j.fase), data: j.data.clone() }))
        .collect();
    let marcados = jogos
        .into_iter()
        .filter_map(|j| {
            let casa = j.casa == equipa;
            let adversario = if casa { j.fora } else { j.casa };
            let prova = provas.get(&j.fase);
            Some(Marcado {
                adversario: nome(adversario)?,
                lugar: lugares.get(&adversario).copied(),
                forma: forma(adversario),
                prova: nome_da_prova(j.fase),
                liga: prova.is_some_and(|p| p.numero == Some(l.tabela.prova)),
                golos: j.golos.map(|(a, b)| if casa { (a, b) } else { (b, a) }),
                data: j.data,
                casa,
            })
        })
        .collect();
    (marcados, outros)
}

pub fn extrair(s: &Save, pedido: &Pedido) -> Resultado<Extraccao> {
    let v = versao(s)?;
    if !VERSOES.contains(&v.layout_major()) && !pedido.investigar {
        return erro(format!("Este save é do FM{} e por agora só leio o FM20, o FM24 e o FM27.", v.layout_major()));
    }
    let Some(lay) = layout::layout_for(v.layout_major()) else {
        return erro(format!("Não conheço o formato do FM{}.", v.layout_major()));
    };
    let Some(data_jogo) = v.current_date.clone() else { return erro("Não encontrei a data do jogo dentro do save.") };
    let db = s.interno("game_db.dat")?;
    let Some(nomes) = names::locate(&db) else { return erro("Não encontrei a lista de nomes dentro do save.") };
    let clubes = if v.layout_major() == 20 { clubs::locate_fm20(&db) } else { clubs::locate(&db, lay.club_entry) };
    let paises = nations::locate_table(&db).unwrap_or_default();
    let limites = NameLimits {
        nations: if paises.is_empty() { NameLimits::default().nations } else { paises.len() as u16 },
        latest_birth: Some(data_jogo.clone()),
        compact: v.layout_major() == 20,
    };
    let todos = players::extract_players(&db, lay, Some(&nomes), clubes.as_ref(), &limites);
    let blocos: Vec<usize> = todos.iter().map(|p| p.db_offset).collect();
    let tem_nome = |de, ate| players::find_name_block(&db, de, ate, &nomes, lay.nation_after_name, &limites).is_some();
    let ids = identidade::resolver(&db, &blocos, lay, tem_nome);
    if ids.iter().all(|i| i.is_err()) {
        return erro("Não encontrei nenhum jogador neste save.");
    }

    let treinador = clubes.as_ref().zip(s.interno("humans.dat").ok()).and_then(|(c, h)| carreira::treinador(&h, &db, c));
    let pedido_tem = |i: &Identidade| i.is_ok_and(|u| pedido.ids.contains(&u.to_string()));
    let clube = match &pedido.clube {
        Some(nome) => {
            let uids: BTreeMap<u32, usize> = todos.iter().filter_map(|p| p.club.as_ref()).filter(|c| c.short_name.as_ref() == Some(nome) || c.name.as_ref() == Some(nome)).fold(BTreeMap::new(), |mut m, c| {
                *m.entry(c.uid).or_default() += 1;
                m
            });
            match uids.len() {
                0 => return erro(format!("Não encontrei o clube «{nome}» neste save.")),
                1 => uids.into_keys().next(),
                n => return erro(format!("Há {n} clubes chamados «{nome}» neste save. Usa uma cópia do FM HUB em vez do nome.")),
            }
        }
        None if treinador.is_some() => treinador.map(|t| t.clube),
        None => clube_da_maioria(todos.iter().zip(&ids).filter(|x| pedido_tem(x.1)).map(|x| x.0)),
    };
    if clube.is_none() && pedido.ids.is_empty() {
        return erro("Não consegui ver neste save qual é o teu clube. Usa uma cópia do FM HUB, ou indica o clube com --clube.");
    }

    let nomes_entre = |de, ate| players::find_name_block(&db, de + lay.tail(), ate, &nomes, lay.nation_after_name, &limites).map(|b| b.start);
    let fm27 = v.layout_major() == 27;
    let mut contexto = Contexto {
        fm27,
        fm20: v.layout_major() == 20,
        db: &db,
        paises: &paises,
        treinador,
        clubes: clubes.as_ref(),
        clube,
        equipas: clubes.as_ref().and_then(|t| t.clubs.iter().find(|c| Some(c.uid) == clube)).map(|c| equipas::do_clube(&db, c)).unwrap_or_default(),
        hoje: &data_jogo,
        // em libras o valor do save já é o do ecrã: a taxa é 1 e o símbolo troca-se no fim
        euros_por_libra: if pedido.libras { Some(1.0) } else { contratos::euros_por_libra(&db) },
        nomes: &nomes_entre,
        epocas: None,
        historial: None,
        primeiro_ano: 0,
        anteriores: anteriores::ler(s, &db).unwrap_or_default(),
        clubes_por_id: clubes.as_ref().map(clubes_por_id).unwrap_or_default(),
        lesionados: s.interno("injury_manager.dat").ok().and_then(|b| clinica::lesionados(&b)),
        lesoes: nomes_das_lesoes(s),
        premios: premios::ler(s).unwrap_or_default(),
    };

    let mut dg = Diagnostico { jogadores_no_save: todos.len(), ..Default::default() };
    let mut escolhidos: Vec<(&Player, u32)> = vec![];
    for (p, i) in todos.iter().zip(&ids) {
        match i {
            Ok(u) => {
                dg.com_identidade += 1;
                // fazer a ficha de todos só para saber de que clube são demorava muito: primeiro a pergunta barata
                if pedido_tem(i) || clube_uid(p) == clube && clube.is_some() || tem_contrato_com(p, *u, &contexto) {
                    escolhidos.push((p, *u));
                }
            }
            Err(m) => {
                match m {
                    Motivo::SemRegisto => dg.sem_registo += 1,
                    Motivo::Ambigua => dg.ambiguas += 1,
                    Motivo::Repetida => dg.repetidas += 1,
                }
                dg.do_clube_sem_identidade += (clube.is_some() && clube_uid(p) == clube) as usize;
            }
        }
    }
    if fm27 {
        // o que já estiver no save vale mais do que a base de dados
        let faltam = escolhidos.iter().map(|x| x.1).filter(|u| !contexto.anteriores.contains_key(u)).collect();
        contexto.anteriores.extend(base_do_jogo::anteriores(27, &faltam));
    }
    contexto.historial = estatisticas::historial(s, fm27, contexto.fm20);
    let no_clube: BTreeSet<u32> = escolhidos.iter().filter(|(p, u)| clube_uid(p) == clube || tem_contrato_com(p, *u, &contexto)).map(|x| x.1).collect();
    let sairam: Vec<(&Player, u32)> = todos.iter().zip(&ids).filter_map(|(p, i)| Some((p, i.ok()?))).filter(|(p, u)| !no_clube.contains(u) && jogou_no_clube(p, *u, &contexto)).collect();
    contexto.epocas = estatisticas::epoca(s, &escolhidos.iter().chain(&sairam).filter_map(|x| numero(&db, x.0)).collect(), fm27);
    // no FM27 o save não traz as épocas de antes da carreira: sem elas não há totais da carreira toda
    contexto.primeiro_ano = if fm27 { u16::MAX } else { contexto.historial.as_ref().and_then(Historial::primeiro_ano).unwrap_or(0) };
    if contexto.fm20 {
        contexto.epocas = Some(epocas_fm20(&escolhidos, &contexto));
    }
    let mut jogadores: Vec<Jogador> = escolhidos.iter().map(|(p, u)| converter(p, *u, pedido.investigar, &contexto)).collect();
    // comparam-se com o plantel, por isso só depois de se saber quem lá está
    let forca = estrelas::forca(escolhidos.iter().zip(&jogadores).filter(|x| x.1.do_plantel).map(|x| x.0 .0.current_ability));
    for ((p, _), j) in escolhidos.iter().zip(&mut jogadores).filter(|x| x.1.do_plantel) {
        let idade = p.date_of_birth.as_ref().and_then(|n| Some((pessoa::dias(contexto.hoje)? - pessoa::dias(n)?) as f32 / 365.25));
        j.estrelas = forca.zip(idade).and_then(|(f, i)| estrelas::estimar(p.current_ability, p.potential_ability, p.reputation.world, i, f));
    }
    jogadores.sort_by_key(|j| j.idu.parse::<u32>().unwrap_or(0));
    let equipa = clubes.as_ref().and_then(|t| t.clubs.iter().find(|c| Some(c.uid) == clube)?.teams.first().copied());
    let tactics_man = s.interno("tactics_man.dat").ok();
    let quem: HashMap<u32, u32> = escolhidos.iter().filter_map(|(p, u)| Some((numero(&db, p)?, *u))).collect();
    let capitaes: Vec<Option<String>> = equipa.zip(tactics_man.as_deref()).map(|(e, b)| tacticas::capitaes(b, e, fm27)).unwrap_or_default().iter().map(|p| quem.get(p).map(u32::to_string)).collect();
    for (lugar, idu) in capitaes.iter().enumerate() {
        if let Some(j) = jogadores.iter_mut().find(|j| Some(&j.idu) == idu.as_ref()) {
            j.capitao = Some(lugar as u8 + 1);
        }
    }
    let mut antigos: Vec<Antigo> = sairam.iter().filter_map(|(p, u)| antigo(p, *u, &contexto)).collect();
    let jogos = |a: &Antigo| a.oficiais.iter().map(|e| e.numeros.jogos).sum::<u32>();
    antigos.sort_by(|a, b| jogos(b).cmp(&jogos(a)).then_with(|| a.idu.cmp(&b.idu)));
    let registos: Vec<(usize, Option<u32>)> = todos.iter().zip(&ids).map(|(p, i)| (p.db_offset, i.ok())).collect();
    let plantel: std::collections::HashSet<u32> = jogadores.iter().filter(|j| j.do_plantel).filter_map(|j| j.idu.parse().ok()).collect();
    let mut torneios = jogos::torneios(&db, &plantel, &registos);
    for j in &mut jogadores {
        j.torneios = j.idu.parse().ok().and_then(|i| torneios.remove(&i)).unwrap_or_default();
    }
    let ha: BTreeSet<&str> = jogadores.iter().map(|j| j.idu.as_str()).collect();
    let observados = treinador.zip(s.interno("scout_man.dat").ok()).map(|(t, d)| {
        let quem = todos.iter().zip(&ids).filter_map(|(p, i)| Some((numero(&db, p)?, (p, i.ok()?)))).collect();
        observados(&d, t.numero, &quem, &contexto, &mut dg)
    });
    let transferencias = transferencias(s, &todos, &ids, &contexto, &mut dg);
    let financas = clubes
        .as_ref()
        .and_then(|t| t.clubs.iter().find(|c| Some(c.uid) == clube))
        .and_then(|c| financas::ler(&db, c, fm27, contexto.fm20))
        .zip(contexto.euros_por_libra)
        .map(|(f, t)| em_euros(&f, t, contexto.hoje));
    let clube_de = |e: u32| clubes.as_ref()?.team(e).map(|c| c.0.uid);
    // no FM20 não se lê o historial: o primeiro ano vem dos pódios
    // no FM27 o jogo começa sempre em 2026
    let desde = if contexto.fm20 { 1 } else if fm27 { 2026 } else { contexto.primeiro_ano };
    let palmares = equipa.filter(|_| desde > 0).and_then(|e| palmares::ler(s, e, &clube_de, desde, fm27));
    let titulos = equipa.filter(|_| fm27).and_then(|e| titulos_do_clube(s, e, &clube_de, palmares.as_ref()));
    let liga = equipa.and_then(|e| {
        let (ano, mes) = (contexto.hoje.get(..4)?.parse::<u16>().ok()?, contexto.hoje.get(5..7)?.parse::<u8>().ok()?);
        let cruzado = contexto.pais_da_equipa(e).is_some_and(pessoa::de_um_ano_ao_outro);
        let ano = if cruzado && mes < 7 { ano - 1 } else { ano };
        Some(Liga { ano, cruzado, tabela: tabela::ler(s, e, fm27)? })
    });
    // o nome de uma equipa é o do clube; as que não são a principal levam o que as distingue
    let nome_da_equipa = |e: u32| {
        let (c, lugar) = clubes.as_ref()?.team(e)?;
        let nome = c.short_name.clone().or_else(|| c.name.clone()).filter(|n| !n.is_empty())?;
        if lugar == 0 {
            return Some(nome);
        }
        let qual = equipas::do_clube(&db, c).remove(&e)?;
        Some(format!("{nome} ({qual})"))
    };
    let classificacao: Vec<Classificada> = liga
        .as_ref()
        .and_then(|l| l.tabela.linhas.iter().map(|x| Some(Classificada { nome: nome_da_equipa(x.equipa)?, nossa: Some(x.equipa) == equipa, linha: x.clone() })).collect())
        .unwrap_or_default();
    let (calendario, outros) = equipa.map(|e| marcados(s, &db, match () {
        _ if fm27 => calendario::FM27,
        _ if contexto.fm20 => calendario::FM20,
        _ => calendario::FM24,
    }, e, contexto.hoje, liga.as_ref(), &nome_da_equipa, &clube_de)).unwrap_or_default();
    let mut tacticas = equipa.zip(tactics_man.as_deref()).map(|(e, b)| tacticas::ler(b, e, fm27)).unwrap_or_default();
    let finais = equipa.zip(palmares.as_ref()).map(|(e, p)| {
        p.trofeus.iter().filter(|t| t.prova == "Liga dos Campeões").filter_map(|t| {
            let f = jogos::final_de(&db, e, t.adversario?, t.ano + 1, &registos)?;
            Some(Final { prova: t.prova, ano: t.ano, data: f.data, jogaram: f.quem.iter().map(u32::to_string).collect(), capitao: capitaes.first().cloned().flatten() })
        }).collect()
    }).unwrap_or_default();
    for l in tacticas.iter_mut().flat_map(|t| &mut t.onze) {
        l.titular = l.pessoa.and_then(|p| quem.get(&p)).map(u32::to_string);
    }
    let lesoes_lidas = contexto.lesionados.is_some();
    let em_falta: Vec<String> = pedido.ids.iter().filter(|i| !ha.contains(i.as_str())).cloned().collect();
    if let Some(l) = liga.as_ref() {
        let nossos: BTreeMap<String, u8> = calendario.iter().filter(|j| !j.prova.is_empty()).filter_map(|j| Some((j.data.clone(), j.golos?.1))).collect();
        let mut series = jogos::sem_sofrer(&db, &nossos, &plantel, &registos);
        for j in jogadores.iter_mut().filter(|j| j.posicao == "GR") {
            j.seguidos = j.idu.parse().ok().and_then(|i| series.remove(&i)).filter(|n| *n > 1).map(|n| (n, l.ano));
        }
    }
    // no FM24 o formato ainda não foi conferido
    if fm27 {
        let mut castigos = castigos::ler(&db, &blocos);
        let por_idu: HashMap<u32, String> = ids.iter().enumerate().filter_map(|(k, i)| Some((i.ok()?, castigos.remove(&k)?))).collect();
        for j in jogadores.iter_mut().filter(|j| j.do_plantel) {
            j.castigo = Some(j.idu.parse().ok().and_then(|i| por_idu.get(&i).cloned()));
        }
    }
    let investigacao = pedido.investigar.then(|| investigar(s, &db, &todos, &ids, &pedido.ids, &em_falta));
    let nome_clube = todos.iter().filter_map(|p| p.club.as_ref()).find(|c| Some(c.uid) == clube).and_then(|c| c.short_name.clone().or_else(|| c.name.clone()));
    let lista = clubes.as_ref().map(|t| t.clubs.as_slice()).unwrap_or_default();
    let nosso = lista.iter().position(|c| Some(c.uid) == clube);
    let nosso_id = nosso.and_then(|i| id_do_jogo(lista, i));
    let pais = nosso.and_then(|i| lista[i].nation_index);
    let moeda = Moeda { libras: pedido.libras, euros_por_libra: contratos::euros_por_libra(&db) };
    Ok(Extraccao {
        moeda,
        esquema: ESQUEMA,
        programa: concat!("fmhub-sync ", env!("CARGO_PKG_VERSION")),
        origem: Origem {
            sha256: s.sha256.clone(),
            bytes: s.bytes,
            gravado_em: s.gravado_em,
            titulo: s.conteudo.title.clone(),
            versao_criacao: v.game_version,
            versao_gravacao: v.saved_with,
            data_jogo,
        },
        carreira: treinador.zip(s.interno("game_info.dat").ok().and_then(|i| carreira::criacao(&i))).map(|(t, c)| format!("{}-{c:08x}", t.idu)),
        treinador,
        clube: nome_clube,
        clube_uid: nosso_id,
        clubes: ids_por_nome(lista, pais),
        diagnostico: dg,
        em_falta,
        jogadores,
        antigos,
        observados,
        palmares,
        titulos,
        liga,
        classificacao,
        calendario,
        outros,
        tacticas,
        finais,
        lesoes_lidas,
        transferencias,
        financas,
        investigacao,
    })
}

#[cfg(test)]
mod testes {
    use super::{em_euros, preco_pedido, Financas, Totais};
    use crate::financas::Mes;

    #[test]
    fn no_dia_1_os_meses_so_saem_se_o_mes_estiver_a_zeros() {
        let f = |receita| Financas {
            saldo: Some(50), orcamento_transferencias: 0, orcamento_salarios: 0, salarios: 0,
            mes: Some(Totais { receita, despesa: 0 }), epoca: None, epoca_passada: None,
            bilheteira: 0, bilhetes_anuais: 0, televisao: 0, salarios_de_jogadores: 0, premios: 0, bonus_de_fidelidade: 0,
            meses: vec![Mes { saldo: 50, orcamento_transferencias: 0, orcamento_salarios: 0, salarios: 0, totais: Totais { receita: 9, despesa: 4 } }],
        };
        let datas = |receita, hoje| em_euros(&f(receita), 1., hoje).meses.into_iter().map(|m| m.data).collect::<Vec<_>>();
        assert_eq!(datas(0, "2031-03-01"), ["2031-02-28"]);
        assert!(datas(7, "2031-03-01").is_empty());
        assert_eq!(datas(7, "2031-03-02"), ["2031-02-28"]);
    }

    #[test]
    fn o_preco_pedido_so_sai_com_a_marca_a_seguir() {
        let registo = |preco: u32, marca: [u8; 2]| [vec![0; 10 + 149], preco.to_le_bytes().to_vec(), marca.to_vec()].concat();
        assert_eq!(preco_pedido(&registo(5_000_000, [7, 6]), 10), Some(5_000_000));
        assert_eq!(preco_pedido(&registo(5_000_000, [6, 7]), 10), None);
        assert_eq!(preco_pedido(&[0; 40], 10), None);
    }
}

#[cfg(test)]
mod testes_dos_emblemas {
    use super::{clubs, ids_por_nome};

    // o leitor de origem dá a cada clube o ID do anterior: o emblema tem de se procurar pelo da entrada seguinte
    #[test]
    fn o_id_de_um_nome_e_o_da_entrada_seguinte() {
        let c = |index, uid, nome: &str| clubs::Club { index, uid, name: Some(nome.into()), short_name: Some(nome.into()), nation_index: Some(uid % 3), teams: vec![], resolution: clubs::Resolution::Structural, offset: 0 };
        let l = [c(0, 10, "Um"), c(1, 20, "Dois"), c(2, 30, "Três"), c(5, 41, "Um"), c(6, 50, "Quatro")];
        let m = ids_por_nome(&l, None);
        assert_eq!((m["Dois"], m["Três"], m["Quatro"]), (Some(30), None, None));
        assert_eq!(m["Um"], None); // dois clubes com o mesmo nome
        assert_eq!(ids_por_nome(&l, Some(1))["Um"], Some(20)); // o que é do nosso país
    }
}
