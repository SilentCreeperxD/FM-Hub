//! As caras dos jogadores e os emblemas dos clubes: de uma pasta de imagens no PC (um facepack, por exemplo) e do ficheiro de imagens do próprio FM,
//! `data/game/graphics.fmf`, que tem o mesmo formato dos saves e só é lido.
//!
//! Cada pasta tem um `config.xml` que liga o nome de um ficheiro ao ID do jogador:
//! `<record from="nome" to="graphics/pictures/person/<ID>/portrait"/>`, ou `club/<ID>/logo` nos emblemas, ou `team/<ID>/kits/home` no
//! equipamento principal, de que a app só tira as cores. Ao lado pode haver `nome_[mask].png`, onde o
//! branco é a cara e o preto é o fundo: vai tal como está e é a app que recorta.

use fm_save_parser::container::FmContainer;
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};
use std::path::{Component, Path, PathBuf};

/// Uma cara maior do que isto não é um retrato.
const MAIOR: u64 = 1_500_000;
/// Acima disto a cara é reduzida antes de ir: os facepacks trazem imagens grandes e o telemóvel recebe tudo de uma vez.
const LEVE: usize = 14_000;
/// Lado da imagem reduzida, em píxeis.
const LADO: u32 = 250;
/// O mesmo, quando tem de caber num endereço. Chega para o perfil num telemóvel.
const LADO_LEVE: u32 = 160;
/// O que as imagens podem somar pela ligação direta ou no ficheiro. A app aceita cópias até 150 MB.
const TOTAL: usize = 40_000_000;
/// O mesmo, quando vão num endereço, que o navegador limita a 2 MB.
const TOTAL_LEVE: usize = 1_300_000;
/// A partir daqui o ID é de alguém criado pelo jogo, e só vale na carreira em que nasceu.
const CRIADOS: u64 = 2_000_000_000;
const FUNDO: usize = 8;

/// Um sítio com imagens.
#[derive(Debug, Clone)]
pub struct Origem {
    pub caminho: PathBuf,
    /// É de outro FM que não o do save: serve para quem existe nos dois, e não para quem o jogo criou.
    pub de_outro_fm: bool,
}

/// Onde procurar, por ordem: o que a pessoa juntou vale mais do que o que vem com o jogo, e as pastas do FM do save
/// mais do que as dos outros. `FMHUB_CARAS` serve para indicar outra pasta, ou outro ficheiro, à mão.
/// `versao` é a do save, como em "24.3.0".
pub fn fontes(versao: Option<&str>) -> Vec<Origem> {
    let casa = std::env::var_os("USERPROFILE").or_else(|| std::env::var_os("HOME")).map(PathBuf::from);
    let mut l: Vec<PathBuf> = std::env::var_os("FMHUB_CARAS").map(PathBuf::from).into_iter().collect();
    if let Some(c) = casa {
        l.push(c.join("Cfm_caras"));
    }
    let mut l: Vec<Origem> = l.into_iter().map(|caminho| Origem { caminho, de_outro_fm: false }).collect();
    // ao lado da pasta dos saves, esteja ela nos Documentos ou no OneDrive
    let mut pastas: Vec<Origem> = crate::leitura::pastas_de_saves()
        .iter()
        .filter_map(|p| p.parent())
        .map(|p| Origem { caminho: p.join("graphics"), de_outro_fm: !mesmo_fm(p, versao) })
        .collect();
    pastas.sort_by_key(|o| o.de_outro_fm);
    l.extend(pastas);
    // o ficheiro de imagens do próprio jogo só está confirmado no FM24
    let jogo = |b: &PathBuf| b.join("steamapps").join("common").join("Football Manager 2024");
    l.extend(bibliotecas_steam().iter().map(jogo).map(|p| Origem { de_outro_fm: !mesmo_fm(&p, versao), caminho: p.join("data").join("game").join("graphics.fmf") }));
    l.retain(|o| o.caminho.exists());
    l
}

