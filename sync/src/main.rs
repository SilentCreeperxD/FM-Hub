use fmhub_sync::extraccao::{self, Pedido};
use fmhub_sync::hub::{self, Copia};
use fmhub_sync::{erro, leitura, Erro, Resultado};
use serde_json::{json, Value};
use std::path::{Path, PathBuf};

const AJUDA: &str = "\
FM HUB Sync: lê um save do Football Manager 2024. Nunca altera o save e não usa a internet.

  fmhub-sync                       usa o save mais recente e a cópia do FM HUB que estiver na pasta do programa
  fmhub-sync saves                 mostra as pastas de saves e o mais recente
  fmhub-sync info <save.fm>        versão e data do save
  fmhub-sync extrair <save.fm> [opções]
      --copia <fmhub.json>         cópia da app: escolhe os jogadores e confirma-os pelo nascimento
      --clube <nome>               em vez da cópia: todos os jogadores deste clube
      --saida <ficheiro.json>      extracção completa e comparação
      --app <ficheiro.json>        só o que se importa no FM HUB (precisa de --copia)
      --investigar                 junta os registos em bruto, para estudar o formato
  fmhub-sync licencas              código de terceiros
";

const LICENCAS: &str = concat!(
    "O leitor de saves vem do projecto fm-open-scout (https://github.com/YanivGabay/fm-open-scout):\n\n",
    include_str!("../vendor/fm_save_parser/LICENSE"),
    "\nUsa também zstd (BSD-3-Clause, Meta Platforms) e as bibliotecas Rust zstd, memmap2, serde, serde_json,\n",
    "thiserror e sha2 (MIT ou Apache-2.0).\n\nProjecto independente, sem ligação à Sports Interactive nem à SEGA.\n"
);

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let l: Vec<&str> = args.iter().map(String::as_str).collect();
    let r = match l[..] {
        [] => automatico(),
        ["saves"] => saves(),
        ["info", s] => info(Path::new(s)),
        ["extrair", s, ref o @ ..] => opcoes(o).and_then(|o| extrair(Path::new(s), &o)),
        ["licencas"] => {
            print!("{LICENCAS}");
            Ok(())
        }
        _ => {
            print!("{AJUDA}");
            Ok(())
        }
    };
    if let Err(e) = &r {
        eprintln!("\nNão deu: {e}");
    }
    if l.is_empty() {
        println!("\nCarrega em Enter para fechar.");
        let _ = std::io::stdin().read_line(&mut String::new());
    }
    std::process::exit(r.is_err() as i32);
}

#[derive(Default)]
struct Opcoes {
    copia: Option<PathBuf>,
    clube: Option<String>,
    saida: Option<PathBuf>,
    app: Option<PathBuf>,
    investigar: bool,
}

fn opcoes(l: &[&str]) -> Resultado<Opcoes> {
    let mut o = Opcoes::default();
    let mut it = l.iter();
    while let Some(k) = it.next() {
        if *k == "--investigar" {
            o.investigar = true;
            continue;
        }
        if !["--copia", "--clube", "--saida", "--app"].contains(k) {
            return erro(format!("Não conheço a opção {k}."));
        }
        let Some(v) = it.next() else { return erro(format!("Falta o valor de {k}.")) };
        match *k {
            "--copia" => o.copia = Some(v.into()),
            "--clube" => o.clube = Some(v.to_string()),
            "--saida" => o.saida = Some(v.into()),
            _ => o.app = Some(v.into()),
        }
    }
    Ok(o)
}

fn saves() -> Resultado<()> {
    let p = leitura::pastas_de_saves();
    for x in &p {
        println!("{}", x.display());
    }
    match leitura::mais_recente(&p) {
        Some(s) => println!("Mais recente: {}", s.display()),
        None => println!("Não encontrei saves."),
    }
    Ok(())
}

fn info(p: &Path) -> Resultado<()> {
    let s = leitura::abrir(p)?;
    let v = extraccao::versao(&s)?;
    println!("Título: {}\nCriado com: {}\nGravado com: {}", s.conteudo.title, v.game_version.as_deref().unwrap_or("?"), v.saved_with.as_deref().unwrap_or("?"));
    println!("Data no jogo: {}\nFicheiros internos: {}\nSHA-256: {}", v.current_date.as_deref().unwrap_or("?"), s.conteudo.entries.len(), s.sha256);
    Ok(())
}

