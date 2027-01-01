use fmhub_sync::extraccao::{self, Extraccao, Pedido};
use fmhub_sync::hub::{self, Copia};
use fmhub_sync::painel::{self, Painel, Pedido as NaPagina};
use fmhub_sync::vigia::{Vigia, Visto, INTERVALO};
use fmhub_sync::{actualizar, caras, erro, leitura, leituras, protegido, rede, Erro, Resultado};
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use std::time::Instant;

const AJUDA: &str = "\
FM HUB Sync: lê um save do Football Manager 2020, 2024 ou 27. Nunca altera o save e não usa a internet: só a rede de casa.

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
    "\nProjecto independente, sem ligação à Sports Interactive nem à SEGA.\n\n",
    include_str!("../LICENCAS-bibliotecas.txt")
);

fn main() {
    fmhub_sync::registar_erros_internos();
    let args: Vec<String> = std::env::args().skip(1).collect();
    let l: Vec<&str> = args.iter().map(String::as_str).collect();
    let r = match l[..] {
        [] => automatico(true, false),
        [actualizar::DEPOIS] => automatico(true, true),
        ["uma-vez"] => automatico(false, false),
        // é assim que uma versão nova prova que abre, antes de tomar o lugar desta
        ["versao"] => {
            println!("{}{}", actualizar::APRESENTACAO, actualizar::VERSAO);
            Ok(())
        }
        ["saves"] => saves(),
        ["info", s] => info(Path::new(s)),
        ["extrair", s, ref o @ ..] => opcoes(o).and_then(|o| extrair(Path::new(s), &o, None, None)).map(|_| ()),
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
    libras: bool,
    copia: Option<PathBuf>,
    clube: Option<String>,
    saida: Option<PathBuf>,
    app: Option<PathBuf>,
    investigar: bool,
    /// Levar também as leituras que já estavam no ficheiro que se vai substituir.
    juntar_anteriores: bool,
}

fn opcoes(l: &[&str]) -> Resultado<Opcoes> {
    let mut o = Opcoes::default();
    let mut it = l.iter();
    while let Some(k) = it.next() {
        if *k == "--investigar" {
            o.investigar = true;
            continue;
        }
        if *k == "--libras" {
            o.libras = true;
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
    let falha = |e: std::io::Error| Erro(format!("Não consigo gravar «{}»: {e}", p.display()));
    let a_meio = p.with_extension("json.tmp");
    std::fs::write(&a_meio, v.to_string()).map_err(falha)?;
    std::fs::rename(&a_meio, p).map_err(falha)?;
    println!("Criado: {}", p.display());
    Ok(())
}

/// O que se passa para o telemóvel.
const FICHEIRO: &str = "importar-no-FM-HUB.json";
/// A chave que vai no código do telemóvel.
const CHAVE: &str = "chave-do-telemovel.txt";

/// Onde ficam a chave e a carreira escolhida: fora da pasta do programa, para uma versão nova, extraída para outra
/// pasta, não obrigar a ler outra vez o código. O que uma versão antiga deixou na pasta do programa passa para lá.
fn pasta_de_dados(pasta: &Path) -> PathBuf {
    let Some(d) = std::env::var_os("LOCALAPPDATA").map(|d| PathBuf::from(d).join("FM HUB Sync")).filter(|d| std::fs::create_dir_all(d).is_ok()) else {
        return pasta.into();
    };
    for f in [CHAVE, CARREIRA] {
        let (velho, novo) = (pasta.join(f), d.join(f));
        if !novo.exists() && std::fs::copy(&velho, &novo).is_ok() {
            let _ = std::fs::remove_file(velho);
        }
    }
    d
}

/// A passagem para o telemóvel. Se não der para a abrir, o resto do programa trabalha na mesma.
#[derive(Default)]
struct Ligacao {
    chave: Option<String>,
    dados: rede::Dados,
    painel: Painel,
    /// O endereço que está no código: o do PC pode mudar.
    morada: rede::Morada,
    mostrado: Option<String>,
}

impl Ligacao {
    /// `None` se o programa já estiver aberto noutra janela: nesse caso só se volta a mostrar a página.
    fn abrir(dados_do_programa: &Path, depois_de_actualizar: bool) -> Option<Ligacao> {
        let dados = rede::Dados::default();
        let painel = Painel::novo(env!("CARGO_PKG_VERSION"));
        painel.moeda_em(dados_do_programa.join(MOEDA));
        painel.pasta_em(dados_do_programa.join(PASTA));
        let ficheiro = dados_do_programa.join(CHAVE);
        let inicio = Instant::now();
        let porta = loop {
            match std::net::TcpListener::bind(("0.0.0.0", rede::PORTA)) {
                // a versão anterior ainda está a fechar
                Err(_) if depois_de_actualizar && inicio.elapsed().as_secs() < 15 => std::thread::sleep(std::time::Duration::from_millis(200)),
                r => break r,
            }
        };
        let chave = match porta {
            Ok(porta) => rede::chave(&ficheiro).map(|chave| {
                rede::servir(porta, chave.clone(), dados.clone(), painel.clone());
                chave
            }),
            Err(e) => {
                if let Some(chave) = ficheiro.exists().then(|| rede::chave(&ficheiro).ok()).flatten().filter(|c| painel::ja_aberto(c, rede::PORTA)) {
                    println!("O FM HUB Sync já está aberto. Volto a mostrar a página dele.");
                    painel::abrir_no_navegador(&painel::endereco(&chave, rede::PORTA));
                    return None;
                }
                Err(Erro(format!("Não consigo abrir a ligação para o telemóvel. Há outra versão do programa aberta? ({e})")))
            }
        };
        if let Err(e) = &chave {
            println!("{e}\n");
        }
        let chave = chave.ok();
        if let Some(chave) = &chave {
            let url = painel::endereco(chave, rede::PORTA);
            println!("A página do FM HUB Sync abre no navegador. Se não abrir, copia este endereço:\n{url}\n\nDeixa esta janela aberta enquanto jogas. Podes minimizá-la.\n");
            println!("O Windows pode perguntar se deixas o programa usar a rede. Serve só para o telemóvel vir buscar os dados\npelo Wi-Fi de casa: chega permitir em redes privadas. Se não quiseres, continuas a poder passar o ficheiro.\n");
            // a página que pediu a actualização ainda está aberta e liga-se sozinha
            if !depois_de_actualizar {
                painel::abrir_no_navegador(&url);
            }
        }
        Some(Ligacao { chave, dados, painel, ..Ligacao::default() })
    }

    fn actualizar(&mut self, pasta: &Path) {
        let novo = std::fs::read(pasta.join(FICHEIRO)).ok().and_then(|b| rede::Pacote::de(&b));
        if let (Some(novo), Ok(mut d)) = (novo, self.dados.lock()) {
            *d = rede::Estado::Pronto(novo.into());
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
        self.painel.mudar(|v| v.endereco = Some(url.clone()));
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

/// Onde fica a escolha da moeda.
const MOEDA: &str = "moeda.txt";

/// Onde fica a pasta dos saves indicada na página.
const PASTA: &str = "pasta-dos-saves.txt";

/// Onde fica escrito de que carreira se está a tratar.
const CARREIRA: &str = "carreira.json";

/// De que carreira é um save.
struct Carreira {
    id: Option<String>,
    clube: Option<String>,
    /// Quando se escolhe na página, um save que já estava na pasta do programa deixa de ter prioridade.
    ignorar: Option<String>,
}

/// Um save da pasta do programa, para o reconhecer da próxima vez.
fn marca(p: &Path) -> Option<String> {
    let v = Visto::de(p)?;
    let ms = v.gravado.duration_since(std::time::UNIX_EPOCH).ok()?.as_millis();
    Some(format!("{}|{}|{ms}", p.file_name()?.to_string_lossy(), v.bytes))
}

impl Carreira {
    fn de(e: &Extraccao) -> Carreira {
        Carreira { id: e.carreira.clone(), clube: e.clube.clone(), ignorar: None }
    }

    /// A que se usou da última vez, nesta pasta.
    fn lembrada(pasta: &Path) -> Option<Carreira> {
        let v: Value = serde_json::from_str(&std::fs::read_to_string(pasta.join(CARREIRA)).ok()?).ok()?;
        let t = |k: &str| v[k].as_str().map(str::to_string);
        Some(Carreira { id: t("id"), clube: t("clube"), ignorar: t("ignorar") }).filter(|c| c.id.is_some() || c.clube.is_some())
    }

    /// Se não der para gravar, da próxima vez vale o save mais recente, como na primeira.
    fn lembrar(&self, pasta: &Path) {
        let _ = std::fs::write(pasta.join(CARREIRA), json!({"id": self.id, "clube": self.clube, "ignorar": self.ignorar}).to_string());
    }

    /// Com os dois IDs, eles é que mandam: quem muda de clube continua na mesma carreira, e duas carreiras podem ser no
    /// mesmo clube. Se faltar um, vale o clube.
    fn outra(&self, o: &Carreira) -> bool {
        match (&self.id, &o.id) {
            (Some(a), Some(b)) => a != b,
            _ => self.clube != o.clube,
        }
    }
}

/// `None` se o save for de outra carreira que não `so_desta`: nesse caso não se cria nada.
fn extrair(save: &Path, o: &Opcoes, so_desta: Option<&Carreira>, painel: Option<&Painel>) -> Resultado<Option<Carreira>> {
    if o.copia.is_some() && [&o.saida, &o.app].into_iter().flatten().any(|x| Some(x) == o.copia.as_ref()) {
        return erro("O ficheiro de saída não pode ser a própria cópia.");
    }
    let copia = o.copia.as_ref().map(|p| std::fs::read_to_string(p).map_err(|e| Erro(format!("Não consigo abrir a cópia: {e}"))).and_then(|t| Copia::ler(&t))).transpose()?;
    println!("A ler {}. Pode demorar um minuto.", save.display());
    let pedido = Pedido { ids: copia.as_ref().map(Copia::ids).unwrap_or_default(), clube: o.clube.clone(), investigar: o.investigar, libras: o.libras };
    let e = extraccao::extrair(&leitura::abrir(save)?, &pedido)?;
    let carreira = Carreira::de(&e);
    if so_desta.is_some_and(|c| c.outra(&carreira)) {
        println!("\nEste save é de outra carreira ({}), por isso não mexi no ficheiro.\nSe é essa que queres, escolhe-o na página do programa.", carreira.clube.as_deref().unwrap_or("sem clube"));
        if let Some(p) = painel {
            p.aviso(format!("O save «{}» é de outra carreira e ficou de fora. Se é essa que queres, escolhe-o na lista.", save.file_stem().unwrap_or_default().to_string_lossy()));
        }
        return Ok(None);
    }
    let c = copia.as_ref().map(|x| hub::comparar(&e, x));
    println!("\n{}\n", hub::resumo(&e, c.as_ref()));
    if let Some(p) = &o.saida {
        escrever(p, &json!({"extraccao": e, "comparacao": c}))?;
    }
    let mut imagens = None;
    if let Some(p) = &o.app {
        let mut dados = hub::para_a_app(&e, c.as_ref().zip(copia.as_ref()))?;
        let fontes = caras::fontes(e.origem.versao_gravacao.as_deref());
        if !fontes.is_empty() {
            let clubes = caras::Clubes { nosso: e.clube_uid, nome: e.clube.as_deref(), outros: e.clubes.iter().filter_map(|(n, u)| Some((n.as_str(), (*u)?))).collect() };
            let n = caras::juntar(&mut dados, &clubes, &fontes);
            println!("Fotografias encontradas: {}. Emblemas: {}. Equipamento do clube: {}.", n.plantel + n.outros, n.emblemas, if n.equipamentos > 0 { "sim" } else { "não" });
            imagens = Some(n);
        }
        if o.juntar_anteriores {
            if let Some(antes) = std::fs::read(p).ok().and_then(|b| serde_json::from_slice(&b).ok()) {
                leituras::juntar(&mut dados, antes);
            }
        }
        escrever(p, &dados)?;
    }
    if let Some(p) = painel {
        p.pronto(save, painel::Leitura { clube: e.clube.clone(), data_jogo: e.origem.data_jogo.clone(), versao_jogo: e.origem.versao_gravacao.clone(), cobertura: {
            let mut l = hub::cobertura(&e);
            l.push(hub::linha_das_imagens(imagens, e.jogadores.iter().filter(|j| j.do_plantel).count()));
            l
        } });
    }
    Ok(Some(carreira))
}

/// Duplo clique: tudo na pasta do programa, sem perguntas.
fn automatico(ficar: bool, depois_de_actualizar: bool) -> Resultado<()> {
    println!("FM HUB Sync {}\nO save só é lido: nada é alterado nem enviado pela internet.\n", env!("CARGO_PKG_VERSION"));
    let pasta = std::env::current_exe().ok().and_then(|p| p.parent().map(Path::to_path_buf)).unwrap_or_default();
    let dados = pasta_de_dados(&pasta);
    // instalado pela loja, a pasta do programa não se pode escrever
    let pasta = if actualizar::da_loja() { dados.clone() } else { pasta };
    let mut ligacao = if ficar {
        let Some(l) = Ligacao::abrir(&dados, depois_de_actualizar) else { return Ok(()) };
        l
    } else {
        Ligacao::default()
    };
    // o jogo pode criar a pasta dele só mais tarde
    let saves = || leitura::por_data(&[leitura::pastas_de_saves(), vec![pasta.clone()]].concat());
    ligacao.painel.saves(saves());
    ligacao.mostrar();
    let vigia = Vigia::novo(saves().first().and_then(|p| Visto::de(p)));
    let r = ao_abrir(&pasta, &dados, &ligacao.painel);
    if !ficar {
        return r.map(|_| ());
    }
    let carreira = r.unwrap_or_else(|e| {
        println!("\nNão deu: {e}");
        ligacao.painel.aviso(e.to_string());
        None
    });
    match carreira {
        Some(_) => ligacao.actualizar(&pasta),
        None => ligacao.falhou(),
    }
    esperar(vigia, carreira, &pasta, &dados, &saves, ligacao)
}

/// Quantos saves de outras carreiras se lêem à procura da que se usou da última vez: cada um demora uns segundos.
const PROCURAR: usize = 10;

/// Um save posto na pasta do programa tem prioridade: é assim que se muda de carreira. Sem ele, é o mais recente
/// da carreira que se usou da última vez, ou o mais recente de todos se for a primeira.
fn ao_abrir(pasta: &Path, dados: &Path, painel: &Painel) -> Resultado<Option<Carreira>> {
    let lembrada = Carreira::lembrada(dados);
    let ignorar = lembrada.as_ref().and_then(|c| c.ignorar.clone());
    let c = match leitura::mais_recente(&[pasta.to_path_buf()]).filter(|s| ignorar.is_none() || marca(s) != ignorar) {
        Some(save) => preparar(&save, pasta, None, painel)?,
        None => {
            let mut saves = leitura::por_data(&leitura::pastas_de_saves());
            if ignorar.is_some() {
                // a carreira escolhida pode também ter saves na pasta do programa
                saves = leitura::por_data(&[leitura::pastas_de_saves(), vec![pasta.into()]].concat());
            }
            if saves.is_empty() {
                return erro("Não encontrei saves do Football Manager. Grava o jogo, ou copia o save (.fm) para a pasta do programa.");
            }
            match lembrada {
                Some(c) => da_carreira(&saves, pasta, &c, painel)?.map(|x| Carreira { ignorar: c.ignorar.clone(), ..x }),
                None => preparar(&saves[0], pasta, None, painel)?,
            }
        }
    };
    if let Some(c) = &c {
        c.lembrar(dados);
    }
    Ok(c)
}

fn da_carreira(saves: &[PathBuf], pasta: &Path, c: &Carreira, painel: &Painel) -> Resultado<Option<Carreira>> {
    let clube = c.clube.as_deref().unwrap_or("da última vez");
    println!("À procura do save mais recente da tua carreira ({clube}).");
    let mut falhou = None;
    for s in saves.iter().take(PROCURAR) {
        match preparar(s, pasta, Some(c), painel) {
            Ok(None) => {}
            // um save estragado não impede de usar o anterior
            Err(e) => {
                println!("\nNão deu com este: {e}");
                falhou.get_or_insert(e);
            }
            r => return r,
        }
    }
    let falhou = falhou.map(|e| format!(" Houve um que não se conseguiu ler: {e}")).unwrap_or_default();
    erro(format!("Nenhum dos saves mais recentes é da tua carreira («{clube}»). Escolhe o save que queres na página do programa.{falhou}"))
}

/// Lê um save e cria o ficheiro para a app na pasta do programa.
fn preparar(save: &Path, pasta: &Path, so_desta: Option<&Carreira>, painel: &Painel) -> Resultado<Option<Carreira>> {
    painel.a_ler(save);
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
    let o = Opcoes { copia, app: Some(pasta.join(FICHEIRO)), libras: painel.libras(), juntar_anteriores: true, ..Default::default() };
    let c = protegido(|| extrair(save, &o, so_desta, Some(painel)))?;
    if c.is_some() {
        println!("\nPronto. Junta-se ao que já tens no FM HUB: nada é apagado.\nSe não usares o Wi-Fi, passa o ficheiro {FICHEIRO} para o telemóvel e carrega-o em Dados, como uma cópia.");
    }
    Ok(c)
}

/// Quantos saves se abrem à procura de leituras antigas. Para saber de que carreira e data são basta abri-los.
const ABRIR: usize = 80;

/// Lê os saves mais antigos da carreira em uso e junta as datas que faltam ao ficheiro para a app. Devolve o que dizer.
fn anteriores(saves: Vec<PathBuf>, pasta: &Path, painel: &Painel) -> Resultado<String> {
    let ficheiro = pasta.join(FICHEIRO);
    let mut tudo: Value = std::fs::read(&ficheiro).ok().and_then(|b| serde_json::from_slice(&b).ok()).ok_or_else(|| Erro("Ainda não há uma leitura desta carreira.".into()))?;
    let Some(id) = tudo["carreira"]["id"].as_str().map(str::to_string) else { return erro("Não consigo confirmar de que carreira são os saves.") };
    let (mut novas, mut por_ler) = (0, 0);
    let n = saves.len().min(ABRIR);
    for (i, save) in saves.iter().take(ABRIR).enumerate() {
        let datas = leituras::datas(&tudo);
        if datas.len() > leituras::ANTERIORES {
            break;
        }
        painel.mudar(|v| v.anteriores = format!("A ver os saves: {} de {n}. Datas encontradas: {novas}.", i + 1));
        let ler = || -> Resultado<Option<Value>> {
            let s = leitura::abrir(save)?;
            // só se lê por inteiro o que for da carreira e de uma data que falta
            let criada = s.interno("game_info.dat").ok().and_then(|b| fmhub_sync::carreira::criacao(&b)).map(|c| format!("-{c:08x}"));
            let data = extraccao::versao(&s)?.current_date;
            if !criada.is_some_and(|c| id.ends_with(&c)) || !data.is_some_and(|d| datas.last().is_some_and(|hoje| d < *hoje) && !datas.contains(&d)) {
                return Ok(None);
            }
            let e = extraccao::extrair(&s, &Pedido { libras: painel.libras(), ..Default::default() })?;
            if e.carreira.as_ref() != Some(&id) { Ok(None) } else { hub::para_a_app(&e, None).map(Some) }
        };
        match protegido(ler) {
            Ok(Some(v)) => {
                leituras::juntar(&mut tudo, v);
                novas += leituras::datas(&tudo).len() - datas.len();
            }
            Ok(None) => {}
            Err(_) => por_ler += 1,
        }
    }
    if novas > 0 {
        escrever(&ficheiro, &tudo)?;
    }
    let mut t = match novas {
        0 => "Não encontrei mais datas desta carreira nos saves deste PC.".to_string(),
        1 => "Juntei 1 data antiga. No FM HUB, vai buscar os dados ao PC.".to_string(),
        n => format!("Juntei {n} datas antigas. No FM HUB, vai buscar os dados ao PC."),
    };
    if por_ler > 0 {
        t += &format!(" Saves que não consegui ler: {por_ler}.");
    }
    Ok(t)
}

/// Só acaba quando se fecha a janela. Um save que não se consegue ler nunca estraga o ficheiro já criado.
fn esperar(mut vigia: Vigia, mut carreira: Option<Carreira>, pasta: &Path, dados: &Path, saves: &dyn Fn() -> Vec<PathBuf>, mut ligacao: Ligacao) -> ! {
    ligacao.mostrar();
    let aviso = || println!("\nFico à espera: quando gravares o jogo, actualizo os dados sozinho. Para parar, fecha esta janela.");
    aviso();
    let inicio = Instant::now();
    loop {
        let escolhido = ligacao.painel.esperar(INTERVALO);
        ligacao.vigiar();
        let l = saves();
        let recente = l.first().and_then(|p| Visto::de(p));
        ligacao.painel.saves(l);
        if escolhido == Some(NaPagina::Anteriores) {
            let r = protegido(|| anteriores(saves(), pasta, &ligacao.painel));
            if r.is_ok() {
                ligacao.actualizar(pasta);
            }
            let t = r.unwrap_or_else(|e| e.to_string());
            println!("\n{t}");
            ligacao.painel.mudar(|v| v.anteriores = t);
            continue;
        }
        if let Some(NaPagina::Usar(save)) = escolhido {
            println!("\n----------\nEscolheste outro save na página.");
            match preparar(&save, pasta, None, &ligacao.painel) {
                Ok(Some(c)) => {
                    let c = Carreira { ignorar: leitura::mais_recente(&[pasta.to_path_buf()]).as_deref().and_then(marca), ..c };
                    c.lembrar(dados);
                    carreira = Some(c);
                    ligacao.actualizar(pasta);
                }
                Ok(None) => {}
                Err(e) => {
                    println!("\nNão deu: {e}");
                    ligacao.painel.aviso(e.to_string());
                }
            }
            aviso();
            continue;
        }
        let Some(v) = vigia.olhar(recente, inicio.elapsed()) else { continue };
        println!("\n----------\nHá um save novo.");
        match preparar(&v.caminho, pasta, carreira.as_ref(), &ligacao.painel) {
            Ok(c) => {
                if c.is_some() {
                    ligacao.actualizar(pasta);
                    ligacao.mostrar();
                }
                if let Some(c) = c.as_ref().filter(|_| carreira.is_none()) {
                    c.lembrar(dados);
                }
                carreira = carreira.or(c);
                vigia.tratado(v);
            }
            Err(e) => {
                println!("\nNão deu: {e}");
                ligacao.painel.aviso(e.to_string());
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

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn duas_carreiras_no_mesmo_clube_nao_se_confundem() {
        let c = |id: Option<&str>, clube: &str| Carreira { id: id.map(Into::into), clube: Some(clube.into()), ignorar: None };
        assert!(c(Some("1"), "A").outra(&c(Some("2"), "A")));
        assert!(!c(Some("1"), "A").outra(&c(Some("1"), "B")), "mudou de clube");
        // uma carreira do FM27 lembrada por um Sync que ainda não lhe sabia o ID
        assert!(!c(None, "A").outra(&c(Some("1"), "A")));
        assert!(c(None, "A").outra(&c(None, "B")) && c(None, "A").outra(&c(Some("1"), "B")));
    }
}
