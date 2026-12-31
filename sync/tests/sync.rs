mod comum;

use comum::*;
use fmhub_sync::extraccao::{extrair, Extraccao, Pedido, ATRIBUTOS};
use fmhub_sync::hub::{comparar, para_a_app, Copia};
use fmhub_sync::leitura;

fn correr(nome: &str, l: &[Falso], pedido: Pedido) -> fmhub_sync::Resultado<Extraccao> {
    extrair(&leitura::abrir(&ficheiro(nome, &save(l, "24.3.0+0", true)))?, &pedido)
}
fn do_clube() -> Pedido {
    Pedido { clube: Some("Nosso Clube".into()), ..Default::default() }
}
fn com(c: &Copia) -> Pedido {
    Pedido { ids: c.ids(), ..Default::default() }
}
fn ids(e: &Extraccao) -> Vec<String> {
    e.jogadores.iter().map(|j| j.idu.clone()).collect()
}

#[test]
fn o_idu_e_o_que_fecha_o_registo() {
    let p = plantel();
    let e = correr("idu", &p, do_clube()).unwrap();
    // e não o que está encostado aos atributos, que é da pessoa anterior
    assert_eq!(ids(&e), [p[1].id(), p[0].id(), p[3].id(), p[5].id()]);
    assert_eq!((e.diagnostico.jogadores_no_save, e.diagnostico.com_identidade), (6, 6));
    assert_eq!(e.origem.data_jogo, DATA_DO_JOGO);
    let j = &e.jogadores[0];
    assert_eq!((j.altura_cm, j.peso_kg, j.nascimento.as_deref()), (Some(171), Some(66), Some("2005-04-11")));
    assert_eq!((j.clube.as_deref(), j.provisorio.salario_gbp, j.fim_contrato.as_deref()), (Some("Nosso Clube"), Some(2000), Some("2033-06-30")));
}

#[test]
fn sem_identidade_provada_nao_sai() {
    let mut p = plantel();
    p[0].idu = None; // sem registo
    p[1].idu = Some((900, 901)); // os dois números não batem certo
    p[3].idu = p[5].idu; // o mesmo ID para dois
    let e = correr("duvida", &p, do_clube()).unwrap();
    assert!(e.jogadores.is_empty());
    assert_eq!((e.diagnostico.sem_registo, e.diagnostico.repetidas, e.diagnostico.do_clube_sem_identidade), (2, 2, 4));
}

#[test]
fn atributos_na_escala_do_jogo_e_nada_escondido() {
    let p = plantel();
    let e = correr("atributos", &p, do_clube()).unwrap();
    let a = &e.jogadores[1].atributos; // p[0]: o valor i é (7i) % 100 + 1
    assert_eq!(a.len(), 47);
    // 0 cruzamentos: 1 → 1; 7 passe: 50 → 10; 13 comando de área: 92 → 18; 39 impulsão: 74 → 15; 53 concentração: 72 → 14
    assert_eq!((a["Cruz"], a["Pas"], a["Cmd"], a["Imp#2"], a["Cnc"]), (1, 10, 18, 15, 14));
    for x in ["dirtiness", "consistency", "important_matches", "injury_proneness", "versatility", "left_foot", "right_foot"] {
        assert!(ATRIBUTOS.iter().all(|(k, _)| *k != x));
    }
    let t = serde_json::to_string(&e).unwrap().to_lowercase();
    for x in ["ability", "potential", "personality", "reputation", "\"ca\"", "\"pa\"", "posicoes_1_a_20", "investigacao"] {
        assert!(!t.contains(x), "{x} não devia sair");
    }
    // das posições só sai o que o jogo pinta: cinco níveis, e nada em quem não a faz
    assert!(e.jogadores.iter().all(|j| !j.posicoes.is_empty() && j.posicoes.values().all(|n| (1..=5).contains(n))));
    // o PA inventado é 177; a hora e o SHA-256 do ficheiro podem trazer esses algarismos por acaso
    assert!(!serde_json::to_string(&e.jogadores).unwrap().contains("177"));
}

#[test]
fn com_e_sem_compressao_da_o_mesmo() {
    let l = |c: bool| {
        let e = extrair(&leitura::abrir(&ficheiro(if c { "comp" } else { "plano" }, &save(&plantel(), "24.3.0+0", c))).unwrap(), &do_clube()).unwrap();
        serde_json::to_string(&e.jogadores).unwrap()
    };
    assert_eq!(l(true), l(false));
}

