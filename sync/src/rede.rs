//! Passar os dados para o telemóvel pela rede de casa, sem internet, contas nem servidores de ninguém.
//!
//! Uma página https não pode ir buscar dados a um endereço http da rede de casa, mas pode ir até lá e voltar.
//! O telemóvel abre `http://<PC>:47124/<chave>`; a resposta é uma página que volta logo para a app com os dados a
//! seguir ao `#`. O que vem depois do `#` fica no telemóvel: o navegador nunca o envia ao site.
//!
//! Os navegadores que o permitem (Chrome, Edge e Samsung Internet) fazem melhor: com autorização da pessoa, a app pede
//! `/<chave>/dados` sem sair do ecrã, e `/<chave>/imagens` só com as imagens que lhe faltam. Não há limite de tamanho.
//!
//! O endereço só responde a quem está numa rede privada e sabe a chave, que vai no código QR.

use crate::painel::Painel;
use crate::{actualizar, caras, leituras, Erro, Resultado};
use qrcodegen::{QrCode, QrCodeEcc};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::hash::{BuildHasher, Hasher};
use std::io::{Read, Write};
use std::net::{IpAddr, Ipv4Addr, TcpListener, TcpStream, UdpSocket};
use std::path::Path;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

pub const APP: &str = "https://silentcreeperxd.github.io/FM-Hub/";
pub const PORTA: u16 = 47124;
const LETRAS: &[u8; 32] = b"abcdefghijkmnpqrstuvwxyz23456789";
const TAMANHO_DA_CHAVE: usize = 16;
/// Uma parte do envio do telemóvel cabe num endereço do navegador.
const MAIOR_PARTE: usize = 2_000_000;
/// O que vai num endereço, com folga para o resto: o Chrome corta aos 2 MB.
const MAIOR_ENDERECO: usize = 1_950_000;
/// Uma lista de IDs de imagens.
const MAIOR_LISTA: usize = 200_000;
const PACIENCIA: Duration = Duration::from_secs(5);
/// O navegador abre ligações a mais, por precaução. Acima disto não é um telemóvel.
const LIGACOES: usize = 16;

/// A última leitura, pronta a seguir pelos dois caminhos.
#[derive(Default)]
pub struct Pacote {
    /// Para ir num endereço: tudo, com as imagens que couberem, mais pequenas.
    leve: String,
    /// Para a ligação direta: os dados, e de cada imagem só o ID e a versão.
    dados: String,
    /// O que a app pergunta ao abrir, para saber se há novidades: a marca desta leitura e a data do jogo.
    novo: String,
    marca: String,
    imagens: HashMap<String, String>,
}

impl Pacote {
    /// Do ficheiro que se importa na app.
    pub fn de(json: &[u8]) -> Option<Pacote> {
        let mut v: Value = serde_json::from_slice(json).ok()?;
        let fotos = v["fotos"].as_array_mut().map(std::mem::take).unwrap_or_default();
        // muda com um save novo, com leituras antigas que se juntem e com uma versão do programa que leia mais
        let gravado = v["registos"].as_array().into_iter().flatten().filter_map(|r| r["quando"].as_u64()).max().unwrap_or(0);
        let datas = leituras::datas(&v);
        let marca = format!("{gravado}.{}.{}", datas.len(), env!("CARGO_PKG_VERSION"));
        v["marca"] = json!(marca);
        let novo = json!({"marca": marca, "data": datas.last()}).to_string();
        v["imagens"] = fotos.iter().map(|f| json!([f["id"], f["v"]])).collect();
        let dados = empacotar(v.to_string().as_bytes());
        v["fotos"] = caras::leves(&fotos).into();
        let mut leve = empacotar(v.to_string().as_bytes());
        while leve.len() > MAIOR_ENDERECO && leituras::sem_a_mais_antiga(&mut v) {
            leve = empacotar(v.to_string().as_bytes());
        }
        Some(Pacote { leve, dados, novo, marca, imagens: fotos.iter().filter_map(|f| Some((f["id"].as_str()?.to_string(), f.to_string()))).collect() })
    }

    /// As pedidas, numa lista JSON. O que não houver fica de fora.
    fn escolher(&self, ids: &[String]) -> String {
        format!("[{}]", ids.iter().filter_map(|i| self.imagens.get(i)).map(String::as_str).collect::<Vec<_>>().join(","))
    }
}

