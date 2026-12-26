//! O que o jogo escreve sobre a pessoa: alcunha, idade, nacionalidade e pés.

/// Código do país como o jogo o mostra, pelo número do país na base de dados do FM.
/// Só os confirmados: numa exportação do jogo, pelo nome do país no save ou por jogadores conhecidos.
const PAISES: [(u32, &str); 92] = [
    (5, "ALG"),
    (6, "ANG"),
    (9, "BFA"),
    (11, "CMR"),
    (12, "CPV"),
    (16, "EGY"),
    (17, "EQG"),
    (19, "GAB"),
    (20, "GAM"),
    (21, "GHA"),
    (22, "GUI"),
    (23, "GNB"),
    (24, "CIV"),
    (31, "MLI"),
    (34, "MAR"),
    (35, "MOZ"),
    (38, "NGA"),
    (40, "STP"),
    (41, "SEN"),
    (51, "TUN"),
    (54, "ZAM"),
    (114, "IRN"),
    (116, "JPN"),
    (119, "KAZ"),
    (132, "QAT"),
    (133, "KSA"),
    (135, "KOR"),
    (140, "THA"),
    (144, "UZB"),
    (364, "CAN"),
    (366, "CRC"),
    (375, "HAI"),
    (376, "HON"),
    (377, "JAM"),
    (379, "MEX"),
    (382, "PAN"),
    (387, "SUR"),
    (390, "USA"),
    (752, "ALB"),
    (753, "AND"),
    (754, "ARM"),
    (755, "AUT"),
    (757, "BEL"),
    (759, "BIH"),
    (760, "BUL"),
    (761, "CRO"),
    (763, "CZE"),
    (764, "DEN"),
    (765, "ENG"),
    (766, "EST"),
    (768, "FIN"),
    (769, "FRA"),
    (770, "GEO"),
    (771, "GER"),
    (772, "GRE"),
    (773, "HUN"),
    (774, "ISL"),
    (775, "ISR"),
    (776, "ITA"),
    (779, "LTU"),
    (780, "LUX"),
    (781, "MKD"),
    (784, "NED"),
    (785, "NIR"),
    (786, "NOR"),
    (787, "POL"),
    (788, "POR"),
    (789, "IRL"),
    (790, "ROU"),
    (791, "RUS"),
    (793, "SCO"),
    (794, "SVK"),
    (795, "SVN"),
    (796, "ESP"),
    (797, "SWE"),
    (798, "SUI"),
    (799, "TUR"),
    (800, "UKR"),
    (801, "WAL"),
    (802, "SRB"),
    (1435, "AUS"),
    (1438, "NZL"),
    (1649, "ARG"),
    (1651, "BRA"),
    (1652, "CHI"),
    (1653, "COL"),
    (1654, "ECU"),
    (1655, "PAR"),
    (1656, "PER"),
    (1657, "URU"),
    (1658, "VEN"),
    (62002127, "MNE"),
];

/// Países em que o campeonato vai do Verão à Primavera seguinte. Nos outros não o dou por certo.
const DE_UM_ANO_AO_OUTRO: [&str; 38] = [
    "ALB", "AND", "AUT", "BEL", "BIH", "BUL", "CRO", "CZE", "DEN", "EGY", "ENG", "ESP", "FRA", "GER", "GRE", "HUN", "ISR", "ITA", "KSA", "LUX", "MAR", "MKD", "MNE", "NED", "NIR", "POL", "POR", "QAT", "ROU", "RUS", "SCO",
    "SRB", "SUI", "SVK", "SVN", "TUR", "UKR", "WAL",
];

pub fn de_um_ano_ao_outro(pais: &str) -> bool {
    DE_UM_ANO_AO_OUTRO.contains(&pais)
}

pub fn pais(uid: u32) -> Option<&'static str> {
    PAISES.binary_search_by_key(&uid, |p| p.0).ok().map(|i| PAISES[i].1)
}