#[test]
fn o_save_fica_igual_e_repetir_da_o_mesmo() {
    let f = ficheiro("intacto", &save(&plantel(), "24.3.0+0", true));
    let antes = (std::fs::read(&f).unwrap(), f.metadata().unwrap().modified().unwrap());
    let c = Copia::ler(&copia(&plantel()[..2])).unwrap();
    let l = || {
        let e = extrair(&leitura::abrir(&f).unwrap(), &com(&c)).unwrap();
        para_a_app(&e, Some((&comparar(&e, &c), &c))).unwrap().to_string()
    };
    assert_eq!(l(), l());
    assert_eq!(antes, (std::fs::read(&f).unwrap(), f.metadata().unwrap().modified().unwrap()));
    assert_eq!(std::fs::read_dir(f.parent().unwrap()).unwrap().count(), 1, "não deixa nada ao lado do save");
}

#[test]
fn recusa_ficheiros_errados_a_meio_ou_de_outra_versao() {
    let bom = save(&plantel(), "24.3.0+0", true);
    for (n, b) in [("vazio", vec![]), ("outro", b"<html>".repeat(50)), ("meio", bom[..bom.len() / 2].to_vec()), ("fim", bom[..bom.len() - 9].to_vec()), ("cab", bom[..20].to_vec())] {
        assert!(leitura::abrir(&ficheiro(n, &b)).is_err(), "{n}");
    }
    let mut gigante = bom.clone();
    gigante[9..17].fill(0xff);
    assert!(leitura::abrir(&ficheiro("gigante", &gigante)).is_err());
    let e = extrair(&leitura::abrir(&ficheiro("fm26", &save(&plantel(), "26.0.0+0", true))).unwrap(), &do_clube()).unwrap_err();
    assert!(e.0.contains("FM26"), "{e}");
}

#[test]
fn com_uma_copia_ninguem_passa_com_outro_nascimento() {
    let p = plantel();
    let mut minhas = vec![p[0].clone(), p[1].clone(), p[3].clone()];
    minhas[2].nasc = (20, 1999); // o mesmo ID, outra pessoa
    let mut fora = Falso::novo(8, NOSSO);
    fora.idu = Some((123_456, 123_456)); // está na app e já não está no save
    minhas.push(fora);
    let c = Copia::ler(&copia(&minhas)).unwrap();
    let e = correr("confirma", &p, com(&c)).unwrap();
    let r = comparar(&e, &c);
    assert_eq!(e.clube.as_deref(), Some("Nosso Clube"));
    assert_eq!(e.em_falta, ["123456"]);
    assert_eq!((r.confirmados.len(), &r.conflitos, r.novos.len()), (2, &vec![p[3].id()], 1));
    let a = para_a_app(&e, Some((&r, &c))).unwrap();
    let l = a["registos"].as_array().unwrap();
    // os dois confirmados e o que entrou no clube; o do conflito não vai
    assert_eq!(l.iter().map(|r| r["id"].as_str().unwrap().to_string()).collect::<Vec<_>>(), [p[1].id(), p[0].id(), p[5].id()]);
    let campos = l[0]["campos"].as_object().unwrap();
    assert_eq!(campos.len(), 2 + 47 + 6 + 6);
    assert_eq!((&campos["Posição"], &campos["Clube"]), (&"M (C)".into(), &"Nosso Clube".into()));
    assert!(campos["Jogador"].as_str().unwrap().starts_with("Alcunha minha"));
    assert_eq!((&l[0]["data"], &campos["Altura"]), (&DATA_DO_JOGO.into(), &"171 cm".into()));
    assert!(campos.values().all(|v| v.is_string()));
    for k in ["Valor Estimado", "Jogos", "Golos"] {
        assert!(!campos.contains_key(k), "{k} não está no save deste jogador");
    }
    // o mesmo passe na app e no save não conta como mudança
    assert_eq!((r.evolucao.comparados, r.evolucao.iguais), (2, 1));
}

