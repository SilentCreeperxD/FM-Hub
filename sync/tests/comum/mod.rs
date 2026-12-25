//! Saves inventados, no formato do FM24, para testar sem dados de ninguém.
#![allow(dead_code)]

use std::path::PathBuf;

pub const DATA_DO_JOGO: &str = "2030-02-12";
pub const NOSSO: u16 = 54;
pub const OUTRO: u16 = 56;
/// Para o jogo, a equipa B é outro clube.
pub const EQUIPA_B: u16 = 58;
/// 25/12/2026, com a hora por decifrar.
pub const CRIACAO: u32 = 0x07ea_0167;
/// Número de pessoa e IDU do treinador.
pub const TREINADOR: (u32, u32) = (4000, 1_999_000_001);

fn u32s(v: &mut Vec<u8>, x: u32) {
    v.extend(x.to_le_bytes());
}
fn texto(v: &mut Vec<u8>, t: &str) {
    u32s(v, t.len() as u32);
    v.extend(t.as_bytes());
}
/// Dia do ano (a contar de 1) e ano.
fn data(v: &mut Vec<u8>, dia: u16, ano: u16) {
    v.extend(dia.to_le_bytes());
    v.extend(ano.to_le_bytes());
}

#[derive(Clone)]
pub struct Falso {
    /// Número da pessoa no save. Cada registo fecha com ele e com o IDU.
    pub entidade: u32,
    /// Os dois números da identificação. Num save normal são iguais.
    pub idu: Option<(u32, u32)>,
    pub equipa: u16,
    pub nasc: (u16, u16),
    /// Como estão no save, de 1 a 100, pela ordem do save.
    pub atributos: [u8; 54],
    pub altura: u8,
    pub peso: u8,
    pub salario: u32,
    pub contratos: Contratos,
    pub alcunha: Option<&'static str>,
    /// Como está no save: -1 sem número, e abaixo disso -2 menos o número.
    pub camisola: i8,
    /// Equipa jovem do clube a que foi entregue; `u32::MAX` se nenhuma.
    pub entregue: u32,
    /// Lista do historial; `u32::MAX` para quem não tem.
    pub lista: u32,
}

#[derive(Clone, Copy, PartialEq)]
pub enum Contratos {
    Simples,
    /// Com cláusulas, outro tipo e os 4 bytes antes do fim que não são FF.
    ComClausulas,
    /// Emprestado a esta equipa, com uma proposta por aceitar pelo meio.
    Emprestado(u16),
    /// Dois contratos em vigor com o clube: não se sabe qual vale.
    Dois,
    /// Assinou pelo clube e pela equipa B no mesmo dia.
    EquipaB,
    /// Já foi da equipa B e tem um contrato novo com o clube.
    SubiuDaB,
}

impl Falso {
    pub fn novo(n: u32, equipa: u16) -> Falso {
        let mut atributos = [0; 54];
        for (i, a) in atributos.iter_mut().enumerate() {
            *a = ((i as u32 * 7 + n * 13) % 100 + 1) as u8;
        }
        Falso { entidade: 5000 + n * 2, idu: Some((2_002_000_001 + n * 10, 2_002_000_001 + n * 10)), equipa, nasc: (100 + n as u16, 2005), atributos, altura: 170 + n as u8, peso: 65 + n as u8, salario: 1000 * (n + 1), contratos: Contratos::Simples, alcunha: None, camisola: -1, entregue: u32::MAX, lista: u32::MAX }
    }
    /// Da base de dados original, com um IDU qualquer.
    pub fn original(n: u32, equipa: u16, idu: u32) -> Falso {
        Falso { idu: Some((idu, idu)), ..Falso::novo(n, equipa) }
    }
    pub fn id(&self) -> String {
        self.idu.unwrap().0.to_string()
    }
}