/// O que há para o telemóvel.
#[derive(Default, Clone)]
pub enum Estado {
    #[default]
    ALer,
    Pronto(Arc<Pacote>),
    /// Ainda não houve nenhuma leitura com sucesso. O motivo só aparece na janela, no PC.
    Falhou,
}

pub type Dados = Arc<Mutex<Estado>>;

/// O endereço que o código mostra. O router pode dar outro ao PC, ou o programa abrir antes de haver rede.
#[derive(Default)]
pub struct Morada {
    mostrada: Option<Ipv4Addr>,
    candidata: Option<Ipv4Addr>,
}

impl Morada {
    /// O que se mostrou no código.
    pub fn mostrou(&mut self, ip: Ipv4Addr) {
        (self.mostrada, self.candidata) = (Some(ip), None);
    }

    /// Verdadeiro quando há um endereço novo, visto duas vezes seguidas. Ficar sem rede não conta como mudança.
    pub fn mudou(&mut self, actual: Option<Ipv4Addr>) -> bool {
        let novo = actual.filter(|ip| self.mostrada != Some(*ip));
        let certo = novo.is_some() && novo == self.candidata;
        self.candidata = novo;
        certo
    }
}

/// A chave guarda-se na pasta do programa, para o telemóvel só ter de ler o código uma vez.
pub fn chave(ficheiro: &Path) -> Resultado<String> {
    if let Some(k) = std::fs::read_to_string(ficheiro).ok().map(|t| t.trim().to_string()).filter(|k| chave_valida(k)) {
        return Ok(k);
    }
    // cada RandomState nasce com números ao acaso do sistema
    let k: String = (0..TAMANHO_DA_CHAVE)
        .map(|_| LETRAS[(std::collections::hash_map::RandomState::new().build_hasher().finish() >> 59) as usize] as char)
        .collect();
    std::fs::write(ficheiro, &k).map_err(|e| Erro(format!("Não consigo guardar a chave da ligação: {e}")))?;
    Ok(k)
}

fn chave_valida(k: &str) -> bool {
    k.len() == TAMANHO_DA_CHAVE && k.bytes().all(|b| LETRAS.contains(&b))
}

/// O endereço deste PC na rede de casa. Escolher o caminho para fora não envia nada.
/// `FMHUB_IP` serve para o indicar à mão, por exemplo com uma VPN ligada.
pub fn endereco() -> Option<Ipv4Addr> {
    if let Some(ip) = std::env::var("FMHUB_IP").ok().and_then(|t| t.parse::<Ipv4Addr>().ok()).filter(Ipv4Addr::is_private) {
        return Some(ip);
    }
    let s = UdpSocket::bind("0.0.0.0:0").ok()?;
    s.connect("192.0.2.1:9").ok()?;
    match s.local_addr().ok()?.ip() {
        IpAddr::V4(ip) if ip.is_private() => Some(ip),
        _ => None,
    }
}

/// Fica a responder em segundo plano, até o programa fechar.
pub fn servir(porta: TcpListener, chave: String, dados: Dados, painel: Painel) {
    std::thread::spawn(move || {
        let abertas = Arc::new(AtomicUsize::new(0));
        for l in porta.incoming().flatten() {
            if abertas.fetch_add(1, Ordering::SeqCst) >= LIGACOES {
                abertas.fetch_sub(1, Ordering::SeqCst);
                continue;
            }
            let (chave, dados, painel, abertas) = (chave.clone(), dados.clone(), painel.clone(), abertas.clone());
            std::thread::spawn(move || {
                let _ = atender(l, &chave, &dados, &painel);
                abertas.fetch_sub(1, Ordering::SeqCst);
            });
        }
    });
}

fn da_rede_de_casa(ip: IpAddr) -> bool {
    matches!(ip, IpAddr::V4(v) if v.is_private() || v.is_loopback())
}