#[test]
fn outro_save_nao_prepara_nada() {
    let p = plantel();
    let mut m = vec![p[0].clone(), p[1].clone(), p[3].clone()];
    for x in &mut m {
        x.nasc.1 -= 3;
    }
    let c = Copia::ler(&copia(&m)).unwrap();
    let e = correr("outrosave", &p, com(&c)).unwrap();
    assert!(para_a_app(&e, Some((&comparar(&e, &c), &c))).is_err());
    assert!(Copia::ler("{}").is_err() && Copia::ler("x").is_err());
}

#[test]
fn investigar_mostra_onde_anda_um_id_em_falta() {
    let p = plantel();
    let (id, n) = (p[1].id(), p[1].entidade.to_le_bytes());
    let mut b = base(&p);
    // a identificação continua lá, mas com um número de pessoa que não bate certo
    let u = p[1].idu.unwrap().0.to_le_bytes();
    let k = b.windows(12).position(|w| w[..4] == n && w[4..8] == u && w[8..] == u).unwrap();
    b[k] ^= 0x40;
    let e = extrair(&leitura::abrir(&ficheiro("investigar", &embrulhar(&b))).unwrap(), &Pedido { ids: [id.clone(), p[0].id()].into(), clube: None, investigar: true, libras: false }).unwrap();
    assert_eq!(e.em_falta, [id.clone()]);
    let i = e.investigacao.unwrap();
    assert_eq!(i.em_falta[&id].len(), 1);
    assert!(i.registos[&p[0].id()].starts_with(&(p[0].entidade - 1).to_le_bytes().iter().map(|b| format!("{b:02x}")).collect::<String>()));
    assert!(i.ficheiros.contains_key("game_db.dat"));
}

#[test]
fn posicoes_escritas_como_no_jogo() {
    let f = |l: &[(&str, u8)]| fmhub_sync::extraccao::posicao(|k| l.iter().find(|x| x.0 == k).map_or(1, |x| x.1));
    assert_eq!(f(&[("GK", 20)]), "GR");
    assert_eq!(f(&[("DR", 20), ("DL", 16), ("WBR", 15), ("WBL", 18), ("MR", 15), ("DC", 14)]), "D/DA (DE), M (D)");
    assert_eq!(f(&[("DM", 20), ("MC", 20), ("AMC", 17), ("ST", 15)]), "MD, M/MO (C), PL (C)");
    assert_eq!(f(&[("ML", 20), ("AMR", 16), ("AML", 16), ("AMC", 16)]), "M (E), MO (DEC)");
}

#[test]
fn contratos_do_clube_a_que_o_jogador_pertence() {
    let mut p = plantel();
    p[0].contratos = Contratos::ComClausulas;
    p[0].salario = 20_000;
    p[1].contratos = Contratos::Emprestado(OUTRO);
    p[1].salario = 100_000;
    p[3].contratos = Contratos::Dois;
    p[5].salario = 912_000; // 1.140.000 €: não sei como o jogo o arredonda
    let e = correr("contratos", &p, do_clube()).unwrap();
    let j = |x: &Falso| e.jogadores.iter().find(|j| j.idu == x.id()).unwrap();
    let fim = Some("2033-06-30".to_string());
    assert_eq!((j(&p[0]).fim_contrato.clone(), j(&p[0]).salario.as_deref()), (fim.clone(), Some("25.000\u{a0}€ p/s")));
    let l: Vec<_> = j(&p[0]).condicoes.iter().map(|x| (x.nome, x.valor.as_str())).collect();
    assert_eq!(l.iter().map(|x| x.0).collect::<Vec<_>>(), ["Prémio de lealdade por pagar", "Bónus por presença", "Aumento salarial anual"]);
    assert_eq!((l[1].1, l[2].1, j(&p[0]).estatuto), ("130 €", "10%", Some("Estrela")));
    assert!(j(&p[1]).condicoes.is_empty());
    assert_eq!((j(&p[1]).fim_contrato.clone(), j(&p[1]).salario.as_deref()), (fim.clone(), Some("125.000\u{a0}€ p/s")));
    assert_eq!(j(&p[1]).provisorio.fim_emprestimo.as_deref(), Some("2030-06-30"));
    assert_eq!(j(&p[1]).provisorio.clube_do_emprestimo.as_deref(), Some("Outro Clube"));
    assert_eq!((j(&p[3]).fim_contrato.clone(), j(&p[3]).salario.clone()), (None, None));
    assert_eq!((j(&p[5]).fim_contrato.clone(), j(&p[5]).salario.clone()), (fim, None));
}

