//! Estimativa das três estrelas que o jogo mostra: capacidade, potencial e reputação.
//!
//! No jogo são a opinião da equipa técnica, comparada com o plantel, e não estão no save. Aqui saem de uma regra
//! ajustada aos prints de dois plantéis inteiros, um forte e um fraco (ver NOTAS.md), e vão para a app como estimativa:
//! nunca tapam as que o utilizador lá pôs. Os números escondidos de onde saem não vão.

/// Quantos dos melhores do plantel fazem a medida da força dele.
const MELHORES: usize = 23;
/// Jogadores a menos não chegam para a saber.
const PLANTEL_MINIMO: usize = 11;

/// Quanto é preciso para cada meia estrela, de uma a cinco, num plantel com esta força. Abaixo da primeira é meia.
type Limites = [f32; 9];
const FORTE: (f32, Limites) = (165.3, [80.0, 95.0, 121.5, 135.5, 151.5, 162.5, 164.5, 171.5, 178.0]);
const FRACO: (f32, Limites) = (81.1, [39.0, 53.0, 64.5, 78.5, 88.0, 93.5, 100.5, 107.0, 113.5]);
/// Entre os dois vai-se em linha recta; para lá deles, só até aqui.
const FORA: f32 = 0.5;
/// O potencial compara-se menos com o plantel do que a capacidade.
const PESO_DO_PLANTEL_NO_POTENCIAL: f32 = 0.4;

/// Até esta idade, sem a contar, espera-se o potencial todo. O jogo mostra um intervalo e aqui sai o valor mais baixo, que nunca passou de 4.
const JOVEM: u32 = 22;
const MAIS_ALTO_DE_UM_JOVEM: f32 = 4.0;
/// Com esta idade já não se espera que cresça mais.
const FEITO: u32 = 29;

#[derive(Debug, Clone, Copy, PartialEq, serde::Serialize)]
pub struct Estrelas {
    pub capacidade: f32,
    pub potencial: f32,
    pub reputacao: f32,
}

/// A força do plantel, pela média dos melhores. `None` se houver poucos jogadores.
pub fn forca(plantel: impl Iterator<Item = u16>) -> Option<f32> {
    let mut l: Vec<u16> = plantel.collect();
    l.sort_unstable_by(|a, b| b.cmp(a));
    l.truncate(MELHORES);
    (l.len() >= PLANTEL_MINIMO).then(|| l.iter().map(|x| *x as f32).sum::<f32>() / l.len() as f32)
}

/// `peso` é quanto conta a diferença para o plantel forte.
fn nivel(valor: f32, forca: f32, peso: f32) -> f32 {
    let x = ((FORTE.0 - forca) / (FORTE.0 - FRACO.0)).clamp(-FORA, 1.0 + FORA) * peso;
    let ganhas = FORTE.1.iter().zip(&FRACO.1).filter(|(f, p)| valor >= **f + (**p - **f) * x).count();
    0.5 + 0.5 * ganhas as f32
}

/// `None` se o potencial não for um número fechado: na base de dados do jogo, um negativo é um intervalo.
pub fn estimar(capacidade: u16, potencial: i16, reputacao: u16, idade: u32, forca: f32) -> Option<Estrelas> {
    let (c, p) = (capacidade as f32, u16::try_from(potencial).ok()? as f32);
    let actual = nivel(c, forca, 1.0);
    let por_crescer = FEITO.saturating_sub(idade).min(FEITO - JOVEM) as f32 / (FEITO - JOVEM) as f32;
    let futuro = nivel(c + (p - c) * por_crescer, forca, PESO_DO_PLANTEL_NO_POTENCIAL);
    let futuro = if idade < JOVEM { futuro.min(MAIS_ALTO_DE_UM_JOVEM) } else { futuro };
    // a reputação não depende do plantel: meia estrela por cada mil
    Some(Estrelas { capacidade: actual, potencial: futuro.max(actual), reputacao: ((reputacao / 1000) as f32 / 2.0).clamp(0.5, 5.0) })
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn a_mesma_capacidade_vale_mais_num_plantel_mais_fraco() {
        let c = |n, f| estimar(n, n as i16, 5000, 28, f).unwrap().capacidade;
        assert_eq!([c(100, FRACO.0), c(100, 120.0), c(100, FORTE.0)], [3.5, 2.0, 1.5]);
        assert_eq!([c(1, 60.0), c(200, 60.0), c(1, 190.0), c(200, 190.0)], [0.5, 5.0, 0.5, 5.0]);
    }

    #[test]
    fn os_limites_sobem_sempre_seja_qual_for_o_plantel() {
        for f in 0..=200 {
            let l: Vec<f32> = (1..=200).map(|v| nivel(v as f32, f as f32, 1.0)).collect();
            assert!(l.windows(2).all(|x| x[0] <= x[1]), "{f}");
        }
    }

    #[test]
    fn o_potencial_conta_menos_com_a_idade_e_nunca_fica_abaixo_da_capacidade() {
        let e = |c, p, i| estimar(c, p, 5000, i, FORTE.0).map(|e| (e.capacidade, e.potencial));
        assert_eq!(e(120, 190, 19), Some((1.5, 4.0)));
        assert_eq!(e(188, 188, 21), Some((5.0, 5.0)));
        let l: Vec<f32> = [22, 25, 27, 29, 35].iter().map(|i| e(125, 180, *i).unwrap().1).collect();
        assert!(l.windows(2).all(|x| x[0] >= x[1]) && l[0] == 5.0 && l[3] == 2.0 && l[4] == 2.0, "{l:?}");
        assert_eq!(e(120, -9, 17), None);
    }

    #[test]
    fn a_reputacao_e_meia_estrela_por_mil() {
        let r = |n| estimar(100, 100, n, 20, 120.0).unwrap().reputacao;
        assert_eq!([r(0), r(3999), r(4000), r(8999), r(10000)], [0.5, 1.5, 2.0, 4.0, 5.0]);
    }

    #[test]
    fn a_forca_conta_so_os_melhores_e_precisa_de_gente() {
        assert_eq!(forca([100; 10].into_iter()), None);
        assert_eq!(forca([[150; 23].to_vec(), vec![20; 40]].concat().into_iter()), Some(150.0));
    }
}