/// "Football Manager 2024" é o 24; os mais recentes chamam-se "Football Manager 26" e "Football Manager 27".
fn mesmo_fm(pasta: &Path, versao: Option<&str>) -> bool {
    let ano = versao.and_then(|v| v.split('.').next()).filter(|v| v.len() == 2);
    let nome = pasta.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    ano.is_some_and(|a| nome.strip_prefix("Football Manager ").is_some_and(|n| n.strip_prefix("20").filter(|r| r.len() == 2).unwrap_or(n) == a))
}

/// A pasta do Steam e as outras onde a pessoa instala jogos, que o Steam aponta em `libraryfolders.vdf`.
pub(crate) fn bibliotecas_steam() -> Vec<PathBuf> {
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

/// Uma imagem grande passa a JPEG pequeno. Se tiver fundo transparente, a transparência vai à parte, como nas do jogo.
/// `None` se não se conseguir abrir.
fn reduzir(b: &[u8], lado: u32) -> Option<(Vec<u8>, Option<Vec<u8>>)> {
    use image::{codecs::jpeg::JpegEncoder, imageops::FilterType, GrayImage, ImageFormat};
    let mut leitor = image::ImageReader::new(std::io::Cursor::new(b)).with_guessed_format().ok()?;
    let mut limites = image::Limits::default();
    (limites.max_image_width, limites.max_image_height) = (Some(4000), Some(4000));
    leitor.limits(limites);
    let i = leitor.decode().ok()?;
    let i = if i.width() > lado || i.height() > lado { i.resize(lado, lado, FilterType::Triangle) } else { i };
    let com_fundo = i.color().has_alpha();
    let mut cara = vec![];
    JpegEncoder::new_with_quality(&mut cara, 75).encode_image(&i.to_rgb8()).ok()?;
    let mascara = com_fundo.then(|| {
        let rgba = i.to_rgba8();
        GrayImage::from_fn(rgba.width(), rgba.height(), |x, y| image::Luma([rgba.get_pixel(x, y)[3]]))
    });
    let mascara = match mascara {
        Some(m) => {
            let mut png = std::io::Cursor::new(vec![]);
            m.write_to(&mut png, ImageFormat::Png).ok()?;
            Some(png.into_inner())
        }
        None => None,
    };
    Some((cara, mascara))
}

/// Onde está cada imagem: a fonte, a pasta e o nome do ficheiro. A chave é a de [`ligacoes`].
type Achadas = HashMap<String, (usize, PathBuf, String)>;

/// Os clubes de que se pode querer o emblema.
#[derive(Default)]
pub struct Clubes<'a> {
    pub nosso: Option<u32>,
    /// O nome do nosso, como vai para a app.
    pub nome: Option<&'a str>,
    /// Nome tal como vai para a app → ID. Um nome que dois clubes tenham não está cá.
    pub outros: HashMap<&'a str, u32>,
}

/// Quantas imagens foram.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub struct Contas {
    pub plantel: usize,
    pub outros: usize,
    pub emblemas: usize,
    /// Equipamento principal do nosso clube: 1 ou 0.
    pub equipamentos: usize,
}

/// Emblema do clube do treinador. É o mesmo ID que a app usa quando se escolhe à mão.
const NOSSO: &str = "#clube";
/// Antes do nome do clube, nos emblemas dos outros.
// "#c|" era o de antes da 0.22.1, que trazia o emblema do clube errado: a app já não o lê
const OUTRO: &str = "#e|";
/// Antes do nome do clube, no equipamento principal. Leva o nome para não ficar o do clube anterior.
const EQUIPAMENTO: &str = "#k|";