#[test]
fn o_salario_so_vai_para_uma_app_em_euros_por_semana() {
    let mut p = plantel();
    p[0].salario = 20_000;
    let feito = |salario: &str| {
        let mut v: serde_json::Value = serde_json::from_str(&copia(&p[..1])).unwrap();
        v["registos"][0]["campos"]["Salário"] = salario.into();
        let c = Copia::ler(&v.to_string()).unwrap();
        let e = correr("moeda", &p, com(&c)).unwrap();
        para_a_app(&e, Some((&comparar(&e, &c), &c))).unwrap()["registos"].as_array().unwrap().iter().find(|r| r["id"] == p[0].id().as_str()).unwrap()["campos"].clone()
    };
    let c = feito("24.000\u{a0}€ p/s");
    assert_eq!((c["Salário"].as_str(), c["Expira"].as_str()), (Some("25.000\u{a0}€ p/s"), Some("30/6/2033")));
    let c = feito("£1.000.000 p/a");
    assert_eq!((c["Salário"].as_str(), c["Expira"].as_str()), (None, Some("30/6/2033")));
}

#[test]
fn plantel_inteiro_sem_nenhuma_copia() {
    let mut p = plantel();
    p[0].alcunha = Some("Zé Inventado-9");
    p[1].contratos = Contratos::Emprestado(OUTRO);
    p[1].equipa = NOSSO;
    p[3].contratos = Contratos::EquipaB;
    p[5].contratos = Contratos::SubiuDaB;
    p[5].equipa = NOSSO;
    let e = correr("semcopia", &p, Pedido::default()).unwrap();
    assert_eq!((e.clube.as_deref(), e.treinador.map(|t| t.idu)), (Some("Nosso Clube"), Some(TREINADOR.1)));
    let a = para_a_app(&e, None).unwrap();
    let l = a["registos"].as_array().unwrap();
    assert_eq!(l.iter().map(|r| r["id"].as_str().unwrap()).collect::<Vec<_>>(), [p[1].id(), p[0].id(), p[5].id()]);
    assert_eq!(e.jogadores.iter().filter(|j| j.equipa_b).map(|j| j.idu.clone()).collect::<Vec<_>>(), [p[3].id()]);
    let c = &l[1]["campos"];
    assert_eq!((c["Jogador"].as_str(), c["Data Nasc."].as_str(), c["Idade"].as_str()), (Some("Zé Inventado-9"), Some("10/4/2005 (24 anos)"), Some("24")));
    assert_eq!((c["Expira"].as_str(), a["carreira"]["id"].as_str()), (Some("30/6/2033"), Some("1999000001-07ea0167")));
}

#[test]
fn equipa_de_cada_jogador_dentro_do_clube() {
    let mut p = plantel();
    p[3].equipa = 40002;
    let e = correr("equipas", &p, Pedido { ids: [p[2].id()].into(), ..do_clube() }).unwrap();
    let a = para_a_app(&e, None).unwrap();
    let na_app: Vec<_> = a["registos"].as_array().unwrap().iter().map(|r| (r["id"].as_str().unwrap().to_string(), r["campos"]["Equipa do Clube"].as_str())).collect();
    assert_eq!(na_app, [(p[1].id(), Some("Equipa A")), (p[0].id(), Some("Equipa A")), (p[3].id(), Some("U-23")), (p[5].id(), Some("U-19"))]);
    // também está na sub-23, mas de outro clube
    assert_eq!(e.jogadores.iter().find(|j| j.idu == p[2].id()).unwrap().equipa, None);
}

#[test]
fn quem_foi_entregue_a_uma_equipa_jovem_aparece_na_lista_dela() {
    let mut p = plantel();
    p[0].entregue = 40002;
    p[1].entregue = 40001;
    p[1].contratos = Contratos::Emprestado(OUTRO);
    p[3].entregue = 40003; // uma equipa que não sei o que é
    p[5].entregue = 40002; // está na sub-19 e joga pela sub-23
    let e = correr("entregues", &p, do_clube()).unwrap();
    let equipa = |i: usize| e.jogadores.iter().find(|j| j.idu == p[i].id()).unwrap().equipa;
    assert_eq!([0, 1, 3, 5].map(equipa), [Some("U-23"), Some("U-19"), None, Some("U-23")]);
}

