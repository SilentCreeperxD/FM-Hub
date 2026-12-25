# FM HUB Sync: registo técnico

Ler antes de continuar o trabalho. Repositório público: aqui não entram nomes, clubes, IDs nem dados de saves reais.

## Estado (25/12/2026)

O extractor corre sobre um save real de FM24 (24.3.0, gravado com 24.4.2, 307 MB) em cerca de 3 segundos. Comparado com a exportação HTML e com prints do jogo, tudo da mesma data:

| | iguais |
|---|---|
| Jogadores da app encontrados e confirmados pelo nascimento | 71 de 71 |
| Atributos, contra prints de 10 jogadores, um deles guarda-redes | 362 de 362 |
| Altura, peso, posição escrita e clube | 71 de 71 cada |
| Fim do contrato, quando se consegue ler | 30 de 30 (faltam 41) |

**É um só save.** Não prova que funcione noutros nem noutras versões.

## Leitores estudados

| | fm-open-scout | FM-SaveLens-24 |
|---|---|---|
| Licença | MIT | nenhuma: não se pode copiar código |
| Linguagem | Rust | Rust, com uma versão antiga em TypeScript |
| Versões | FM24, FM26, FM27 | só FM24 |
| Ensaiado pelo autor em | poucos saves de cada versão | 61 saves de FM24 |
| Contratos e transferências | sim | não |
| Saves sem compressão | não | sim |
| ID mostrado pelo jogo | **não** (dá o do bloco) | sim |

Decisão: usar o leitor do fm-open-scout, copiado para `vendor/` com a licença e o commit de origem. Do outro aproveitaram-se factos sobre o formato, com código escrito de novo. O formato está descrito no `FORMAT.md` do fm-open-scout e em `docs/FORMAT.md` do FM-SaveLens-24.

## Descobertas

**Identidade.** As pessoas vêm seguidas e numeradas, e cada registo *fecha* com `u32 n, u32 IDU, u32 IDU`. O registo seguinte começa logo depois, muitas vezes pelos atributos.
- Por isso, a identificação encostada aos atributos é a da **pessoa anterior**. É essa que o fm-open-scout devolve como uid, e o FORMAT.md dele também: os IDs que lá dá não são os que o FMScout mostra para os mesmos jogadores.
- Era essa a origem da regra "IDU − 1" da prova de conceito: nos jogadores criados pelo jogo os IDs costumam ser seguidos. Quando a pessoa anterior tem outro número qualquer, a regra falha.
- Regra adoptada: a identificação tem de trazer o número seguinte ao da pessoa anterior e de vir depois do nome. Se faltar, houver duas possíveis ou sair repetida, o jogador fica sem ID e não se importa. No save real ficam assim 381 em 173 589.
- Caminho errado, para não repetir: supor que o registo da pessoa é um segundo bloco do mesmo jogador, e saltá-lo. Trocava jogadores.
- Bases de dados editadas podem ter os dois números diferentes. Ficam de fora até haver um exemplo real.
- Segunda prova, já na conversão: o nascimento no save tem de ser igual ao da app.

**Posições.** O jogo escreve as que têm 15 ou mais. Nos prints, a cor 4 corresponde a 15 a 17 e a cor 5 a 18 a 20.

**Contratos.** O leitor de origem só aceita o tipo de contrato 0 a 2, e no save real há de 0 a 7. Emprestados têm dois contratos e o que o jogo mostra é o do clube a que pertencem. Em todos os que faltam, a data certa está no registo: é um problema de leitura, não de dados.

**Atributos.** 54 bytes de 1 a 100; o jogo mostra o valor a dividir por 5, arredondado, entre 1 e 20. A ordem está em `src/extraccao.rs`.

**Compressão.** O byte 0x19 é 3 (zstd) ou 0 (sem compressão). A maioria dos saves do autor do FM-SaveLens-24 não tem compressão, por isso o leitor passou a aceitar os dois.

**Dinheiro.** O save guarda libras. A app tem os euros que o jogo mostra, arredondados. Em 30 de 31 salários lidos dá cerca de 1,166 euros por libra; falta perceber a excepção.

**Ficheiro bloqueado.** O leitor de origem mapeia o save em memória, o que no Windows pode impedir o jogo de gravar por cima. Aqui lê-se tudo de uma vez, fecha-se o ficheiro e confirma-se que não mudou. Nunca usar `FmContainer::open`.

## O que vai para a app

| Campo | Estado |
|---|---|
| Atributos visíveis, altura, peso, posição, clube | vai |
| Nascimento | só serve para confirmar a identidade |
| Fim de contrato, salário, empréstimo, entrada no clube | lidos em parte; não vão |
| Números das posições e dos pés | só em modo de investigação |
| Valor, estatísticas, histórico, finanças, transferências | por decifrar |
| CA, PA, personalidade, atributos ocultos | nunca, por defeito |

O ficheiro de importação usa o formato das cópias da app e só leva jogadores que já lá estão. Os que faltam no save não se apagam e os novos do clube só se anunciam. A chave da app (ID e data de jogo) evita duplicados.

## Plano

1. **Extractor autónomo.** Feito.
2. **Validar com um save real.** Feito, incluindo posições e clube.
3. **Contratos, salários e empréstimos.** A seguir. Comparar com a exportação HTML da mesma data. Um campo só passa a "vai" com 100% de coincidência.
4. **Estatísticas, históricos, transferências e finanças.** Estão noutros ficheiros do save, sem documentação conhecida. É a parte mais incerta: cada um pode ficar pelo OCR ou pelo HTML.
5. **Importação na app.** Ecrã próprio com o que muda antes de gravar, jogadores novos e identificação da carreira, para não misturar saves. É a primeira fase que mexe no `index.html`.
6. **Detecção automática.** O programa fica à espera de um save novo, espera que o jogo acabe de gravar e só então lê.
7. **Passagem para o telemóvel.** Primeiro, um ficheiro numa pasta que já se sincronize com o telemóvel. Depois, se valer a pena, um envio cifrado. Uma página https não consegue ligar-se directamente a um programa na rede de casa sem certificado, por isso essa via não é a primeira escolha.
8. **Mais saves e versões.** Pelo menos mais dois saves de FM24 antes de o dar como compatível, e só depois FM26 e FM27.

O OCR, a importação HTML e a introdução manual mantêm-se.

## Por resolver

- Identificar a carreira dentro do save sem depender do título.
- Bases de dados editadas com dois IDs.
- Regra do arredondamento de valores intermédios em mais saves.
- Assinatura do `.exe`: sem ela o Windows mostra um aviso ao abrir.