fn atender(mut l: TcpStream, chave: &str, dados: &Dados, painel: &Painel) -> std::io::Result<()> {
    if !da_rede_de_casa(l.peer_addr()?.ip()) {
        return Ok(());
    }
    l.set_read_timeout(Some(PACIENCIA))?;
    l.set_write_timeout(Some(PACIENCIA))?;
    let (aqui, inicio) = (l.local_addr()?, Instant::now());
    let mut pedido = vec![];
    let mut bloco = [0; 1024];
    while !pedido.windows(4).any(|w| w == b"\r\n\r\n") {
        let n = l.read(&mut bloco)?;
        if n == 0 || pedido.len() > 16_384 || inicio.elapsed() > PACIENCIA {
            return Ok(());
        }
        pedido.extend(&bloco[..n]);
    }
    let en = crate::idioma::pede_ingles(cabecalho(&pedido, "accept-language"));
    if let Some((metodo, caminho)) = pedido_do_pc(&pedido, chave).filter(|_| l.peer_addr().is_ok_and(|a| a.ip().is_loopback())) {
        // outra página aberta no navegador não pode mandar nada, mesmo que saiba a chave
        if metodo == "POST" && cabecalho(&pedido, "origin") != Some(&format!("http://127.0.0.1:{}", aqui.port())) {
            return enviar(&mut l, "403 Forbidden", "text/plain; charset=utf-8", "");
        }
        if let ("POST", Some(sha256)) = (metodo.as_str(), caminho.strip_prefix("/actualizar/")) {
            let r = receber(&mut l, &pedido).and_then(|b| actualizar::actualizar(&b, sha256));
            let (estado, texto) = match &r {
                Ok(()) => ("200 OK", String::new()),
                Err(e) => ("409 Conflict", e.to_string()),
            };
            let enviado = enviar(&mut l, estado, "text/plain; charset=utf-8", &texto);
            if r.is_ok() {
                crate::diga!("\nA versão nova abriu noutra janela. Esta fecha-se.");
                std::process::exit(0);
            }
            return enviado;
        }
        let (estado, (tipo, corpo)) = match painel.responder(&metodo, &caminho) {
            Some(r) => ("200 OK", r),
            None => ("404 Not Found", ("text/plain; charset=utf-8", "Nada aqui".into())),
        };
        return enviar(&mut l, estado, tipo, &corpo);
    }
    // o telemóvel traz a cópia a seguir ao #: esta página volta a entregá-la, aqui mesmo, ao programa
    if let Some((metodo, resto)) = pedido_de_envio(&pedido, chave) {
        if metodo == "GET" && resto.is_empty() {
            return enviar(&mut l, "200 OK", "text/html; charset=utf-8", &pagina_de_envio(en));
        }
        // só a página que este programa acabou de servir pode entregar
        if metodo != "POST" || cabecalho(&pedido, "origin") != Some(&format!("http://{aqui}")) {
            return enviar(&mut l, "403 Forbidden", "text/plain; charset=utf-8", "");
        }
        let parte = resto.strip_prefix('/').and_then(|r| r.split_once('/')).and_then(|(i, n)| Some((i.parse().ok()?, n.parse().ok()?)));
        let chegou = parte.zip(corpo(&mut l, &pedido, MAIOR_PARTE)).and_then(|((i, n), b)| painel.do_telemovel(i, n, String::from_utf8(b).ok()?).then_some(()));
        let estado = if chegou.is_some() { "200 OK" } else { "409 Conflict" };
        return enviar(&mut l, estado, "text/plain; charset=utf-8", "");
    }
    if let Some((metodo, que)) = pedido_direto(&pedido, chave) {
        // lê-se sempre o que foi enviado: fechar com ele por ler corta a ligação antes de a resposta chegar
        let enviado = if metodo == "POST" { corpo(&mut l, &pedido, MAIOR_LISTA) } else { None };
        // só a app pode ler a resposta, e só ela a recebe
        if cabecalho(&pedido, "origin") != Some(origem_da_app()) {
            return enviar(&mut l, "403 Forbidden", "text/plain; charset=utf-8", "");
        }
        let d = dados.lock().map(|d| d.clone()).unwrap_or_default();
        let (estado, texto) = match (d, metodo.as_str(), que) {
            (Estado::ALer, ..) => ("503 Service Unavailable", "a ler".into()),
            (Estado::Falhou, ..) => ("503 Service Unavailable", "falhou".into()),
            (Estado::Pronto(p), "GET", "dados") => ("200 OK", p.dados.clone()),
            (Estado::Pronto(p), "GET", "novo") => ("200 OK", p.novo.clone()),
            (Estado::Pronto(p), "POST", "recebido") => {
                // uma resposta a uma leitura que entretanto já foi substituída não conta
                if enviado.is_some_and(|b| b == p.marca.as_bytes()) {
                    let de = l.peer_addr()?.ip();
                    painel.recebeu(de.is_loopback() || de == aqui.ip());
                }
                ("200 OK", String::new())
            }
            (Estado::Pronto(p), "POST", "imagens") => match enviado.and_then(|b| serde_json::from_slice::<Vec<String>>(&b).ok()) {
                Some(ids) => ("200 OK", p.escolher(&ids)),
                None => ("400 Bad Request", String::new()),
            },
            _ => ("404 Not Found", String::new()),
        };
        return enviar_com(&mut l, estado, "text/plain; charset=utf-8", &texto, &format!("Access-Control-Allow-Origin: {}\r\nVary: Origin\r\n", origem_da_app()));
    }
    let certo = pedido.starts_with(format!("GET /{chave} HTTP/1.").as_bytes());
    let (estado, pagina) = if !certo {
        ("404 Not Found", pagina(en, "Nada aqui", "Lê outra vez o código que está na janela do FM HUB Sync.", ""))
    } else {
        // não se prende o cadeado enquanto se envia
        let d = dados.lock().map(|d| d.clone()).unwrap_or_default();
        ("200 OK", match d {
            Estado::Pronto(d) => volta(en, &format!("{APP}#receber={aqui}/{chave}.{}", d.leve)),
            Estado::Falhou => pagina(en, "O save não foi lido", &format!("Vê o motivo na janela do FM HUB Sync, no PC. Esta página tenta outra vez sozinha. Os dados que já tens não mudaram.</p><p><a href=\"{APP}#dados\">Voltar ao FM HUB</a>"), "<meta http-equiv=\"refresh\" content=\"10\">"),
            Estado::ALer => pagina(en, "A ler o save", "Os dados ainda não estão prontos. Esta página tenta outra vez sozinha.", "<meta http-equiv=\"refresh\" content=\"3\">"),
        })
    };
    enviar(&mut l, estado, "text/html; charset=utf-8", &pagina)
}