/// O que se procura, por ordem de importância: (ID na app, chave da imagem).
fn procurados(app: &Value, clubes: &Clubes) -> Vec<(String, String)> {
    let lista = |k: &str| app[k].as_array().into_iter().flatten();
    let mut l: Vec<(String, String)> = clubes.nosso.iter().map(|u| (NOSSO.into(), format!("c|{u}"))).collect();
    l.extend(clubes.nosso.zip(clubes.nome).map(|(u, n)| (format!("{EQUIPAMENTO}{n}"), format!("k|{u}"))));
    let pessoas = lista("registos").filter_map(|r| r["id"].as_str()).chain(lista("historia").filter_map(|h| h["idJogador"].as_str()));
    l.extend(pessoas.map(|i| (i.to_string(), format!("p|{i}"))));
    let nomes = lista("historia").filter_map(|h| h["clube"].as_str()).chain(lista("registos").filter_map(|r| r["campos"]["Clube"].as_str()));
    // os adversários do calendário e as equipas da tabela
    let de = |lista_: &'static str, campo: &'static str| lista("historia").flat_map(move |h| h[lista_].as_array().into_iter().flatten().filter_map(move |x| x[campo].as_str()));
    let nomes = nomes.chain(de("jogos", "adversario")).chain(de("classificacao", "nome"));
    l.extend(nomes.filter_map(|n| clubes.outros.get(n).filter(|u| Some(**u) != clubes.nosso).map(|u| (format!("{OUTRO}{n}"), format!("c|{u}")))));
    let mut vistos = HashSet::new();
    l.retain(|x| vistos.insert(x.0.clone()));
    l
}

/// A imagem como a app a guarda. "quando" é mais antigo do que qualquer uma posta à mão: a tua fica sempre.
/// "v" muda se a imagem mudar, para o telemóvel só ir buscar as que não tem.
fn foto(id: &str, tipo: &str, cara: &[u8], mascara: Option<&[u8]>) -> Value {
    use sha2::{Digest, Sha256};
    let mut h = Sha256::new();
    h.update(cara);
    h.update(mascara.unwrap_or_default());
    let v: String = h.finalize().iter().take(6).map(|b| format!("{b:02x}")).collect();
    let mut f = json!({"id": id, "dados": format!("data:image/{tipo};base64,{}", base64(cara)), "quando": 1, "v": v});
    if let Some(m) = mascara {
        f["mascara"] = format!("data:image/png;base64,{}", base64(m)).into();
    }
    f
}

fn tamanho(f: &Value) -> usize {
    ["dados", "mascara"].iter().filter_map(|k| f[k].as_str()).map(str::len).sum()
}

/// Só mexe no que pesa: as imagens do próprio jogo já são leves. A máscara à parte, se houver, vale mais do que a
/// transparência da imagem.
fn aligeirar(tipo: &'static str, cara: Vec<u8>, mascara: Option<Vec<u8>>, lado: u32) -> (&'static str, Vec<u8>, Option<Vec<u8>>) {
    let grande = cara.len() + mascara.as_ref().map_or(0, Vec::len) > LEVE;
    let Some((menor, propria)) = grande.then(|| reduzir(&cara, lado)).flatten() else { return (tipo, cara, mascara) };
    let mascara = mascara.and_then(|m| image::load_from_memory(&m).ok()).map(|m| {
        let mut png = std::io::Cursor::new(vec![]);
        m.thumbnail(lado, lado).write_to(&mut png, image::ImageFormat::Png).ok().map(|()| png.into_inner())
    });
    ("jpeg", menor, mascara.unwrap_or(propria))
}

/// Junta em `fotos` as imagens que houver de quem vai para a app: o plantel, os observados, os antigos jogadores e
/// quem foi transferido, e os emblemas dos clubes de que se fala.
pub fn juntar(app: &mut Value, clubes: &Clubes, origens: &[Origem]) -> Contas {
    let procurados = procurados(app, clubes);
    let quero: HashSet<&str> = procurados.iter().map(|x| x.1.as_str()).collect();
    let mut achadas = Achadas::new();
    let mut fontes = vec![];
    for o in origens {
        let onde = Procura { fonte: fontes.len(), de_outro_fm: o.de_outro_fm, quero: &quero };
        if o.caminho.is_dir() {
            procurar(&o.caminho, 0, &onde, &mut achadas);
            fontes.push(Fonte::Pasta);
        } else {
            match FmContainer::open(&o.caminho) {
                Ok(c) => fontes.push(arquivo(c, &onde, &mut achadas)),
                Err(e) => crate::diga!("Não consegui abrir as imagens do jogo: {e}"),
            }
        }
    }
    let plantel: HashSet<String> = app["registos"].as_array().into_iter().flatten().filter_map(|r| r["id"].as_str().map(str::to_string)).collect();
    let (mut total, mut contas) = (0, Contas::default());
    let fotos: Vec<Value> = procurados
        .iter()
        .filter_map(|(id, chave)| {
            let (fonte, pasta, nome) = achadas.get(chave)?;
            let ler = |f: String| match &fontes[*fonte] {
                Fonte::Pasta => fontes[*fonte].ler(&pasta.join(f)),
                Fonte::Arquivo(..) => fontes[*fonte].ler(Path::new(&format!("{}/{f}", pasta.to_str()?))),
            };
            let (tipo, cara) = ["png", "jpg", "jpeg"].iter().find_map(|x| Some((if *x == "png" { "png" } else { "jpeg" }, ler(format!("{nome}.{x}"))?)))?;
            let (tipo, cara, mascara) = aligeirar(tipo, cara, ler(format!("{nome}_[mask].png")), LADO);
            let f = foto(id, tipo, &cara, mascara.as_deref());
            total += tamanho(&f);
            if total > TOTAL {
                return None;
            }
            let conta = if id.starts_with(EQUIPAMENTO) { &mut contas.equipamentos } else if id.starts_with('#') { &mut contas.emblemas } else if plantel.contains(id) { &mut contas.plantel } else { &mut contas.outros };
            *conta += 1;
            Some(f)
        })
        .collect();
    app["fotos"] = fotos.into();
    contas
}

