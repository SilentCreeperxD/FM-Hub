use fmhub_sync::extraccao::{self, Extraccao, Pedido};
use fmhub_sync::hub::{self, Copia};
use fmhub_sync::vigia::{Vigia, Visto, INTERVALO};
use fmhub_sync::{erro, leitura, rede, Erro, Resultado};
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use std::time::Instant;

const AJUDA: &str = "\
FM HUB Sync: lê um save do Football Manager 2024. Nunca altera o save e não usa a internet: só a rede de casa.

  fmhub-sync                       usa o save mais recente, cria o ficheiro para o FM HUB na pasta do programa
                                   e fica à espera de saves novos e do telemóvel
  fmhub-sync uma-vez               o mesmo, sem ficar à espera
  fmhub-sync saves                 mostra as pastas de saves e o mais recente
  fmhub-sync info <save.fm>        versão e data do save
  fmhub-sync extrair <save.fm> [opções]
      --copia <fmhub.json>         opcional: confere com uma cópia da app e recusa um save de outra carreira
      --clube <nome>               outro clube em vez do do treinador
      --saida <ficheiro.json>      extracção completa e comparação
      --app <ficheiro.json>        só o que se importa no FM HUB
      --investigar                 junta os registos em bruto, para estudar o formato
  fmhub-sync licencas              código de terceiros
";

