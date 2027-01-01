//! A página que se vê no PC, no navegador: o estado, o código para o telemóvel, a escolha da carreira e a cobertura.
//!
//! Está em `http://127.0.0.1:47124/pc/<chave>` e só responde ao próprio PC. Quem lê o código do telemóvel sabe a chave,
//! mas não chega aqui: a ligação tem de vir de dentro deste computador.

use crate::hub::Linha;
use serde::Serialize;
use std::collections::BTreeMap;
use std::hash::{DefaultHasher, Hash, Hasher};
use std::io::{Read, Write};
use std::net::{Ipv4Addr, SocketAddr, TcpStream};
use std::path::{Path, PathBuf};
use std::sync::{Arc, Condvar, Mutex};
use std::time::{Duration, UNIX_EPOCH};

pub const PAGINA: &str = include_str!("painel.html");
/// Quantos saves de cada edição se mostram para escolher.
const SAVES: usize = 30;

/// A edição pelo nome da pasta do jogo: "Football Manager 2020" é o FM20 e "Football Manager 27" o FM27. Um save
/// posto noutro sítio fica sem edição: só lendo-o se saberia.
fn edicao(p: &Path) -> String {
    let ano = p.components().rev().find_map(|c| {
        let n = c.as_os_str().to_str()?.strip_prefix("Football Manager ")?;
        let n = n.strip_prefix("20").filter(|r| r.len() == 2).unwrap_or(n);
        (n.len() == 2 && n.bytes().all(|b| b.is_ascii_digit())).then_some(n)
    });
    ano.map(|a| format!("FM{a}")).unwrap_or_default()
}

#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Fase {
    #[default]
    Ler,
    Pronto,
    Erro,
}

#[derive(Debug, Clone, Serialize)]
pub struct SaveVisto {
    /// Não é o caminho: a página não precisa de saber onde está.
    pub id: String,
    pub nome: String,
    /// Milissegundos desde 1970.
    pub gravado: u64,
    pub em_uso: bool,
    /// "FM20", "FM24"… ou vazio, se não se souber.
    pub edicao: String,
    #[serde(skip)]
    caminho: PathBuf,
}

/// O que se sabe da última leitura que correu bem.
#[derive(Debug, Default, Clone, Serialize)]
pub struct Leitura {
    pub clube: Option<String>,
    pub data_jogo: String,
    pub versao_jogo: Option<String>,
    pub cobertura: Vec<Linha>,
}

/// Tudo o que a página mostra.
#[derive(Debug, Default, Clone, Serialize)]
pub struct Vista {
    pub versao: &'static str,
    /// Veio da Microsoft Store: a página não oferece atualizações.
    pub loja: bool,
    pub fase: Fase,
    /// O que está a acontecer ou correu mal, numa frase.
    pub mensagem: String,
    /// A mesma frase sem nomes, para o relatório. Vazia quando correu tudo bem.
    pub motivo: String,
    pub leitura: Option<Leitura>,
    pub saves: Vec<SaveVisto>,
    /// O endereço que vai no código. `None` sem rede.
    pub endereco: Option<String>,
    /// Quando chegou a última cópia inteira do telemóvel, em milissegundos desde 1970.
    pub telemovel: Option<u64>,
    /// A carreira joga em libras; sem escolha, euros.
    pub libras: bool,
    /// Quando a app disse que guardou a leitura atual, no telemóvel e neste PC, em milissegundos desde 1970.
    pub recebeu_telemovel: Option<u64>,
    pub recebeu_pc: Option<u64>,
    /// Como vai, ou como acabou, a procura de saves antigos.
    pub anteriores: String,
    /// A pasta dos saves que a pessoa indicou. Só a página, no próprio PC, a vê.
    pub pasta: Option<String>,
}

/// O que se pediu na página.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Pedido {
    Usar(PathBuf),
    /// Ler os saves antigos da carreira em uso.
    Anteriores,
}

