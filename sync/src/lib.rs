//! FM HUB Sync: lê um save do Football Manager e prepara os dados para o FM HUB.
//!
//! Regras que o código garante:
//! - o save só é aberto para leitura e nunca fica mapeado em memória ([`leitura`]);
//! - um jogador sem identidade provada não sai com ID ([`identidade`]);
//! - a CA, o PA, a personalidade e os atributos ocultos não saem do programa ([`extraccao`]): só as estrelas que deles se
//!   estimam, arredondadas à meia estrela como no jogo ([`estrelas`]). A excepção é
//!   o modo de investigação, pedido à parte, que guarda os registos em bruto e os traz por decifrar;
//! - só passam para a app os campos já validados, e só de quem se confirma pelo nascimento ([`hub`]).

pub mod actualizar;
pub mod anteriores;
pub mod base_do_jogo;
pub mod calendario;
pub mod caras;
pub mod carreira;
pub mod castigos;
pub mod clinica;
pub mod contratos;
pub mod equipas;
pub mod estatisticas;
pub mod estrelas;
pub mod extraccao;
pub mod financas;
pub mod hub;
pub mod identidade;
pub mod idioma;
pub mod jogos;
pub mod jogos_fm20;
pub mod leitura;
pub mod leituras;
pub mod observacao;
pub mod painel;
pub mod palmares;
pub mod percurso;
pub mod pessoa;
pub mod premios;
pub mod rede;
pub mod tabela;
pub mod tacticas;
pub mod transferencias;
pub mod vigia;

/// Erro com uma frase pronta a mostrar.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Erro(pub String);

impl std::fmt::Display for Erro {
    fn fmt(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
        f.write_str(&self.0)
    }
}
impl std::error::Error for Erro {}

pub type Resultado<T> = Result<T, Erro>;

pub fn erro<T>(t: impl Into<String>) -> Resultado<T> {
    Err(Erro(t.into()))
}

/// O que numa mensagem vier entre «» é um nome (de um save, de um clube ou de uma pasta) e não vai no relatório.
pub fn sem_nomes(t: &str) -> String {
    match (t.find('«'), t.rfind('»')) {
        (Some(a), Some(b)) if a < b => format!("{}«…»{}", &t[..a], &t[b + '»'.len_utf8()..]),
        _ => t.into(),
    }
}

thread_local!(static ONDE: std::cell::RefCell<String> = const { std::cell::RefCell::new(String::new()) });

/// Guarda o sítio de um erro interno. A frase dele só fica na janela: pode levar texto do save, e não vai no relatório.
pub fn registar_erros_internos() {
    let antes = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |p| {
        ONDE.set(p.location().map(|l| format!("{}:{}", l.file().rsplit(['/', '\\']).next().unwrap_or_default(), l.line())).unwrap_or_default());
        antes(p);
    }));
}

/// Um erro interno a ler um save passa a erro normal: o programa fica aberto.
pub fn protegido<T>(f: impl FnOnce() -> Resultado<T>) -> Resultado<T> {
    std::panic::catch_unwind(std::panic::AssertUnwindSafe(f)).unwrap_or_else(|_| {
        erro(format!("O programa teve um erro interno com este save ({}). Os dados que já tinhas não mudaram. Copia o relatório no fim da página.", ONDE.take()))
    })
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn o_relatorio_nao_leva_o_que_vem_entre_aspas() {
        assert_eq!(sem_nomes("Não gravo «C:\\Ana\\a».json» aqui."), "Não gravo «…» aqui.");
        assert_eq!(sem_nomes("Sem nomes."), "Sem nomes.");
    }

    #[test]
    fn um_erro_interno_passa_a_erro_normal_sem_a_frase_dele() {
        registar_erros_internos();
        let e = protegido::<()>(|| panic!("Segredo")).unwrap_err().0;
        assert!(e.contains("lib.rs:") && !e.contains("Segredo"), "{e}");
        assert_eq!(protegido(|| Ok(1)), Ok(1));
    }
}