/// O que o jogo chama às características, pelo bit. Só as que se viram num perfil do jogo com esse bit.
const CARACTERISTICAS: [(u8, &str); 37] = [
    (1, "Corre com a Bola pela Direita"),
    (2, "Corre com a Bola pelo Meio"),
    (3, "Entra na Grande Área Adversária"),
    (4, "Explora os Espaços"),
    (5, "Chega à Frente Sempre que Possível"),
    (6, "Joga Curto e Simples"),
    (7, "Tenta Desmarcar Colegas Regularmente"),
    (8, "Remates de Longe"),
    (10, "Remata Colocado"),
    (11, "Remata com Efeito"),
    (12, "Gosta de Fintar o Guarda-Redes"),
    (13, "Gosta de Jogar no Limite do Fora-de-Jogo"),
    (14, "Usa a Parte de Fora do Pé"),
    (15, "Faz Marcação Cerrada"),
    (17, "Discute com os Árbitros"),
    (19, "Vem Atrás Buscar Jogo"),
    (20, "Procura fazer Tabelinhas"),
    (22, "Gere o Ritmo de Jogo"),
    (23, "Tenta Pontapés de Bicicleta"),
    (24, "Procura o Passe em vez de Tentar o Golo"),
    (27, "Mete a Bola Por um Lado e Vai Buscar Pelo Outro"),
    (29, "Coloca a Bola no Pé Esquerdo Antes de ir Para a Finta"),
    (31, "Chega Tarde à Área Adversária"),
    (32, "Tenta Sair com a Bola Controlada"),
    (34, "Evita Utilizar Pé Mais Fraco"),
    (35, "Tenta Fintar"),
    (36, "Tenta Pontapés Livres de Longe"),
    (38, "Não faz Entradas de Carrinho"),
    (41, "Puxa Pelos Adeptos"),
    (42, "Tenta Chutar de Primeira"),
    (46, "Gosta de bater repetidamente o adversário"),
    (47, "Gosta de colocar a bola nos espaços abertos"),
    (51, "Corre Frequentemente com a Bola"),
    (52, "Raramente Corre com a Bola"),
    (55, "Usa Lançamento Longo para Iniciar Contra-Ataques"),
    (56, "Evita Rematar a Longa Distância"),
    (57, "Flecte Para o Centro Desde a Ala Esquerda"),
];

/// Estes bits existem no save, mas o perfil do jogo não os mostra: quem os tem aparece lá sem mais nada.
const SEM_NOME_NO_JOGO: u64 = 1 << 48 | 1 << 49;

/// As características de um jogador e quantas tem que ainda não sei nomear. São 8 bytes antes dos nomes da pessoa.
pub fn caracteristicas(d: &[u8], nomes: usize) -> Option<(Vec<&'static str>, u32)> {
    let bits = u64::from_le_bytes(d.get(nomes.checked_sub(8)?..nomes)?.try_into().ok()?);
    let l: Vec<_> = CARACTERISTICAS.iter().filter(|c| bits >> c.0 & 1 == 1).map(|c| c.1).collect();
    let faltam = (bits & !SEM_NOME_NO_JOGO).count_ones() - l.len() as u32;
    Some((l, faltam))
}

/// O nome que o treinador deu ao jogador: texto seguido do número de pessoa do treinador, no fim do registo.
pub fn alcunha(registo: &[u8], treinador: u32) -> Option<String> {
    const FIM: usize = 16;
    let fim = registo.len().checked_sub(FIM)?;
    if registo[fim..fim + 4] != treinador.to_le_bytes() {
        return None;
    }
    (1..=60usize).find_map(|n| {
        let t = registo.get(fim.checked_sub(n)?..fim)?;
        let antes = registo.get(fim.checked_sub(n + 4)?..fim - n)?;
        if antes != (n as u32).to_le_bytes() {
            return None;
        }
        std::str::from_utf8(t).ok().filter(|t| !t.chars().any(char::is_control)).map(str::to_string)
    })
}

/// Idade em anos feitos; as duas datas em AAAA-MM-DD.
/// Dias desde um dia fixo, para contar entre duas datas "2035-02-12".
pub fn dias(iso: &str) -> Option<i64> {
    let mut p = iso.split('-').map(|x| x.parse::<i64>().ok());
    let (a, m, d) = (p.next()??, p.next()??, p.next()??);
    // o ano conta de Março a Fevereiro, para o dia a mais ficar no fim
    let (a, m) = if m > 2 { (a, m - 3) } else { (a - 1, m + 9) };
    Some(365 * a + a / 4 - a / 100 + a / 400 + (153 * m + 2) / 5 + d)
}

