//! O historial de antes da carreira, lido na base de dados do FM27 instalado neste PC. Só se lê, nunca se altera nem se envia.
//!
//! O save do FM27 só traz essas épocas mais tarde ([`crate::anteriores`]): até lá o jogo vai buscá-las a
//! `shared/data/database/db/<versão>/<versão>_fm`, e o Sync faz o mesmo. São três ficheiros comprimidos em zstd:
//!
//! ```text
//! pl_hist_index.dat  03 01 "tad." · 6 bytes · zstd de: u32 n · n × (u32 IDU · u32 lista)
//! pl_hist_id.dat     03 01 "tadc" · u16 1   · zstd de: por lista, u32 início · u32 início da última linha
//! pl_hist_dt.dat     03 01 "tadc" · u16 3   · zstd em blocos, com a tabela deles no fim: linhas de 44 bytes, com o começo
//!                    igual às do save
//! ```
//!
//! O último tem 250 MB depois de aberto: abrem-se só os blocos dos jogadores que interessam.

use crate::anteriores::{linha, Anterior};
use fm_save_parser::bytes::u32_at;
use std::collections::{HashMap, HashSet};
use std::fs::File;
use std::io::{Read, Seek, SeekFrom};
use std::path::{Path, PathBuf};

const LINHA: usize = 44;
/// O jogo não tem carreiras com tantas linhas: mais do que isto é sinal de outro formato.
const MAIS_LINHAS: usize = 200;
const ZSTD: [u8; 4] = [0x28, 0xb5, 0x2f, 0xfd];
/// Fim da tabela de blocos do formato «seekable» do zstd.
const TABELA: u32 = 0x8f92_eab1;
/// Um índice maior do que isto não é o que se conhece. O verdadeiro tem 5 MB.
const MAIOR_INDICE: u64 = 64 << 20;
/// Os ficheiros dos nomes e das provas têm cerca de 300 MB depois de abertos.
const MAIOR_BASE: u64 = 1 << 30;

/// As épocas de antes da carreira de cada um destes jogadores, por IDU. Vazio se o jogo não estiver neste PC ou tiver outro formato.
pub fn anteriores(edicao: u16, quem: &HashSet<u32>) -> HashMap<u32, Vec<Anterior>> {
    instalacoes(edicao).iter().filter_map(|p| mais_recente(&p.join("shared/data/database/db"), edicao, "pl_hist_dt.dat")).find_map(|p| ler(&p, quem)).unwrap_or_default()
}

/// Onde o jogo pode estar: Steam, Epic e Xbox. `FMHUB_JOGO` serve para o indicar à mão.
fn instalacoes(edicao: u16) -> Vec<PathBuf> {
    let nome = format!("Football Manager {edicao}");
    let mut l: Vec<PathBuf> = std::env::var_os("FMHUB_JOGO").map(PathBuf::from).into_iter().collect();
    l.extend(crate::caras::bibliotecas_steam().iter().map(|b| b.join("steamapps").join("common").join(&nome)));
    let epic = format!("FootballManager{edicao}");
    if let Some(p) = std::env::var_os("ProgramFiles") {
        l.push(PathBuf::from(p).join("Epic Games").join(&epic));
    }
    if cfg!(windows) {
        for d in 'C'..='H' {
            let d = PathBuf::from(format!("{d}:\\"));
            l.extend(["SteamLibrary", "Steam"].iter().map(|s| d.join(s).join("steamapps").join("common").join(&nome)));
            l.push(d.join("Epic Games").join(&epic));
            l.extend([d.join("XboxGames").join(&nome).join("Content"), d.join("XboxGames").join(&nome)]);
        }
    }
    l.retain(|p| p.is_dir());
    l
}

/// Cada atualização dos plantéis é uma pasta nova ("2700", "2710"), e o jogo usa a última. As das edições anteriores também lá estão.
fn mais_recente(db: &Path, edicao: u16, com: &str) -> Option<PathBuf> {
    let n = std::fs::read_dir(db).ok()?.flatten().filter_map(|e| e.file_name().to_str()?.parse::<u16>().ok()).filter(|n| n / 100 == edicao);
    n.map(|n| (n, db.join(n.to_string()).join(format!("{n}_fm")))).filter(|(_, p)| p.join(com).is_file()).max().map(|x| x.1)
}