#[derive(Default)]
struct Interior {
    vista: Vista,
    em_uso: Option<PathBuf>,
    pedido: Option<Pedido>,
    moeda: Option<PathBuf>,
    pasta: Option<PathBuf>,
    /// O que o telemóvel está a enviar e o último envio completo. Fica só na memória.
    partes: Vec<String>,
    telemovel: String,
}
/// Partes de um envio: 40 chegam para mais de 70 MB.
const PARTES: usize = 40;

/// Partilhado entre quem lê os saves e quem responde ao navegador.
#[derive(Clone, Default)]
pub struct Painel(Arc<(Mutex<Interior>, Condvar)>);

fn id_de(p: &Path) -> String {
    let mut h = DefaultHasher::new();
    p.hash(&mut h);
    format!("{:016x}", h.finish())
}

impl Painel {
    pub fn novo(versao: &'static str) -> Painel {
        let p = Painel::default();
        p.mudar(|v| {
            v.versao = versao;
            v.loja = crate::actualizar::da_loja();
        });
        p
    }

    pub fn mudar(&self, f: impl FnOnce(&mut Vista)) {
        if let Ok(mut i) = self.0 .0.lock() {
            f(&mut i.vista);
        }
    }

    /// Onde a escolha da moeda fica guardada entre aberturas.
    pub fn moeda_em(&self, ficheiro: PathBuf) {
        if let Ok(mut i) = self.0 .0.lock() {
            i.vista.libras = std::fs::read_to_string(&ficheiro).is_ok_and(|t| t.trim() == "libra");
            i.moeda = Some(ficheiro);
        }
    }

    pub fn libras(&self) -> bool {
        self.0 .0.lock().is_ok_and(|i| i.vista.libras)
    }

    /// Onde fica guardada a pasta dos saves que a pessoa indicar.
    pub fn pasta_em(&self, ficheiro: PathBuf) {
        let p = std::fs::read_to_string(&ficheiro).ok().map(|t| t.trim().to_string()).filter(|t| !t.is_empty());
        crate::leitura::indicar_pasta(p.as_ref().map(PathBuf::from));
        if let Ok(mut i) = self.0 .0.lock() {
            (i.vista.pasta, i.pasta) = (p, Some(ficheiro));
        }
    }

    /// Quantos saves há na pasta. Sem nenhum, fica tudo como estava. Vazia, volta às pastas do costume.
    fn mudar_pasta(&self, texto: &str) -> Option<usize> {
        // "Copiar como caminho", no Windows, traz aspas
        let t = texto.trim().trim_matches('"').trim();
        let p = Path::new(t);
        let n = if t.is_empty() { 0 } else if p.is_absolute() { crate::leitura::por_data(&crate::leitura::saves_em(p)).len() } else { return None };
        if n > 0 || t.is_empty() {
            let mut i = self.0 .0.lock().ok()?;
            i.vista.pasta = (n > 0).then(|| t.to_string());
            crate::leitura::indicar_pasta((n > 0).then(|| p.into()));
            if let Some(f) = &i.pasta {
                let _ = std::fs::write(f, t);
            }
        }
        Some(n)
    }

    /// Guarda a escolha e volta a ler o save em uso.
    fn mudar_moeda(&self, moeda: &str) -> bool {
        let Ok(mut i) = self.0 .0.lock() else { return false };
        if !["euro", "libra"].contains(&moeda) {
            return false;
        }
        i.vista.libras = moeda == "libra";
        if let Some(f) = &i.moeda {
            // se não der para gravar, vale até fechar o programa
            let _ = std::fs::write(f, moeda);
        }
        i.pedido = i.em_uso.clone().map(Pedido::Usar);
        self.0 .1.notify_all();
        true
    }