/// Último dia do mês que acabou `atras` meses antes do mês de `hoje`: 1 é o mês passado.
pub fn fim_do_mes(hoje: &str, atras: u32) -> Option<String> {
    let (a, m) = (hoje.get(..4)?.parse::<u32>().ok()?, hoje.get(5..7)?.parse::<u32>().ok()?);
    let n = (a * 12 + m - 1).checked_sub(atras)?;
    let (a, m) = (n / 12, n % 12 + 1);
    let primeiro = |a: u32, m: u32| dias(&format!("{a:04}-{m:02}-01"));
    let ultimo = primeiro(a + m / 12, m % 12 + 1)? - primeiro(a, m)?;
    Some(format!("{a:04}-{m:02}-{ultimo:02}"))
}

pub fn idade(nascimento: &str, hoje: &str) -> Option<u32> {
    let ano = |t: &str| t.get(..4)?.parse::<u32>().ok();
    ano(hoje)?.checked_sub(ano(nascimento)?)?.checked_sub((hoje.get(5..)? < nascimento.get(5..)?) as u32)
}

/// Só os valores que já se viram no jogo: entre 2 e 7 ainda não há exemplos.
fn pe(v: u8) -> Option<&'static str> {
    Some(match v {
        18..=20 => "Muito Forte",
        15..=17 => "Forte",
        12..=14 => "Bastante Forte",
        9..=11 => "Razoável",
        8 => "Fraco",
        1 => "Muito Fraco",
        _ => return None,
    })
}

/// Pé preferido, esquerdo e direito, como o jogo os escreve.
pub fn pes(esquerdo: u8, direito: u8) -> Option<[&'static str; 3]> {
    let (e, d) = (pe(esquerdo)?, pe(direito)?);
    let preferido = match (esquerdo, direito) {
        (18.., 18..) => "Qualquer",
        (18.., 1) => "Só Esquerdo",
        (1, 18..) => "Só Direito",
        (18.., _) => "Esquerdo",
        (_, 18..) => "Direito",
        _ => return None,
    };
    Some([preferido, e, d])
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn caracteristicas_conhecidas_e_por_conhecer() {
        let mut d = vec![0; 20];
        d[8..16].copy_from_slice(&(1u64 << 2 | 1 << 51 | 1 << 63).to_le_bytes());
        assert_eq!(caracteristicas(&d, 16), Some((vec!["Corre com a Bola pelo Meio", "Corre Frequentemente com a Bola"], 1)));
        d[8..16].copy_from_slice(&(1u64 << 49).to_le_bytes());
        assert_eq!(caracteristicas(&d, 16), Some((vec![], 0)));
        assert_eq!(caracteristicas(&d, 4), None);
    }

    #[test]
    fn como_o_jogo_escreve() {
        assert_eq!(idade("2004-02-13", "2035-02-12"), Some(30));
        assert_eq!(idade("2004-02-12", "2035-02-12"), Some(31));
        assert_eq!(pes(13, 20), Some(["Direito", "Bastante Forte", "Muito Forte"]));
        assert_eq!(pes(20, 18), Some(["Qualquer", "Muito Forte", "Muito Forte"]));
        assert_eq!(pes(1, 20), Some(["Só Direito", "Muito Fraco", "Muito Forte"]));
        assert_eq!(pes(5, 20), None);
        assert!(PAISES.windows(2).all(|p| p[0].0 < p[1].0));
        assert_eq!((pais(788), pais(758)), (Some("POR"), None));
    }

    #[test]
    fn datas_e_fins_de_mes() {
        assert_eq!(dias("2036-03-01").zip(dias("2036-02-28")).map(|(a, b)| a - b), Some(2));
        assert_eq!(dias("2035-01-01").zip(dias("2034-12-31")).map(|(a, b)| a - b), Some(1));
        for (n, t) in [(1, "2035-01-31"), (2, "2034-12-31"), (12, "2034-02-28"), (36, "2032-02-29")] {
            assert_eq!(fim_do_mes("2035-02-12", n).as_deref(), Some(t));
        }
    }

    #[test]
    fn alcunha_do_fim_do_registo() {
        let mut r = b"\x01\x01\x01\x07\0\0\0Al\xc3\xa7a-9".to_vec();
        r.extend(777u32.to_le_bytes());
        r.extend([0; 12]);
        assert_eq!(alcunha(&r, 777).as_deref(), Some("Alça-9"));
        assert_eq!(alcunha(&r, 778), None);
        assert_eq!(alcunha(&[0; 80], 0), None);
    }
}