#[test]
fn contratos_vem_do_save_e_nunca_da_copia() {
    let p = plantel();
    let com_campos = |salario: Option<&str>| {
        let mut v: serde_json::Value = serde_json::from_str(&copia(&p[..2])).unwrap();
        for r in v["registos"].as_array_mut().unwrap() {
            if let Some(s) = salario {
                r["campos"]["Salário"] = s.into();
                r["campos"]["Expira"] = "1/1/2099".into();
            }
        }
        let c = Copia::ler(&v.to_string()).unwrap();
        let e = correr("prova", &p, com(&c)).unwrap();
        let a = para_a_app(&e, Some((&comparar(&e, &c), &c))).unwrap();
        a["registos"].as_array().unwrap().iter().map(|r| r["campos"].clone()).collect::<Vec<_>>()
    };
    let limpa = com_campos(None);
    assert_eq!(limpa, com_campos(Some("999\u{a0}€ p/s")));
    assert_eq!(limpa[0]["Expira"], "30/6/2033");
}

#[test]
fn camisola_do_clube_a_que_pertence() {
    let mut p = plantel();
    p[0].camisola = 9;
    p[1].camisola = -25;
    p[1].contratos = Contratos::Emprestado(OUTRO);
    let e = correr("camisola", &p, do_clube()).unwrap();
    let j = |x: &Falso| e.jogadores.iter().find(|j| j.idu == x.id()).unwrap().camisola;
    assert_eq!((j(&p[0]), j(&p[1]), j(&p[5])), (Some(9), Some(23), None));
}

#[test]
fn transferencias_do_clube_como_no_jogo() {
    let p = plantel();
    let e = correr("transferencias", &p, do_clube()).unwrap();
    let l: Vec<_> = e.transferencias.iter().map(|t| (t.idu.clone(), t.data.as_str(), t.entrada, t.clube.as_str(), t.valor.as_str())).collect();
    // 1,25 € por libra
    assert_eq!(l, [
        (p[3].id(), "2029-07-19", true, "Transferência Livre", "Livre"),
        (p[0].id(), "2029-07-20", true, "Outro Clube", "10M € (15M €)"),
        (p[1].id(), "2029-07-21", false, "Outro Clube", "Empréstimo - 1,5M €"),
    ]);

    // o que já está na app não se repete, nem com outro nome
    let mut v: serde_json::Value = serde_json::from_str(&copia(&p[..2])).unwrap();
    v["historia"] = serde_json::json!([{"id": "x", "tipo": "transferencia", "sentido": "entrada", "data": "2029-07-20", "nome": "Nome antigo", "clube": "Outro Clube", "valor": "10M € (15M €)"}]);
    let c = Copia::ler(&v.to_string()).unwrap();
    let a = para_a_app(&e, Some((&comparar(&e, &c), &c))).unwrap();
    assert_eq!(a["historia"].as_array().unwrap().iter().filter(|x| x["tipo"] == "transferencia").count(), 2);
    // sem as listas do palmarés no save, diz-se que não se leu
    let palmares = a["historia"].as_array().unwrap().iter().find(|x| x["tipo"] == "palmares").unwrap();
    assert_eq!((palmares["lido"].as_bool(), palmares["semNome"].as_array().unwrap().len()), (Some(false), 0));
    assert_eq!(para_a_app(&e, None).unwrap()["historia"][1]["idJogador"], p[0].id().as_str());
}