struct Contrato {
    equipa: u16,
    salario: u32,
    fim: u16,
    inicio: u16,
    tipo: u8,
    clausulas: u32,
    situacao: [u8; 4],
    entregue: u32,
}

/// Prémios e cláusulas, logo antes do contrato: lealdade, um bónus por presença e um aumento anual.
fn condicoes(v: &mut Vec<u8>) {
    v.extend([5, 0, 1]);
    [40_000, 9, 9].iter().for_each(|&x| u32s(v, x));
    data(v, 1, 2029);
    v.extend([0xff; 8]);
    v.extend([0, 0, 0, 2]);
    u32s(v, 100);
    v.extend([255, 255, 32, 0]);
    u32s(v, u32::MAX);
    v.extend([10, 0, 3, 0]);
    v.extend([0, 0, 0]);
    v.extend([0, 0, 0, 3, 4, 0, 0, 0]);
    v.extend([0; 8]);
    u32s(v, 200); // lealdade por semana
}

fn contrato(v: &mut Vec<u8>, c: Contrato) {
    if c.clausulas > 0 {
        condicoes(v);
    }
    v.extend([0xff; 4]);
    u32s(v, c.entregue);
    data(v, 181, c.fim);
    data(v, 183, c.inicio);
    v.extend([1, 1, 1, 0, 0, 0]);
    u32s(v, c.clausulas);
    for _ in 0..c.clausulas {
        v.push(7);
        v.extend([9; 28]);
    }
    v.extend([0; 20]);
    data(v, 1, 1900);
    v.push(c.tipo);
    u32s(v, 9);
    u32s(v, c.equipa as u32);
    u32s(v, 0);
    u32s(v, c.salario);
    v.extend([1, 11, 0]);
    v.extend(c.situacao);
}

fn contratos(v: &mut Vec<u8>, p: &Falso) {
    let simples = Contrato { equipa: p.equipa, salario: p.salario, fim: 2033, inicio: 2029, tipo: 1, clausulas: 0, situacao: [255; 4], entregue: p.entregue };
    match p.contratos {
        Contratos::Simples => contrato(v, simples),
        Contratos::ComClausulas => contrato(v, Contrato { entregue: 0x6fb4, tipo: 0x74, clausulas: 4, situacao: [255, 3, 9, 9], ..simples }),
        Contratos::Emprestado(outra) => {
            contrato(v, Contrato { equipa: outra, salario: 7, fim: 2030, situacao: [255, 255, 255, 1], ..simples });
            contrato(v, Contrato { equipa: outra, salario: 8, inicio: 1900, situacao: [1, 0, 0x6c, 7], ..simples });
            contrato(v, Contrato { tipo: 5, situacao: [1, 0, 0, 3], ..simples });
        }
        Contratos::EquipaB => {
            contrato(v, simples);
            contrato(v, Contrato { equipa: EQUIPA_B, salario: 5, fim: 2033, inicio: 2029, tipo: 3, clausulas: 0, situacao: [255, 255, 1, 0], entregue: u32::MAX });
        }
        Contratos::SubiuDaB => {
            contrato(v, simples);
            contrato(v, Contrato { equipa: EQUIPA_B, salario: 5, fim: 2033, inicio: 2027, tipo: 3, clausulas: 0, situacao: [255, 255, 0, 2], entregue: u32::MAX });
        }
        Contratos::Dois => {
            contrato(v, Contrato { salario: 9, fim: 2031, ..simples });
            contrato(v, simples);
        }
    }
}