/// As que cabem num endereço, mais pequenas, pela mesma ordem.
pub fn leves(fotos: &[Value]) -> Vec<Value> {
    let mut total = 0;
    let bytes = |u: &str| de_base64(u.split_once(',')?.1);
    let mut l = vec![];
    for f in fotos {
        let menor = || {
            let (id, dados) = (f["id"].as_str()?, f["dados"].as_str()?);
            let tipo = if dados.starts_with("data:image/png") { "png" } else { "jpeg" };
            let (tipo, cara, mascara) = aligeirar(tipo, bytes(dados)?, f["mascara"].as_str().and_then(bytes), LADO_LEVE);
            Some(foto(id, tipo, &cara, mascara.as_deref()))
        };
        let f = if tamanho(f) > LEVE { menor().unwrap_or_else(|| f.clone()) } else { f.clone() };
        if total + tamanho(&f) <= TOTAL_LEVE {
            total += tamanho(&f);
            l.push(f);
        }
    }
    l
}

/// De que fonte se está a tratar, e que chaves interessam.
struct Procura<'a> {
    fonte: usize,
    de_outro_fm: bool,
    quero: &'a HashSet<&'a str>,
}

/// Regista as imagens que um `config.xml` aponta. A primeira fonte que tiver a chave é a que vale.
fn apontar(xml: &[u8], pasta: &Path, p: &Procura, achadas: &mut Achadas) {
    for (nome, chave) in ligacoes(&String::from_utf8_lossy(xml)) {
        let criado = chave.strip_prefix("p|").and_then(|i| i.parse::<u64>().ok()).is_some_and(|i| i >= CRIADOS);
        if p.quero.contains(chave.as_str()) && !(p.de_outro_fm && criado) {
            achadas.entry(chave).or_insert_with(|| (p.fonte, pasta.to_path_buf(), nome));
        }
    }
}

fn procurar(p: &Path, fundo: usize, onde: &Procura, achadas: &mut Achadas) {
    let Ok(l) = std::fs::read_dir(p) else { return };
    let mut entradas: Vec<_> = l.flatten().collect();
    entradas.sort_by_key(|e| e.file_name());
    for e in entradas {
        let Ok(t) = e.file_type() else { continue };
        if t.is_dir() && fundo < FUNDO {
            procurar(&e.path(), fundo + 1, onde, achadas);
        } else if t.is_file() && e.file_name().eq_ignore_ascii_case("config.xml") {
            if let Ok(x) = std::fs::read(e.path()) {
                apontar(&x, p, onde, achadas);
            }
        }
    }
}

fn arquivo(c: FmContainer, onde: &Procura, achadas: &mut Achadas) -> Fonte {
    let indice: HashMap<String, usize> = c.entries.iter().enumerate().map(|(i, e)| (e.path.to_lowercase(), i)).collect();
    for e in c.entries.iter().filter(|e| e.path.ends_with("/config.xml") && e.uncompressed_size <= 4_000_000) {
        if let (Ok(x), Some((pasta, _))) = (c.read_entry(e), e.path.rsplit_once('/')) {
            apontar(&x, Path::new(pasta), onde, achadas);
        }
    }
    Fonte::Arquivo(c, indice)
}