#[test]
fn estatisticas_e_historial_como_no_jogo() {
    let p = plantel();
    let e = correr("estatisticas", &p, do_clube()).unwrap();
    let a = para_a_app(&e, None).unwrap();
    let campos = a["registos"].as_array().unwrap().iter().find(|r| r["id"] == p[0].id().as_str()).unwrap()["campos"].clone();
    // liga e taça pelo clube e liga pelo outro; os da selecção não contam
    for (k, v) in [("Jogos", "18 (6)"), ("Mins", "1.620"), ("Gls", "7"), ("Ast", "3"), ("Cl Med", "6.62"), ("HdJ", "3"), ("% Remates", "63%"), ("% Passe", "86%"), ("Fnt/90", "0,50"), ("Des G", "21"), ("Pens", "6"), ("Amr", "9"), ("Vermelhos", "0")] {
        assert_eq!(campos[k], v, "{k}");
    }
    let l = a["prints"].as_array().unwrap();
    let (dele, outros): (Vec<_>, Vec<_>) = l.iter().partition(|r| r["id"] == p[0].id().as_str());
    assert!(outros.iter().all(|r| r["dataStats"].is_null() && r["dataCarreira"].is_null()), "quem não tem registo nem historial não leva números");
    let r = dele[0];
    assert_eq!((&r["id"], &r["data"], &r["quando"]), (&p[0].id().into(), &DATA_DO_JOGO.into(), &1.into()));
    let provas: Vec<_> = r["stats"].as_array().unwrap().iter().map(|s| (s["comp"].as_str().unwrap(), s["jogos"].as_u64().unwrap(), s["golos"].as_u64().unwrap(), s["nota"].as_f64().unwrap())).collect();
    assert_eq!(provas, [("Liga", 12, 6, 6.62), ("Taça", 6, 1, 6.62), ("Internacional (selecção)", 6, 9, 6.62)]);
    let epocas: Vec<_> = r["carreira"].as_array().unwrap().iter().map(|c| (c["ano"].as_str().unwrap(), c["equipa"].as_str().unwrap(), c["jogos"].as_u64().unwrap(), c["golos"].as_u64().unwrap(), c["info"].as_str())).collect();
    // país por conhecer: só o ano. A venda em 2028 passa para o clube seguinte
    assert_eq!(epocas, [("2030", "Nosso Clube", 8, 4, Some("10M €")), ("2030", "Outro Clube", 8, 2, None), ("2027", "Outro Clube", 8, 5, None), ("2026", "Outro Clube", 8, 3, None)]);
    // com a taça desta época
    let oficiais: Vec<_> = r["oficiais"].as_array().unwrap().iter().map(|c| (c["ano"].as_str().unwrap(), c["equipa"].as_str().unwrap(), c["jogos"].as_u64().unwrap(), c["golos"].as_u64().unwrap())).collect();
    assert_eq!(oficiais, [("2030", "Nosso Clube", 16, 5), ("2030", "Outro Clube", 8, 2), ("2027", "Outro Clube", 8, 5), ("2026", "Outro Clube", 8, 3)]);
    assert_eq!((&r["carreiraTotal"]["jogos"], &r["carreiraTotal"]["golos"]), (&32.into(), &14.into()));
}

#[test]
fn quem_saiu_do_clube_leva_os_jogos_que_la_fez() {
    let p = plantel();
    // o primeiro jogou no outro clube e já lá não está
    let e = correr("antigos", &p, Pedido { clube: Some("Outro Clube".into()), ..Default::default() }).unwrap();
    let a = para_a_app(&e, None).unwrap();
    let l: Vec<_> = a["historia"].as_array().unwrap().iter().filter(|x| x["tipo"] == "antigo").collect();
    assert_eq!(l.len(), 1);
    assert_eq!((&l[0]["id"], &l[0]["idJogador"], &l[0]["clube"]), (&format!("a|{}", p[0].id()).into(), &p[0].id().into(), &"Nosso Clube".into()));
    let v: Vec<_> = l[0]["oficiais"].as_array().unwrap().iter().map(|c| (c["ano"].as_str().unwrap(), c["equipa"].as_str().unwrap(), c["jogos"].as_u64().unwrap(), c["golos"].as_u64().unwrap())).collect();
    assert_eq!(v, [("2030", "Outro Clube", 8, 2), ("2027", "Outro Clube", 8, 5), ("2026", "Outro Clube", 8, 3)]);
    assert!(a["registos"].as_array().unwrap().iter().all(|r| r["id"] != p[0].id().as_str()), "não faz parte do plantel");
    // no clube dele não é antigo, e os outros nunca lá jogaram
    assert!(correr("antigos-nosso", &p, do_clube()).unwrap().antigos.is_empty());
}

