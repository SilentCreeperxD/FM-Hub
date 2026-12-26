//! Cria um save inventado e a cópia correspondente: cargo run --example save_inventado -- <pasta>
#[path = "../tests/comum/mod.rs"]
mod comum;

fn main() {
    let pasta = std::path::PathBuf::from(std::env::args().nth(1).expect("falta a pasta"));
    let p = comum::plantel();
    std::fs::write(pasta.join("Carreira.fm"), comum::save(&p, "24.3.0+0", true)).unwrap();
    std::fs::write(pasta.join("fmhub-inventada.json"), comum::copia(&[p[0].clone(), p[1].clone(), p[3].clone()])).unwrap();
}
