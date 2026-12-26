//! Encontrar o IDU de cada jogador, o número que o FM mostra.
//!
//! As pessoas vêm umas a seguir às outras, numeradas, e cada registo FECHA com a sua identificação:
//!
//! ```text
//! ...                          u32 n,      u32 IDU, u32 IDU     fim da pessoa n
//! atributos, nome, nascimento, contrato ...
//!                              u32 n + 1,  u32 IDU, u32 IDU     fim da pessoa n + 1
//! ```
//!
//! O leitor de origem usa a identificação que está encostada aos atributos, mas essa é a da pessoa
//! anterior. Nos jogadores criados pelo jogo, com números seguidos, dá quase sempre o IDU menos um;
//! nos outros dá um número sem relação. Aqui procura-se a que fecha o registo, que tem de trazer o
//! número seguinte e de vir depois do nome.

use fm_save_parser::bytes::u32_at;
use fm_save_parser::layout::PlayerLayout;
use serde::Serialize;
use std::collections::HashMap;

/// Distância da identificação da pessoa anterior à posição usada pelo leitor (`db_offset`).
pub const INICIO_DO_BLOCO: usize = 19;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Motivo {
    /// Não há nome seguido da identificação com o número esperado.
    SemRegisto,
    /// Há mais do que um IDU possível.
    Ambigua,
    /// O mesmo IDU saiu para dois jogadores.
    Repetida,
}

pub type Identidade = Result<u32, Motivo>;

/// Procura a identificação da pessoa `n` entre `de` e `ate`: posição e IDU.
fn pessoa(d: &[u8], n: u32, de: usize, ate: usize) -> Result<(usize, u32), Motivo> {
    let marca = n.to_le_bytes();
    let mut achado: Option<(usize, u32)> = None;
    for (k, w) in d[de.min(ate)..ate].windows(12).enumerate().filter(|(_, w)| w[..4] == marca && w[4..8] == w[8..12]) {
        match u32::from_le_bytes([w[4], w[5], w[6], w[7]]) {
            0 | u32::MAX => {}
            u if achado.is_some_and(|a| a.1 != u) => return Err(Motivo::Ambigua),
            u => achado = achado.or(Some((de + k, u))),
        }
    }
    achado.ok_or(Motivo::SemRegisto)
}

/// IDU de cada jogador. `blocos` são as posições encontradas pelo leitor, por ordem;
/// `tem_nome` diz se há um nome entre duas posições.
pub fn resolver(d: &[u8], blocos: &[usize], lay: &PlayerLayout, tem_nome: impl Fn(usize, usize) -> bool) -> Vec<Identidade> {
    let mut v: Vec<Identidade> = blocos
        .iter()
        .enumerate()
        .map(|(i, &r)| {
            let n = u32_at(d, r - INICIO_DO_BLOCO).and_then(|n| n.checked_add(1)).ok_or(Motivo::SemRegisto)?;
            // quando o seguinte também é jogador, a identificação está encostada aos atributos dele
            let ate = blocos.get(i + 1).map_or(d.len(), |&s| s - INICIO_DO_BLOCO + 12);
            let (k, u) = pessoa(d, n, r + lay.tail(), ate)?;
            if tem_nome(r + lay.tail(), k) { Ok(u) } else { Err(Motivo::SemRegisto) }
        })
        .collect();
    let mut vezes = HashMap::new();
    for u in v.iter().flatten().copied() {
        *vezes.entry(u).or_insert(0) += 1;
    }
    for x in &mut v {
        if x.is_ok_and(|u| vezes[&u] > 1) {
            *x = Err(Motivo::Repetida);
        }
    }
    v
}