fn ler(pasta: &Path, quem: &HashSet<u32>) -> Option<HashMap<u32, Vec<Anterior>>> {
    let indice = aberto(&pasta.join("pl_hist_index.dat"), b"\x03\x01tad.")?;
    let listas = aberto(&pasta.join("pl_hist_id.dat"), b"\x03\x01tadc\x01\x00")?;
    let n = u32_at(&indice, 0)? as usize;
    if n == 0 || indice.len() != 4 + 8 * n || listas.len() % 8 != 0 {
        return None;
    }
    let mut blocos = Blocos::abrir(&pasta.join("pl_hist_dt.dat"))?;
    // por ordem de posição, para não abrir o mesmo bloco duas vezes
    let mut onde = vec![];
    for par in indice[4..].chunks_exact(8) {
        let idu = u32_at(par, 0)?;
        if quem.contains(&idu) {
            let l = 8 * u32_at(par, 4)? as usize;
            let (de, ultima) = (u32_at(&listas, l)? as usize, u32_at(&listas, l + 4)? as usize);
            if de % LINHA != 0 || ultima % LINHA != 0 || ultima < de || (ultima - de) / LINHA >= MAIS_LINHAS {
                return None;
            }
            onde.push((de, ultima + LINHA, idu));
        }
    }
    onde.sort_unstable();
    onde.into_iter().map(|(de, ate, idu)| Some((idu, blocos.ler(de, ate)?.chunks_exact(LINHA).map(linha).collect::<Option<_>>()?))).collect()
}

/// O nome de cada uma destas provas, pelo número que têm no save. `todas` são os números de todas as provas do save:
/// servem para achar a tabela delas. Vazio se o jogo não estiver neste PC ou tiver outro formato.
///
/// `server_db.dat` tem a tabela das provas (`ff · u32 número · u32 UID · u32 UID · 00 00 00`) e `lang_db.dat` o nome
/// de cada UID (`u32 UID · 3 × (u32 n · texto · 1 byte)`), língua a língua: fica o português de Portugal, e o inglês
/// no que ele não tiver.
pub fn nomes_das_provas(edicao: u16, todas: &HashSet<u32>, quero: &HashSet<u32>) -> HashMap<u32, String> {
    let pasta = instalacoes(edicao).iter().find_map(|p| mais_recente(&p.join("shared/data/database/db"), edicao, "server_db.dat"));
    pasta.and_then(|p| provas_da_base(&p, todas, quero)).unwrap_or_default()
}

fn provas_da_base(pasta: &Path, todas: &HashSet<u32>, quero: &HashSet<u32>) -> Option<HashMap<u32, String>> {
    let mut onde: HashMap<u32, Vec<(usize, u32)>> = HashMap::new();
    percorrer(&pasta.join("server_db.dat"), 16, |b, i, pos| {
        if b[i] != 0xff || b[i + 13..i + 16] != [0, 0, 0] || b[i + 5..i + 9] != b[i + 9..i + 13] {
            return;
        }
        let (Some(n), Some(uid)) = (u32_at(b, i + 1), u32_at(b, i + 5)) else { return };
        if uid != 0 && uid != u32::MAX && todas.contains(&n) {
            onde.entry(n).or_default().push((pos, uid));
        }
    })?;
    // há coincidências soltas, e a tabela pode vir repetida: vale o troço seguido com mais números diferentes
    let tabela = maior_troco(&onde)?;
    let uids: HashMap<u32, u32> = quero.iter().filter_map(|n| Some((*n, onde.get(n)?.iter().find(|x| tabela.contains(&x.0))?.1))).collect();
    let pedidos: HashSet<u32> = uids.values().copied().collect();
    let (mut ingles, mut portugues) = (HashMap::new(), HashMap::new());
    // os países vêm antes das provas em cada língua: «Polónia» só se escreve assim no português de Portugal
    let mut pt = None;
    percorrer(&pasta.join("lang_db.dat"), LONGE, |b, i, pos| {
        if pt.is_none() && b[i..].starts_with(POLONIA) {
            pt = Some(pos);
        }
        let mapa = match pt {
            Some(p) if pos - p < SECCAO => &mut portugues,
            _ if pos < SECCAO => &mut ingles,
            _ => return,
        };
        let Some(uid) = u32_at(b, i).filter(|u| pedidos.contains(u) && !mapa.contains_key(u)) else { return };
        if let Some(nome) = nome_da_prova(&b[i + 4..]) {
            mapa.insert(uid, nome);
        }
    })?;
    eprintln!("DBG uids {uids:?} pt {pt:?} {} {}", portugues.len(), ingles.len());
    Some(uids.into_iter().filter_map(|(n, u)| Some((n, portugues.get(&u).or_else(|| ingles.get(&u))?.clone()))).collect())
}