fn jogador(v: &mut Vec<u8>, p: &Falso) {
    v.push(2);
    for r in [3000u16, 3100, 2000] {
        v.extend(r.to_le_bytes());
    }
    v.extend(123u16.to_le_bytes()); // CA
    v.extend(177u16.to_le_bytes()); // PA
    let mut cab = [0u8; 19];
    cab[7..9].copy_from_slice(&0xffffu16.to_le_bytes());
    cab[11..13].copy_from_slice(&p.equipa.to_le_bytes());
    v.extend(cab);
    let mut pos = [1u8; 15];
    pos[7] = 20;
    v.extend(pos);
    v.extend(p.atributos);
    v.extend([0; 5]);
    data(v, 200, 2029);
    data(v, 1, 1900);
    let mut cauda = [0u8; 24];
    cauda[15] = p.peso;
    cauda[17] = p.altura;
    v.extend(cauda);
    v.extend([0x33; 30]);
    contratos(v, p);
    v.extend([0x33; 40]);
    // ligação a cada equipa: a do empréstimo tem o seu próprio número
    let outra = if let Contratos::Emprestado(x) = p.contratos { Some((x, 77)) } else { None };
    for (equipa, n) in [Some((p.equipa, p.camisola)), outra].into_iter().flatten() {
        data(v, 203, 2029);
        v.extend([0x27, 0x48, 0x14, n as u8]);
        v.extend([0; 11]);
        data(v, 1, 1900);
        v.push(p.entidade as u8 % 3); // varia
        u32s(v, p.entidade);
        u32s(v, equipa as u32);
    }
    u32s(v, p.lista);
    v.extend([0x33; 17]);
    // nome
    let n = p.entidade % 900 + 1;
    u32s(v, n);
    v.push(0);
    u32s(v, n);
    v.push(0);
    u32s(v, u32::MAX);
    v.push(0);
    texto(v, "");
    data(v, p.nasc.0, p.nasc.1);
    let mut resto = [0u8; 21];
    resto[5] = 7;
    resto[13..21].fill(11); // personalidade
    v.extend(resto);
    if let Some(a) = p.alcunha {
        texto(v, a);
        u32s(v, TREINADOR.0);
        v.extend([0; 12]);
    } else {
        v.extend([0; 16]);
    }
    if let Some((a, b)) = p.idu {
        u32s(v, p.entidade);
        u32s(v, a);
        u32s(v, b);
    }
}

fn clube(v: &mut Vec<u8>, n: u32, uid: u32, nome: &str, equipas: &[u32]) {
    u32s(v, n);
    u32s(v, uid);
    u32s(v, uid);
    v.push(0);
    for x in [126i32, -1, 126, 126] {
        v.extend(x.to_le_bytes());
    }
    v.extend([0; 10]);
    texto(v, nome);
    texto(v, nome);
    v.extend([2, 0, 0, 255, 255, 255, 255, 0, 0, 0]);
    v.extend([0; 8]);
    for _ in 0..3 {
        data(v, 1, 1900);
    }
    v.extend([0; 5]);
    for f in [0f32, 0., 1., 1., 1.] {
        v.extend(f.to_le_bytes());
    }
    v.push(1);
    let mut e = [0u8; 24];
    e[..2].copy_from_slice(&[1, 2]);
    e[2..6].copy_from_slice(&[1, 0, 0xe7, 7]);
    e[6..10].copy_from_slice(&[0xb6, 0, 0xe8, 7]);
    v.extend(e);
    v.extend([1, 1, 2]);
    u32s(v, 1234);
    u32s(v, 1234);
    v.extend([0; 2 + 8 + 1]);
    v.push(equipas.len() as u8);
    for t in equipas {
        u32s(v, *t);
    }
    v.extend([0; 12]);
}

/// O registo de uma equipa de um clube: tipo 0 é a principal, 9 a sub-23 e 11 a sub-19.
fn equipa(v: &mut Vec<u8>, tipo: u8, idade: u8, clube: u32, n: u32) {
    v.extend([tipo, 0, (tipo > 0) as u8, idade, 255, 4]);
    u32s(v, clube + 1);
    v.extend([0; 10]);
    u32s(v, n);
    v.extend([7; 8]);
    v.extend([0x0a, 0, 0]);
}