#[test]
fn um_indice_que_nao_bate_certo_nao_da_historial() {
    let bom = save(&plantel(), "24.3.0+0", false);
    let k = bom.windows(8).position(|w| w == b"\x03\x01tad.\x04\x00").unwrap() + 8;
    for (n, onde, valor) in [("desalinhada", k + 16, 1u8), ("fora", k + 18, 9), ("contagem", k, 0), ("gigante", k + 11, 0xff)] {
        let mut mau = bom.clone();
        mau[onde] = valor;
        let e = extrair(&leitura::abrir(&ficheiro(n, &mau)).unwrap(), &do_clube()).unwrap();
        let j = e.jogadores.iter().find(|j| j.idu == plantel()[0].id()).unwrap();
        assert!(j.historico.is_none(), "{n}");
        assert!(j.estatisticas.is_some(), "{n}: as da época não dependem do índice");
    }
}

#[test]
fn lesoes_premios_e_tacticas_chegam_a_app() {
    use fmhub_sync::{clinica::Lesao, premios::Premio, tacticas::{Lado, Lugar, Tactica}};
    let p = plantel();
    let mut e = correr("novos", &p, do_clube()).unwrap();
    let print = |e: &Extraccao, i: usize| para_a_app(e, None).unwrap()["prints"].as_array().unwrap().iter().find(|r| r["id"] == e.jogadores[i].idu.as_str()).unwrap().clone();
    // sem a lista dos lesionados não se diz que está bom
    e.lesoes_lidas = false;
    assert!(print(&e, 0).get("lesao").is_none());
    e.lesoes_lidas = true;
    let (t, v) = ("2030-03-01".to_string(), "2030-03-15".to_string());
    e.jogadores[0].lesao = Some(Lesao { nome: Some("entorse".into()), desde: None, treino: t, volta: v });
    e.jogadores[0].premios = vec![Premio { ano: 2029, nome: "Bola de Ouro", lugar: 1 }];
    e.jogadores[0].caracteristicas = Some(vec!["Remata de longe"]);
    e.jogadores[0].caracteristicas_por_ler = 2;
    e.jogadores[1].lesao = None;
    e.jogadores[1].caracteristicas = Some(vec![]);
    e.jogadores[1].caracteristicas_por_ler = 0;
    let (a, b) = (print(&e, 0), print(&e, 1));
    assert_eq!(a["lesao"], serde_json::json!({"nome": "entorse", "desde": null, "treino": "2030-03-01", "volta": "2030-03-15"}));
    assert_eq!(a["premios"], serde_json::json!([[2029, "Bola de Ouro", 1]]));
    assert_eq!((&a["dados"]["Características"], &b["dados"]["Características"]), (&"Remata de longe; mais 2 por identificar".into(), &"Nenhuma".into()));
    assert!(b["lesao"].is_null() && b.get("lesao").is_some());

    let lugar = || Lugar { pos: "M-C", sigla: Some("MC"), papel: Some("Médio Centro"), tarefa: Some("Au"), sem_bola: None, lado: Some(Lado::Esquerda), pessoa: None, titular: Some(p[0].id()) };
    e.tacticas = vec![Tactica { nome: "Uma".into(), mentalidade: None, onze: (0..11).map(|_| lugar()).collect() }];
    let h = para_a_app(&e, None).unwrap()["historia"].clone();
    let t = h.as_array().unwrap().iter().find(|x| x["tipo"] == "tactica").unwrap();
    assert_eq!((&t["id"], &t["principal"], &t["mentalidade"], &t["onze"][0]["x"]), (&"s|Uma".into(), &true.into(), &"".into(), &37.into()));
}

#[test]
fn em_libras_o_dinheiro_sai_como_o_save_o_guarda() {
    let mut p = plantel();
    p[0].salario = 25_500;
    let salario = |libras| {
        let e = correr("libras", &p, Pedido { libras, ..do_clube() }).unwrap();
        let a = para_a_app(&e, None).unwrap();
        let r = a["registos"].as_array().unwrap().iter().find(|r| r["id"] == p[0].id().as_str()).unwrap();
        (r["campos"]["Salário"].as_str().unwrap().to_string(), a["carreira"]["moeda"]["simbolo"].clone(), a.to_string().contains('€'))
    };
    assert_eq!(salario(true), ("25.500\u{a0}£ p/s".to_string(), "£".into(), false));
    assert_eq!(salario(false).1, "€");
}
