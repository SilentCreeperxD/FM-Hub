//! Inglês britânico fora da página do PC: a janela preta e as páginas que o telemóvel abre.
//!
//! O programa escreve-se em português. Aqui traduz-se linha a linha, com os moldes da página do PC (`EN`, em
//! `painel.html`) e os que só a janela usa. `{}` marca um valor variável.

use std::sync::OnceLock;

const JANELA: &[(&str, &str)] = &[
    ("Não deu: {}", "It didn't work: {}"),
    ("Não deu com este: {}", "It didn't work with this one: {}"),
    ("Carrega em Enter para fechar.", "Press Enter to close."),
    ("O save só é lido: nada é alterado nem enviado pela internet.", "The save is only read: nothing is changed or sent over the internet."),
    ("A versão nova abriu noutra janela. Esta fecha-se.", "The new version opened in another window. This one will close."),
    ("O FM HUB Sync já está aberto. Volto a mostrar a página dele.", "FM HUB Sync is already open. I'll show its page again."),
    ("Não consigo abrir a ligação para o telemóvel. Há outra versão do programa aberta? ({})", "I can't open the connection for the phone. Is another version of the program open? ({})"),
    ("Não consigo guardar a chave da ligação: {}", "I can't save the connection key: {}"),
    ("A página do FM HUB Sync abre no navegador. Se não abrir, copia este endereço:", "The FM HUB Sync page opens in your browser. If it doesn't, copy this address:"),
    ("Deixa esta janela aberta enquanto jogas. Podes minimizá-la.", "Keep this window open while you play. You can minimise it."),
    ("O Windows pode perguntar se deixas o programa usar a rede. Serve só para o telemóvel vir buscar os dados", "Windows may ask whether to let the program use the network. It's only so your phone can get the data"),
    ("pelo Wi-Fi de casa: chega permitir em redes privadas. Se não quiseres, continuas a poder passar o ficheiro.", "over your home Wi-Fi: allowing private networks is enough. If you'd rather not, you can still copy the file."),
    ("O endereço deste PC na rede mudou. O telemóvel tem de ler o código novo.", "This PC's network address has changed. Your phone has to scan the new code."),
    ("Este PC já está na rede.", "This PC is now on the network."),
    ("Este PC não parece estar numa rede de casa. Quando estiver, mostro aqui o código.", "This PC doesn't seem to be on a home network. When it is, I'll show the code here."),
    ("Para já, podes passar o ficheiro à mão.", "For now, you can copy the file by hand."),
    ("No telemóvel, em Dados, toca em \"Ir buscar ao PC\".", "On your phone, under Data, tap \"Get from PC\"."),
    ("PARA O TELEMÓVEL, no mesmo Wi-Fi: aponta a câmara a este código e abre o endereço.", "FOR YOUR PHONE, on the same Wi-Fi: point the camera at this code and open the address."),
    ("Só é preciso uma vez. Depois, no FM HUB, em Dados, toca em \"Ir buscar ao PC\".", "You only need to do this once. After that, in FM HUB, under Data, tap \"Get from PC\"."),
    ("Não partilhes este código: quem estiver na tua rede e o tiver pode ver estes dados.", "Don't share this code: anyone on your network who has it can see this data."),
    ("Este save é de outra carreira ({}), por isso não mexi no ficheiro.", "This save is from another career ({}), so I left the file alone."),
    ("Se é essa que queres, escolhe-o na página do programa.", "If that's the one you want, choose it on the program page."),
    ("sem clube", "no club"),
    ("da última vez", "from last time"),
    ("Fotografias encontradas: {}. Emblemas: {}. Equipamento do clube: {}.", "Photos found: {}. Badges: {}. Club kit: {}."),
    ("sim", "yes"),
    ("não", "no"),
    ("Não consegui abrir as imagens do jogo: {}", "I couldn't open the game's images: {}"),
    ("À procura do save mais recente da tua carreira ({}).", "Looking for the latest save of your career ({})."),
    ("Vou conferir com a cópia {}.", "I'll check it against the backup {}."),
    ("Sem cópia do FM HUB nesta pasta: vou buscar o plantel inteiro ao save.", "No FM HUB backup in this folder: I'll read the whole squad from the save."),
    ("Pronto. Junta-se ao que já tens no FM HUB: nada é apagado.", "Done. It is added to what you already have in FM HUB: nothing is deleted."),
    ("Se não usares o Wi-Fi, passa o ficheiro {} para o telemóvel e carrega-o em Dados, como uma cópia.", "If you don't use Wi-Fi, copy the file {} to your phone and load it under Data, like a backup."),
    ("Fico à espera: quando gravares o jogo, actualizo os dados sozinho. Para parar, fecha esta janela.", "I'll wait here: when you save the game, I update the data by myself. To stop, close this window."),
    ("Escolheste outro save na página.", "You chose another save on the page."),
    ("Há um save novo.", "There is a new save."),
    ("Tento outra vez daqui a pouco.", "I'll try again shortly."),
    ("Não volto a tentar este save. O ficheiro que já estava criado fica como estava.", "I won't try this save again. The file already created stays as it was."),
    ("Esta versão veio da Microsoft Store, que trata das atualizações.", "This version came from the Microsoft Store, which handles updates."),
    ("Não consigo abrir a cópia: {}", "I can't open the backup: {}"),
    ("Não consigo gravar «{}»: {}", "I can't write “{}”: {}"),
    ("Não encontrei o clube «{}» neste save.", "I didn't find the club “{}” in this save."),
    ("Há {} clubes chamados «{}» neste save. Usa uma cópia do FM HUB em vez do nome.", "There are {} clubs called “{}” in this save. Use an FM HUB backup instead of the name."),
    // o resumo da leitura
    ("Data no jogo: {}", "In-game date: {}"),
    ("Jogadores no save: {} ({} com ID provado)", "Players in the save: {} ({} with a confirmed ID)"),
    ("Clube: {}, com {} jogadores", "Club: {}, with {} players"),
    ("Da equipa B, que ficam de fora: {}", "B team players, left out: {}"),
    ("Já jogaram no clube e saíram: {}", "Former players of the club: {}"),
    ("Nas listas preferenciais e nos relatórios dos olheiros: {}, mais {} que não consegui identificar", "On your shortlists and in scout reports: {}, plus {} I couldn't identify"),
    ("Nas listas preferenciais e nos relatórios dos olheiros: {}", "On your shortlists and in scout reports: {}"),
    ("Sem salário ou fim de contrato: {} ({})", "No wage or contract expiry: {} ({})"),
    ("Sem valor no save: {}", "No value in the save: {}"),
    ("Transferências que ficaram de fora, por não saber o nome ou o outro clube: {}", "Transfers left out, name or other club unknown: {}"),
    ("Equipa A: {}, por identificar: {} (com os emprestados)", "First Team: {}, still to be identified: {} (including loanees)"),
    ("{}, equipa B: {}", "{}, B team: {}"),
    ("{}, sub-23: {}", "{}, under-23: {}"),
    ("{}, sub-21: {}", "{}, under-21: {}"),
    ("{}, sub-19: {}", "{}, under-19: {}"),
    ("{}, sub-18: {}", "{}, under-18: {}"),
    ("Com estatísticas da época: {}", "With season statistics: {}"),
    ("Com historial: {}, {} deles com a carreira toda", "With career history: {}, {} of them with their whole career"),
    ("Com prémios e cláusulas do contrato: {}", "With contract bonuses and clauses: {}"),
    ("Cláusulas que ainda não sei ler, e ficam de fora: {}", "Clauses I can't read yet, left out: {}"),
    ("Classificações e troféus: {} e {} (épocas numa liga que ainda não reconheço: {})", "League finishes and trophies: {} and {} (seasons in a league I don't recognise yet: {})"),
    ("Classificações e troféus: não os consegui provar, ficam de fora", "League finishes and trophies: I couldn't confirm them, so they are left out"),
    ("Classificações e troféus: {} e {}", "League finishes and trophies: {} and {}"),
    ("Lesionados: não os consegui ler", "Injured: I couldn't read them"),
    ("Lesionados: {}", "Injured: {}"),
    ("Tácticas: {}", "Tactics: {}"),
    ("Prémios individuais: {}", "Individual awards: {}"),
    ("Transferências: {}", "Transfers: {}"),
    ("Finanças: lidas, com {} meses para trás", "Finances: read, going back {} months"),
    ("Finanças: não encontradas", "Finances: not found"),
    ("Do teu FM HUB: {} confirmados, {} por confirmar, {} em conflito, {} não encontrados", "From your FM HUB: {} confirmed, {} to be confirmed, {} in conflict, {} not found"),
    ("{} na mesma data: {} de {} iguais", "{} on the same date: {} of {} the same"),
    ("Atributos que mudaram desde {}: {}", "Attributes changed since {}: {}"),
    ("No clube e ainda fora do FM HUB: {}", "At the club but not in FM HUB yet: {}"),
    // porque falta o salário ou o fim do contrato
    ("Sem clube", "No club"),
    ("O save não traz um só contrato em vigor com fim marcado", "The save has no single current contract with an end date"),
    ("O contrato em vigor é com outro clube", "The current contract is with another club"),
    ("O contrato é com outro clube", "The contract is with another club"),
    ("Não sei como o jogo mostra este salário", "I don't know how the game shows this wage"),
    ("Sem data de fim nem salário, como no jogo (N/D)", "No end date or wage, as in the game (N/A)"),
    ("Emprestado sem salário a cargo do clube, como no jogo (N/D)", "On loan with no wage paid by the club, as in the game (N/A)"),
    ("Contrato sem data de fim", "Contract with no end date"),
    ("Não consegui ler o contrato", "I couldn't read the contract"),
    // as páginas que o telemóvel abre
    ("Nada aqui", "Nothing here"),
    ("Lê outra vez o código que está na janela do FM HUB Sync.", "Scan the code in the FM HUB Sync window again."),
    ("O save não foi lido", "The save wasn't read"),
    ("Vê o motivo na janela do FM HUB Sync, no PC.", "See why in the FM HUB Sync window, on your PC."),
    ("Esta página tenta outra vez sozinha.", "This page will try again by itself."),
    ("Os dados que já tens não mudaram.", "The data you already have hasn't changed."),
    ("Voltar ao FM HUB", "Back to FM HUB"),
    ("A ler o save", "Reading the save"),
    ("Os dados ainda não estão prontos.", "The data isn't ready yet."),
    ("A enviar para o PC", "Sending to the PC"),
    ("Um momento.", "One moment."),
    ("Não chegou. Volta atrás e tenta outra vez.", "It didn't arrive. Go back and try again."),
    ("A voltar ao FM HUB", "Returning to FM HUB"),
    ("Se não abrir sozinho, ", "If it doesn't open by itself, "),
    ("toca aqui", "tap here"),
];