fn nomes(v: &mut Vec<u8>, prefixo: &str, quantos: u32) {
    u32s(v, quantos);
    for i in 0..quantos {
        u32s(v, i);
        texto(v, &format!("{prefixo}{i}"));
    }
}

pub fn base(jogadores: &[Falso]) -> Vec<u8> {
    let mut d = b"\x03\x01tad.".to_vec();
    d.extend(3569u16.to_le_bytes());
    d.extend([0, 0]);
    d.extend(b"DB\x0f\x00");
    d.extend(3569u16.to_le_bytes());
    texto(&mut d, "2430");
    d.extend([0, 0]);
    d.extend(2030u16.to_le_bytes());
    u32s(&mut d, 0);
    d.extend(2030u16.to_le_bytes());
    d.extend([0, 0]);
    data(&mut d, 43, 2030);
    d.extend([0xee; 50]);
    clube(&mut d, 0, 59, "Clube Zero", &[53]);
    clube(&mut d, 1, 61, "Nosso Clube", &[NOSSO as u32, 40001, 40002]);
    clube(&mut d, 2, 64, "Outro Clube", &[OUTRO as u32]);
    clube(&mut d, 3, 66, "Nosso Clube B", &[EQUIPA_B as u32]);
    d.extend([0xee; 50]);
    equipa(&mut d, 0, 100, 1, NOSSO as u32);
    equipa(&mut d, 11, 255, 1, 40001);
    equipa(&mut d, 9, 23, 1, 40002);
    equipa(&mut d, 9, 23, 2, OUTRO as u32); // para se ver que não conta
    nomes(&mut d, "Nome", 1000);
    nomes(&mut d, "Apelido", 1000);
    nomes(&mut d, "Alcunha", 3);
    texto(&mut d, "European Euro");
    texto(&mut d, "Euro");
    u32s(&mut d, 0);
    texto(&mut d, "€");
    d.extend(1.25f32.to_le_bytes()); // euros por libra
    d.extend([0x11; 100]);
    d.extend([0x44; 60]);
    for x in [TREINADOR.0, NOSSO as u32, 0, TREINADOR.0, TREINADOR.1, TREINADOR.1] {
        u32s(&mut d, x);
    }
    let mut anterior = 0;
    for p in jogadores {
        // antes de cada jogador está sempre a identificação de alguém: do jogador anterior ou de um treinador
        if anterior != p.entidade - 1 {
            d.extend([0x44; 60]);
            for x in [p.entidade - 1, 1_500_000_000 + p.entidade, 1_500_000_000 + p.entidade] {
                u32s(&mut d, x);
            }
        }
        jogador(&mut d, p);
        anterior = if p.idu.is_some() { p.entidade } else { 0 };
    }
    d.extend([0x11; 200]);
    d
}

/// Uma linha de `transfer_man.dat`.
pub fn transferencia(pessoa: u32, para: u32, de: u32, libras: [u32; 2], tipo: u8, dia: u16) -> Vec<u8> {
    let mut v = vec![6];
    for x in [pessoa, para, de] {
        u32s(&mut v, x);
        v.push(0);
    }
    u32s(&mut v, para);
    for x in [libras[0], libras[0], libras[1]] {
        u32s(&mut v, x);
    }
    v.push(tipo);
    data(&mut v, dia, 2029);
    v.extend([1, 1]);
    v.extend([0xff; 38]);
    v
}

/// Dos jogadores de [`plantel`]: uma compra, um empréstimo, uma chegada sem clube, uma venda entre outros e um lixo.
fn transferencias() -> Vec<u8> {
    let mut v = b"\x03\x01tad.\x20\x00\x06\x06".to_vec();
    v.extend(transferencia(5000, NOSSO as u32, OUTRO as u32, [8_000_000, 12_000_000], 1, 201));
    v.extend(transferencia(5002, OUTRO as u32, NOSSO as u32, [1_200_000, 1_200_000], 3, 202));
    v.extend(transferencia(5005, NOSSO as u32, u32::MAX, [0, 0], 4, 200));
    v.extend(transferencia(5004, OUTRO as u32, 53, [5, 5], 1, 200));
    v.extend(transferencia(5000, NOSSO as u32, OUTRO as u32, [1, 1], 9, 200));
    v
}