/// De onde a onde vai o grupo de registos, sem grandes intervalos, que tem mais números diferentes.
fn maior_troco(onde: &HashMap<u32, Vec<(usize, u32)>>) -> Option<std::ops::RangeInclusive<usize>> {
    const INTERVALO: usize = 64 << 10;
    let mut l: Vec<(usize, u32)> = onde.iter().flat_map(|(n, v)| v.iter().map(move |x| (x.0, *n))).collect();
    l.sort_unstable();
    let trocos = l.chunk_by(|a, b| b.0 - a.0 <= INTERVALO);
    let melhor = trocos.max_by_key(|t| (t.iter().map(|x| x.1).collect::<HashSet<_>>().len(), std::cmp::Reverse(t[0].0)))?;
    Some(melhor.first()?.0..=melhor.last()?.0)
}

const POLONIA: &[u8] = b"\x08\x00\x00\x00Pol\xc3\xb3nia";
/// O que ocupam, numa língua, os nomes até ao fim das provas. No jogo verdadeiro são menos de 2 MB.
const SECCAO: usize = 8 << 20;
/// O que um registo de nomes pode ocupar.
const LONGE: usize = 400;

/// Três textos seguidos (o nome, o curto e a sigla), ou não é um registo de nomes.
fn nome_da_prova(b: &[u8]) -> Option<String> {
    let mut o = 0;
    let mut primeiro = None;
    for _ in 0..3 {
        let n = u32_at(b, o)? as usize;
        let t = std::str::from_utf8(b.get(o + 4..o + 4 + n).filter(|_| (1..=120).contains(&n))?).ok()?;
        if t.chars().any(char::is_control) {
            return None;
        }
        primeiro.get_or_insert(t);
        o += 4 + n + 1;
    }
    primeiro.map(str::to_string)
}

/// Passa por um ficheiro grande aos bocados, sem o ter todo em memória: `em` vê cada posição, com pelo menos
/// `folga` bytes pela frente (menos só no fim).
fn percorrer(f: &Path, folga: usize, mut em: impl FnMut(&[u8], usize, usize)) -> Option<()> {
    if std::fs::metadata(f).ok()?.len() > MAIOR_BASE {
        return None;
    }
    let dados = std::fs::read(f).ok()?;
    // são vários blocos comprimidos, às vezes com um cabeçalho de poucos bytes entre eles
    let proximo = |b: &[u8]| b.windows(4).position(|w| w == ZSTD);
    let mut resto = &dados[proximo(dados.get(..64)?)?..];
    let (mut b, mut antes) = (vec![], 0);
    loop {
        let mut d = zstd::stream::read::Decoder::with_buffer(resto).ok()?.single_frame();
        loop {
            let lidos = (&mut d).take(4 << 20).read_to_end(&mut b).ok()?;
            if antes + b.len() > MAIOR_BASE as usize {
                return None;
            }
            for i in 0..b.len().saturating_sub(folga) {
                em(&b, i, antes + i);
            }
            let vistos = b.len().saturating_sub(folga);
            antes += vistos;
            b.drain(..vistos);
            if lidos == 0 {
                break;
            }
        }
        resto = d.finish();
        match proximo(resto) {
            Some(p) => resto = &resto[p..],
            None => break,
        }
    }
    for i in 0..b.len().saturating_sub(15) {
        em(&b, i, antes + i);
    }
    Some(())
}

/// Um ficheiro pequeno, aberto todo.
fn aberto(f: &Path, cabeca: &[u8]) -> Option<Vec<u8>> {
    let b = std::fs::read(f).ok()?;
    let inicio = b.get(..24)?.windows(4).position(|w| w == ZSTD)?;
    if !b.starts_with(cabeca) {
        return None;
    }
    let mut v = vec![];
    zstd::stream::read::Decoder::new(&b[inicio..]).ok()?.take(MAIOR_INDICE).read_to_end(&mut v).ok()?;
    Some(v)
}