    /// Uma parte do que o telemóvel envia, por ordem. Falso se não for a que se esperava.
    pub fn do_telemovel(&self, parte: usize, de: usize, dados: String) -> bool {
        let Ok(mut i) = self.0 .0.lock() else { return false };
        if de == 0 || de > PARTES || parte >= de || dados.is_empty() {
            return false;
        }
        if parte == 0 {
            i.partes.clear();
        }
        if parte != i.partes.len() {
            return false;
        }
        i.partes.push(dados);
        if parte + 1 == de {
            i.telemovel = std::mem::take(&mut i.partes).concat();
            i.vista.telemovel = std::time::SystemTime::now().duration_since(UNIX_EPOCH).ok().map(|d| d.as_millis() as u64);
        }
        true
    }

    pub fn a_ler(&self, save: &Path) {
        let nome = save.file_stem().unwrap_or_default().to_string_lossy().into_owned();
        self.mudar(|v| (v.fase, v.mensagem, v.motivo) = (Fase::Ler, format!("A ler {nome}. Pode demorar um minuto."), String::new()));
    }

    pub fn pronto(&self, save: &Path, l: Leitura) {
        if let Ok(mut i) = self.0 .0.lock() {
            i.em_uso = Some(save.into());
            i.vista.saves.iter_mut().for_each(|s| s.em_uso = s.caminho == save);
            (i.vista.fase, i.vista.mensagem, i.vista.leitura) = (Fase::Pronto, String::new(), Some(l));
            i.vista.motivo.clear();
            (i.vista.recebeu_telemovel, i.vista.recebeu_pc) = (None, None);
            i.vista.anteriores.clear();
        }
    }

    /// Correu mal, ou ficou de fora. O que já estava lido continua à vista e a servir o telemóvel.
    pub fn aviso(&self, t: impl Into<String>) {
        let t = t.into();
        self.mudar(|v| (v.fase, v.motivo, v.mensagem) = (if v.leitura.is_some() { Fase::Pronto } else { Fase::Erro }, crate::sem_nomes(&t), t));
    }

    /// Os saves que há, do mais recente para o mais antigo.
    pub fn saves(&self, l: Vec<PathBuf>) {
        let Ok(mut i) = self.0 .0.lock() else { return };
        let mut vistos: BTreeMap<String, usize> = BTreeMap::new();
        let saves = l.into_iter().filter_map(|p| {
            let edicao = edicao(&p);
            let n = vistos.entry(edicao.clone()).or_default();
            *n += 1;
            if *n > SAVES {
                return None;
            }
            let gravado = p.metadata().ok()?.modified().ok()?.duration_since(UNIX_EPOCH).ok()?.as_millis() as u64;
            Some(SaveVisto { id: id_de(&p), nome: p.file_stem()?.to_string_lossy().into_owned(), gravado, em_uso: i.em_uso.as_ref() == Some(&p), edicao, caminho: p })
        });
        let saves = saves.collect();
        i.vista.saves = saves;
    }

    /// Só se aceita um save que esteja na lista mostrada.
    fn escolher(&self, id: &str) -> bool {
        let Ok(mut i) = self.0 .0.lock() else { return false };
        let Some(p) = i.vista.saves.iter().find(|s| s.id == id).map(|s| s.caminho.clone()) else { return false };
        i.pedido = Some(Pedido::Usar(p));
        self.0 .1.notify_all();
        true
    }

    /// A app guardou a leitura atual.
    pub fn recebeu(&self, neste_pc: bool) {
        let agora = std::time::SystemTime::now().duration_since(UNIX_EPOCH).ok().map(|d| d.as_millis() as u64);
        self.mudar(|v| if neste_pc { v.recebeu_pc = agora } else { v.recebeu_telemovel = agora });
    }

    /// Só faz sentido com uma carreira já lida.
    fn pedir_anteriores(&self) -> bool {
        let Ok(mut i) = self.0 .0.lock() else { return false };
        if i.vista.fase != Fase::Pronto || i.pedido.is_some() {
            return false;
        }
        i.pedido = Some(Pedido::Anteriores);
        i.vista.anteriores = "À procura de saves antigos…".into();
        self.0 .1.notify_all();
        true
    }