/// A origem da app, como o navegador a escreve no cabeçalho `Origin`.
fn origem_da_app() -> &'static str {
    APP.trim_end_matches("/FM-Hub/")
}

/// Um pedido que a app faz sem sair do ecrã.
fn pedido_direto(pedido: &[u8], chave: &str) -> Option<(String, &'static str)> {
    let linha = std::str::from_utf8(pedido.split(|b| *b == b'\r').next()?).ok()?;
    let mut p = linha.split(' ');
    let (metodo, caminho) = (p.next()?, p.next()?);
    let resto = caminho.strip_prefix('/')?.strip_prefix(chave)?;
    Some((metodo.into(), match resto { "/dados" => "dados", "/imagens" => "imagens", "/novo" => "novo", "/recebido" => "recebido", _ => return None }))
}

/// O método e o que vem depois de `/<chave>/receber`.
fn pedido_de_envio(pedido: &[u8], chave: &str) -> Option<(String, String)> {
    let linha = std::str::from_utf8(pedido.split(|b| *b == b'\r').next()?).ok()?;
    let mut p = linha.split(' ');
    let (metodo, caminho) = (p.next()?, p.next()?);
    let resto = caminho.strip_prefix('/')?.strip_prefix(chave)?.strip_prefix("/receber")?;
    (resto.is_empty() || resto.starts_with('/')).then(|| (metodo.into(), resto.into()))
}

fn pagina_de_envio(en: bool) -> String {
    let falha = na_lingua("Não chegou. Volta atrás e tenta outra vez.", en).replace('\'', "\\'");
    pagina(en, "A enviar para o PC", "<span id=\"estado\">Um momento.</span>", "")
        + &format!("<script>const m=location.hash.slice(1).match(/^(\\d+)\\.(\\d+)\\.([\\w-]+)$/),falhou=()=>{{document.getElementById('estado').textContent='{falha}'}};\
            if(!m)falhou();else fetch(location.pathname+'/'+m[1]+'/'+m[2],{{method:'POST',body:m[3]}}).then(r=>{{if(!r.ok)throw 0;location.replace('{APP}#enviado='+m[1]+'.'+m[2])}}).catch(falhou)</script>")
}

