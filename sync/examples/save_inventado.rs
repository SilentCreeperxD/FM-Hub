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
    std::fs::write(pasta.join("fmhub-inventada.json"), comum::copia(&[p[0].clone(), p[1].clone(), p[3].clone()])).unwrap();
}
