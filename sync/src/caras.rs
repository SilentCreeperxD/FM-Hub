//! As caras dos jogadores: de uma pasta de imagens no PC (um facepack, por exemplo) e do ficheiro de imagens do próprio FM,
//! `data/game/graphics.fmf`, que tem o mesmo formato dos saves e só é lido.
//!
//! Cada pasta tem um `config.xml` que liga o nome de um ficheiro ao ID do jogador:
//! `<record from="nome" to="graphics/pictures/person/<ID>/portrait"/>`. Ao lado pode haver `nome_[mask].png`, onde o
//! branco é a cara e o preto é o fundo: vai tal como está e é a app que recorta.

use fm_save_parser::container::FmContainer;
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};
use std::path::{Component, Path, PathBuf};

/// Uma cara maior do que isto não é um retrato.
const MAIOR: u64 = 150_000;
/// O que as caras podem somar. O telemóvel recebe tudo num endereço, que o navegador limita a 2 MB.
const TOTAL: usize = 1_300_000;
const FUNDO: usize = 8;

/// Onde procurar, por ordem: o que a pessoa juntou vale mais do que o que vem com o jogo.
/// `FMHUB_CARAS` serve para indicar outra pasta, ou outro ficheiro, à mão.
pub fn fontes() -> Vec<PathBuf> {
    let casa = std::env::var_os("USERPROFILE").or_else(|| std::env::var_os("HOME")).map(PathBuf::from);
    let mut l: Vec<PathBuf> = std::env::var_os("FMHUB_CARAS").map(PathBuf::from).into_iter().collect();
    if let Some(c) = casa {
        l.push(c.join("Documents").join("Sports Interactive").join("Football Manager 2024").join("graphics"));
        l.push(c.join("Cfm_caras"));
    }
    l.extend(bibliotecas_steam().iter().map(|b| b.join("steamapps").join("common").join("Football Manager 2024").join("data").join("game").join("graphics.fmf")));
    l.retain(|p| p.exists());
    l
}

/// A pasta do Steam e as outras onde a pessoa instala jogos, que o Steam aponta em `libraryfolders.vdf`.
fn bibliotecas_steam() -> Vec<PathBuf> {
    let mut l: Vec<PathBuf> = ["ProgramFiles(x86)", "ProgramFiles"].iter().filter_map(std::env::var_os).map(|p| PathBuf::from(p).join("Steam")).collect();
    let outras: Vec<PathBuf> = l.iter().filter_map(|p| std::fs::read_to_string(p.join("steamapps").join("libraryfolders.vdf")).ok()).flat_map(|t| caminhos_vdf(&t)).collect();
    for o in outras {
        if !l.contains(&o) {
            l.push(o);
        }
    }
    l
}

/// As linhas `"path"  "D:\\SteamLibrary"`.
fn caminhos_vdf(t: &str) -> Vec<PathBuf> {
    t.lines().filter_map(|l| l.trim().strip_prefix("\"path\"")?.trim().strip_prefix('"')?.strip_suffix('"')).map(|p| PathBuf::from(p.replace("\\\\", "\\"))).collect()
}

/// Uma fonte de imagens: uma pasta no disco ou um arquivo do jogo.
enum Fonte {
    Pasta,
    Arquivo(FmContainer, HashMap<String, usize>),
}

impl Fonte {
    fn ler(&self, caminho: &Path) -> Option<Vec<u8>> {
        match self {
            Fonte::Pasta => {
                caminho.metadata().ok().filter(|m| m.is_file() && m.len() <= MAIOR)?;
                std::fs::read(caminho).ok()
            }
            Fonte::Arquivo(c, indice) => {
                let e = &c.entries[*indice.get(&caminho.to_str()?.to_lowercase())?];
                (e.uncompressed_size <= MAIOR).then(|| c.read_entry(e).ok())?
            }
        }
    }
}

/// Onde está a cara de cada jogador: a fonte, a pasta e o nome do ficheiro.
type Achadas = HashMap<String, (usize, PathBuf, String)>;

