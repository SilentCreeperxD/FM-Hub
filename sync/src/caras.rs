//! As caras dos jogadores, de uma pasta de imagens do jogo no PC: a das fotografias tiradas do próprio FM ou um facepack.
//!
//! Cada pasta tem um `config.xml` que liga o nome de um ficheiro ao ID do jogador:
//! `<record from="nome" to="graphics/pictures/person/<ID>/portrait"/>`. Ao lado pode haver `nome_[mask].png`, onde o
//! branco é a cara e o preto é o fundo: vai tal como está e é a app que recorta.

use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};
use std::path::{Component, Path, PathBuf};

/// Uma cara maior do que isto não é um retrato.
const MAIOR: u64 = 150_000;
/// O que as caras podem somar. O telemóvel recebe tudo num endereço, que o navegador limita a 2 MB.
const TOTAL: usize = 1_300_000;
const FUNDO: usize = 8;

/// Onde procurar. `FMHUB_CARAS` serve para indicar outra pasta à mão.
pub fn pastas() -> Vec<PathBuf> {
    let casa = std::env::var_os("USERPROFILE").or_else(|| std::env::var_os("HOME")).map(PathBuf::from);
    let mut l: Vec<PathBuf> = std::env::var_os("FMHUB_CARAS").map(PathBuf::from).into_iter().collect();
    if let Some(c) = casa {
        l.push(c.join("Cfm_caras"));
        l.push(c.join("Documents").join("Sports Interactive").join("Football Manager 2024").join("graphics"));
    }
    l.retain(|p| p.is_dir());
    l
}

/// Junta em `fotos` as caras que houver dos jogadores que vão para a app. Devolve quantas.
pub fn juntar(app: &mut Value, pastas: &[PathBuf]) -> usize {
    let ids: Vec<String> = app["registos"].as_array().into_iter().flatten().filter_map(|r| r["id"].as_str().map(str::to_string)).collect();
    let quero: HashSet<&str> = ids.iter().map(String::as_str).collect();
    let mut achadas = HashMap::new();
    for p in pastas {
        procurar(p, 0, &quero, &mut achadas);
    }
    let mut total = 0;
    let fotos: Vec<Value> = ids
        .iter()
        .filter_map(|id| {
            let (pasta, nome) = achadas.get(id)?;
            let (tipo, cara) = ["png", "jpg", "jpeg"].iter().find_map(|x| Some((if *x == "png" { "png" } else { "jpeg" }, ler(&pasta.join(format!("{nome}.{x}")))?)))?;
            let dados = format!("data:image/{tipo};base64,{}", base64(&cara));
            let mascara = ler(&pasta.join(format!("{nome}_[mask].png"))).map(|m| format!("data:image/png;base64,{}", base64(&m)));
            let tamanho = dados.len() + mascara.as_ref().map_or(0, String::len);
            if total + tamanho > TOTAL {
                return None;
            }
            total += tamanho;
            // "quando" mais antigo do que qualquer fotografia posta à mão: a tua fica sempre
            let mut f = json!({"id": id, "dados": dados, "quando": 1});
            if let Some(m) = mascara {
                f["mascara"] = m.into();
            }
            Some(f)
        })
        .collect();
    let n = fotos.len();
    app["fotos"] = fotos.into();
    n
}

fn ler(p: &Path) -> Option<Vec<u8>> {
    p.metadata().ok().filter(|m| m.is_file() && m.len() <= MAIOR)?;
    std::fs::read(p).ok()
}

/// A primeira pasta que tiver o jogador é a que vale.
fn procurar(p: &Path, fundo: usize, quero: &HashSet<&str>, achadas: &mut HashMap<String, (PathBuf, String)>) {
    let Ok(l) = std::fs::read_dir(p) else { return };
    let mut entradas: Vec<_> = l.flatten().collect();
    entradas.sort_by_key(|e| e.file_name());
    for e in entradas {
        let Ok(t) = e.file_type() else { continue };
        if t.is_dir() && fundo < FUNDO {
            procurar(&e.path(), fundo + 1, quero, achadas);
        } else if t.is_file() && e.file_name().eq_ignore_ascii_case("config.xml") {
            let Ok(x) = std::fs::read(e.path()) else { continue };
            for (nome, id) in ligacoes(&String::from_utf8_lossy(&x)) {
                if quero.contains(id.as_str()) {
                    achadas.entry(id).or_insert_with(|| (p.to_path_buf(), nome));
                }
            }
        }
    }
}

/// Os pares (ficheiro, ID). Um nome que saia da pasta não se aceita.
fn ligacoes(xml: &str) -> impl Iterator<Item = (String, String)> + '_ {
    let atributo = |r: &str, nome: &str| r.split_once(&format!("{nome}=\"")).and_then(|(_, t)| t.split_once('"')).map(|(v, _)| v.to_string());
    xml.split("<record ").skip(1).filter_map(move |r| {
        let (de, para) = (atributo(r, "from")?, atributo(r, "to")?);
        let id = para.strip_prefix("graphics/pictures/person/")?.strip_suffix("/portrait")?.to_string();
        let dentro = Path::new(&de).components().all(|c| matches!(c, Component::Normal(_)));
        (dentro && !de.contains('\\') && !de.contains(':')).then_some((de, id))
    })
}

fn base64(b: &[u8]) -> String {
    const L: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut t = String::with_capacity(b.len().div_ceil(3) * 4);
    for c in b.chunks(3) {
        let n = c.iter().fold(0u32, |n, b| n << 8 | *b as u32) << (8 * (3 - c.len()));
        (0..4).for_each(|i| t.push(if i <= c.len() { L[(n >> (18 - 6 * i) & 63) as usize] as char } else { '=' }));
    }
    t
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn so_leva_as_caras_do_plantel_e_nunca_sai_da_pasta() {
        let raiz = std::env::temp_dir().join(format!("fmhub-caras-{}", std::process::id()));
        let clube = raiz.join("pictures").join("clube");
        std::fs::create_dir_all(&clube).unwrap();
        std::fs::write(clube.join("um.jpg"), b"abcd").unwrap();
        std::fs::write(clube.join("um_[mask].png"), b"ab").unwrap();
        std::fs::write(clube.join("outro.png"), b"x").unwrap();
        std::fs::write(raiz.join("fora.png"), b"x").unwrap();
        let r = |de: &str, id: &str| format!("<record from=\"{de}\" to=\"graphics/pictures/person/{id}/portrait\"/>");
        std::fs::write(clube.join("config.xml"), r("um", "1") + &r("outro", "9") + &r("../../fora", "2")).unwrap();
        let mut app = json!({"registos": [{"id": "1"}, {"id": "2"}, {"id": "3"}], "fotos": []});
        assert_eq!(juntar(&mut app, &[raiz.clone()]), 1);
        assert_eq!(app["fotos"], json!([{"id": "1", "dados": "data:image/jpeg;base64,YWJjZA==", "mascara": "data:image/png;base64,YWI=", "quando": 1}]));
        std::fs::remove_dir_all(&raiz).unwrap();
    }
}
