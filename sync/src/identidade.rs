//! Encontrar o IDU de cada jogador, o número que o FM mostra.
//!
//! O save guarda duas entidades por jogador, uma a seguir à outra na mesma numeração:
//!
//! ```text
//! bloco do jogador (atributos)   u32 n,      u32 uid do bloco, u32 uid do bloco
//! registo da pessoa (nome)  ...  u32 n + 1,  u32 IDU,          u32 IDU
//! ```
//!
//! O uid do bloco não é o IDU. Nos jogadores criados pelo jogo as duas entidades nascem juntas e
//! o IDU é o uid do bloco mais um, mas nos da base de dados original não há relação nenhuma:
//! por isso o IDU lê-se sempre do registo da pessoa e nunca se calcula.

use fm_save_parser::bytes::u32_at;
use fm_save_parser::layout::PlayerLayout;
use serde::Serialize;
use std::collections::HashMap;

/// Início do bloco do jogador, contado a partir da posição usada pelo leitor (`db_offset`).
pub const INICIO_DO_BLOCO: usize = 19;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Motivo {
    /// Não há registo de pessoa com o número seguinte antes do próximo jogador.
    SemRegisto,
    /// Há mais do que um IDU possível.
    Ambigua,
    /// O mesmo IDU saiu para dois jogadores.
    Repetida,
}

pub type Identidade = Result<u32, Motivo>;

fn do_bloco(d: &[u8], r: usize, fim: usize, lay: &PlayerLayout) -> Identidade {
    let Some(n) = r.checked_sub(INICIO_DO_BLOCO).and_then(|p| u32_at(d, p)).and_then(|n| n.checked_add(1)) else { return Err(Motivo::SemRegisto) };
    let inicio = (r + lay.tail()).min(fim);
    let marca = n.to_le_bytes();
    let mut achado = None;
    for (k, _) in d[inicio..fim].windows(12).enumerate().filter(|(_, w)| w[..4] == marca && w[4..8] == w[8..12]) {
        match u32_at(d, inicio + k + 4) {
            None | Some(0) | Some(u32::MAX) => {}
            Some(u) if achado.is_some_and(|a| a != u) => return Err(Motivo::Ambigua),
            Some(u) => achado = Some(u),
        }
    }
    achado.ok_or(Motivo::SemRegisto)
}

/// IDU de cada bloco, pela ordem recebida (posições crescentes na base de dados).
pub fn resolver(d: &[u8], blocos: &[usize], lay: &PlayerLayout) -> Vec<Identidade> {
    let mut v: Vec<Identidade> =
        blocos.iter().enumerate().map(|(i, &r)| do_bloco(d, r, blocos.get(i + 1).map_or(d.len(), |&s| s.saturating_sub(INICIO_DO_BLOCO)), lay)).collect();
    let mut vezes = HashMap::new();
    for u in v.iter().flatten() {
        *vezes.entry(*u).or_insert(0) += 1;
    }
    for x in &mut v {
        if x.is_ok_and(|u| vezes[&u] > 1) {
            *x = Err(Motivo::Repetida);
        }
    }
    v
}