/// Um ficheiro em blocos independentes.
struct Blocos {
    ficheiro: File,
    /// De cada bloco: onde começa no ficheiro, e onde começa depois de aberto. Há mais um no fim, a fechar.
    onde: Vec<(u64, usize)>,
    ultimo: Option<(usize, Vec<u8>)>,
}

impl Blocos {
    fn abrir(f: &Path) -> Option<Blocos> {
        let mut ficheiro = File::open(f).ok()?;
        let mut cabeca = [0; 8];
        ficheiro.read_exact(&mut cabeca).ok()?;
        let mut pe = [0; 9];
        let fim = ficheiro.seek(SeekFrom::End(-9)).ok()?;
        ficheiro.read_exact(&mut pe).ok()?;
        if cabeca != *b"\x03\x01tadc\x03\x00" || u32_at(&pe, 5)? != TABELA {
            return None;
        }
        // cada entrada: comprimido, aberto e, se o sinal estiver ligado, uma soma de controlo
        let (n, entrada) = (u32_at(&pe, 0)? as u64, if pe[4] & 0x80 != 0 { 12 } else { 8 });
        let inicio = fim.checked_sub(n * entrada)?;
        ficheiro.seek(SeekFrom::Start(inicio)).ok()?;
        let mut t = vec![0; (fim - inicio) as usize];
        ficheiro.read_exact(&mut t).ok()?;
        let (mut a, mut b) = (8u64, 0usize);
        let mut onde = vec![(a, b)];
        for e in t.chunks_exact(entrada as usize) {
            (a, b) = (a + u64::from(u32_at(e, 0)?), b.checked_add(u32_at(e, 4)? as usize)?);
            onde.push((a, b));
        }
        // antes da tabela há oito bytes que a anunciam
        (a + 8 == inicio).then_some(Blocos { ficheiro, onde, ultimo: None })
    }

    fn ler(&mut self, mut de: usize, ate: usize) -> Option<Vec<u8>> {
        let mut v = Vec::with_capacity(ate - de);
        while de < ate {
            let i = self.onde.partition_point(|o| o.1 <= de).checked_sub(1)?;
            let ((a, inicio), (b, fim)) = (self.onde[i], *self.onde.get(i + 1)?);
            if self.ultimo.as_ref().is_none_or(|u| u.0 != i) {
                self.ficheiro.seek(SeekFrom::Start(a)).ok()?;
                let mut z = vec![0; (b - a) as usize];
                self.ficheiro.read_exact(&mut z).ok()?;
                self.ultimo = Some((i, zstd::bulk::decompress(&z, fim - inicio).ok()?));
            }
            let t = ate.min(fim);
            v.extend_from_slice(self.ultimo.as_ref()?.1.get(de - inicio..t - inicio)?);
            de = t;
        }
        Some(v)
    }
}

#[cfg(test)]
mod testes {
    use super::*;

    fn u32s(l: &[u32]) -> Vec<u8> {
        l.iter().flat_map(|v| v.to_le_bytes()).collect()
    }

    /// Duas pessoas: a 500 com uma época e a 900 com três. Os blocos têm 50 bytes, para as linhas ficarem partidas.
    fn base(pasta: &Path) {
        std::fs::create_dir_all(pasta).unwrap();
        let z = |b: &[u8]| zstd::bulk::compress(b, 3).unwrap();
        std::fs::write(pasta.join("pl_hist_index.dat"), [b"\x03\x01tad.\xa0\x0f\xae\x0e\x0c\x00".to_vec(), z(&u32s(&[2, 500, 0, 900, 1]))].concat()).unwrap();
        std::fs::write(pasta.join("pl_hist_id.dat"), [b"\x03\x01tadc\x01\x00".to_vec(), z(&u32s(&[0, 0, 44, 132]))].concat()).unwrap();
        let mut linhas = vec![];
        for (ano, jogos, golos, clube) in [(2020u16, 30u8, 4u8, 70u32), (2021, 1, 0, 71), (2022, 2, 1, 72), (2023, 255, 255, 73)] {
            let mut r = vec![0; LINHA];
            r[..2].copy_from_slice(&ano.to_le_bytes());
            r[4..7].copy_from_slice(&[0x40, jogos, golos]);
            r[7..11].copy_from_slice(&(-1i32).to_le_bytes());
            r[11..15].copy_from_slice(&clube.to_le_bytes());
            linhas.extend(r);
        }
        let (mut d, mut t, mut n) = (b"\x03\x01tadc\x03\x00".to_vec(), vec![], 0u32);
        for c in linhas.chunks(50) {
            let b = z(c);
            t.extend(u32s(&[b.len() as u32, c.len() as u32, 0]));
            d.extend(b);
            n += 1;
        }
        d.extend(u32s(&[0x184d_2a5e, t.len() as u32 + 9]));
        d.extend(t);
        d.extend([&n.to_le_bytes()[..], &[0x80], &TABELA.to_le_bytes()].concat());
        std::fs::write(pasta.join("pl_hist_dt.dat"), d).unwrap();
    }