/// Os pares (ficheiro, chave): "p|ID" para uma pessoa, "c|ID" para o emblema de um clube, "k|ID" para o equipamento principal. Um nome que saia da pasta não se aceita.
fn ligacoes(xml: &str) -> impl Iterator<Item = (String, String)> + '_ {
    let atributo = |r: &str, nome: &str| r.split_once(&format!("{nome}=\"")).and_then(|(_, t)| t.split_once('"')).map(|(v, _)| v.to_string());
    xml.split("<record ").skip(1).filter_map(move |r| {
        let (de, para) = (atributo(r, "from")?, atributo(r, "to")?);
        // os jogadores gerados pelo jogo apontam-se como "r-<ID>" (é assim que o NewGAN lhes dá cara)
        let chave = match para.strip_prefix("graphics/pictures/person/").and_then(|p| p.strip_suffix("/portrait")) {
            Some(id) => format!("p|{}", id.strip_prefix("r-").unwrap_or(id)),
            None => match para.strip_prefix("graphics/pictures/club/").or_else(|| para.strip_prefix("graphics/pictures/team/"))?.split_once('/')? {
                (id, "logo") if para.starts_with("graphics/pictures/club/") => format!("c|{id}"),
                (id, "kits/home") => format!("k|{id}"),
                _ => return None,
            },
        };
        let dentro = Path::new(&de).components().all(|c| matches!(c, Component::Normal(_)));
        (dentro && !de.contains('\\') && !de.contains(':')).then_some((de, chave))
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

fn de_base64(t: &str) -> Option<Vec<u8>> {
    let valor = |c: u8| Some(match c { b'A'..=b'Z' => c - b'A', b'a'..=b'z' => c - b'a' + 26, b'0'..=b'9' => c - b'0' + 52, b'+' => 62, b'/' => 63, _ => return None } as u32);
    let mut b = Vec::with_capacity(t.len() / 4 * 3);
    for c in t.trim_end_matches('=').as_bytes().chunks(4) {
        let n = c.iter().try_fold(0u32, |n, x| Some(n << 6 | valor(*x)?))? << (6 * (4 - c.len()));
        b.extend(&n.to_be_bytes()[1..c.len()]);
    }
    Some(b)
}

#[cfg(test)]
mod testes {
    use super::*;

    fn minha(p: &Path) -> [Origem; 1] {
        [Origem { caminho: p.into(), de_outro_fm: false }]
    }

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
        std::fs::write(clube.join("config.xml"), r("um", "r-1") + &r("outro", "9") + &r("../../fora", "2")).unwrap();
        let mut app = json!({"registos": [{"id": "1"}, {"id": "2"}, {"id": "3"}], "fotos": []});
        assert_eq!(juntar(&mut app, &Clubes::default(), &minha(&raiz)).plantel, 1);
        assert_eq!(app["fotos"], json!([{"id": "1", "dados": "data:image/jpeg;base64,YWJjZA==", "mascara": "data:image/png;base64,YWI=", "quando": 1, "v": app["fotos"][0]["v"]}]));
        std::fs::remove_dir_all(&raiz).unwrap();
    }

    #[test]
    fn um_facepack_de_imagens_grandes_cabe_o_plantel_inteiro() {
        let raiz = std::env::temp_dir().join(format!("fmhub-pack-{}", std::process::id()));
        std::fs::create_dir_all(&raiz).unwrap();
        // ruído, que quase não comprime, com metade do fundo transparente
        let mut n = 1u32;
        let grande = image::RgbaImage::from_fn(250, 250, |x, _| {
            n = n.wrapping_mul(1_103_515_245).wrapping_add(12_345);
            let [a, b, c, _] = n.to_le_bytes();
            image::Rgba([a, b, c, if x < 125 { 255 } else { 0 }])
        });
        grande.save(raiz.join("cara.png")).unwrap();
        assert!(raiz.join("cara.png").metadata().unwrap().len() > 100_000);
        let xml: String = (1..=40).map(|i| format!("<record from=\"cara\" to=\"graphics/pictures/person/{i}/portrait\"/>")).collect();
        std::fs::write(raiz.join("config.xml"), xml).unwrap();
        let mut app = json!({"registos": (1..=40).map(|i| json!({"id": i.to_string()})).collect::<Vec<_>>()});
        assert_eq!(juntar(&mut app, &Clubes::default(), &minha(&raiz)).plantel, 40);
        assert!(app["fotos"][0]["dados"].as_str().unwrap().starts_with("data:image/jpeg;") && app["fotos"][0]["mascara"].is_string());
        // no endereço também cabe o plantel inteiro, com imagens mais pequenas
        let todas = app["fotos"].as_array().unwrap();
        let l = leves(todas);
        assert_eq!(l.len(), 40);
        assert!(l.iter().map(tamanho).sum::<usize>() <= TOTAL_LEVE && tamanho(&l[0]) < tamanho(&todas[0]) && l[0]["v"] != todas[0]["v"] && l[0]["mascara"].is_string());
        std::fs::remove_dir_all(&raiz).unwrap();
    }

    #[test]
    fn leva_observados_e_emblemas_e_nao_troca_os_jovens_de_outro_fm() {
        let raiz = std::env::temp_dir().join(format!("fmhub-emblemas-{}", std::process::id()));
        let (meu, outro) = (raiz.join("Football Manager 27"), raiz.join("Football Manager 2024"));
        let xml = |l: &[(&str, &str)]| l.iter().map(|(a, b)| format!("<record from=\"{a}\" to=\"graphics/pictures/{b}\"/>")).collect::<String>();
        for (p, l) in [(&meu, vec![("a", "club/61/logo"), ("b", "club/64/logo"), ("b", "club/64/icon"), ("a", "team/61/kits/away"), ("b", "team/61/kits/home"), ("a", "team/64/kits/home"), ("a", "team/61/logo")]), (&outro, vec![("a", "person/7/portrait"), ("b", "person/r-2002000001/portrait")])] {
            std::fs::create_dir_all(p).unwrap();
            std::fs::write(p.join("a.png"), b"aa").unwrap();
            std::fs::write(p.join("b.png"), b"bb").unwrap();
            std::fs::write(p.join("config.xml"), xml(&l)).unwrap();
        }
        let mut app = json!({"registos": [{"id": "2002000001"}], "historia": [{"idJogador": "7", "clube": "Outro"}, {"idJogador": "7", "clube": "Repetido"}]});
        let clubes = Clubes { nosso: Some(61), nome: Some("Nosso"), outros: HashMap::from([("Outro", 64), ("Nosso", 61)]) };
        assert!(mesmo_fm(&meu, Some("27.2.1")) && !mesmo_fm(&outro, Some("27.2.1")) && mesmo_fm(&outro, Some("24.4.2")) && !mesmo_fm(&meu, None));
        let origens = [&meu, &outro].map(|p| Origem { caminho: p.clone(), de_outro_fm: !mesmo_fm(p, Some("27.2.1")) });
        assert_eq!(juntar(&mut app, &clubes, &origens), Contas { plantel: 0, outros: 1, emblemas: 2, equipamentos: 1 });
        assert_eq!(app["fotos"].as_array().unwrap().iter().map(|f| f["id"].as_str().unwrap()).collect::<Vec<_>>(), ["#clube", "#k|Nosso", "7", "#e|Outro"]);
        assert_eq!(app["fotos"][1]["dados"], "data:image/png;base64,YmI=");
        assert_eq!(de_base64(&base64(b"abcde")).unwrap(), b"abcde");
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
        assert_eq!(juntar(&mut app, &Clubes::default(), &minha(&p)).plantel, 1);
        assert_eq!(app["fotos"][0]["dados"], "data:image/jpeg;base64,YWJjZA==");
        assert_eq!(caminhos_vdf("\t\t\"path\"\t\t\"D:\\\\Jogos\""), [PathBuf::from("D:\\Jogos")]);
        std::fs::remove_file(&p).unwrap();
    }
}