fn cabecalho<'a>(pedido: &'a [u8], nome: &str) -> Option<&'a str> {
    let fim = pedido.windows(4).position(|w| w == b"\r\n\r\n")?;
    let mut l = std::str::from_utf8(&pedido[..fim]).ok()?.split("\r\n").skip(1).filter_map(|l| l.split_once(':'));
    l.find(|(k, _)| k.eq_ignore_ascii_case(nome)).map(|(_, v)| v.trim())
}

/// O programa novo, que vem no corpo do pedido.
fn receber(l: &mut TcpStream, pedido: &[u8]) -> Resultado<Vec<u8>> {
    corpo(l, pedido, actualizar::MAIOR).ok_or_else(|| Erro("O ficheiro da versão nova não chegou inteiro. Tenta outra vez.".to_string()))
}

/// O corpo inteiro de um pedido, até `maior`.
fn corpo(l: &mut TcpStream, pedido: &[u8], maior: usize) -> Option<Vec<u8>> {
    let n: usize = cabecalho(pedido, "content-length")?.parse().ok().filter(|n| *n <= maior)?;
    let de = pedido.windows(4).position(|w| w == b"\r\n\r\n")? + 4;
    let mut b = pedido[de..].to_vec();
    let falta = n.checked_sub(b.len())?;
    l.take(falta as u64).read_to_end(&mut b).ok()?;
    (b.len() == n).then_some(b)
}

/// O método e o que vem depois de `/pc/<chave>`, se for um pedido para a página do PC.
fn pedido_do_pc(pedido: &[u8], chave: &str) -> Option<(String, String)> {
    let linha = std::str::from_utf8(pedido.split(|b| *b == b'\r').next()?).ok()?;
    let mut p = linha.split(' ');
    let (metodo, caminho) = (p.next()?, p.next()?);
    let resto = caminho.strip_prefix("/pc/")?.strip_prefix(chave)?;
    (resto.is_empty() || resto.starts_with('/')).then(|| (metodo.into(), resto.into()))
}

fn enviar(l: &mut TcpStream, estado: &str, tipo: &str, corpo: &str) -> std::io::Result<()> {
    enviar_com(l, estado, tipo, corpo, "")
}

fn enviar_com(l: &mut TcpStream, estado: &str, tipo: &str, corpo: &str, mais: &str) -> std::io::Result<()> {
    let cabecalho = format!(
        "HTTP/1.1 {estado}\r\nContent-Type: {tipo}\r\nContent-Length: {}\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nX-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY\r\nContent-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self' https://silentcreeperxd.github.io\r\n{mais}Connection: close\r\n\r\n",
        corpo.len()
    );
    l.write_all(cabecalho.as_bytes())?;
    l.write_all(corpo.as_bytes())?;
    l.flush()
}

/// Traduz só o texto entre as etiquetas.
fn na_lingua(t: &str, en: bool) -> String {
    if !en {
        return t.into();
    }
    t.split_inclusive('>').map(|p| match p.split_once('<') {
        Some((a, b)) => format!("{}<{b}", crate::idioma::em_ingles(a)),
        None => crate::idioma::em_ingles(p),
    }).collect()
}

fn pagina(en: bool, titulo: &str, texto: &str, extra: &str) -> String {
    let (titulo, texto, lingua) = (na_lingua(titulo, en), na_lingua(texto, en), if en { "en-GB" } else { "pt-PT" });
    format!(
        "<!doctype html><html lang=\"{lingua}\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width\">{extra}<title>FM HUB Sync</title>\
         <style>body{{background:#141d2b;color:#e8eef6;font:17px/1.5 system-ui;margin:0;padding:22vh 24px;text-align:center}}h1{{font-size:22px}}a{{color:#35c2a8}}</style><h1>{titulo}</h1><p>{texto}</p>"
    )
}

/// `destino` só tem letras, algarismos e sinais de endereço: não há nada a escapar.
fn volta(en: bool, destino: &str) -> String {
    pagina(en, "A voltar ao FM HUB", &format!("Se não abrir sozinho, <a href=\"{destino}\">toca aqui</a>."), "") + "<script>location.replace(document.querySelector('a').href)</script>"
}