/// 139 bytes: 540 minutos, 6 jogos a titular e 2 a suplente, `golos` golos.
fn linha(golos: u8) -> Vec<u8> {
    let mut l = vec![0; 139];
    l[..2].copy_from_slice(&[1, 6]);
    let mut u = |o: usize, v: u16| l[o..o + 2].copy_from_slice(&v.to_le_bytes());
    u(2, 530); // 6,625 de média
    u(4, 540);
    u(27, 200);
    u(29, 171);
    u(31, 9);
    u(33, 7);
    u(39, 3);
    u(45, 8);
    u(47, 5);
    l[6..11].copy_from_slice(&[6, 2, 8, golos, 1]);
    l[12..18].copy_from_slice(&[2, 1, 1, 0, 3, 4]);
    l
}

/// Só o primeiro de [`plantel`] tem registo: liga e taça pela equipa dele, liga por outra e jogos pela selecção.
fn epoca() -> Vec<u8> {
    let mut v = b"\x03\x01tad.\x0f\x00".to_vec();
    v.push(1);
    u32s(&mut v, 5000);
    v.extend([0; 16]);
    for l in [None, Some(4), Some(1), None, Some(9), None, None, None] {
        v.extend(l.map_or(vec![0], linha));
    }
    v.extend([0; 20]);
    u32s(&mut v, 1);
    v.push(0);
    u32s(&mut v, OUTRO as u32);
    v.push(0);
    v.extend(linha(2));
    v.extend([0; 4]);
    u32s(&mut v, 1);
    v.extend([7; 8]);
    v.push(2);
    v.extend([7; 6]);
    v.push(0);
    v.extend([0; 16]);
    v
}

/// (ano, equipa, golos, saída em libras): uma lista com três linhas, guardadas fora de ordem, e uma linha solta mais antiga.
fn historial() -> (Vec<u8>, Vec<u8>) {
    let mut dt = b"\x03\x01tmc.\x06\x00".to_vec();
    for (ano, equipa, golos, saida) in [(2027u16, OUTRO, 5, -1i32), (2024, 53, 0, -1), (2028, OUTRO, 0, 8_000_000), (2026, OUTRO, 3, -1)] {
        let l = linha(golos);
        let mut r = vec![0; 152];
        r[1..5].copy_from_slice(&(equipa as u32).to_le_bytes());
        r[7..11].copy_from_slice(&saida.to_le_bytes());
        r[11..13].copy_from_slice(&ano.to_le_bytes());
        if saida < 0 {
            r[13..17].copy_from_slice(&l[2..6]);
            r[17..20].copy_from_slice(&l[11..14]);
            r[20..24].copy_from_slice(&l[15..19]);
            r[24..29].copy_from_slice(&l[6..11]);
            r[29] = l[14];
        }
        r[31] = 1;
        dt.extend(r);
    }
    let mut ls = b"\x03\x01tad.\x04\x00".to_vec();
    // uma solta; duas listas, a segunda vazia. As posições são 456, 0 e 304: guardam-se menos o valor anterior
    for x in [1, 152, 2, 3, 456, 0u32.wrapping_sub(456), 304 + 456, 0, 1, 1, 152] {
        u32s(&mut ls, x);
    }
    ls.extend([6, 0]);
    (ls, dt)
}

/// Embrulha a base num ficheiro .fm. `versao` como em "24.3.0+0".
pub fn save(jogadores: &[Falso], versao: &str, comprimido: bool) -> Vec<u8> {
    embalar(base(jogadores), versao, comprimido)
}

