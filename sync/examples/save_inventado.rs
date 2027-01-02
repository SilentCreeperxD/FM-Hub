//! Cria um save inventado e a cópia correspondente: cargo run --example save_inventado -- <pasta>
#[path = "../tests/comum/mod.rs"]
mod comum;

fn main() {
    let pasta = std::path::PathBuf::from(std::env::args().nth(1).expect("falta a pasta"));
    let p = comum::plantel();
    std::fs::write(pasta.join("Carreira.fm"), comum::save(&p, "24.3.0+0", true)).unwrap();
    // a mesma base com outro treinador e outro clube: outra carreira
    let mut b = comum::base(&p);
    for (de, para) in [(&1_999_000_001u32.to_le_bytes()[..], &1_999_000_777u32.to_le_bytes()[..]), (b"Nosso Clube", b"Terra Clube")] {
        let onde: Vec<usize> = b.windows(de.len()).enumerate().filter(|x| x.1 == de).map(|x| x.0).collect();
        onde.into_iter().for_each(|o| b[o..o + de.len()].copy_from_slice(para));
    }
    std::fs::write(pasta.join("Outra.fm"), comum::embrulhar(&b)).unwrap();
    // a mesma carreira um mês antes: 12/01/2030 em vez de 12/02/2030
    let mut a = comum::base(&p);
    let (hoje, antes) = ([43u16.to_le_bytes(), 2030u16.to_le_bytes()].concat(), [12u16.to_le_bytes(), 2030u16.to_le_bytes()].concat());
    let onde: Vec<usize> = a.windows(4).enumerate().filter(|x| x.1 == hoje).map(|x| x.0).collect();
    assert!(!onde.is_empty(), "a data do jogo mudou de forma");
    onde.into_iter().for_each(|o| a[o..o + 4].copy_from_slice(&antes));
    std::fs::write(pasta.join("Antiga.fm"), comum::embrulhar(&a)).unwrap();
    std::fs::write(pasta.join("fmhub-inventada.json"), comum::copia(&[p[0].clone(), p[1].clone(), p[3].clone()])).unwrap();
}
