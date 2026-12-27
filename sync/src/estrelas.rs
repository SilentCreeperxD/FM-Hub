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
const FORTE: (f32, Limites) = (165.3, [80.0, 95.0, 121.5, 135.5, 151.5, 162.5, 164.5, 171.5, 190.0]);
const FRACO: (f32, Limites) = (81.1, [39.0, 53.0, 64.5, 78.5, 88.0, 93.5, 100.5, 107.0, 120.0]);
/// Entre os dois vai-se em linha recta; para lá deles, só até aqui.
const FORA: f32 = 0.5;
/// A escala do jogo acaba aqui: quem lá chega tem as cinco em qualquer plantel.
const TECTO: f32 = 200.0;
/// O potencial compara-se menos com o plantel do que a capacidade.
const PESO_DO_PLANTEL_NO_POTENCIAL: f32 = 0.4;

/// Antes desta idade, e com margem para crescer, o jogo não se compromete: mostra um intervalo de uma estrela,
/// com as certas a dourado e a outra a branco.
const JOVEM: f32 = 22.0;
const MARGEM: f32 = 5.0;
const INTERVALO: f32 = 1.0;
/// O ponto mais baixo do intervalo nunca passou daqui.
const MAIS_ALTO_DE_UM_JOVEM: f32 = 4.0;
/// Com esta idade já não se espera que cresça mais.
const FEITO: f32 = 29.0;

#[derive(Debug, Clone, Copy, PartialEq, serde::Serialize)]
pub struct Estrelas {
    pub capacidade: f32,
    pub potencial: f32,
    /// Até onde pode ir, quando o jogo mostra um intervalo. Senão é igual ao potencial.
    pub potencial_max: f32,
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
    let ganhas = FORTE.1.iter().zip(&FRACO.1).filter(|(f, p)| valor >= (**f + (**p - **f) * x).min(TECTO)).count();
    0.5 + 0.5 * ganhas as f32
}

/// O ponto mais baixo do intervalo de um jovem. Uma recta: sobe com o que ele pode vir a ser e com o que já é, sobe por
/// cada ano que falte para os 20 e desce com a força do plantel.
fn minimo_de_um_jovem(c: f32, p: f32, idade: f32, forca: f32) -> f32 {
    let largura = FORTE.0 - FRACO.0;
    let forca = forca.clamp(FRACO.0 - FORA * largura, FORTE.0 + FORA * largura);
    let e = 0.36063 + 0.02377 * p + 0.01869 * c + 0.38808 * (20.0 - idade).max(0.0) - 0.02066 * forca;
    ((e * 2.0).round() / 2.0).clamp(0.5, MAIS_ALTO_DE_UM_JOVEM)
}

/// `None` se o potencial não for um número fechado: na base de dados do jogo, um negativo é um intervalo.
pub fn estimar(capacidade: u16, potencial: i16, reputacao: u16, idade: f32, forca: f32) -> Option<Estrelas> {
    let (c, p) = (capacidade as f32, u16::try_from(potencial).ok()? as f32);
    let actual = nivel(c, forca, 1.0);
    let (potencial, intervalo) = if idade < JOVEM && p - c >= MARGEM {
        (minimo_de_um_jovem(c, p, idade, forca), INTERVALO)
    } else {
        let por_crescer = ((FEITO - idade.floor()) / (FEITO - JOVEM)).clamp(0.0, 1.0);
        (nivel(c + (p - c) * por_crescer, forca, PESO_DO_PLANTEL_NO_POTENCIAL), 0.0)
    };
    let potencial = potencial.max(actual);
    // a reputação não depende do plantel: meia estrela por cada mil
    Some(Estrelas {
        capacidade: actual,
        potencial,
        potencial_max: (potencial + intervalo).min(5.0),
        reputacao: ((reputacao / 1000) as f32 / 2.0).clamp(0.5, 5.0),
    })
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn a_mesma_capacidade_vale_mais_num_plantel_mais_fraco() {
        let c = |n, f| estimar(n, n as i16, 5000, 28.0, f).unwrap().capacidade;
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
        assert_eq!(e(120, 190, 19.5), Some((1.5, 4.0)));
        assert_eq!(e(195, 195, 21.0), Some((5.0, 5.0)));
        let l: Vec<f32> = [22.0, 25.0, 27.0, 29.0, 35.0].iter().map(|i| e(125, 180, *i).unwrap().1).collect();
        assert!(l.windows(2).all(|x| x[0] >= x[1]) && l[0] == 4.5 && l[3] == 2.0 && l[4] == 2.0, "{l:?}");
        assert_eq!(e(120, -9, 17.0), None);
    }

    #[test]
    fn um_jovem_com_margem_tem_um_intervalo_e_os_mais_novos_valem_mais() {
        let e = |c, p, i, f| estimar(c, p, 5000, i, f).map(|e| (e.potencial, e.potencial_max)).unwrap();
        assert_eq!([e(120, 175, 18.0, FORTE.0), e(120, 175, 21.9, FORTE.0)], [(4.0, 5.0), (3.5, 4.5)]);
        assert!(e(110, 160, 17.5, FORTE.0).0 > e(110, 160, 21.0, FORTE.0).0);
        // já feito, ou quase no limite: um valor só
        assert_eq!([e(120, 175, 22.0, FORTE.0), e(152, 156, 21.0, FORTE.0)].map(|x| x.1 - x.0), [0.0, 0.0]);
        // seja qual for o plantel, fica na escala e não abaixo da capacidade
        for f in (0..=200).step_by(20) {
            for (c, p) in [(1, 6), (1, 200), (100, 150), (190, 200)] {
                let x = estimar(c, p, 5000, 16.0, f as f32).unwrap();
                assert!(x.potencial >= x.capacidade.max(0.5) && x.potencial_max >= x.potencial && x.potencial_max <= 5.0, "{f} {c} {p} {x:?}");
            }
        }
    }

    #[test]
    fn a_reputacao_e_meia_estrela_por_mil() {
        let r = |n| estimar(100, 100, n, 20.0, 120.0).unwrap().reputacao;
        assert_eq!([r(0), r(3999), r(4000), r(8999), r(10000)], [0.5, 1.5, 2.0, 4.0, 5.0]);
    }

    #[test]
    fn a_forca_conta_so_os_melhores_e_precisa_de_gente() {
        assert_eq!(forca([100; 10].into_iter()), None);
        assert_eq!(forca([[150; 23].to_vec(), vec![20; 40]].concat().into_iter()), Some(150.0));
    }
}