/// Junta em `fotos` as caras que houver dos jogadores que vão para a app. Devolve quantas.
pub fn juntar(app: &mut Value, caminhos: &[PathBuf]) -> usize {
    let ids: Vec<String> = app["registos"].as_array().into_iter().flatten().filter_map(|r| r["id"].as_str().map(str::to_string)).collect();
    let quero: HashSet<&str> = ids.iter().map(String::as_str).collect();
    let mut achadas = Achadas::new();
    let mut fontes = vec![];
    for p in caminhos {
        let n = fontes.len();
        if p.is_dir() {
            procurar(p, 0, n, &quero, &mut achadas);
            fontes.push(Fonte::Pasta);
        } else {
            match FmContainer::open(p) {
                Ok(c) => fontes.push(arquivo(c, n, &quero, &mut achadas)),
                Err(e) => println!("Não consegui abrir as imagens do jogo: {e}"),
            }
        }
    }
    let mut total = 0;
    let fotos: Vec<Value> = ids
        .iter()
        .filter_map(|id| {
            let (fonte, pasta, nome) = achadas.get(id)?;
            let ler = |f: String| match &fontes[*fonte] {
                Fonte::Pasta => fontes[*fonte].ler(&pasta.join(f)),
                Fonte::Arquivo(..) => fontes[*fonte].ler(Path::new(&format!("{}/{f}", pasta.to_str()?))),
            };
            let (tipo, cara) = ["png", "jpg", "jpeg"].iter().find_map(|x| Some((if *x == "png" { "png" } else { "jpeg" }, ler(format!("{nome}.{x}"))?)))?;
            let dados = format!("data:image/{tipo};base64,{}", base64(&cara));
            let mascara = ler(format!("{nome}_[mask].png")).map(|m| format!("data:image/png;base64,{}", base64(&m)));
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

/// Regista as caras que um `config.xml` aponta. A primeira fonte que tiver o jogador é a que vale.
fn apontar(xml: &[u8], pasta: &Path, fonte: usize, quero: &HashSet<&str>, achadas: &mut Achadas) {
    for (nome, id) in ligacoes(&String::from_utf8_lossy(xml)) {
        if quero.contains(id.as_str()) {
            achadas.entry(id).or_insert_with(|| (fonte, pasta.to_path_buf(), nome));
        }
    }
}

fn procurar(p: &Path, fundo: usize, fonte: usize, quero: &HashSet<&str>, achadas: &mut Achadas) {
    let Ok(l) = std::fs::read_dir(p) else { return };
    let mut entradas: Vec<_> = l.flatten().collect();
    entradas.sort_by_key(|e| e.file_name());
    for e in entradas {
        let Ok(t) = e.file_type() else { continue };
        if t.is_dir() && fundo < FUNDO {
            procurar(&e.path(), fundo + 1, fonte, quero, achadas);
        } else if t.is_file() && e.file_name().eq_ignore_ascii_case("config.xml") {
            if let Ok(x) = std::fs::read(e.path()) {
                apontar(&x, p, fonte, quero, achadas);
            }
        }
    }
}

fn arquivo(c: FmContainer, fonte: usize, quero: &HashSet<&str>, achadas: &mut Achadas) -> Fonte {
    let indice: HashMap<String, usize> = c.entries.iter().enumerate().map(|(i, e)| (e.path.to_lowercase(), i)).collect();
    for e in c.entries.iter().filter(|e| e.path.ends_with("/config.xml") && e.uncompressed_size <= 4_000_000) {
        if let (Ok(x), Some((pasta, _))) = (c.read_entry(e), e.path.rsplit_once('/')) {
            apontar(&x, Path::new(pasta), fonte, quero, achadas);
        }
    }
    Fonte::Arquivo(c, indice)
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

    /// Um arquivo como os do jogo: cada ficheiro em blocos, cada bloco com o tamanho à frente.
    #[test]
    fn le_as_caras_do_ficheiro_de_imagens_do_jogo() {
        let blocos = |d: &[u8]| {
            d.chunks(40).flat_map(|c| { let z = zstd::bulk::compress(c, 3).unwrap(); [&(z.len() as u32).to_le_bytes()[..], &z].concat() }).collect::<Vec<u8>>()
        };
        let texto = |s: &str| [&(s.len() as u32).to_le_bytes()[..], s.as_bytes()].concat();
        let xml = r#"<record from="um" to="graphics/pictures/person/7/portrait"/>"#;
        let (mut corpo, mut dir) = (vec![], [texto("graphics"), 2u32.to_le_bytes().to_vec()].concat());
        for (nome, ext, d) in [("config", ".xml", xml.as_bytes()), ("um", ".jpg", &b"abcd"[..])] {
            let z = blocos(d);
            dir.extend([texto(nome), texto(ext)].concat());
            for n in [corpo.len() as u64, z.len() as u64, d.len() as u64, 0, 0] {
                dir.extend(n.to_le_bytes());
            }
            corpo.extend(z);
        }
        dir.extend(0u32.to_le_bytes());
        let assinatura = [2, 1, b'f', b'm', b'f', b'.', 8, 0, 0];
        let ficheiro = [&assinatura[..], &(17 + corpo.len() as u64).to_le_bytes(), &17u64.to_le_bytes(), &[3], &corpo, &assinatura, &blocos(&dir)].concat();
        let p = std::env::temp_dir().join(format!("fmhub-graphics-{}.fmf", std::process::id()));
        std::fs::write(&p, ficheiro).unwrap();
        let mut app = json!({"registos": [{"id": "7"}]});
        assert_eq!(juntar(&mut app, std::slice::from_ref(&p)), 1);
        assert_eq!(app["fotos"][0]["dados"], "data:image/jpeg;base64,YWJjZA==");
        assert_eq!(caminhos_vdf("\t\t\"path\"\t\t\"D:\\\\Jogos\""), [PathBuf::from("D:\\Jogos")]);
        std::fs::remove_file(&p).unwrap();
    }
}
