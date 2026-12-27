//! Estimativa das três estrelas que o jogo mostra: capacidade, potencial e reputação.
//!
//! No jogo são a opinião da equipa técnica, comparada com o plantel, e não estão no save. Aqui saem de uma regra
//! ajustada aos prints de um plantel inteiro (ver NOTAS.md) e vão para a app como estimativa: nunca tapam as que o
//! utilizador lá pôs. Os números escondidos de onde saem não vão.

/// Quantos dos melhores do plantel fazem a medida com que os outros se comparam.
const MELHORES: usize = 23;
/// A média desses no plantel em que a regra foi ajustada: os limites estão nesta escala.
const MEDIDA: f32 = 165.3;
/// A partir de que valor, nessa escala, se ganha mais meia estrela. Abaixo do primeiro é uma e meia.
const LIMITES: [f32; 7] = [122.0, 135.5, 151.5, 162.5, 165.0, 171.5, 178.0];
const MINIMO: f32 = 1.5;
/// Até esta idade o jogo mostra o potencial como um intervalo, e aqui sai o valor mais baixo, que nunca passou de 4.
const JOVEM: u32 = 23;
const MAIS_ALTO_DE_UM_JOVEM: f32 = 4.0;
/// Quem já não é jovem dificilmente chega ao topo: conta esta parte do que lhe falta crescer.
const PARTE_DO_QUE_FALTA: f32 = 0.6;
/// Jogadores a menos não chegam para saber a força do plantel.
const PLANTEL_MINIMO: usize = 11;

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

fn nivel(valor: f32, forca: f32) -> f32 {
    let v = valor * MEDIDA / forca;
    MINIMO + 0.5 * LIMITES.iter().filter(|l| v >= **l).count() as f32
}

/// `None` se o potencial não for um número fechado: na base de dados do jogo, um negativo é um intervalo.
pub fn estimar(capacidade: u16, potencial: i16, reputacao: u16, idade: u32, forca: f32) -> Option<Estrelas> {
    let (c, p) = (capacidade as f32, u16::try_from(potencial).ok()? as f32);
    let actual = nivel(c, forca);
    let futuro = if idade <= JOVEM { nivel(p, forca).min(MAIS_ALTO_DE_UM_JOVEM) } else { nivel(c + (p - c) * PARTE_DO_QUE_FALTA, forca) };
    // a reputação não depende do plantel: meia estrela por cada mil
    Some(Estrelas { capacidade: actual, potencial: futuro.max(actual), reputacao: ((reputacao / 1000) as f32 / 2.0).clamp(0.5, 5.0) })
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn a_mesma_capacidade_vale_mais_num_plantel_mais_fraco() {
        let c = |f| estimar(140, 140, 5000, 28, f).unwrap().capacidade;
        assert!(c(120.0) > c(MEDIDA) && c(MEDIDA) > c(180.0));
        assert_eq!((c(80.0), c(400.0)), (5.0, MINIMO));
    }

    #[test]
    fn o_potencial_nunca_fica_abaixo_da_capacidade_e_o_dos_jovens_e_o_valor_mais_baixo() {
        let e = |c, p, i| estimar(c, p, 5000, i, MEDIDA).map(|e| (e.capacidade, e.potencial));
        assert_eq!(e(120, 190, 19), Some((1.5, 4.0)));
        assert_eq!(e(188, 188, 21), Some((5.0, 5.0)));
        assert_eq!(e(150, 170, 28), Some((2.5, 3.0)));
        assert_eq!(e(150, 150, 28), Some((2.5, 2.5)));
        assert_eq!(e(120, -9, 17), None);
    }

    #[test]
    fn a_reputacao_e_meia_estrela_por_mil() {
        let r = |n| estimar(100, 100, n, 20, MEDIDA).unwrap().reputacao;
        assert_eq!([r(0), r(3999), r(4000), r(8999), r(10000)], [0.5, 1.5, 2.0, 4.0, 5.0]);
    }

    #[test]
    fn a_forca_conta_so_os_melhores_e_precisa_de_gente() {
        assert_eq!(forca([100; 10].into_iter()), None);
        assert_eq!(forca([[150; 23].to_vec(), vec![20; 40]].concat().into_iter()), Some(150.0));
    }
}