/// Grava ao lado e só depois troca o nome: nunca fica um ficheiro a meio.
fn escrever(p: &Path, v: &Value) -> Resultado<()> {
    if !p.extension().is_some_and(|e| e.eq_ignore_ascii_case("json")) {
        return erro("O ficheiro de saída tem de acabar em .json.");
    }
    let falha = |e: std::io::Error| Erro(format!("Não consigo gravar {}: {e}", p.display()));
    let a_meio = p.with_extension("json.tmp");
    std::fs::write(&a_meio, v.to_string()).map_err(falha)?;
    std::fs::rename(&a_meio, p).map_err(falha)?;
    println!("Criado: {}", p.display());
    Ok(())
}

fn extrair(save: &Path, o: &Opcoes) -> Resultado<()> {
    if o.copia.is_none() && o.clube.is_none() {
        return erro("Falta dizer que jogadores queres: --copia ou --clube.");
    }
    if o.app.is_some() && o.copia.is_none() {
        return erro("Para preparar a importação é preciso --copia.");
    }
    if o.copia.is_some() && [&o.saida, &o.app].into_iter().flatten().any(|x| Some(x) == o.copia.as_ref()) {
        return erro("O ficheiro de saída não pode ser a própria cópia.");
    }
    let copia = o.copia.as_ref().map(|p| std::fs::read_to_string(p).map_err(|e| Erro(format!("Não consigo abrir a cópia: {e}"))).and_then(|t| Copia::ler(&t))).transpose()?;
    println!("A ler {}. Pode demorar um minuto.", save.display());
    let pedido = Pedido { ids: copia.as_ref().map(Copia::ids).unwrap_or_default(), clube: o.clube.clone(), investigar: o.investigar };
    let e = extraccao::extrair(&leitura::abrir(save)?, &pedido)?;
    let c = copia.as_ref().map(|x| hub::comparar(&e, x));
    println!("\n{}\n", hub::resumo(&e, c.as_ref()));
    if let Some(p) = &o.saida {
        escrever(p, &json!({"extraccao": e, "comparacao": c}))?;
    }
    if let (Some(p), Some(c), Some(x)) = (&o.app, &c, &copia) {
        escrever(p, &hub::para_a_app(&e, c, x)?)?;
    }
    Ok(())
}

/// Duplo clique: tudo na pasta do programa, sem perguntas.
fn automatico() -> Resultado<()> {
    println!("FM HUB Sync {}\nO save só é lido: nada é alterado nem enviado pela internet.\n", env!("CARGO_PKG_VERSION"));
    let pasta = std::env::current_exe().ok().and_then(|p| p.parent().map(Path::to_path_buf)).unwrap_or_default();
    let recente = |inicio: &str| {
        let l = std::fs::read_dir(&pasta).into_iter().flatten().flatten().map(|f| f.path());
        l.filter(|p| p.extension().is_some_and(|e| e == "json") && p.file_name().is_some_and(|n| n.to_string_lossy().starts_with(inicio)))
            .filter_map(|p| Some((p.metadata().ok()?.modified().ok()?, p)))
            .max()
            .map(|x| x.1)
    };
    let Some(copia) = recente("fmhub-") else {
        return erro("Não há nenhuma cópia do FM HUB (fmhub-....json) nesta pasta. Se abriste o programa dentro do .zip, extrai primeiro tudo para uma pasta.");
    };
    // um save posto na pasta do programa tem prioridade sobre os da pasta do jogo
    let Some(save) = leitura::mais_recente(std::slice::from_ref(&pasta)).or_else(|| leitura::mais_recente(&leitura::pastas_de_saves())) else {
        return erro("Não encontrei saves do Football Manager. Copia o save (.fm) para esta pasta e abre outra vez o programa.");
    };
    extrair(&save, &Opcoes { copia: Some(copia), app: Some(pasta.join("importar-no-FM-HUB.json")), ..Default::default() })?;
    println!("\nPronto. No FM HUB, em Dados, carrega o ficheiro importar-no-FM-HUB.json como se fosse uma cópia.\nJunta-se ao que já tens: nada é apagado.");
    Ok(())
}
