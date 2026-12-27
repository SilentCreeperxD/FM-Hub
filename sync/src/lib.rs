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
pub mod carreira;
pub mod clinica;
pub mod contratos;
pub mod equipas;
pub mod estatisticas;
pub mod estrelas;
pub mod extraccao;
pub mod financas;
pub mod hub;
pub mod identidade;
pub mod leitura;
pub mod observacao;
pub mod painel;
pub mod palmares;
pub mod percurso;
pub mod pessoa;
pub mod premios;
pub mod rede;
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
