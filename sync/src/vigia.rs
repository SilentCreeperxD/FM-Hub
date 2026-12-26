//! Dar por um save novo sem o ler a meio: só olha para o nome, o tamanho e a hora dos ficheiros.

use std::path::{Path, PathBuf};
use std::time::{Duration, SystemTime};

/// De quanto em quanto tempo se olha para as pastas.
pub const INTERVALO: Duration = Duration::from_secs(3);
/// O jogo demora a gravar: o ficheiro tem de estar parado este tempo.
pub const PARADO: Duration = Duration::from_secs(12);
/// Espera antes de voltar a tentar um save que não se conseguiu ler, e quantas vezes se tenta.
const NOVA_TENTATIVA: Duration = Duration::from_secs(30);
const TENTATIVAS: u32 = 3;

/// Um ficheiro tal como estava quando se olhou para ele.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Visto {
    pub caminho: PathBuf,
    pub bytes: u64,
    pub gravado: SystemTime,
}

impl Visto {
    pub fn de(caminho: &Path) -> Option<Visto> {
        let m = caminho.metadata().ok()?;
        Some(Visto { caminho: caminho.into(), bytes: m.len(), gravado: m.modified().ok()? })
    }
}

/// Recebe o save mais recente de cada vez que se olha e diz quando é altura de o ler.
#[derive(Default)]
pub struct Vigia {
    /// O último que já se tratou, com ou sem sucesso.
    tratado: Option<Visto>,
    /// O que apareceu entretanto, e a partir de quando se pode ler.
    candidato: Option<(Visto, Duration)>,
    falhas: u32,
}

impl Vigia {
    /// O que já lá está quando o programa abre não é novo.
    pub fn novo(actual: Option<Visto>) -> Vigia {
        Vigia { tratado: actual, ..Vigia::default() }
    }

    /// `agora` conta desde que o programa abriu. Quem recebe um save chama depois `tratado` ou `falhou`.
    pub fn olhar(&mut self, visto: Option<Visto>, agora: Duration) -> Option<Visto> {
        // se o mais recente for apagado, o que fica à frente é mais antigo e não interessa
        let v = visto.filter(|v| self.tratado.as_ref().is_none_or(|t| t != v && v.gravado >= t.gravado))?;
        match &self.candidato {
            Some((c, quando)) if *c == v => (agora >= *quando).then_some(v),
            _ => {
                self.falhas = 0;
                self.candidato = Some((v, agora + PARADO));
                None
            }
        }
    }

    pub fn tratado(&mut self, v: Visto) {
        self.tratado = Some(v);
        self.candidato = None;
    }

    /// Verdadeiro se ainda se vai tentar outra vez.
    pub fn falhou(&mut self, v: Visto, agora: Duration) -> bool {
        self.falhas += 1;
        if self.falhas >= TENTATIVAS {
            self.tratado(v);
            return false;
        }
        self.candidato = Some((v, agora + NOVA_TENTATIVA));
        true
    }
}

#[cfg(test)]
mod testes {
    use super::*;

    fn v(nome: &str, bytes: u64, hora: u64) -> Option<Visto> {
        Some(Visto { caminho: nome.into(), bytes, gravado: SystemTime::UNIX_EPOCH + Duration::from_secs(hora) })
    }
    const S: fn(u64) -> Duration = Duration::from_secs;

    #[test]
    fn espera_que_o_jogo_acabe_de_gravar() {
        let mut x = Vigia::novo(v("a", 10, 1));
        assert_eq!(x.olhar(v("a", 10, 1), S(60)), None, "o que já lá estava não é novo");
        assert_eq!(x.olhar(None, S(61)), None);
        // a crescer: o tempo conta desde a última mudança
        assert_eq!(x.olhar(v("a", 3, 100), S(100)), None);
        assert_eq!(x.olhar(v("a", 9, 105), S(105)), None);
        assert_eq!(x.olhar(v("a", 9, 105), S(113)), None);
        let pronto = x.olhar(v("a", 9, 105), S(117));
        assert_eq!(pronto, v("a", 9, 105));
        x.tratado(pronto.unwrap());
        assert_eq!(x.olhar(v("a", 9, 105), S(500)), None, "não se lê duas vezes o mesmo");
        x.olhar(v("velho", 5, 50), S(501));
        assert_eq!(x.olhar(v("velho", 5, 50), S(560)), None, "apagar o último não faz voltar atrás");
        // outro ficheiro, com o mesmo tamanho
        assert_eq!(x.olhar(v("b", 9, 600), S(600)), None);
        assert_eq!(x.olhar(v("b", 9, 600), S(612)), v("b", 9, 600));
    }

    #[test]
    fn um_save_estragado_nao_se_tenta_para_sempre() {
        let mut x = Vigia::novo(None);
        x.olhar(v("a", 1, 1), S(0));
        let a = x.olhar(v("a", 1, 1), S(12)).unwrap();
        assert!(x.falhou(a.clone(), S(12)));
        assert_eq!(x.olhar(v("a", 1, 1), S(20)), None);
        assert!(x.falhou(x.candidato.clone().unwrap().0, S(42)));
        assert!(!x.falhou(a, S(72)));
        assert_eq!(x.olhar(v("a", 1, 1), S(900)), None);
        // gravado outra vez: volta a contar
        x.olhar(v("a", 2, 950), S(950));
        assert!(x.olhar(v("a", 2, 950), S(962)).is_some());
        assert!(x.falhou(v("a", 2, 950).unwrap(), S(962)));
    }
}
