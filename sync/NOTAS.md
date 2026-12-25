# FM HUB Sync: registo técnico

Ler antes de continuar o trabalho. Repositório público: aqui não entram nomes, clubes, IDs nem dados de saves reais.

## Estado (25/12/2026)

O extractor corre sobre um save real de FM24 (24.3.0, gravado com 24.4.2, 307 MB) em cerca de 3 segundos. Comparado com a exportação HTML e com prints do jogo, tudo da mesma data:

| | iguais |
|---|---|
| Jogadores da app encontrados e confirmados pelo nascimento | 71 de 71 |
| Atributos, contra prints de 10 jogadores, um deles guarda-redes | 362 de 362 |
| Altura, peso, posição escrita e clube | 71 de 71 cada |
| Fim do contrato e salário, como o jogo o escreve | 71 de 71 cada |
| Início do contrato, contra prints | 3 de 3 |
| Clube do empréstimo | igual ao da app em todos os emprestados |

A versão 0.1.0 correu até ao fim num Windows verdadeiro, com o mesmo save. A 0.2.0 só foi ensaiada em Linux e Wine.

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

**Contratos.** Leitor próprio em `src/contratos.rs`, com a estrutura descrita no topo. O de origem falhava em 41 de 71 por três exigências que não são gerais: 8 bytes FF antes do fim (só 4 são certos), tipo até 2 (há até 0x74) e fecho FF FF FF.
- Um jogador tem vários contratos seguidos: o do clube, o do empréstimo, antigos e propostas (início em 1900). Os últimos 4 bytes dizem qual é: `FFFFFFFF`, `FF03xxxx` e `01 0/1 0/1 1/3` são do clube a que pertence, os últimos com o jogador emprestado; `FFFFFF00` a `07` e `03xxxx00` são o empréstimo.
- Só conta se houver um único contrato em vigor com o clube. Dois, nenhum ou outro fecho: fica vazio.
- O registo acaba na identificação da pessoa. Procurar para lá dela apanhava contratos de outras pessoas.
- Falta um exemplo de jogador que esteja no clube por empréstimo.
- As cláusulas têm 29 bytes cada (prémios, aumento anual, percentagens) e estão por decifrar.

**Atributos.** 54 bytes de 1 a 100; o jogo mostra o valor a dividir por 5, arredondado, entre 1 e 20. A ordem está em `src/extraccao.rs`.

**Compressão.** O byte 0x19 é 3 (zstd) ou 0 (sem compressão). A maioria dos saves do autor do FM-SaveLens-24 não tem compressão, por isso o leitor passou a aceitar os dois.

**Dinheiro.** O save guarda libras por semana. A taxa está no próprio save, na tabela de moedas: depois de "European Euro", "Euro", um u32 e "€" vem um f32 com os euros por libra. Não usar um valor fixo.
- O jogo arredonda conforme o tamanho: de 5 em 5, 25, 100, 250, 500, 1 000, 5 000 e 25 000. A excepção que faltava perceber era esta: acima de 250 000 os passos são de 25 000.
- Os limites exactos de alguns passos não se viram, por exemplo entre 172 500 e 250 000. Aí o salário só sai se os dois arredondamentos possíveis derem o mesmo. Acima de 450 000 não sai.
- Só se importa quando os salários da app estão em "€ p/s". O jogo deixa escolher outra moeda ou o salário anual.

**Ficheiro bloqueado.** O leitor de origem mapeia o save em memória, o que no Windows pode impedir o jogo de gravar por cima. Aqui lê-se tudo de uma vez, fecha-se o ficheiro e confirma-se que não mudou. Nunca usar `FmContainer::open`.

## O que vai para a app

| Campo | Estado |
|---|---|
| Atributos visíveis, altura, peso, posição, clube, fim do contrato, salário | vai |
| Nascimento | só serve para confirmar a identidade |
| Início do contrato, entrada no clube, clube e fim do empréstimo | lidos; a app não tem campo para eles |
| Números das posições e dos pés | só em modo de investigação |
| Valor, estatísticas, histórico, finanças, transferências | por decifrar |
| CA, PA, personalidade, atributos ocultos | nunca, por defeito |

O ficheiro de importação usa o formato das cópias da app e só leva jogadores que já lá estão. Os que faltam no save não se apagam e os novos do clube só se anunciam. A chave da app (ID e data de jogo) evita duplicados.

## Plano

1. **Extractor autónomo.** Feito.
2. **Validar com um save real.** Feito, incluindo posições e clube.
3. **Contratos, salários e empréstimos.** Feito. Um campo só passa a "vai" com 100% de coincidência com o jogo.
4. **Estatísticas, históricos, transferências e finanças.** A seguir, a começar pelo historial de carreira. Já há prints do jogo, na mesma data do save, para comparar. Estão noutros ficheiros do save, sem documentação conhecida. É a parte mais incerta: cada um pode ficar pelo OCR ou pelo HTML.
5. **Importação na app.** Ecrã próprio com o que muda antes de gravar, jogadores novos e identificação da carreira, para não misturar saves. É a primeira fase que mexe no `index.html`.
6. **Detecção automática.** O programa fica à espera de um save novo, espera que o jogo acabe de gravar e só então lê.
7. **Passagem para o telemóvel.** Primeiro, um ficheiro numa pasta que já se sincronize com o telemóvel. Depois, se valer a pena, um envio cifrado. Uma página https não consegue ligar-se directamente a um programa na rede de casa sem certificado, por isso essa via não é a primeira escolha.
8. **Mais saves e versões.** Pelo menos mais dois saves de FM24 antes de o dar como compatível, e só depois FM26 e FM27.

O OCR, a importação HTML e a introdução manual mantêm-se.

## Por resolver

- Identificar a carreira dentro do save sem depender do título.
- Bases de dados editadas com dois IDs.
- Limites do arredondamento dos salários que ainda não se viram.
- Assinatura do `.exe`: sem ela o Windows mostra um aviso ao abrir.
