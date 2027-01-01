//! As leituras anteriores da mesma carreira, que o telemóvel pode ainda não ter ido buscar.
//!
//! Quem grava o jogo três vezes antes de abrir a app não perde as duas primeiras: o ficheiro novo leva os registos e os
//! perfis das datas anteriores que estavam no que vai substituir. Repetir não faz mal: a app junta pela data e pelo ID.

use serde_json::{json, Value};
use std::collections::BTreeSet;

/// Quantas datas de jogo anteriores se guardam.
pub const ANTERIORES: usize = 24;

pub fn datas(v: &Value) -> BTreeSet<String> {
    v["registos"].as_array().into_iter().flatten().filter_map(|r| r["data"].as_str()).map(str::to_string).collect()
}

fn so(v: &mut Value, fica: impl Fn(&str) -> bool) {
    for k in ["registos", "prints"] {
        if let Some(l) = v[k].as_array_mut() {
            l.retain(|r| r["data"].as_str().is_some_and(&fica));
        }
    }
}

/// Junta a `novo` o que `antes` tem de datas anteriores e `novo` não tem. Só com a certeza de que é a mesma carreira e a mesma moeda.
/// As datas que ficaram à frente da nova saem: a pessoa voltou a um save mais antigo.
pub fn juntar(novo: &mut Value, mut antes: Value) {
    let iguais = ["/carreira/id", "/carreira/moeda/simbolo"].iter().all(|k| novo.pointer(k).is_some_and(|v| v.is_string() && antes.pointer(k) == Some(v)));
    let Some(hoje) = datas(novo).pop_last().filter(|_| iguais) else { return };
    let tem = datas(novo);
    let ficam: BTreeSet<String> = datas(&antes).into_iter().filter(|d| *d < hoje && !tem.contains(d)).collect();
    so(&mut antes, |d| ficam.contains(d));
    for k in ["registos", "prints"] {
        if let (Some(l), Some(a)) = (novo[k].as_array_mut(), antes[k].as_array_mut()) {
            l.append(a);
        }
    }
    while datas(novo).len() > ANTERIORES + 1 {
        sem_a_mais_antiga(novo);
    }
    // uma final ganha só se lê nas semanas a seguir
    let Some(l) = novo["historia"].as_array_mut() else { return };
    let ja: BTreeSet<String> = l.iter().filter_map(|x| x["id"].as_str()).map(str::to_string).collect();
    let finais = antes["historia"].as_array().into_iter().flatten().filter(|x| x["tipo"] == json!("final") && x["id"].as_str().is_some_and(|i| !ja.contains(i)));
    l.extend(finais.cloned());
}

/// Tira a data mais antiga, para caber onde há limite. Falso se só houver a atual.
pub fn sem_a_mais_antiga(v: &mut Value) -> bool {
    let d = datas(v);
    let Some(velha) = d.first().filter(|_| d.len() > 1) else { return false };
    so(v, |x| x != velha);
    true
}

#[cfg(test)]
mod testes {
    use super::*;

    fn leitura(id: Option<&str>, data: &str) -> Value {
        json!({"carreira": {"id": id, "moeda": {"simbolo": "€"}}, "registos": [{"id": "1", "data": data}], "prints": [{"id": "1", "data": data}], "historia": []})
    }
    fn lista(v: &Value) -> Vec<String> {
        datas(v).into_iter().collect()
    }

    #[test]
    fn as_leituras_por_entregar_vao_com_a_nova() {
        let mut a = leitura(Some("x"), "2030-01-01");
        a["historia"] = json!([{"id": "f", "tipo": "final"}, {"id": "t", "tipo": "trofeu"}]);
        let mut b = leitura(Some("x"), "2030-02-01");
        juntar(&mut b, a);
        let mut c = leitura(Some("x"), "2030-03-01");
        juntar(&mut c, b.clone());
        assert_eq!(lista(&c), ["2030-01-01", "2030-02-01", "2030-03-01"]);
        assert_eq!((c["prints"].as_array().unwrap().len(), &c["historia"]), (3, &json!([{"id": "f", "tipo": "final"}])));
        // a mesma data não se repete, e voltar atrás no jogo deixa cair o que ficou à frente
        let mut outra_vez = leitura(Some("x"), "2030-02-01");
        juntar(&mut outra_vez, c.clone());
        assert_eq!(lista(&outra_vez), ["2030-01-01", "2030-02-01"]);
        assert_eq!(outra_vez["registos"].as_array().unwrap().len(), 2);
        juntar(&mut outra_vez, leitura(Some("x"), "2030-01-01"));
        assert_eq!(outra_vez["registos"].as_array().unwrap().len(), 2, "uma data que já lá está não se repete");
        assert!(sem_a_mais_antiga(&mut c) && sem_a_mais_antiga(&mut c) && !sem_a_mais_antiga(&mut c));
        assert_eq!(lista(&c), ["2030-03-01"]);
    }

    #[test]
    fn so_da_mesma_carreira_e_moeda_e_ate_ao_limite() {
        for (a, b) in [(Some("x"), Some("y")), (None, None), (None, Some("x"))] {
            let mut n = leitura(b, "2030-02-01");
            juntar(&mut n, leitura(a, "2030-01-01"));
            assert_eq!(lista(&n), ["2030-02-01"]);
        }
        let mut libras = leitura(Some("x"), "2030-01-01");
        libras["carreira"]["moeda"]["simbolo"] = json!("£");
        let mut n = leitura(Some("x"), "2030-02-01");
        juntar(&mut n, libras);
        juntar(&mut n, Value::Null);
        assert_eq!(lista(&n).len(), 1);
        for m in 1..=30 {
            let mut x = leitura(Some("x"), &format!("2031-01-{m:02}"));
            juntar(&mut x, n);
            n = x;
        }
        assert_eq!(lista(&n).len(), ANTERIORES + 1);
        assert_eq!(lista(&n).first().map(String::as_str), Some("2031-01-06"), "caem as mais antigas");
    }
}