    #[test]
    fn nomes_das_provas_em_portugues_e_em_ingles_no_que_falta() {
        let p = std::env::temp_dir().join(format!("fmhub-provas-{}", std::process::id()));
        std::fs::create_dir_all(&p).unwrap();
        // dois blocos, com o cabeçalho que o jogo mete entre eles
        let ficheiro = |f: &str, blocos: &[Vec<u8>]| {
            let mut d = b"\x03\x01tad.\xa0\x0f\xae\x0e\x0c\x00".to_vec();
            for b in blocos {
                d.extend(b"\x02\x01fmf.\x08\x00\x00");
                d.extend(zstd::bulk::compress(b, 3).unwrap());
            }
            std::fs::write(p.join(f), d).unwrap();
        };
        let prova = |n: u32, uid: u32| [&[0xff][..], &u32s(&[n, uid, uid]), &[0, 0, 0, 1]].concat();
        // uma coincidência solta, longe da tabela, não engana
        let solta = [prova(5, 999), vec![0; 100_000]].concat();
        ficheiro("server_db.dat", &[solta, [prova(5, 70), prova(6, 71), prova(8, 72), vec![0; 40]].concat()]);
        let nomes = |uid: u32, nome: &str| {
            let mut v = u32s(&[uid]);
            for _ in 0..3 {
                v.extend(u32s(&[nome.len() as u32]));
                v.extend(nome.as_bytes());
                v.push(1);
            }
            v
        };
        ficheiro("lang_db.dat", &[[nomes(70, "Spanish Cup"), nomes(71, "Dutch Cup")].concat(), [POLONIA.to_vec(), nomes(70, "Taça do Rei"), vec![0; 500]].concat()]);
        let quero = HashSet::from([5, 6]);
        let l = provas_da_base(&p, &HashSet::from([5, 6, 8]), &quero).unwrap();
        assert_eq!(l, HashMap::from([(5, "Taça do Rei".to_string()), (6, "Dutch Cup".to_string())]));
        std::fs::remove_dir_all(&p).ok();
    }

    #[test]
    fn le_so_quem_se_pede_na_base_mais_recente() {
        let p = std::env::temp_dir().join(format!("fmhub-base-{}", std::process::id()));
        for v in ["2620", "2700", "2710"] {
            std::fs::create_dir_all(p.join(v)).unwrap();
        }
        base(&p.join("2620/2620_fm"));
        base(&p.join("2700/2700_fm"));
        let pasta = mais_recente(&p, 27, "pl_hist_dt.dat").unwrap();
        assert!(pasta.ends_with("2700_fm"), "a 2710 não tem os ficheiros");
        assert_eq!(mais_recente(&p, 24, "pl_hist_dt.dat"), None);
        let m = ler(&pasta, &HashSet::from([900, 12345])).unwrap();
        assert_eq!(m.len(), 1);
        let l: Vec<_> = m[&900].iter().map(|a| (a.ano, a.clube, a.numeros)).collect();
        assert_eq!(l, [(2021, 71, Some((1, 0))), (2022, 72, Some((2, 1))), (2023, 73, None)]);
        // um ficheiro cortado, ou de outra versão, não dá nada
        let f = pasta.join("pl_hist_dt.dat");
        let bom = std::fs::read(&f).unwrap();
        std::fs::write(&f, &bom[..bom.len() - 3]).unwrap();
        assert!(ler(&pasta, &HashSet::from([900])).is_none());
        std::fs::write(&f, [b"\x03\x01tadc\x04\x00", &bom[8..]].concat()).unwrap();
        assert!(ler(&pasta, &HashSet::from([900])).is_none());
        std::fs::remove_dir_all(p).unwrap();
    }
}
