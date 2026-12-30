//! Trocar o programa por uma versão nova, a pedido de quem carrega no botão da página do PC.
//!
//! O programa não vai à internet: quem vai buscar o ficheiro ao site é a página, que o entrega aqui. Antes de trocar,
//! confere-se a impressão digital, experimenta-se o ficheiro novo e só se aceita uma versão mais recente. A que estava
//! fica ao lado, com outro nome. Sem assinatura digital, a confiança é a mesma de descarregar o .zip à mão.

use crate::{erro, Erro, Resultado};
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Duration, Instant};

pub const VERSAO: &str = env!("CARGO_PKG_VERSION");
/// O que o programa responde a `fmhub-sync versao`.
pub const APRESENTACAO: &str = "FM HUB Sync ";
/// Acima disto não é o programa.
pub const MAIOR: usize = 32 << 20;
const EXPERIENCIA: Duration = Duration::from_secs(20);
static OCUPADO: AtomicBool = AtomicBool::new(false);

/// Instalado como pacote (Microsoft Store): o manifesto fica ao lado do programa, a pasta é só de leitura e quem
/// atualiza é a loja.
pub fn da_loja() -> bool {
    std::env::current_exe().ok().and_then(|p| p.parent().map(|p| p.join("AppxManifest.xml").is_file())).unwrap_or(false)
}

fn numeros(v: &str) -> Option<Vec<u32>> {
    v.trim().split('.').map(|x| x.parse().ok()).collect()
}

pub fn mais_recente(nova: &str, actual: &str) -> bool {
    matches!((numeros(nova), numeros(actual)), (Some(n), Some(a)) if n > a)
}

/// `programa.exe` passa a `programa-nova.exe`.
fn ao_lado(exe: &Path, sufixo: &str) -> PathBuf {
    let mut n = exe.file_stem().unwrap_or_default().to_os_string();
    n.push(sufixo);
    let p = exe.with_file_name(n);
    match exe.extension() {
        // sem usar with_extension, que cortava um nome com pontos
        Some(e) => PathBuf::from([p.as_os_str(), e].join(std::ffi::OsStr::new("."))),
        None => p,
    }
}

/// Corre o ficheiro novo só para ele dizer a versão.
fn versao_de(exe: &Path) -> Option<String> {
    let mut c = Command::new(exe);
    c.arg("versao").stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::null());
    #[cfg(windows)]
    std::os::windows::process::CommandExt::creation_flags(&mut c, 0x0800_0000); // sem janela
    let mut p = c.spawn().ok()?;
    let inicio = Instant::now();
    loop {
        match p.try_wait().ok()? {
            Some(s) if s.success() => break,
            Some(_) => return None,
            None if inicio.elapsed() > EXPERIENCIA => {
                let _ = p.kill();
                let _ = p.wait();
                return None;
            }
            None => std::thread::sleep(Duration::from_millis(50)),
        }
    }
    let mut t = String::new();
    std::io::Read::read_to_string(&mut p.stdout.take()?, &mut t).ok()?;
    t.trim().strip_prefix(APRESENTACAO).map(str::to_string)
}

/// Troca `exe` pelo ficheiro recebido. Se alguma coisa falhar, fica tudo como estava.
fn trocar(exe: &Path, dados: &[u8], sha256: &str, actual: &str) -> Resultado<PathBuf> {
    let certo: String = Sha256::digest(dados).iter().map(|b| format!("{b:02x}")).collect();
    if dados.is_empty() || !certo.eq_ignore_ascii_case(sha256) {
        return erro("O ficheiro da versão nova não chegou inteiro. Tenta outra vez daqui a uns minutos.");
    }
    let (nova, anterior) = (ao_lado(exe, "-nova"), ao_lado(exe, "-anterior"));
    let falha = |e: std::io::Error| Erro(format!("Não consigo gravar a versão nova na pasta do programa ({}). A que tens continua a funcionar.", e.kind()));
    let limpar = |e: Erro| {
        let _ = std::fs::remove_file(&nova);
        e
    };
    std::fs::write(&nova, dados).map_err(falha).map_err(limpar)?;
    #[cfg(unix)]
    std::fs::set_permissions(&nova, std::os::unix::fs::PermissionsExt::from_mode(0o755)).map_err(falha).map_err(limpar)?;
    match versao_de(&nova) {
        Some(v) if mais_recente(&v, actual) => {}
        Some(_) => return Err(limpar(Erro("O ficheiro recebido não é mais recente do que o que tens.".into()))),
        None => return Err(limpar(Erro("A versão nova não abre neste PC, por isso ficou a que tens. Vê se o antivírus a bloqueou.".into()))),
    }
    // no Windows um programa aberto pode mudar de nome, mas não pode ser escrito por cima
    std::fs::rename(exe, &anterior).map_err(falha).map_err(limpar)?;
    if let Err(e) = std::fs::rename(&nova, exe) {
        let _ = std::fs::rename(&anterior, exe);
        return Err(limpar(falha(e)));
    }
    Ok(anterior)
}