/// Comprimido e escrito só com caracteres que podem ir num endereço.
pub fn empacotar(json: &[u8]) -> String {
    const B: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    let z = miniz_oxide::deflate::compress_to_vec(json, 9);
    let mut t = String::with_capacity(z.len() * 4 / 3 + 4);
    for c in z.chunks(3) {
        let n = c.iter().fold(0u32, |n, b| n << 8 | *b as u32) << (8 * (3 - c.len()));
        (0..=c.len()).for_each(|i| t.push(B[(n >> (18 - 6 * i) & 63) as usize] as char));
    }
    t
}

/// O código para o telemóvel ler. Numa janela preta, o que se pinta são os quadrados claros.
pub fn qr(texto: &str) -> Option<String> {
    let q = QrCode::encode_text(texto, QrCodeEcc::Low).ok()?;
    let (de, ate) = (-3, q.size() + 3);
    let claro = |x, y| y < ate && !q.get_module(x, y);
    let linha = |y| (de..ate).map(|x| match (claro(x, y), claro(x, y + 1)) { (true, true) => '█', (true, false) => '▀', (false, true) => '▄', _ => ' ' }).collect::<String>();
    Some((de..ate).step_by(2).map(linha).collect::<Vec<_>>().join("\n"))
}

#[cfg(test)]
mod testes {
    use super::*;

    fn pedir(porta: u16, caminho: &str) -> String {
        let mut l = TcpStream::connect(("127.0.0.1", porta)).unwrap();
        write!(l, "GET {caminho} HTTP/1.1\r\nHost: x\r\n\r\n").unwrap();
        let mut t = String::new();
        l.read_to_string(&mut t).unwrap();
        t
    }

    #[test]
    fn so_responde_a_quem_tem_a_chave() {
        let porta = TcpListener::bind("127.0.0.1:0").unwrap();
        let n = porta.local_addr().unwrap().port();
        let dados = Dados::default();
        let k = "abcdefghijkmnpqr";
        let painel = Painel::novo("0");
        let painel_ = painel.clone();
        servir(porta, k.into(), dados.clone(), painel);
        // uma ligação parada não atrasa as outras
        let _parada = TcpStream::connect(("127.0.0.1", n)).unwrap();
        assert!(pedir(n, &format!("/{k}")).contains("ainda não estão prontos"));
        *dados.lock().unwrap() = Estado::Falhou;
        let r = pedir(n, &format!("/{k}"));
        assert!(r.contains("não foi lido") && r.contains(&format!("{APP}#dados")) && !r.contains("#receber"));
        *dados.lock().unwrap() = Estado::Pronto(Arc::new(Pacote { leve: "SEGREDO".into(), dados: "DIRETO".into(), novo: "{}".into(), marca: "1.1".into(), imagens: HashMap::from([("7".into(), "{\"id\":\"7\"}".into())]) }));
        for mau in ["/", "/favicon.ico", "/abcdefghijkmnpqs", "/abcdefghijkmnpqrs", "/abcdefghijkmnpqr?x"] {
            let r = pedir(n, mau);
            assert!(r.starts_with("HTTP/1.1 404") && !r.contains("SEGREDO") && !r.contains(k), "{mau}");
        }
        let r = pedir(n, &format!("/{k}"));
        // a página do PC, só com a chave
        assert!(pedir(n, &format!("/pc/{k}")).contains("FM HUB Sync") && pedir(n, &format!("/pc/{k}/estado")).contains("\"fase\":\"ler\""));
        assert!(pedir(n, "/pc/abcdefghijkmnpqs").starts_with("HTTP/1.1 404") && pedir(n, &format!("/pc/{k}x")).starts_with("HTTP/1.1 404"));
        // um pedido vindo de outra página, ou sem dizer de onde vem, não manda nada
        for origem in ["", "Origin: https://mau.example\r\n", "Origin: null\r\n"] {
            for que in ["usar/0", "actualizar/0"] {
                let mut l = TcpStream::connect(("127.0.0.1", n)).unwrap();
                write!(l, "POST /pc/{k}/{que} HTTP/1.1\r\nHost: x\r\n{origem}Content-Length: 0\r\n\r\n").unwrap();
                let mut t = String::new();
                l.read_to_string(&mut t).unwrap();
                assert!(t.starts_with("HTTP/1.1 403"), "{que} {origem}");
            }
        }
        // a ligação direta só responde à app, com a chave certa
        let direto = |linha: &str, origem: &str, corpo: &str| {
            let mut l = TcpStream::connect(("127.0.0.1", n)).unwrap();
            write!(l, "{linha} HTTP/1.1\r\nHost: x\r\nOrigin: {origem}\r\nContent-Length: {}\r\n\r\n{corpo}", corpo.len()).unwrap();
            let mut t = String::new();
            l.read_to_string(&mut t).unwrap();
            t
        };
        let app = "https://silentcreeperxd.github.io";
        let r2 = direto(&format!("GET /{k}/dados"), app, "");
        assert!(r2.ends_with("\r\n\r\nDIRETO") && r2.contains(&format!("Access-Control-Allow-Origin: {app}\r\n")));
        assert!(direto(&format!("POST /{k}/imagens"), app, "[\"7\",\"8\"]").ends_with("\r\n\r\n[{\"id\":\"7\"}]"));
        assert!(direto(&format!("GET /{k}/novo"), app, "").ends_with("\r\n\r\n{}"));
        // só conta a leitura atual, e vinda da app
        let recebeu = || painel_.responder("GET", "/estado").unwrap().1.contains("\"recebeu_pc\":null");
        direto(&format!("POST /{k}/recebido"), app, "1.0");
        direto(&format!("POST /{k}/recebido"), "https://mau.example", "1.1");
        assert!(recebeu());
        direto(&format!("POST /{k}/recebido"), app, "1.1");
        assert!(!recebeu());
        assert!(direto(&format!("POST /{k}/imagens"), app, "x").starts_with("HTTP/1.1 400"));
        assert!(direto(&format!("GET /{k}/dados"), "https://mau.example", "").starts_with("HTTP/1.1 403"));
        assert!(direto("GET /abcdefghijkmnpqs/dados", app, "").starts_with("HTTP/1.1 404"));
        assert!(crate::painel::ja_aberto(k, n) && !crate::painel::ja_aberto("abcdefghijkmnpqs", n));
        assert!(r.contains(&format!("{APP}#receber=127.0.0.1:{n}/{k}.SEGREDO")) && r.contains("no-store"));
    }