const LICENCAS: &str = concat!(
    "O leitor de saves vem do projecto fm-open-scout (https://github.com/YanivGabay/fm-open-scout):\n\n",
    include_str!("../vendor/fm_save_parser/LICENSE"),
    "\nA estrutura das estatísticas e do historial vem do projecto fmsave (https://github.com/rhiever/fmsave):\n\n",
    include_str!("../LICENCA-fmsave.txt"),
    "\nUsa também zstd (BSD-3-Clause, Meta Platforms) e as bibliotecas Rust zstd, memmap2, serde, serde_json,\n",
    "thiserror, sha2 e miniz_oxide (MIT ou Apache-2.0) e qrcodegen (MIT, Project Nayuki).\n\nProjecto independente, sem ligação à Sports Interactive nem à SEGA.\n"
);

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let l: Vec<&str> = args.iter().map(String::as_str).collect();
    let r = match l[..] {
        [] => automatico(true),
        ["uma-vez"] => automatico(false),
        ["saves"] => saves(),
        ["info", s] => info(Path::new(s)),
        ["extrair", s, ref o @ ..] => opcoes(o).and_then(|o| extrair(Path::new(s), &o, None)).map(|_| ()),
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
    if l == ["uma-vez"] {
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

/// O que se passa para o telemóvel.
const FICHEIRO: &str = "importar-no-FM-HUB.json";

/// A passagem para o telemóvel. Se não der para a abrir, o resto do programa trabalha na mesma.
#[derive(Default)]
struct Ligacao {
    chave: Option<String>,
    dados: rede::Dados,
    /// O endereço que está no código: o do PC pode mudar.
    morada: rede::Morada,
    mostrado: Option<String>,
}

impl Ligacao {
    fn abrir(pasta: &Path) -> Ligacao {
        println!("O Windows pode perguntar se deixas o programa usar a rede. Serve só para o telemóvel vir buscar os dados\npelo Wi-Fi de casa: chega permitir em redes privadas. Se não quiseres, continuas a poder passar o ficheiro.\n");
        let dados = rede::Dados::default();
        let aberta = std::net::TcpListener::bind(("0.0.0.0", rede::PORTA))
            .map_err(|e| Erro(format!("Não consigo abrir a ligação para o telemóvel. O programa já está aberto noutra janela? ({e})")))
            .and_then(|p| Ok((p, rede::chave(&pasta.join("chave-do-telemovel.txt"))?)));
        let chave = match aberta {
            Ok((porta, chave)) => {
                rede::servir(porta, chave.clone(), dados.clone());
                Some(chave)
            }
            Err(e) => {
                println!("{e}\n");
                None
            }
        };
        Ligacao { chave, dados, ..Ligacao::default() }
    }

    fn actualizar(&mut self, pasta: &Path) {
        let novo = std::fs::read(pasta.join(FICHEIRO)).ok().map(|b| rede::empacotar(&b));
        if let (Some(novo), Ok(mut d)) = (novo, self.dados.lock()) {
            *d = rede::Estado::Pronto(novo);
        }
    }

    /// A primeira leitura não deu: o telemóvel fica a saber, em vez de esperar para sempre.
    fn falhou(&self) {
        if let Ok(mut d) = self.dados.lock() {
            *d = rede::Estado::Falhou;
        }
    }

    /// O código mostra-se outra vez assim que o endereço muda, sem esperar pelo save seguinte.
    fn vigiar(&mut self) {
        if self.chave.is_some() && self.morada.mudou(rede::endereco()) {
            println!("\n----------\n{}", if self.mostrado.is_some() { "O endereço deste PC na rede mudou. O telemóvel tem de ler o código novo." } else { "Este PC já está na rede." });
            self.mostrar();
        }
    }

    /// Mostra o código na primeira vez e sempre que o endereço mudar.
    fn mostrar(&mut self) {
        let Some(chave) = &self.chave else { return };
        let Some(ip) = rede::endereco() else {
            println!("\nEste PC não parece estar numa rede de casa. Quando estiver, mostro aqui o código.\nPara já, podes passar o ficheiro à mão.");
            return;
        };
        self.morada.mostrou(ip);
        let url = format!("http://{ip}:{}/{chave}", rede::PORTA);
        if self.mostrado.as_ref() == Some(&url) {
            println!("\nNo telemóvel, em Dados, toca em \"Ir buscar ao PC\".");
            return;
        }
        if let Some(q) = rede::qr(&url) {
            println!("\nPARA O TELEMÓVEL, no mesmo Wi-Fi: aponta a câmara a este código e abre o endereço.\nSó é preciso uma vez. Depois, no FM HUB, em Dados, toca em \"Ir buscar ao PC\".\n\n{q}\n\n{url}\nNão partilhes este código: quem estiver na tua rede e o tiver pode ver estes dados.");
        }
        self.mostrado = Some(url);
    }
}

/// Onde fica escrito de que carreira se está a tratar.
const CARREIRA: &str = "carreira.json";

/// De que carreira é um save.
struct Carreira {
    id: Option<String>,
    clube: Option<String>,
}

impl Carreira {
    fn de(e: &Extraccao) -> Carreira {
        Carreira { id: e.carreira.clone(), clube: e.clube.clone() }
    }

    /// A que se usou da última vez, nesta pasta.
    fn lembrada(pasta: &Path) -> Option<Carreira> {
        let v: Value = serde_json::from_str(&std::fs::read_to_string(pasta.join(CARREIRA)).ok()?).ok()?;
        let t = |k: &str| v[k].as_str().map(str::to_string);
        Some(Carreira { id: t("id"), clube: t("clube") }).filter(|c| c.id.is_some() || c.clube.is_some())
    }

    /// Se não der para gravar, da próxima vez vale o save mais recente, como na primeira.
    fn lembrar(&self, pasta: &Path) {
        let _ = std::fs::write(pasta.join(CARREIRA), json!({"id": self.id, "clube": self.clube}).to_string());
    }

    /// Só com o ID e o clube diferentes é que se diz que é outra: quem muda de clube continua na mesma carreira.
    fn outra(&self, o: &Carreira) -> bool {
        self.id != o.id && self.clube != o.clube
    }
}

/// `None` se o save for de outra carreira que não `so_desta`: nesse caso não se cria nada.
fn extrair(save: &Path, o: &Opcoes, so_desta: Option<&Carreira>) -> Resultado<Option<Carreira>> {
    if o.copia.is_some() && [&o.saida, &o.app].into_iter().flatten().any(|x| Some(x) == o.copia.as_ref()) {
        return erro("O ficheiro de saída não pode ser a própria cópia.");
    }
    let copia = o.copia.as_ref().map(|p| std::fs::read_to_string(p).map_err(|e| Erro(format!("Não consigo abrir a cópia: {e}"))).and_then(|t| Copia::ler(&t))).transpose()?;
    println!("A ler {}. Pode demorar um minuto.", save.display());
    let pedido = Pedido { ids: copia.as_ref().map(Copia::ids).unwrap_or_default(), clube: o.clube.clone(), investigar: o.investigar };
    let e = extraccao::extrair(&leitura::abrir(save)?, &pedido)?;
    let carreira = Carreira::de(&e);
    if so_desta.is_some_and(|c| c.outra(&carreira)) {
        println!("\nEste save é de outra carreira ({}), por isso não mexi no ficheiro.\nSe é essa que queres, copia-o para a pasta deste programa e abre-o outra vez.", carreira.clube.as_deref().unwrap_or("sem clube"));
        return Ok(None);
    }
    let c = copia.as_ref().map(|x| hub::comparar(&e, x));
    println!("\n{}\n", hub::resumo(&e, c.as_ref()));
    if let Some(p) = &o.saida {
        escrever(p, &json!({"extraccao": e, "comparacao": c}))?;
    }
    if let Some(p) = &o.app {
        escrever(p, &hub::para_a_app(&e, c.as_ref().zip(copia.as_ref()))?)?;
    }
    Ok(Some(carreira))
}

/// Duplo clique: tudo na pasta do programa, sem perguntas.
fn automatico(ficar: bool) -> Resultado<()> {
    println!("FM HUB Sync {}\nO save só é lido: nada é alterado nem enviado pela internet.\n", env!("CARGO_PKG_VERSION"));
    let pasta = std::env::current_exe().ok().and_then(|p| p.parent().map(Path::to_path_buf)).unwrap_or_default();
    let mut ligacao = if ficar { Ligacao::abrir(&pasta) } else { Ligacao::default() };
    // o jogo pode criar a pasta dele só mais tarde
    let mais_recente = || leitura::mais_recente(&[leitura::pastas_de_saves(), vec![pasta.clone()]].concat());
    let vigia = Vigia::novo(mais_recente().as_deref().and_then(Visto::de));
    let r = ao_abrir(&pasta);
    if !ficar {
        return r.map(|_| ());
    }
    let carreira = r.unwrap_or_else(|e| {
        println!("\nNão deu: {e}");
        None
    });
    match carreira {
        Some(_) => ligacao.actualizar(&pasta),
        None => ligacao.falhou(),
    }
    esperar(vigia, carreira, &pasta, &mais_recente, ligacao)
}

/// Quantos saves de outras carreiras se lêem à procura da que se usou da última vez: cada um demora uns segundos.
const PROCURAR: usize = 10;

/// Um save posto na pasta do programa tem prioridade: é assim que se muda de carreira. Sem ele, é o mais recente
/// da carreira que se usou da última vez, ou o mais recente de todos se for a primeira.
fn ao_abrir(pasta: &Path) -> Resultado<Option<Carreira>> {
    let c = match leitura::mais_recente(&[pasta.to_path_buf()]) {
        Some(save) => preparar(&save, pasta, None)?,
        None => {
            let saves = leitura::por_data(&leitura::pastas_de_saves());
            if saves.is_empty() {
                return erro("Não encontrei saves do Football Manager. Copia o save (.fm) para esta pasta e abre outra vez o programa.");
            }
            match Carreira::lembrada(pasta) {
                Some(c) => da_carreira(&saves, pasta, &c)?,
                None => preparar(&saves[0], pasta, None)?,
            }
        }
    };
    if let Some(c) = &c {
        c.lembrar(pasta);
    }
    Ok(c)
}

fn da_carreira(saves: &[PathBuf], pasta: &Path, c: &Carreira) -> Resultado<Option<Carreira>> {
    let clube = c.clube.as_deref().unwrap_or("da última vez");
    println!("À procura do save mais recente da tua carreira ({clube}).");
    for s in saves.iter().take(PROCURAR) {
        match preparar(s, pasta, Some(c)) {
            Ok(None) => {}
            // um save estragado não impede de usar o anterior
            Err(e) => println!("\nNão deu com este: {e}"),
            r => return r,
        }
    }
    erro(format!("Nenhum dos saves mais recentes é da tua carreira ({clube}). Copia o save que queres para esta pasta e abre outra vez o programa."))
}

/// Lê um save e cria o ficheiro para a app na pasta do programa.
fn preparar(save: &Path, pasta: &Path, so_desta: Option<&Carreira>) -> Resultado<Option<Carreira>> {
    let l = std::fs::read_dir(pasta).into_iter().flatten().flatten().map(|f| f.path());
    let copia = l
        .filter(|p| p.extension().is_some_and(|e| e == "json") && p.file_name().is_some_and(|n| n.to_string_lossy().starts_with("fmhub-")))
        .filter_map(|p| Some((p.metadata().ok()?.modified().ok()?, p)))
        .max()
        .map(|x| x.1);
    match &copia {
        Some(c) => println!("Vou conferir com a cópia {}.", c.file_name().unwrap_or_default().to_string_lossy()),
        None => println!("Sem cópia do FM HUB nesta pasta: vou buscar o plantel inteiro ao save."),
    }
    let c = extrair(save, &Opcoes { copia, app: Some(pasta.join(FICHEIRO)), ..Default::default() }, so_desta)?;
    if c.is_some() {
        println!("\nPronto. Junta-se ao que já tens no FM HUB: nada é apagado.\nSe não usares o Wi-Fi, passa o ficheiro {FICHEIRO} para o telemóvel e carrega-o em Dados, como uma cópia.");
    }
    Ok(c)
}

/// Só acaba quando se fecha a janela. Um save que não se consegue ler nunca estraga o ficheiro já criado.
fn esperar(mut vigia: Vigia, mut carreira: Option<Carreira>, pasta: &Path, mais_recente: &dyn Fn() -> Option<PathBuf>, mut ligacao: Ligacao) -> ! {
    ligacao.mostrar();
    let aviso = || println!("\nFico à espera: quando gravares o jogo, actualizo os dados sozinho. Para parar, fecha esta janela.");
    aviso();
    let inicio = Instant::now();
    loop {
        std::thread::sleep(INTERVALO);
        ligacao.vigiar();
        let Some(v) = vigia.olhar(mais_recente().as_deref().and_then(Visto::de), inicio.elapsed()) else { continue };
        println!("\n----------\nHá um save novo.");
        match preparar(&v.caminho, pasta, carreira.as_ref()) {
            Ok(c) => {
                if c.is_some() {
                    ligacao.actualizar(pasta);
                    ligacao.mostrar();
                }
                if let Some(c) = c.as_ref().filter(|_| carreira.is_none()) {
                    c.lembrar(pasta);
                }
                carreira = carreira.or(c);
                vigia.tratado(v);
            }
            Err(e) => {
                println!("\nNão deu: {e}");
                if vigia.falhou(v, inicio.elapsed()) {
                    println!("Tento outra vez daqui a pouco.");
                    continue;
                }
                println!("Não volto a tentar este save. O ficheiro que já estava criado fica como estava.");
            }
        }
        aviso();
    }
}