/// Abre a versão nova numa janela dela.
fn abrir(exe: &Path) -> std::io::Result<()> {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        // com `start` a janela nova não fica presa à desta, que vai fechar
        let nome = exe.file_name().unwrap_or_default().to_string_lossy().into_owned();
        let mut c = Command::new("cmd.exe");
        c.current_dir(exe.parent().unwrap_or(Path::new("."))).raw_arg(format!("/D /C start \"FM HUB Sync\" \".\\{nome}\" {DEPOIS}"));
        c.creation_flags(0x0800_0000);
        return if c.status()?.success() { Ok(()) } else { Err(std::io::ErrorKind::Other.into()) };
    }
    #[cfg(not(windows))]
    Command::new(exe).arg(DEPOIS).spawn().map(|_| ())
}

/// Com este argumento, o programa espera que a versão anterior feche e não abre outra página.
pub const DEPOIS: &str = "depois-de-actualizar";

/// Troca e abre a versão nova. Quem chama fecha este programa a seguir.
pub fn actualizar(dados: &[u8], sha256: &str) -> Resultado<()> {
    if da_loja() {
        return erro("Esta versão veio da Microsoft Store, que trata das atualizações.");
    }
    if OCUPADO.swap(true, Ordering::SeqCst) {
        return erro("Já estou a atualizar.");
    }
    let r = (|| {
        let exe = std::env::current_exe().map_err(|_| Erro("Não sei onde está o programa.".into()))?;
        let anterior = trocar(&exe, dados, sha256, VERSAO)?;
        abrir(&exe).map_err(|_| {
            let _ = std::fs::remove_file(&exe);
            let _ = std::fs::rename(&anterior, &exe);
            Erro("Não consegui abrir a versão nova, por isso ficou a que tens.".into())
        })
    })();
    if r.is_err() {
        OCUPADO.store(false, Ordering::SeqCst);
    }
    r
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn versoes_por_numeros_e_nao_por_letras() {
        assert!(mais_recente("0.16.10", "0.16.9") && mais_recente("1.0.0", "0.99.0"));
        assert!(!mais_recente("0.16.0", "0.16.0") && !mais_recente("0.9.0", "0.16.0") && !mais_recente("x", "0.1") && !mais_recente("", "0.1"));
    }

    #[test]
    fn o_nome_ao_lado_guarda_a_extensao() {
        assert_eq!(ao_lado(Path::new("/a/fmhub-sync.exe"), "-nova"), Path::new("/a/fmhub-sync-nova.exe"));
        assert_eq!(ao_lado(Path::new("/a/sync 0.16.exe"), "-nova"), Path::new("/a/sync 0.16-nova.exe"));
    }

    #[cfg(unix)]
    #[test]
    fn so_troca_por_uma_versao_inteira_mais_recente_e_que_abra() {
        let d = std::env::temp_dir().join(format!("fmhub-troca-{}", std::process::id()));
        std::fs::create_dir_all(&d).unwrap();
        let exe = d.join("sync");
        std::fs::write(&exe, "actual").unwrap();
        let sha = |b: &[u8]| Sha256::digest(b).iter().map(|b| format!("{b:02x}")).collect::<String>();
        let programa = |v: &str| format!("#!/bin/sh\necho 'FM HUB Sync {v}'\n").into_bytes();
        let intacto = || std::fs::read(&exe).unwrap() == b"actual" && std::fs::read_dir(&d).unwrap().count() == 1;
        let nova = programa("0.3.0");
        assert!(trocar(&exe, &nova, &sha(b"outro"), "0.2.0").is_err() && intacto());
        assert!(trocar(&exe, &nova[..9], &sha(&nova), "0.2.0").is_err() && intacto());
        for mau in [programa("0.2.0"), programa("0.1.9"), b"#!/bin/sh\nexit 1\n".to_vec(), b"#!/bin/sh\necho outra coisa\n".to_vec(), b"lixo".to_vec()] {
            assert!(trocar(&exe, &mau, &sha(&mau), "0.2.0").is_err() && intacto());
        }
        let anterior = trocar(&exe, &nova, &sha(&nova), "0.2.0").unwrap();
        assert_eq!((std::fs::read(&exe).unwrap(), std::fs::read(anterior).unwrap()), (nova, b"actual".to_vec()));
        std::fs::remove_dir_all(&d).unwrap();
    }
}