/// Do mais específico para o mais geral.
fn moldes() -> &'static Vec<(String, String)> {
    static L: OnceLock<Vec<(String, String)>> = OnceLock::new();
    L.get_or_init(|| {
        let da_pagina = crate::painel::PAGINA.lines().find_map(|l| l.strip_prefix("const EN=")).unwrap_or("{}");
        let da_pagina: serde_json::Map<String, serde_json::Value> = serde_json::from_str(da_pagina.trim_end_matches(';')).unwrap_or_default();
        let mut l: Vec<(String, String)> = JANELA.iter().map(|(a, b)| (a.to_string(), b.to_string())).collect();
        l.extend(da_pagina.into_iter().filter_map(|(k, v)| Some((k, v.as_str()?.to_string()))).filter(|(k, _)| k.replace("{}", "").chars().filter(|c| c.is_alphabetic()).count() > 2));
        l.sort_by_key(|x| std::cmp::Reverse(x.0.replace("{}", "").len()));
        l
    })
}

/// O que está em cada `{}` do molde, se o texto lhe corresponder.
fn valores<'a>(molde: &str, t: &'a str) -> Option<Vec<&'a str>> {
    let partes: Vec<&str> = molde.split("{}").collect();
    let mut resto = t.strip_prefix(partes[0])?;
    let mut v = vec![];
    for (i, p) in partes.iter().enumerate().skip(1) {
        let ultimo = i == partes.len() - 1;
        let ate = if ultimo { resto.ends_with(p).then(|| resto.len() - p.len())? } else { resto.find(p)? };
        v.push(&resto[..ate]);
        resto = &resto[ate + p.len()..];
    }
    resto.is_empty().then_some(v)
}