    /// Espera até `tempo`, ou menos se alguém pedir alguma coisa na página.
    pub fn esperar(&self, tempo: Duration) -> Option<Pedido> {
        let i = self.0 .0.lock().ok()?;
        self.0 .1.wait_timeout_while(i, tempo, |i| i.pedido.is_none()).ok()?.0.pedido.take()
    }

    /// A resposta a um pedido que já se sabe vir deste PC e com a chave certa: tipo e corpo.
    pub fn responder(&self, metodo: &str, caminho: &str) -> Option<(&'static str, String)> {
        match (metodo, caminho) {
            ("GET", "") => Some(("text/html; charset=utf-8", PAGINA.into())),
            ("GET", "/estado") => {
                let v = self.0 .0.lock().ok()?.vista.clone();
                let mut j = serde_json::to_value(&v).ok()?;
                j["qr"] = v.endereco.as_deref().and_then(qr_svg).into();
                Some(("application/json", j.to_string()))
            }
            ("GET", "/telemovel") => {
                let t = self.0 .0.lock().ok()?.telemovel.clone();
                (!t.is_empty()).then_some(("text/plain; charset=utf-8", t))
            }
            ("POST", c) if c.starts_with("/moeda/") => self.mudar_moeda(&c["/moeda/".len()..]).then(|| ("application/json", "{}".into())),
            ("POST", c) if c.starts_with("/pasta/") => Some(("application/json", format!("{{\"saves\":{}}}", self.mudar_pasta(&sem_percentagens(&c["/pasta/".len()..])?)?))),
            ("POST", "/anteriores") => self.pedir_anteriores().then(|| ("application/json", "{}".into())),
            ("POST", c) => self.escolher(c.strip_prefix("/usar/")?).then(|| ("application/json", "{}".into())),
            _ => None,
        }
    }
}

/// O texto de um `encodeURIComponent`.
fn sem_percentagens(t: &str) -> Option<String> {
    let (mut b, mut v) = (t.bytes(), vec![]);
    while let Some(c) = b.next() {
        v.push(if c == b'%' { ((b.next()? as char).to_digit(16)? * 16 + (b.next()? as char).to_digit(16)?) as u8 } else { c });
    }
    String::from_utf8(v).ok()
}

/// O desenho do código, com a margem branca de que as câmaras precisam.
fn qr_svg(texto: &str) -> Option<String> {
    let q = qrcodegen::QrCode::encode_text(texto, qrcodegen::QrCodeEcc::Medium).ok()?;
    let (n, m) = (q.size(), 4);
    let escuros: String = (0..n).flat_map(|y| (0..n).map(move |x| (x, y))).filter(|(x, y)| q.get_module(*x, *y)).map(|(x, y)| format!("M{} {}h1v1h-1z", x + m, y + m)).collect();
    let l = n + 2 * m;
    Some(format!("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 {l} {l}\" shape-rendering=\"crispEdges\"><path fill=\"#fff\" d=\"M0 0h{l}v{l}H0z\"/><path fill=\"#000\" d=\"{escuros}\"/></svg>"))
}

pub fn endereco(chave: &str, porta: u16) -> String {
    format!("http://127.0.0.1:{porta}/pc/{chave}")
}

/// Verdadeiro se o programa já está aberto noutra janela, com esta chave.
pub fn ja_aberto(chave: &str, porta: u16) -> bool {
    let pedir = || -> std::io::Result<String> {
        let espera = Duration::from_secs(2);
        let mut l = TcpStream::connect_timeout(&SocketAddr::from((Ipv4Addr::LOCALHOST, porta)), espera)?;
        l.set_read_timeout(Some(espera))?;
        write!(l, "GET /pc/{chave}/estado HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n")?;
        let mut t = String::new();
        l.take(65_536).read_to_string(&mut t)?;
        Ok(t)
    };
    pedir().is_ok_and(|t| t.starts_with("HTTP/1.1 200"))
}

