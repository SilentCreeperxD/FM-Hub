# FM HUB Sync: registo técnico

Ler antes de continuar o trabalho. Repositório público: aqui não entram nomes, clubes, IDs nem dados de saves reais.

## Estado (25/12/2026)

Feito: extractor autónomo, regra de identidade, comparação com uma cópia da app, ficheiro de importação, testes com saves inventados e programa para Windows (ensaiado em Wine).

**Por provar: ainda não correu sobre um save verdadeiro.** O próximo passo é esse, e decide o resto.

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

**Identidade.** Cada jogador são duas entidades seguidas na mesma numeração: o bloco com os atributos (número n) e o registo da pessoa (número n+1). Cada uma tem o seu uid e o jogo mostra o da pessoa. O fm-open-scout dá o do bloco.
- Nos jogadores criados pelo jogo as duas nascem juntas: IDU = uid do bloco + 1. Foi a regra "IDU − 1" da prova de conceito, que servia para esses.
- Nos da base de dados original não há relação. Exemplo público, com os dois primeiros jogadores do ponto 4.2 do `FORMAT.md`: lá têm 29179063 e 85138874; no FMScout, para o FM24, têm 29179241 e 85139014.
- Regra adoptada: procurar, depois do bloco e antes do jogador seguinte, `u32 n+1, u32 IDU, u32 IDU`. Se faltar, houver dois possíveis ou sair repetido, o jogador fica sem ID e não se importa.
- Bases de dados editadas podem ter os dois números diferentes. Nesse caso fica de fora, até haver um exemplo real.
- Segunda prova, já na conversão: o nascimento no save tem de ser igual ao da app.

**Atributos.** 54 bytes de 1 a 100; o jogo mostra o valor a dividir por 5, arredondado, entre 1 e 20. A ordem está em `src/extraccao.rs`. Na prova de conceito, os 36 atributos de 8 jogadores de campo batem certo com prints da mesma data (288 em 288). Falta conferir guarda-redes com prints da mesma data.

**Compressão.** O byte 0x19 é 3 (zstd) ou 0 (sem compressão). A maioria dos saves do autor do FM-SaveLens-24 não tem compressão, por isso o leitor passou a aceitar os dois.

**Dinheiro.** O save guarda libras. A app tem os euros que o jogo mostra, arredondados.

**Ficheiro bloqueado.** O leitor de origem mapeia o save em memória, o que no Windows pode impedir o jogo de gravar por cima. Aqui lê-se tudo de uma vez, fecha-se o ficheiro e confirma-se que não mudou. Nunca usar `FmContainer::open`.

**Tempo.** Um save inventado com 80 mil jogadores e 243 MB demora cerca de 2 segundos em Linux.

## O que vai para a app

| Campo | Estado |
|---|---|
| Atributos visíveis, altura, peso | vai |
| Nascimento | só serve para confirmar a identidade |
| Clube, entrada no clube, fim de contrato, salário, empréstimo | lidos, por validar; não vão |
| Posições, pés | só em modo de investigação |
| Valor, estatísticas, histórico, finanças, transferências | por decifrar |
| CA, PA, personalidade, atributos ocultos | nunca, por defeito |

O ficheiro de importação usa o formato das cópias da app e só leva jogadores que já lá estão. Os que faltam no save não se apagam e os novos do clube só se anunciam. A chave da app (ID e data de jogo) evita duplicados.

## Plano

1. **Extractor autónomo.** Feito, falta o save real.
2. **Validar com o save real.** Passa se todos os jogadores da app forem encontrados e confirmados pelo nascimento, e se os atributos forem iguais aos dos prints da mesma data, guarda-redes incluídos.
3. **Posições, clube e contratos.** Comparar com a exportação HTML da mesma data. Um campo só passa a "vai" com 100% de coincidência.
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