fn linha(t: &str, fundo: u8) -> String {
    if t.trim().is_empty() || fundo > 4 {
        return t.into();
    }
    for (pt, en) in moldes() {
        if let Some(v) = valores(pt, t) {
            let mut v = v.into_iter();
            return en.split("{}").enumerate().map(|(i, p)| if i == 0 { p.to_string() } else { linha(v.next().unwrap_or_default(), fundo + 1) + p }).collect();
        }
    }
    // várias frases seguidas
    match t.split_once(". ") {
        Some((a, b)) => format!("{} {}", linha(&format!("{a}."), fundo + 1), linha(b, fundo + 1)),
        None => t.into(),
    }
}

/// O texto em inglês, linha a linha. O que não se conhece fica como está.
pub fn em_ingles(t: &str) -> String {
    t.split('\n').map(|l| linha(l, 0)).collect::<Vec<_>>().join("\n")
}

/// Se o Windows não está em português, a janela fala inglês.
pub fn ingles() -> bool {
    static E: OnceLock<bool> = OnceLock::new();
    *E.get_or_init(|| !em_portugues())
}

#[cfg(windows)]
fn em_portugues() -> bool {
    #[link(name = "kernel32")]
    extern "system" {
        fn GetUserDefaultUILanguage() -> u16;
    }
    // os 10 bits de baixo são a língua; 0x16 é o português, de Portugal ou do Brasil
    unsafe { GetUserDefaultUILanguage() & 0x3ff == 0x16 }
}

