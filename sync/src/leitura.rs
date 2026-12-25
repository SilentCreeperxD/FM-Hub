//! Abrir o save sem o alterar nem atrapalhar o jogo.
//!
//! O leitor de origem mapeia o ficheiro em memória. No Windows isso pode impedir o FM de
//! voltar a gravar por cima, por isso aqui lê-se tudo de uma vez e fecha-se logo o ficheiro.

use crate::{erro, Erro, Resultado};
use fm_save_parser::container::FmContainer;
use sha2::{Digest, Sha256};
use std::fs::File;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

/// Os saves do FM24 vão de 50 MB a pouco mais de 1 GB.
const MAIOR_SAVE: u64 = 3 << 30;
/// Tamanho máximo de um ficheiro interno depois de descomprimido.
const MAIOR_INTERNO: u64 = 3 << 30;

pub struct Save {
    pub conteudo: FmContainer,
    pub sha256: String,
    pub bytes: u64,
    /// Quando o ficheiro foi gravado, em milissegundos.
    pub gravado_em: u64,
}

fn estado(f: &File) -> Resultado<(u64, u64)> {
    let m = f.metadata().map_err(|e| Erro(format!("Não consigo ler o save: {e}")))?;
    let t = m.modified().ok().and_then(|t| t.duration_since(UNIX_EPOCH).ok()).map_or(0, |d| d.as_millis() as u64);
    Ok((m.len(), t))
}

/// Lê o save inteiro. Recusa um ficheiro que esteja a ser gravado ou que tenha ficado a meio.
pub fn abrir(caminho: &Path) -> Resultado<Save> {
    let falha = |e: std::io::Error| Erro(format!("Não consigo abrir o save: {e}"));
    // File::open pede só leitura e, no Windows, deixa o jogo ler, gravar e apagar entretanto
    let mut f = File::open(caminho).map_err(falha)?;
    let antes = estado(&f)?;
    if antes.0 > MAIOR_SAVE {
        return erro("O ficheiro é grande demais para ser um save do FM.");
    }
    let mut dados = Vec::with_capacity(antes.0 as usize);
    Read::by_ref(&mut f).take(antes.0 + 1).read_to_end(&mut dados).map_err(falha)?;
    let depois = estado(&f)?;
    drop(f);
    // o jogo pode também ter trocado o ficheiro por outro com o mesmo nome
    let agora = File::open(caminho).map_err(falha).and_then(|f| estado(&f))?;
    if antes != depois || antes != agora || dados.len() as u64 != antes.0 {
        return erro("O save mudou durante a leitura. Espera que o jogo acabe de gravar e tenta outra vez.");
    }
    if !FmContainer::has_signature(&dados) {
        return erro("Este ficheiro não é um save do Football Manager.");
    }
    let sha256 = Sha256::digest(&dados).iter().map(|b| format!("{b:02x}")).collect();
    let conteudo = FmContainer::from_bytes(dados).map_err(|e| Erro(format!("O save está incompleto ou estragado ({e}).")))?;
    Ok(Save { conteudo, sha256, bytes: antes.0, gravado_em: antes.1 })
}

impl Save {
    pub fn interno(&self, nome: &str) -> Resultado<Vec<u8>> {
        let e = self.conteudo.find(nome).ok_or_else(|| Erro(format!("O save não tem {nome}.")))?;
        if e.uncompressed_size > MAIOR_INTERNO {
            return erro(format!("{nome} diz ter um tamanho impossível."));
        }
        self.conteudo.read_entry(e).map_err(|e| Erro(format!("Não consegui ler {nome} ({e}).")))
    }
}

/// Pastas onde o FM guarda as carreiras.
pub fn pastas_de_saves() -> Vec<PathBuf> {
    let casa = std::env::var_os("USERPROFILE").or_else(|| std::env::var_os("HOME")).map(PathBuf::from).unwrap_or_default();
    let mut v = vec![];
    for d in ["Documents", "Documentos", "OneDrive/Documents", "OneDrive/Documentos", "Library/Application Support"] {
        let Ok(l) = std::fs::read_dir(casa.join(d).join("Sports Interactive")) else { continue };
        v.extend(l.flatten().filter(|p| p.file_name().to_string_lossy().starts_with("Football Manager")).map(|p| p.path().join("games")).filter(|p| p.is_dir()));
    }
    v.sort();
    v
}

/// O save gravado há menos tempo.
pub fn mais_recente(pastas: &[PathBuf]) -> Option<PathBuf> {
    por_data(pastas).into_iter().next()
}

/// Do mais recente para o mais antigo. A cópia que o próprio jogo guarda por segurança não conta.
pub fn por_data(pastas: &[PathBuf]) -> Vec<PathBuf> {
    let mut l: Vec<_> = pastas
        .iter()
        .filter_map(|p| std::fs::read_dir(p).ok())
        .flat_map(|l| l.flatten())
        .map(|f| f.path())
        .filter(|p| p.extension().is_some_and(|e| e.eq_ignore_ascii_case("fm")) && !p.to_string_lossy().contains("overwrite backup"))
        .filter_map(|p| Some((p.metadata().ok()?.modified().ok()?, p)))
        .collect();
    l.sort_by(|a, b| b.cmp(a));
    l.into_iter().map(|x| x.1).collect()
}