/// Abre a página no navegador do utilizador. Se não abrir, o endereço está escrito na janela.
pub fn abrir_no_navegador(url: &str) {
    if cfg!(windows) && std::env::var_os("FMHUB_SEM_NAVEGADOR").is_none() {
        let _ = std::process::Command::new("explorer.exe").arg(url).spawn();
    }
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn a_moeda_fica_guardada_e_so_aceita_as_duas() {
        let f = std::env::temp_dir().join(format!("fmhub-moeda-{}", std::process::id()));
        let _ = std::fs::remove_file(&f);
        let p = Painel::novo("0");
        p.moeda_em(f.clone());
        assert!(!p.libras() && p.responder("POST", "/moeda/dolar").is_none());
        assert!(p.responder("POST", "/moeda/libra").is_some() && p.libras());
        let outro = Painel::novo("0");
        outro.moeda_em(f.clone());
        assert!(outro.libras());
        std::fs::remove_file(f).unwrap();
    }

    #[test]
    fn le_um_caminho_escrito_num_endereco() {
        assert_eq!(sem_percentagens("D%3A%5CJogos%20do%20Z%C3%A9").as_deref(), Some("D:\\Jogos do Zé"));
        assert!(sem_percentagens("%4").is_none() && sem_percentagens("%zz").is_none() && sem_percentagens("%ff").is_none());
    }

    #[test]
    fn a_edicao_vem_da_pasta_do_jogo() {
        let de = |pasta: &str| edicao(&PathBuf::from(pasta).join("games").join("um.fm"));
        assert_eq!(de("Sports Interactive/Football Manager 2020"), "FM20");
        assert_eq!(de("Sports Interactive/Football Manager 27"), "FM27");
        assert_eq!(de("Football Manager Touch"), "");
        assert_eq!(edicao(Path::new("Transferidos/um.fm")), "");
    }

    #[test]
    fn so_se_escolhe_um_save_da_lista() {
        let d = std::env::temp_dir().join(format!("fmhub-painel-{}", std::process::id()));
        std::fs::create_dir_all(&d).unwrap();
        let (a, b) = (d.join("Ana - Um.fm"), d.join("Ana - Dois.fm"));
        std::fs::write(&a, "1").unwrap();
        std::fs::write(&b, "2").unwrap();
        let p = Painel::novo("0");
        p.saves(vec![a.clone(), b.clone()]);
        p.pronto(&a, Leitura::default());
        let t = p.responder("GET", "/estado").unwrap().1;
        assert!(t.contains("Ana - Um") && !t.contains(d.to_str().unwrap()), "a página não recebe os caminhos");
        let v: serde_json::Value = serde_json::from_str(&t).unwrap();
        assert_eq!((v["fase"].as_str(), v["saves"][0]["em_uso"].as_bool(), v["saves"][1]["em_uso"].as_bool()), (Some("pronto"), Some(true), Some(false)));
        assert!(p.responder("POST", "/usar/../../x").is_none() && p.responder("GET", "/usar/x").is_none());
        assert_eq!(p.esperar(Duration::ZERO), None);
        assert!(p.responder("POST", &format!("/usar/{}", v["saves"][1]["id"].as_str().unwrap())).is_some());
        assert_eq!(p.esperar(Duration::from_secs(9)), Some(Pedido::Usar(b)));
        assert_eq!(p.esperar(Duration::ZERO), None, "um pedido só conta uma vez");
        // um erro depois de uma leitura boa não a esconde
        p.aviso("O save «Ana - Um» ficou de fora.");
        let t = p.responder("GET", "/estado").unwrap().1;
        assert!(t.contains("\"fase\":\"pronto\"") && t.contains("\"motivo\":\"O save «…» ficou de fora.\""), "{t}");
        std::fs::remove_dir_all(&d).unwrap();
    }

    #[test]
    fn o_codigo_desenhado_tem_margem() {
        let s = qr_svg("http://192.168.1.9:47124/abcdefghijkmnpqr").unwrap();
        assert!(s.starts_with("<svg") && s.contains("M4 4h1v1h-1z") && !s.contains("M3 "));
    }
}