    #[test]
    fn um_endereco_novo_so_conta_a_segunda_vez() {
        let (a, b) = ("192.168.1.9".parse().unwrap(), "192.168.1.20".parse().unwrap());
        let mut m = Morada::default();
        // abriu sem rede e ela só chegou depois
        assert!(!m.mudou(None) && !m.mudou(Some(a)) && m.mudou(Some(a)));
        m.mostrou(a);
        assert!(!m.mudou(Some(a)) && !m.mudou(None) && !m.mudou(None) && !m.mudou(Some(a)), "ficar sem rede não é mudar");
        assert!(!m.mudou(Some(b)) && !m.mudou(Some(a)) && !m.mudou(Some(b)), "um salto não chega");
        assert!(m.mudou(Some(b)));
        m.mostrou(b);
        assert!(!m.mudou(Some(b)) && !m.mudou(Some(b)));
    }

    #[test]
    fn a_chave_guarda_se_e_uma_estragada_refaz_se() {
        let f = std::env::temp_dir().join(format!("fmhub-chave-{}.txt", std::process::id()));
        let _ = std::fs::remove_file(&f);
        let a = chave(&f).unwrap();
        assert!(chave_valida(&a));
        assert_eq!(chave(&f).unwrap(), a);
        std::fs::write(&f, "../../x").unwrap();
        let b = chave(&f).unwrap();
        assert!(chave_valida(&b) && a != b);
        std::fs::remove_file(&f).unwrap();
    }

    #[test]
    fn cabe_na_janela_e_so_leva_caracteres_de_endereco() {
        let l = qr("http://192.168.100.100:47124/abcdefghijkmnpqr").unwrap();
        assert!(l.lines().all(|x| x.chars().count() <= 40) && l.lines().count() <= 20);
        let t = empacotar("{\"a\":\"ção\"}".repeat(50).as_bytes());
        assert!(t.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_') && t.len() < 100);
        assert!(!da_rede_de_casa("8.8.8.8".parse().unwrap()) && da_rede_de_casa("192.168.1.9".parse().unwrap()));
    }
}