pub fn embrulhar(base: &[u8]) -> Vec<u8> {
    embalar(base.to_vec(), "24.3.0+0", true)
}

fn embalar(base: Vec<u8>, versao: &str, comprimido: bool) -> Vec<u8> {
    let mut info = b"\x03\x01tad.\x2a\x00".to_vec();
    texto(&mut info, versao);
    info.extend([0; 50]);
    info.extend(CRIACAO.to_le_bytes());
    let mut humanos = b"\x03\x01tad.\x13\x00\x02\x00".to_vec();
    u32s(&mut humanos, TREINADOR.0);
    humanos.extend([0; 40]);
    let z = |b: &[u8]| zstd::bulk::compress(b, 3).unwrap();
    let (mut corpo, mut indice) = (vec![], vec![]);
    texto(&mut indice, "Carreira inventada");
    let (hist_ls, hist_dt) = historial();
    let ficheiros = [("game_info", ".dat", info), ("humans", ".dat", humanos), ("transfer_man", ".dat", transferencias()), ("player_stats", ".dat", epoca()), ("player_stats_hist_ls", ".dat", hist_ls), ("player_stats_hist_dt", ".cmt", hist_dt), ("game_db", ".dat", base)];
    u32s(&mut indice, ficheiros.len() as u32);
    for (nome, ext, b) in ficheiros {
        let g = if comprimido { z(&b) } else { b.clone() };
        texto(&mut indice, nome);
        texto(&mut indice, ext);
        for x in [corpo.len(), g.len(), b.len()] {
            indice.extend((x as u64).to_le_bytes());
        }
        indice.extend([0; 16]);
        corpo.extend(g);
    }
    u32s(&mut indice, 0);
    let assinatura = b"\x02\x01fmf.\x08\x00\x00";
    let mut s = assinatura.to_vec();
    s.extend((17 + corpo.len() as u64).to_le_bytes());
    s.extend(17u64.to_le_bytes());
    s.push(if comprimido { 3 } else { 0 });
    s.extend(corpo);
    s.extend(assinatura);
    s.extend(z(&indice));
    s
}

/// Três nossos criados pelo jogo, um nosso da base original e dois de outro clube.
pub fn plantel() -> Vec<Falso> {
    let mut l = vec![Falso::novo(0, NOSSO), Falso::original(1, NOSSO, 2_000_020_999), Falso::novo(2, OUTRO), Falso::novo(3, NOSSO), Falso::original(4, OUTRO, 77_001), Falso::novo(5, 40001)];
    l[0].lista = 0;
    l[3].lista = 1;
    l[3].entidade = l[2].entidade + 1; // dois jogadores seguidos, sem ninguém pelo meio
    l
}

/// Cópia do FM HUB com os jogadores dados, uma semana antes do save.
pub fn copia(jogadores: &[Falso]) -> String {
    let r: Vec<_> = jogadores
        .iter()
        .map(|p| {
            let n = fm_save_parser::bytes::FmDate { day_of_year: p.nasc.0, year: p.nasc.1, flags: 0 }.ymd().unwrap();
            serde_json::json!({"id": p.id(), "data": "2030-02-05", "campos": {"IDU": p.id(), "Jogador": format!("Alcunha minha {}", p.entidade), "Pas": "10", "Data Nasc.": format!("{}/{}/{} (24 anos)", n.2, n.1, n.0), "Clube": "Nosso Clube"}})
        })
        .collect();
    serde_json::json!({"app": "fmclubhub", "versao": 1, "registos": r, "fotos": []}).to_string()
}

/// Escreve numa pasta só deste teste.
pub fn ficheiro(nome: &str, b: &[u8]) -> PathBuf {
    let d = std::env::temp_dir().join(format!("fmhub-sync-{}-{nome}", std::process::id()));
    std::fs::create_dir_all(&d).unwrap();
    let p = d.join("Carreira.fm");
    std::fs::write(&p, b).unwrap();
    p
}