#[cfg(not(windows))]
fn em_portugues() -> bool {
    !["LC_ALL", "LC_MESSAGES", "LANG"].iter().find_map(|k| std::env::var(k).ok().filter(|v| !v.is_empty())).is_some_and(|v| v.starts_with("en"))
}

pub fn texto(t: String) -> String {
    if ingles() { em_ingles(&t) } else { t }
}

/// Se o navegador do telemóvel pede português, pelo cabeçalho `Accept-Language`. Sem cabeçalho, fica em português.
pub fn pede_ingles(aceita: Option<&str>) -> bool {
    aceita.is_some_and(|a| !a.trim().is_empty() && !a.split(',').any(|l| l.trim().to_ascii_lowercase().starts_with("pt")))
}

/// Como `println!`, na língua do computador.
#[macro_export]
macro_rules! diga {
    ($($x:tt)*) => { println!("{}", $crate::idioma::texto(format!($($x)*))) };
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn a_janela_em_ingles() {
        assert_eq!(em_ingles("\nNão deu: Não consigo ler o save: x y"), "\nIt didn't work: I can't read the save: x y");
        assert_eq!(em_ingles("A ler C:\\a b.fm. Pode demorar um minuto."), "Reading C:\\a b.fm. It may take a minute.");
        assert_eq!(em_ingles("Equipa A: 25, sub-23: 3, sub-19: 4, por identificar: 0 (com os emprestados)"), "First Team: 25, under-23: 3, under-19: 4, still to be identified: 0 (including loanees)");
        assert_eq!(em_ingles("Clube: Vale Sereno, com 26 jogadores"), "Club: Vale Sereno, with 26 players");
        assert_eq!(em_ingles("qualquer coisa"), "qualquer coisa");
    }

    #[test]
    fn o_resumo_e_as_mensagens_nao_ficam_a_meio() {
        // cada molde da janela, com valores, sai sem palavras só portuguesas
        for (pt, _) in JANELA {
            let en = em_ingles(&pt.replace("{}", "7"));
            assert!(!en.contains(['ã', 'õ', 'ç', 'á', 'é', 'ê', 'ó', 'ú']), "{pt} ficou {en}");
        }
    }

    #[test]
    fn lingua_do_telemovel() {
        assert!(pede_ingles(Some("en-GB,en;q=0.9")) && !pede_ingles(Some("en-GB,pt-PT;q=0.8")) && !pede_ingles(Some("pt-PT")) && !pede_ingles(None));
    }
}
