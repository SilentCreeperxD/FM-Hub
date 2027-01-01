//! De quem é este save: o treinador e o clube dele, sem perguntar nada.
//!
//! `humans.dat` traz, a seguir ao cabeçalho de 8 bytes e a um u16, o número de pessoa do treinador.
//! O registo dessa pessoa em `game_db.dat` tem `u32 número, u32 equipa` antes da identificação que o fecha.

use fm_save_parser::bytes::u32_at;
use fm_save_parser::clubs::ClubTable;
use serde::Serialize;

/// O registo de um treinador tem umas centenas de bytes; isto dá folga sem chegar longe.
const MAIOR_REGISTO: usize = 4000;

#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
pub struct Treinador {
    /// O número do treinador no jogo. Acompanha a carreira de save em save.
    pub idu: u32,
    #[serde(skip)]
    pub numero: u32,
    #[serde(skip)]
    pub clube: u32,
}

/// Quando a carreira foi criada, no relógio do computador. Está em `game_info.dat`, 50 bytes depois da versão,
/// e com o número do treinador distingue duas carreiras começadas da mesma maneira. Vai em bruto: além do dia
/// e do ano traz 7 bits por decifrar, que devem ser a hora.
///
/// No FM20 o cabeçalho tem um byte a mais e a data está 47 bytes depois da versão. No FM27 está 30 bytes depois:
/// igual em quatro saves de uma carreira, com duas datas de jogo. Falta vê-la mudar noutra carreira.
pub fn criacao(info: &[u8]) -> Option<u32> {
    let fm20 = fm20(info);
    let (versao, depois, primeiro) = if fm20 { (9, 47, 2019) } else { (8, 50, 2023) };
    let fim = versao + 4 + u32_at(info, versao).filter(|n| (1..=32).contains(n))? as usize;
    let (depois, primeiro) = if info.get(versao + 4..fim)?.starts_with(b"27.") { (30, 2026) } else { (depois, primeiro) };
    let o = fim + depois;
    fm_save_parser::bytes::FmDate::read(info, o).filter(|d| (primeiro..2100).contains(&d.year))?;
    u32_at(info, o)
}

/// Os ficheiros do FM20 começam por `02 01`, e não `03 01`.
fn fm20(d: &[u8]) -> bool {
    d.starts_with(&fm_save_parser::version::CHUNK_MAGIC_FM20)
}

/// `None` quando não há a certeza: treinador sem clube, ou formato diferente do conhecido.
pub fn treinador(humanos: &[u8], d: &[u8], clubes: &ClubTable) -> Option<Treinador> {
    if humanos.get(2..6)? != b"tad." {
        return None;
    }
    let n = u32_at(humanos, if fm20(humanos) { 11 } else { 10 }).filter(|n| *n > 0)?;
    let marca = n.to_le_bytes();
    let mut achados: Vec<Treinador> = vec![];
    for fim in memchr::memmem::find_iter(d, &marca) {
        let (Some(a), Some(b)) = (u32_at(d, fim + 4), u32_at(d, fim + 8)) else { continue };
        if a != b || a == 0 || a == u32::MAX {
            continue;
        }
        let registo = &d[fim.saturating_sub(MAIOR_REGISTO)..fim];
        // o mais perto do fim é o desta pessoa
        let equipa = memchr::memmem::rfind_iter(registo, &marca).find_map(|k| clubes.team(u32_at(registo, k + 4)?));
        if let Some((c, _)) = equipa {
            achados.push(Treinador { idu: a, numero: n, clube: c.uid });
        }
    }
    achados.dedup();
    (achados.len() == 1).then(|| achados[0])
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn a_criacao_esta_noutro_sitio_no_fm27() {
        let info = |versao: &str, depois: usize, ano: u16| {
            let mut b = b"\x03\x01tad.\x2e\x00".to_vec();
            b.extend((versao.len() as u32).to_le_bytes());
            b.extend(versao.as_bytes());
            b.resize(b.len() + depois, 0);
            b.extend(363u16.to_le_bytes());
            b.extend(ano.to_le_bytes());
            b.resize(b.len() + 80, 0);
            b
        };
        let data = |ano: u32| Some(363 | ano << 16);
        assert_eq!(criacao(&info("27.2.1+0", 30, 2026)), data(2026));
        assert_eq!(criacao(&info("24.3.0+0", 50, 2024)), data(2024));
        assert_eq!(criacao(&info("27.2.1+0", 50, 2026)), None);
        assert_eq!(criacao(&info("27.2.1+0", 30, 1900)), None);
    }
}
