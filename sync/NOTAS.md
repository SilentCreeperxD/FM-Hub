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
| Transferências da época, contra a lista do jogo: data, sentido, nome, clube e valor | 74 de 74 |
| Estatísticas da época, contra a exportação: 13 colunas de 71 jogadores | 923 de 923 |
| Historial de 3 jogadores, contra prints, época a época | igual; num, o valor da compra é mais baixo |
| Prémios e cláusulas, contra prints de 3 contratos: todos os valores | 25 de 25 |
| Tempo de jogo acordado, contra prints; e quantos há de cada, contra o quadro de salários do jogo | 19 de 19; 6 de 6 tipos |
| Finanças: saldo, lucros, receita, despesa, orçamentos, salários e 6 parcelas do mês | 15 de 15; 3 com 1 € de diferença |

A versão 0.1.0 correu até ao fim num Windows verdadeiro, com o mesmo save. A 0.2.0 só foi ensaiada em Linux e Wine.

Sem nenhuma cópia da app, só com o save, o plantel que sai é o mesmo: 71 jogadores, os da exportação, sem nenhum a mais nem a menos, com nome (ou alcunha), nascimento, idade, nacionalidade e pés iguais em todos.

**Segundo save, de uma carreira nova** (primeiro dia, 45 MB, mesma versão): 94 jogadores lidos sem mais nada, um segundo, e aparecem numa app vazia. 2 ficam sem salário por causa do arredondamento (eram 31 antes da 0.6.0).
- Teste às cegas: valores escritos antes de ver os prints. Três perfis, 108 de 108 atributos visíveis, e nascimento, altura, pés, fim do contrato e salário iguais nos três.
- Lista do plantel, 30 jogadores: posição, clube, nacionalidade, altura e idade 30 de 30; peso 29 de 30, com um em branco e nenhum errado.
- O peso em branco está a zero no próprio save (58 dos 94, quase todos das camadas jovens). O jogo mostra um valor que não está no registo, portanto calculado por ele. Fica vazio: não se inventa.

**Terceiro save, a mesma carreira do primeiro 17 dias de jogo depois** (Sync 0.15.1, app 0.161): `carreira.id` igual. Os 71 jogadores são os mesmos, os 59 meses de finanças comuns aos dois saves são iguais e o saldo do último encadeia. Na app, importado por cima do anterior, não pergunta pela carreira, os registos e prints do dia anterior ficam iguais, nada desaparece (quem saiu das listas dos olheiros continua lá) e repetir não muda nada.

São três saves da mesma versão, de duas carreiras. Não prova que funcione em todos nem noutras versões.

**Quarto save, uma carreira nova num clube com equipa B nas ligas** (27/12/2026, primeiro dia, 53 MB, Sync 0.17.0): 94 jogadores, todos com salário, valor e fim de contrato.
- Equipa B, contra prints da lista: 34 de 34, com os 2 que estão emprestados. O registo dela traz nome próprio; antes da 0.17.0 os 32 que lá estão ficavam por identificar.
- Um contrato conferido com o print: salário, início, fim e 4 prémios iguais. A cláusula de tipo 63, sem número nem valor, não aparece no jogo e deixou de contar como falta.
- Três jogadores editados com o FMRTE: lidos sem erros e com ID provado. Falta conferir os valores.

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

**fmsave** (MIT, Python, lido na versão 0.25.0 do PyPI): só FM26 e FM27, recusa FM24. Tem o que os outros não têm: historial, estatísticas, competições, tácticas, lesões, treino, finanças. Serve de referência e, no FM26 e FM27, de segundo leitor para comparar. O que se traduzir para Rust leva o aviso de autoria em `LICENCAS.txt`.
- Mesma versão de ficheiro no FM24 e no fmsave: estatísticas da época (15), `tactics_man` (26), `feeder_man` (5), `job_centre` (1), `match_stats_cfg` (6). São os candidatos mais fáceis.
- Versões diferentes (FM24 / fmsave): `game_db` 3569 / 4000, `game_info` 42 / 46, `humans` 19 / 21, `training_man` 29 / 31, `injury_manager` 7 / 8, `save_game_summary` 22 / 29. É preciso confirmar cada campo.

## Descobertas

**Identidade.** As pessoas vêm seguidas e numeradas, e cada registo *fecha* com `u32 n, u32 IDU, u32 IDU`. O registo seguinte começa logo depois, muitas vezes pelos atributos.
- Por isso, a identificação encostada aos atributos é a da **pessoa anterior**. É essa que o fm-open-scout devolve como uid, e o FORMAT.md dele também: os IDs que lá dá não são os que o FMScout mostra para os mesmos jogadores.
- Era essa a origem da regra "IDU − 1" da prova de conceito: nos jogadores criados pelo jogo os IDs costumam ser seguidos. Quando a pessoa anterior tem outro número qualquer, a regra falha.
- Regra adoptada: a identificação tem de trazer o número seguinte ao da pessoa anterior e de vir depois do nome. Se faltar, houver duas possíveis ou sair repetida, o jogador fica sem ID e não se importa. No save real ficam assim 381 em 173 589.
- Caminho errado, para não repetir: supor que o registo da pessoa é um segundo bloco do mesmo jogador, e saltá-lo. Trocava jogadores.
- Bases de dados editadas podem ter os dois números diferentes. Ficam de fora até haver um exemplo real.
- Segunda prova, já na conversão: o nascimento no save tem de ser igual ao da app.

**Posições.** O jogo escreve as que têm 15 ou mais. Nos prints, a cor 4 corresponde a 15 a 17 e a cor 5 a 18 a 20.

**Contratos.** Leitor próprio em `src/contratos.rs`, com a estrutura descrita no topo. O de origem falhava em 41 de 71 por três exigências que não são gerais: 8 bytes FF antes do fim (nem 4 são certos, ver abaixo), tipo até 2 (há até 0x74) e fecho FF FF FF.
- Um jogador tem vários contratos seguidos: o do clube, o do empréstimo, antigos e propostas (início em 1900). Os últimos 4 bytes dizem qual é: `FFFFFFFF`, `FF03xxxx` e `01 0/1 0/1 1/3` são do clube a que pertence, os últimos com o jogador emprestado; `FFFFFF00` a `07` e `03xxxx00` são o empréstimo.
- Só conta se houver um único contrato em vigor com o clube. Dois, nenhum ou outro fecho: fica vazio.
- **Os 4 bytes em `k-8`** são o salário de antes de o clube subir ou descer de divisão, ou FF. O salário em vigor continua a ser o do fecho: em metade dos 3 000 casos do save sai desse valor pela percentagem exacta das cláusulas 4, 5, 11 ou 14 do próprio contrato. Confirmado num print. Por isso os FF não servem de marca: os do clube reconhecem-se por `03 04 00 00 00` em `k-25` (em todos os que têm FF e fecho do clube, menos um) e os da equipa B por virem logo a seguir ao fecho do contrato principal (`01 xx 00 FF 03`).
- **Quem é de outro clube** (`contratos::de_fora`). Emprestado: vale o contrato com o clube a que pertence, como no ecrã do contrato (6 de 6 iguais ao plantel). Equipa B que é outro clube: há dois contratos com o mesmo início, e o jogo mostra o do clube principal (visto num print em que fim e salário eram diferentes). O motivo do que fica vazio vai em `falta_no_contrato`, só na extracção completa (`--saida`).
- Contas num save, em 307 jogadores de fora: sem fim de contrato passaram de 65 para 3: 2 sem clube e 1 com contrato sem fim nem salário (o fim está a 1900).
- **Início.** O de `k+4` é o do primeiro contrato e serve para juntar os do clube e da equipa B. O que o ecrã mostra é o da última renovação, 1 byte depois dos acontecimentos (`Contrato::renovado`); sem renovação são iguais.
- O registo acaba na identificação da pessoa. Procurar para lá dela apanhava contratos de outras pessoas.
- Falta um exemplo de jogador que esteja no clube por empréstimo.
- O que tem 29 bytes e começa por 07 são acontecimentos do contrato, não cláusulas. Ainda não se usam.
- **Prémios e cláusulas** vêm logo antes, e lêem-se de trás para a frente: estrutura em `contratos::condicoes`. É a do fmsave para o FM26, com um byte a menos no fecho. Nos dois saves há exactamente uma tabela por contrato (165 em 165), e muitos valores dão números redondos em euros.
- **Prémio de lealdade por pagar.** A prestação semanal está em `k-12` (u32, libras). O jogo mostra a prestação vezes as semanas inteiras que faltam até ao fim do contrato: certo em 11 de 11 prints, 2 deles de jogadores de fora. O total em `condicoes` não serve: dividi-lo por dias falhava em 2, um deles de um clube que mudou de divisão, em que a prestação já não é o total a dividir pelas semanas.
- Tipos vistos nos prints: 3, 8, 13, 32, 33, 34, 35, 38, 39, 40. Só pelo fmsave: 0, 10, 19, 22, 41. O 63 aparece uma vez e não se sabe o que é: fica de fora e o resumo conta-o.
- O prémio por vencer uma competição traz o número interno dela (639 é a Liga dos Campeões num dos saves). O nome não está em `game_db.dat`: escreve-se "Vencer uma competição".
- O primeiro byte a seguir às datas do contrato é o tempo de jogo acordado. Os códigos 10, 11 e 13 são dos mais novos e ainda não os vi escritos em português.

**Camisola.** Na ligação do jogador à equipa, descrita em `contratos::camisola`: 17 bytes antes do par número da pessoa e equipa. Igual ao jogo em 7 de 7 (3 num save, 4 no outro), uma só ligação ao clube por jogador e nenhum número repetido em nenhum dos planteis. Num save os números do clube vêm positivos, no outro negativos (`-2 - número`); porquê, não sei. Quem está emprestado tem outra ligação, com o número do outro clube. Sai na extracção, mas não vai para a app, que ainda não tem esse campo.

**Equipa dentro do clube** (`src/equipas.rs`). O jogador guarda o número da equipa, mas o lugar dela na lista do clube (`team_slot`) não diz qual é: muda de clube para clube. Diz o registo da equipa em `game_db.dat`, 20 bytes antes do número dela: tipo, idade máxima e índice do clube mais um. Há um só registo para cada uma das 58 848 equipas lidas num save.
- Tipos: 0 principal, 9 sub-23, 11 sub-19. As idades máximas confirmam (23 e 19; 100 ou 255 quando não há limite). 10 sub-21 e 12 sub-18, com idades máximas de 21 e 18 em mais de mil equipas inglesas cada. Há ainda 18 sub-20 e outros, por identificar (as reservas não estão provadas em nenhum save): saem vazios e a app continua a adivinhar pela idade, com "?".
- Num clube inglês da sexta divisão, os 8 jogadores que ficavam sem equipa são todos da sub-18.
- **A lista que o jogo mostra** junta quem está na equipa e quem lhe foi entregue sem sair da principal (etiquetas S-23 e S-19). Esse número de equipa está no contrato com o clube, nos 4 bytes antes da data do fim (`contratos::outra_equipa`), e manda sobre a equipa em que o jogador está. Fica também nos emprestados.
- Conferido no ecrã do jogo, jogador a jogador: 14 de 14 na sub-23 (4 estão lá, 10 entregues) e 7 de 7 na sub-19 (1 entregue e 6 emprestados), sem ninguém a mais. A lista da sub-23 estava filtrada e não mostrava emprestados.
- Vai para a app em `Equipa do Clube` ("Equipa A", "U-23", "U-21", "U-19", "U-18"); `Equipa`, na exportação do jogo, é a da selecção. Na app mandam primeiro o clube (um emprestado continua em Loans) e a escolha manual.
- Um campo vazio não apaga o da data anterior: quem passar para uma equipa de outro tipo fica na app com a última que se soube.

**Atributos.** 54 bytes de 1 a 100; o jogo mostra o valor a dividir por 5, arredondado, entre 1 e 20. A ordem está em `src/extraccao.rs`.

**Compressão.** O byte 0x19 é 3 (zstd) ou 0 (sem compressão). A maioria dos saves do autor do FM-SaveLens-24 não tem compressão, por isso o leitor passou a aceitar os dois.

**O treinador e o clube dele.** `humans.dat`: cabeçalho de 8 bytes, um u16 (1 num save, 2 no outro; deve ser o número de treinadores), e o número de pessoa do treinador. No registo dessa pessoa, `u32 número, u32 equipa`, pouco antes da identificação que o fecha. Se não houver uma só resposta, pede-se o clube. Por ensaiar: treinador sem clube e saves com dois treinadores activos.

**Plantel.** Quem tem contrato em vigor com o clube, mesmo emprestado, mais quem joga nele. A equipa B pode ser outro clube para o jogo: quem é dela tem dois contratos com o mesmo início, um com cada, e o ecrã do plantel não o mostra. Quem subiu tem com o clube um contrato mais recente. Regra tirada de 7 e 5 exemplos num só save.

**Alcunha.** No fim do registo: `u32 tamanho, texto, u32 número do treinador, 12 bytes`, antes da identificação. É o que o jogo mostra em vez do nome.

**Nacionalidade.** O save tem o número do país, não o código. A tabela em `src/pessoa.rs` só tem os confirmados: por exportação, pelo nome no save ou por jogadores conhecidos com o nascimento certo. Não completar por ordem alfabética: a Bélgica não está onde devia.

**Pés.** Muito Forte 18 a 20, Forte 15 a 17, Bastante Forte 12 a 14, Razoável 9 a 11, Fraco 8, Muito Fraco 1. De 2 a 7 não há exemplos, e aí os três campos ficam vazios.

**Carreira.** `game_info.dat`, 50 bytes depois da versão: data e hora do computador, que no save novo é o dia em que foi criado. Com o IDU do treinador dá a identificação que vai em `carreira.id`. Falta confirmar que se mantém entre dois saves da mesma carreira. A app ainda não a usa.

**Estatísticas e historial.** Código em `src/estatisticas.rs` (formato) e `src/percurso.rs` (como o jogo os escreve). A pista veio do fmsave (MIT). O que faltava está na subpasta `rgman` do save: `player_stats.dat` (época) e `player_stats_hist_ls.dat` (índice do historial). Escaparam às primeiras pesquisas por só se terem visto os ficheiros da raiz.
- **Historial.** Linhas em `player_stats_hist_dt.cmt`: 8 bytes e registos de 152: `0` u8, `1` u32 equipa, `5` u16 divisão, `7` i32 valor da transferência em libras (-1 nenhum), `11` u16 ano em que a época começa, `13` u16 soma das classificações × 10, `15` u16 minutos, `17` u8 golos sofridos, `18` penáltis batidos, `19` marcados, `20` vermelhos e `21` amarelos (por confirmar), `22` u8 jogos sem sofrer, `24` u8 a titular, `25` u8 a suplente, `26` u8 jogos com classificação, `27` golos, `28` assistências, `29` homem do jogo, `31` tipo (0 particulares, 1 liga, 2 taça, 3 continental, 4 selecção), `32` o resto da linha de 139 bytes abaixo, a partir do byte 19.
- **Índice do historial.** `rgman/player_stats_hist_ls.dat`: `03 01 "tad." 04 00`, e termina em `u32 152, 06 00`. Tem `u32 n` + n u32 (linhas soltas), `u32 n` + n listas (`u32 n` + n u32) e `u32 n` + n u32 (listas livres). Dentro de cada lista, a posição é **o valor mais o valor anterior em bruto** (não é soma acumulada), em bytes, sem contar o cabeçalho. Por isso falharam todas as pesquisas por posição.
- **Do jogador à lista.** u32 que está 21 bytes antes do bloco dos nomes, ou seja, 36 antes do tamanho do nome completo (que pode ser zero nos gerados pelo jogo). `FFFFFFFF` quer dizer sem historial. Procurar só por `01006c07` duas vezes dá mais do que uma resposta.
- Provas: no save antigo cada linha é referida exactamente uma vez; as listas livres são as vazias; os 71 jogadores têm listas diferentes; três historiais iguais aos prints, época a época. Os zeros de uma época podem ter mais do que uma linha.
- **Época actual.** `rgman/player_stats.dat`: `03 01 "tad." 0f 00`, igual ao do fmsave para o FM26: um registo por jogador (`01`, u32 número da pessoa, 16 bytes), 8 linhas (particulares, liga, taça, continental, selecção, total, ano civil, selecção no ano civil), 20 bytes, outras equipas da época com 6 linhas cada, lista de 8 bytes, forma de 3 bytes. Cada linha é `00` (não há) ou `01` + 138 bytes: `2` u16 soma das classificações × 10, `4` u16 minutos, `6` titular, `7` suplente, `8` com classificação, `9` golos, `10` assistências, `11` sofridos, `12` penáltis batidos, `13` marcados, `14` homem do jogo, `15` vermelhos, `16` amarelos, `17` sem sofrer, `27/29` passes tentados e certos, `31/33` desarmes tentados e ganhos, `39` fintas, `45/47` remates e à baliza, `91/93` xG e xA × 100. Os outros campos estão no fmsave e faltam confirmar no FM24.
- O ficheiro lê-se do princípio ao fim nos dois saves. No antigo tem um registo por cada jogador do save.
- Contra a exportação do jogo, liga + taça + continental, somando as outras equipas: 13 colunas de 71 jogadores, 923 de 923. A coluna "Pens" são os batidos. As percentagens arredondam 0,5 para cima.
- Por competição, contra prints: tudo igual nos clubes. Na selecção a linha junta todas as provas, por isso pode ter mais jogos do que uma prova sozinha.
- **Como o jogo escreve o historial:** só jogos de liga, do mais recente para o mais antigo; as linhas da mesma equipa no mesmo ano somam-se no lugar da primeira. O valor de uma saída está na linha da equipa de onde se saiu e aparece na equipa seguinte. Quem saiu sem jogar não aparece nessa equipa. O byte `30` a 1 quer dizer empréstimo.
- **Jogos oficiais das épocas passadas:** as linhas de taça e continentais estão no mesmo ficheiro e lêem-se da mesma maneira, mas o jogo não as mostra no historial. Prova: somando os titulares do clube e dividindo por 11, a liga dá exactamente os jogos do campeonato em 5 das 6 épocas mais recentes e as provas continentais dão um número inteiro nas 6. Nas taças há pequenas falhas (10,9 em vez de 11), por jogadores que já não estão no save.
- Na época actual, quem mudou de clube a meio tem a primeira parte no historial e a segunda no registo da época: somam-se os dois.
- **Antigos jogadores (0.9.0).** Lê-se o historial de todos os jogadores do save e ficam os que têm linhas por uma equipa do clube e já lá não estão. No save antigo são 118; o que muda no resto do ficheiro: nada. Nas primeiras épocas a soma dos jogos fica muito abaixo do que um clube joga: faltam os que o jogo já apagou.
- **Classificação atual (0.19.2).** A tabela da época em curso está em `comp_N.dat` (provas na pasta `/leagues/`); formato em `src/tabela.rs`. Conferida num save inglês e num português. Não lê castigos de pontos; o desempate é pela diferença de golos.
- **Classificações e troféus (0.10.0).** Formatos no topo de `src/palmares.rs`. O que custou a descobrir:
  - O save não tem os nomes das provas. Reconhecem-se pelos vencedores reais de 2019 a 2022, que estão em `comp_history_dt.cmt`, e pelo segundo de 2022: sem este, a liga confunde-se com a supertaça, e a Liga dos Campeões com a Supertaça Europeia e o Mundial de clubes. Por agora são 22: as portuguesas, as europeias e 12 inglesas (da Premier League às National League North e South, FA Cup, League Cup, Community Shield, EFL Trophy e FA Trophy). Uma prova que não se reconhece não sai.
  - A última época ainda não está em `comp_history`, mas já está nas listas de cada equipa.
  - Nas taças, a fase é um número à parte. A final é aquela em que o vencido é sempre o segundo do pódio.
  - Na Liga 3 o primeiro lugar pode ser de um grupo: só conta quando o pódio o confirma.
  - A ligação da equipa às listas (`tc_record_man.dat`) falhou em 9 de 50 equipas estrangeiras experimentadas à mão, sem se perceber porquê. Uma causa era exigir que o número antes das listas fosse um ano (1851 a 2099): não é, e só calhava nesse intervalo em alguns saves. Continuam a só se aceitar listas que digam o mesmo que todos os pódios da equipa na carreira. Sem nenhum, valem os lugares reais de antes dela, se acertarem em pelo menos duas épocas e mais vezes do que falham.
  - As épocas de antes da carreira têm os jogos a 0, e o historial pode começar um ano antes da carreira: a primeira época jogada é a do primeiro pódio com ano de início.
  - Conferido num save inglês: lidas 132 de 149 equipas, 390 lugares sem um repetido e um só vencedor por prova e época. No save português mais recente, as classificações e os troféus ficaram iguais aos de antes.
  - Vai sempre um registo `palmares` a dizer se se leu, as épocas em ligas por reconhecer e as taças de que não se sabe a final. A app usa-o para não tomar por falta de títulos o que não se leu.
  - Conferido no save antigo em 11 clubes portugueses: os lugares de cada época não se repetem entre eles e os troféus batem com os pódios. Em dois clubes estrangeiros não saiu nada. No save novo ainda não há épocas acabadas.
  - Por fazer: finais perdidas, que já se lêem mas não têm sítio na app, e provas de outros países além de Inglaterra.
- O valor é o da compra sem os objectivos: num jogador o historial do jogo mostra mais do que o save tem na linha.
- A classificação arredonda 0,5 para o par (6,625 dá 6,62).
- "2033/34" só se escreve nos países cujo campeonato vai de um ano ao outro (lista em `src/pessoa.rs`). Nos outros vai só o ano.
- **Historial anterior ao início da carreira** (`src/anteriores.rs`). `pl_hist_dt.cmt`, linhas de 40 bytes: `0` u16 época, `2` u16 ano em que acabou, `4` tipo (0 principal, 1 empréstimo, 2 formação), `5` jogos, `6` golos (255 = não se sabe), `7` i32 libras, `11` u32 ID do clube, `27` ordem dentro da época, `28` e `32` datas de entrada e saída. O índice `pl_hist_ls.dat` lê-se como o outro. Num save do primeiro dia está vazio.
  - **Do jogador à lista:** não está no registo dele, por isso falharam as pesquisas à volta do nome. É uma tabela à parte em `game_db.dat`: `u32 n` + n × (`u32 IDU · u32 lista`), por ordem de IDU. A seguir há outra igual para `non_pl_hist_*`. Reconhece-se por ser a primeira que fala de todas as listas com linhas que não estão livres (10 761 de 10 761 no save antigo). Quem foi criado pelo jogo não está lá: não tem nada para trás.
  - Uma lista livre pode ainda ter linhas, mas já são de outra pessoa (idades impossíveis em 520 de 1202). Uma com dois donos também não serve. Nas outras, a idade na primeira linha é plausível em 6202 de 6291, e nas restantes que vi eram anos de formação.
  - **O ID do clube é o verdadeiro**, o que o jogo mostra. O `uid` que o leitor de origem dá a cada clube é o que fecha o registo anterior, como acontecia nos jogadores: o verdadeiro é o da entrada seguinte. Em `extraccao.rs` o `uid` antigo só serve para comparar clubes entre si, por isso não mudou.
  - **Provas:** um print do historial completo de um jogador do plantel, igual em todas as linhas, valores incluídos (7 épocas de antes da carreira). E cinco jogadores conhecidos, encontrados primeiro só pelos jogos e golos reais de cada época, estão na tabela com essa mesma lista; clubes e empréstimos de outros quatro batem certo com a carreira real.
  - **O que sai:** por época e clube, jogos e golos, e a coluna Info. A formação e as épocas sem jogos aparecem, como no jogo, mesmo que tenha saído nessa época. O valor está na linha de onde saiu e mostra-se na seguinte, como no historial do save; -2 é "Descon.". O jogo também não mostra as assistências nem a classificação. A linha da época em que a carreira começa não aparece no print (estava a zeros) e não sai.
  - **Falta provar, e por isso não sai:** números por saber (255), o preço de um empréstimo e as saídas a zero. Clubes que já não estão no save ficam sem nome e a linha não sai. O total continua vazio nestes jogadores.
- **Restos de empréstimos** (mesmo print). Um empréstimo que acaba no fim da época deixa no save uma linha a zeros na época seguinte, no clube onde esteve emprestado, antes do regresso. O jogo não a mostra e agora também não sai (`resto_de_emprestimo`). Eram 37 linhas em 29 jogadores do plantel, provadas num só.
- Falta: nome das divisões a partir do número, e saber porque em 734 de 110 046 jogadores a linha do total não é igual à soma das três.

**Transferências.** `transfer_man.dat`, linhas de 77 bytes, descritas em `src/transferencias.rs`. Traz as de todos os clubes, só da época actual e da anterior. Tipos 1 compra, 3 empréstimo, 4 livre; 7 e 8 existem e não se sabe o que são (nunca saem). O segundo valor é o que se mostra entre parênteses, com os objectivos. Nos empréstimos só conta o primeiro. No save do primeiro dia não há nenhuma linha: as do início vêm da base de dados do jogo.
- A pessoa é o número da pessoa, o mesmo que fecha o registo em `game_db.dat`.
- O arredondamento segue a regra dos salários, com os mesmos passos à escala dos milhares e dos milhões. Fora dos intervalos vistos sai o valor exacto.

**Finanças.** No registo do clube, a seguir ao nome curto; estrutura em `src/financas.rs`. O lucro é receita menos despesa de cada bloco, e fecha ao cêntimo com o saldo e com o histórico mensal. Dos 47 valores de cada bloco, o 30 não conta e o 43 nunca apareceu preenchido (com ele os totais ficam vazios).
- O histórico tem um registo por mês, até 60: saldo, orçamento de transferências original e actual, orçamento e gasto de salários, receita e despesa sem transferências, lucro, total de receita e de despesa. O último é o mês antes do actual, e vai com a data do fim do mês (o gráfico do jogo põe-lhe o dia 1 do seguinte). Em 2 de 60 meses o saldo mudou por fora do lucro. No save do primeiro dia não há nenhum. Num save de dia 1, o mês anterior só conta como fechado se as contas do mês actual estiverem todas a zeros (visto num save); com algum valor, os meses não saem.
- O orçamento de observação não está no save com o valor que o jogo mostra, por isso não vai.
- No save novo só se confirmou que as contas fecham; falta comparar com o jogo.

**Dinheiro.** O save guarda libras por semana. A taxa está no próprio save, na tabela de moedas: depois de "European Euro", "Euro", um u32 e "€" vem um f32 com os euros por libra. Não usar um valor fixo.
- O jogo arredonda primeiro ao euro (4 249,7 aparece como 4 300) e depois conforme o tamanho, com a mesma tabela para salários, cláusulas e transferências (`PASSOS`, em `src/contratos.rs`): de 5 em 5 até 100, 10 até 250, 25 até 1 000, 100 até 5 000, 250 até 20 000, 500 até 50 000, 1 000 até 100 000, 5 000 até 250 000 e 25 000 daí para cima.
- Quatro prints da página Contrato, com a previsão escrita antes: 240 979 dá 240 000, 203 952 dá 205 000, 4 926 dá 4 900 e 5 096 dá 5 000, como previsto. Falhou 233, que dá 230 e não 235 (146 dá 150 e 155 dá 160): a tabela não se repete tal e qual de mil em mil vezes, por isso não se deduz um intervalo a partir de outro.
- Mais dois prints, também com a previsão escrita antes: 192 dá 190, 241 dá 240, 289 dá 300, 1 092 dá 1 100, 1 165 dá 1 200 e 1 459 dá 1 500. Todos os passos até 450 000 estão vistos. O limite exacto entre dois passos é o número redondo entre os valores vistos (por exemplo, 250 000 entre 240 979 e 250 000).
- Nos milhões continuam intervalos sem prova. Aí o valor só sai arredondado se os dois arredondamentos possíveis derem o mesmo.
- Só se importa quando os salários da app estão em "€ p/s". O jogo deixa escolher outra moeda ou o salário anual.

**Ficheiro bloqueado.** O leitor de origem mapeia o save em memória, o que no Windows pode impedir o jogo de gravar por cima. Aqui lê-se tudo de uma vez, fecha-se o ficheiro e confirma-se que não mudou. Nunca usar `FmContainer::open`.

### Descobertas da 0.11.0

- **Lesões** (`src/clinica.rs`). `injury_manager.dat`, esquema 7: as listas 0 e 1 têm quem está lesionado, com a data de regresso aos treinos, a de recuperação e o número da pessoa. Quem se lesiona outra vez antes de recuperar está nas duas, e fica a que acaba mais tarde. O tipo está no registo do jogador (`01 · u8 n`, e depois n vezes `02 · u16 tipo · u8 jogo · 26 bytes se foi num jogo · data · u16 · u16 · 21 bytes`) e só se aceita se as datas baterem certo. Os nomes vêm do `.apm`, onde os tipos 0 a 4 não existem: essas lesões ficam sem nome.
- **Tácticas** (`src/tacticas.rs`). 13 papéis provados, um bit cada, tarefas nos bits 21, 22, 23 e 34, mentalidades 4 (Equilibrada) e 5 (Positiva). Os outros papéis saem em branco. Os jogadores são os escolhidos nesse momento.
- **Posições.** De 1 a 20 no registo; o jogo pinta 18 a 20, 15 a 17, 12 a 14, 9 a 11 e 2 a 8. Contra prints: os dois níveis de cima todos iguais (52), nos baixos 6 diferenças de um nível, em prints lidos a olho.
- **Valor estimado.** `u32` em libras a 92 bytes do princípio do registo. Dentro do intervalo do jogo em 65 de 71; os outros 6 têm preço pedido fixo.
- **Listas preferenciais** (0.12.0, `src/observacao.rs`). `scout_man.dat`: `04 · u32 pessoa do dono · 01 · u32 tipo`, tipo 0 para as listas, nome a 33 bytes, filtros de tamanho variável, contagem e linhas de 22 bytes (`02 · u32 pessoa · data em que entrou · u32 · data até quando fica, ou 1900 · u32 · u8`). Num save real, as 3 listas inteiras e 136 de 137 pessoas identificadas; entre elas, jogadores que o treinador contratou depois de os pôr na lista. **Olheiros** (0.13.0), tipo 3: um bloco por pessoa da equipa técnica, com o mesmo formato. O byte a +23 é 1 num olheiro com tarefa dada (0 nos relatórios gerais, que ficam de fora) e a +24 está a pessoa do olheiro. Logo depois das linhas, `u32 0 · u32 1` quer dizer que tem um foco em curso, com o nome (comprimento em u32) a 82 bytes do fim das linhas; `0 · 0`, só tarefas antigas. Os jogadores são os que esse olheiro observou desde sempre e não os do foco (há idades fora do foco), por isso a app diz «Olheiros: nome» e explica. Saem no mesmo tipo `observado`, como mais uma lista. `shortlist_man.dat` é outra coisa: tabelas de todos os clubes. 
- **Conhecimento dos jogadores** (não sai). `fog_of_war.dat`: 13 bytes de cabeçalho e, por dono, `u32 pessoa · u32 n` + n × (`u8 nível · u32 pessoa`), até ao fim exacto do ficheiro. Níveis de 18 a 99, e ninguém do plantel lá está. Conferido com 3 prints (níveis 57, 98 e nenhum): o jogo mostrava tudo nos três, sem intervalos. Nessa carreira a ocultação está desligada, mas o ficheiro existe na mesma: não serve para saber se está ligada. Falta encontrar essa opção no save.
- **Jogadores de fora** (0.14.0). Atributos certos em 108 de 108 e salário em 3 de 3, contra esses prints. A app só mostra os atributos a quem disser que o jogo os mostra todos. O **valor** guardado (92 bytes) não é o do ecrã: a razão entre o meio do intervalo e o número do save foi de 0,8, 1,4 e 3,1. O jogo calcula o preço na altura e não o guarda perto do registo; na app chama-se «valor de base».
- **Preço pedido** (0.11.1). `u32` em libras a 149 bytes, `0xFFFFFFFF` se não há, sempre seguido de `07 06`. Igual ao ecrã nos 6 casos, ao euro, e vazio nos outros 64; um registo mais curto (tudo recuado 2 bytes) fica sem ele. Sai no lugar do valor, como no jogo. Numa carreira acabada de começar o campo parece estar a 137, por provar.
- **Características** (`pessoa::caracteristicas`). Máscara de 64 bits, 8 bytes antes dos nomes. O perfil do jogo mostra-as pela ordem dos bits, e só as primeiras quando a lista tem barra de deslocar. 37 nomes provados em prints, e com eles ficam nomeadas todas as do plantel. Os bits 48 e 49 não aparecem no jogo (o 48 num perfil, o 49 em três, sempre com lugar na lista para eles), por isso não contam como por identificar. Sem nome, por só aparecerem em jogadores de fora: bits 0, 9, 16, 18, 21, 25, 26, 28, 30, 33, 37, 39, 40, 43, 44, 45, 50, 54, 58, 59, 60, 61 e 62. Se um deles entrar no plantel, sai como "por identificar".
- **Prémios** (`src/premios.rs`). 15 prémios reconhecidos pelos vencedores reais. Nos das ligas o ano é aquele em que a época acaba.
- **Lista de lesões passadas** (`injury_histories`): `u32` no registo do jogador, seguido de `03 00 00 00` (3998 de 4000). Por usar.

## O que vai para a app

| Campo | Estado |
|---|---|
| Atributos visíveis, altura, peso, posição, clube, fim do contrato, salário | vai |
| Nome ou alcunha, nascimento, idade, nacionalidade, pés | vai; o nome não muda em quem já está na app |
| Início do contrato, entrada no clube, clube e fim do empréstimo | lidos; a app não tem campo para eles |
| Números de 1 a 20 das posições e dos pés | só em modo de investigação |
| Transferências e finanças | vão, com `quando` 1: o que já estiver na app com o mesmo ID fica como está |
| Prémios, cláusulas e tempo de jogo acordado | vão no print, em `contrato` e `dados`; a app mostra-os desde a 0.126 |
| Meses das finanças | vão, um registo por mês |
| Camisola, posições (cinco níveis), características, prémios individuais e lesão | vão no print; a app mostra-os desde a 0.145. `lesao: null` quer dizer que não está lesionado |
| Tácticas | vão em `historia`, tipo `tactica`, id `s\|nome`, com a hora do save. A app esconde a que tiver o mesmo nome de uma feita à mão |
| Finais perdidas | vão como `epoca`, 2.º lugar |
| Estatísticas da época (13 colunas, e por tipo de prova) | vão |
| Todos os jogos oficiais por época (liga, taças e continentais) | vão no print, em `oficiais`; os cartões da app usam-nos desde a 0.129 |
| Historial desde o início da carreira | vai, no sítio dos prints e com `quando` 1: um print da mesma data fica como está |
| Listas preferenciais | vão em `historia`, tipo `observado`, com a hora do save: na app contam só os do save mais recente. Só a app 0.154 os aceita |
| Antigos jogadores do clube | vão em `historia`, tipo `antigo`, com a hora do save (vale o mais recente). Nunca nos `registos`, que são o plantel. Só a app 0.142 os aceita: uma anterior recusa o ficheiro |
| Classificações e troféus do clube | vão em `historia`, tipos `epoca` (com `tabela`) e `trofeu`, com `quando` 1: o que se emendar ou apagar na app fica assim. A app mostra a tabela desde a 0.143 e esconde o que já lá estiver registado à mão |
| Historial anterior à carreira | vai no fim de `carreira`, só com jogos, golos e Info. Conferido com um print |
| Valor estimado | vai; o jogo mostra um intervalo, aqui sai um só número |
| Estrelas de capacidade, potencial e reputação | vão como estimativa, em `estimativa`, num campo à parte do print (`src/estrelas.rs`). A app só as usa onde o utilizador não pôs as dele, com o sinal ≈, e desde a 0.190 só se ele as pedir (`definicoes.estrelasEstimadas`), porque saem da CA e da PA |
| CA, PA, personalidade, atributos ocultos | nunca, por defeito |

**Estrelas estimadas.** Não estão no save: são a opinião da equipa técnica, comparada com o plantel. Não há fórmula publicada. A regra foi ajustada aos prints das listas de dois plantéis de carreiras diferentes, um forte (71 jogadores) e um fraco (29), em 27/12/2026. São os acertos nos mesmos jogadores com que se ajustou:

- A mesma CA vale mais num plantel mais fraco, mas não na proporção da média: com os limites do forte multiplicados pela razão das médias, só 2 de 24 acertavam no fraco. Por isso há limites para cada um e vai-se em linha recta entre os dois, pela média dos 23 melhores (`forca`). Entre eles, e para lá deles, é uma suposição.
- Capacidade: 63 de 71 e 27 de 29 iguais, todos os outros a meia estrela. Reajustando os limites sem um jogador de cada vez, no plantel forte: 58 iguais e 71 a meia estrela.
- Potencial, intervalo: antes dos 22 anos e com 5 pontos ou mais entre a CA e a PA, o jogo mostra um intervalo de uma estrela (as certas a dourado, a outra a branco); fora disso, um valor só. 100 de 100. Não há casos com margem entre 1 e 5 pontos que mostrem o limite exacto.
- Potencial, ponto mais baixo: 48 de 71 e 18 de 29 iguais, 70 e 28 a meia estrela ou menos. Na 0.15.5 eram 47 e 15, 67 e 25. Nos jovens sai de uma recta com a PA, a CA, os anos que faltam para os 20 e a força do plantel; deixando de fora um jogador de cada vez, dos 50 e 15 jovens acertam 31 e 6, e ficam a meia estrela 48 e 12. É o mais incerto, sobretudo num plantel fraco. Dos 29 que o jogo põe em 4 a 5, 24 saem iguais.
- Reputação: meia estrela por cada mil da reputação mundial, 20 de 20 no plantel forte. Não se conferiu no fraco.
- As estrelas prateadas do jogo (jovens abaixo de meia dourada) saem como meia ou pouco mais.

O ficheiro de importação usa o formato das cópias da app e leva o plantel inteiro do clube. Não precisa de nenhuma cópia. Quem já saiu do clube não vai, porque a app toma por plantel quem vem na data mais recente. Os que faltam não se apagam. A chave da app (ID e data de jogo) evita duplicados.

## Plano

1. **Extractor autónomo.** Feito.
2. **Validar com um save real.** Feito, incluindo posições e clube.
3. **Contratos, salários e empréstimos.** Feito. Um campo só passa a "vai" com 100% de coincidência com o jogo.
4. **Transferências e finanças.** Feito. **Estatísticas da época e historial desde o início da carreira.** Feito.
5. **Importação na app.** Mostra o que muda antes de gravar e separa as carreiras. Feito na 0.125 da app.
6. **Detecção automática.** Feito na 0.8.0 (`src/vigia.rs`): olha para o nome, o tamanho e a hora de 3 em 3 segundos e só lê um save parado há 12. Um save estragado tenta-se três vezes e nunca toca no ficheiro já criado. A carreira fica em `carreira.json`: as outras são ignoradas, também ao abrir, a não ser que o save esteja na pasta do programa.
7. **Passagem para o telemóvel.** Feito na 0.8.0 e na app 0.131, por Wi-Fi (`src/rede.rs`). Uma página https não pode pedir dados a um endereço http da rede de casa, mas pode ir até lá e voltar: o telemóvel abre `http://<PC>:47124/<chave>` e a resposta volta para a app com o JSON comprimido (deflate, base64url) a seguir ao `#`, que o navegador não envia ao site. A app trata-o como uma cópia, com as mesmas verificações e o mesmo resumo.
   - Só responde a endereços privados e a quem tem a chave de 16 caracteres, que vai no código QR e fica em `chave-do-telemovel.txt`. A ligação de casa não é cifrada: quem controlar o router pode ver os dados.
   - `FMHUB_IP` indica o endereço à mão, se uma VPN trocar as voltas.
   - Desde a 0.15.2 o endereço confere-se de 3 em 3 segundos (`rede::Morada`): se mudar, ou se o programa abrir antes de haver rede, o código aparece logo, sem esperar pelo save seguinte. Se a primeira leitura falhar, o telemóvel mostra-o em vez de ficar em "A ler o save".
   - `tests/ligacao.cjs` faz o caminho todo com o programa e a app verdadeiros. A rede é imitada: não prova a firewall do Windows, o Wi-Fi nem a passagem da câmara para a app instalada. Isso foi visto à mão com a 0.15.2, num Windows e num Android (27/12/2026): instalar e emparelhar, save novo, fechar e reabrir, reiniciar os dois, abrir sem internet, PC desligado, PC com outro endereço, e fotografias, notas e históricos iguais no fim.
   - A documentação do Chrome diz que o aviso de http não aparece em endereços locais, e que a autorização de rede local se aplica a pedidos, recursos e iframes. Confirmado num Android real, com a app instalada pelo Chrome (27/12/2026).
   - Página no PC (0.16.0, `src/painel.rs`): `http://127.0.0.1:47124/pc/<chave>`, só para ligações de dentro do PC. A janela preta fica aberta de propósito: um programa sem assinatura, escondido e a usar a rede parece malicioso aos antivírus.
   - A chave e a carreira ficam em `%LOCALAPPDATA%\FM HUB Sync`. Escolher um save na página vale mais do que um que já esteja na pasta do programa.
   - Endereço com o nome do PC (`<nome>.local`), para o código não mudar: ensaiado num Android real em 27/12/2026 e não abriu, enquanto o código normal, com o mesmo programa e a mesma porta, abriu. Saiu da página; em vez disso explica-se a reserva de endereço no router.
   - Botão "Atualizar" (0.17.0, `src/actualizar.rs`): é a página, e não o programa, que descarrega `fmhub-sync.exe` do site e o entrega ao programa por POST. O programa confere o SHA-256 de `versao.json`, corre o ficheiro com `versao`, só aceita um número maior, troca os nomes (`-anterior` fica ao lado) e abre o novo. Um pedido só vale se vier do próprio PC e da própria página (`Origin`): a chave do código QR não chega, porque quem a tivesse podia fazer correr um programa neste PC.
   - Sem assinatura, a confiança é a de quem controla a conta do GitHub, como ao descarregar o .zip. O passo seguinte seria assinar os ficheiros com uma chave fora do repositório.
   - **Ligação direta** (0.21.0, app 0.255). O Chrome 142 e seguintes, o Edge e o Samsung Internet deixam uma página https pedir dados a um endereço http da rede de casa, com autorização (`targetAddressSpace: 'local'`). A app pede `/<chave>/dados`, que traz de cada imagem só o ID e a versão, e depois `/<chave>/imagens` com as que lhe faltam, 40 de cada vez. O programa só responde à origem da app. A política de segurança da app abre só a porta 47124. Sem autorização, ou com um Sync antigo, segue pelo endereço, como antes, com as imagens a 160 píxeis até 1,3 MB.
   - Ensaiado no Chromium com as regras verdadeiras de rede local, política de segurança e conteúdo misto, um save real e 634 imagens inventadas: 1 segundo até ao resumo e 0,2 na segunda vez. Falta um Android e um Windows verdadeiros.
   - **Imagens** (`src/caras.rs`). `person/<ID>/portrait` e `club/<ID>/logo`. Dois clubes com o mesmo nome ficam sem emblema. De outro FM não se aceitam jogadores com ID a partir de 2 000 000 000, que são criados em cada carreira. Falta: o `icon` dos clubes, provas, equipamentos, estádios e o ficheiro de imagens do FM26 e do FM27.
8. **Mais saves e versões.** Pelo menos mais dois saves de FM24 antes de o dar como compatível, e só depois FM26 e FM27.

### Não misturar carreiras

- Com uma cópia na pasta, o programa recusa se os jogadores não coincidirem pelo nascimento.
- Desde a 0.125, a app guarda cada carreira numa base de dados própria: `fmclubhub` (a de sempre, sem migração) e `fmclubhub-…`. A identificação do save fica em `definicoes.carreira.ids` e vai na cópia, no campo `carreira` do topo. A lista em `localStorage` (`fmhub.carreiras`) é só um índice: refaz-se a partir das bases.
- Ficheiro com `carreira.id` conhecido: vai para a carreira que o tem, mesmo com outra aberta. Com um `id` novo: a app pergunta. Se o `id` e os jogadores (clube ou nascimentos) disserem ambos que é outra, juntar não é opção. Se só o `id` for diferente, propõe carreira nova mas deixa juntar.
- Exportações HTML e cópias antigas não trazem `id`: vale o aviso pelo clube e pelos nascimentos, com a carreira nova como proposta.
- Mudar de carreira recarrega a página, para nenhum ecrã ficar com escolhas da outra.

O OCR, a importação HTML e a introdução manual mantêm-se.

## 0.17.2: quando corre mal

- O relatório da página passa a levar o motivo. Nas mensagens, o que for nome de save, clube ou pasta vai entre «» (`sem_nomes` tira-o do relatório). Uma mensagem nova com um nome tem de seguir a regra.
- Um erro interno a ler um save (`protegido`) já não fecha o programa: fica o aviso na página, com o ficheiro e a linha, sem a frase do erro, que pode levar texto do save.

## Por resolver

- Bases de dados editadas com dois IDs.
- Arredondamento ainda sem print: parte dos milhões.
- Assinatura do `.exe`: sem ela o Windows pode avisar ou bloquear. Precisa de um certificado. Nunca aconselhar a desligar protecções.

**Contratos sem data de fim** (27/12/2026, um save inglês de divisão não profissional). Os 12 do plantel sem salário têm todos um só contrato com o clube, com o fim em 1900 (não há). O salário no save é 0 na maioria e um valor pequeno nos outros; 8 têm também o valor do jogador a 0. Print do plantel conferido: o jogo mostra «-» em Expira, «N/D» no salário a zero, o salário do save nos outros (300 libras dá 350 € p/s, 50 dá 60) e «0 €» no valor a zero. O Sync sai igual e escreve o motivo (`falta_no_contrato`, na app «Falta no contrato»).

### Capitão e jogos um a um (28/12/2026)

- **Capitão** (`tacticas::capitaes`). No bloco da equipa em `tactics_man.dat`, a seguir aos 26 escolhidos: `3a 00 · u32 n · n × (02 · u32 pessoa)`. O primeiro é o capitão e o segundo o subcapitão (dois saves, confirmado pelo utilizador no jogo). A seguir há outra lista e um valor solto que não se usam: num save o solto aponta para o terceiro da lista.
- **Jogos um a um** (`src/jogos.rs`). Em `game_db.dat`, cada jogador traz os últimos 20 jogos por equipa, com data, adversário, prova e minutos. Os minutos de 3 jogadores somam os da época, ao minuto.
- **Final da Liga dos Campeões.** O adversário vem da lista das taças; a final é o último jogo entre as duas equipas em Maio ou Junho. Só sai com pelo menos 11 em campo: a lista deixa cair os jogos antigos, e o Sync tem de correr poucas semanas depois. **Não ensaiado num save com uma final ganha.**
- Na saída: `capitao` (1 ou 2) no print do jogador e um registo `final` em `historia`, que a app ainda não conhece.

### Torneios de selecções (Sync 0.19.3)

- Os últimos 20 jogos de cada jogador por equipa (`src/jogos.rs`) incluem os da selecção, com o número da prova. Fases finais reconhecidas: 633 Mundial, 635 Europeu, 636 Copa América, 637 CAN, 116 Taça Asiática, 316 Gold Cup (conferido pelos vencedores em `comp_history_dt`).
- Sai no print de quem é do plantel: `torneios: [{ano, nome, jogos}]`; `jogos` 0 é convocado que não entrou. Só há os últimos anos: a app tem de juntar aos que já tinha.
- Num save de FM24 de 2035: 19 de 71 jogadores com torneios (Mundial 2034, Gold Cup 2033 e outros). Num save de 2026, mais pequeno, não havia nenhuma lista de selecção.

## FM27 (Sync 0.20.0)

Primeiro dia: conferido num save 27.2.1 contra três ecrãs (plantel com contratos, ficha e contrato de um jogador).

A meio da época (29/12/2026 no jogo): estatísticas da época, finanças, classificação e lesões conferidas contra o fmsave 0.26.1 (as estatísticas, 246 linhas iguais em 246) e não contra o jogo.

- Atributos, identidade e contratos lêem-se como no FM24. A moeda chama-se «Euro», e não «European Euro».
- Cláusulas: há um zero a mais antes da lista por competição. A lista preenchida ainda não foi vista, e não se aceita.
- Quem está emprestado tem o contrato com o clube marcado `01 00 00 00`.
- Estatutos vistos por inteiro: 7 «Jogador Secundário», 9 «Reserva de Emergência», 15 «Guarda-redes Titular». Faltam 10, 13 e 17.
- Camisola: a data que no FM24 é 1/1/1900 pode ser outra.
- Época: linha de 155 bytes. Historial: linha de 168 bytes, versão 7. O save não traz as épocas de antes da carreira, por isso não há total da carreira.
- Finanças: há 4 bytes a menos antes do orçamento de salários e uma data vazia a mais antes do saldo.
- Lesões: `injury_manager.dat` versão 8, com 8 bytes de fecho; cada lesão no jogador começa por 03.
- Classificação: um bloco por equipa nos `comp_N.dat` (formato em `src/tabela.rs`). Só as ligas.
- Valor: u32 em libras no byte 93 do registo (no FM24 é o 92). Conferido em 21 jogadores contra o ecrã, que mostra um intervalo: o valor cai dentro ou a menos de 10% da largura dele. Os limites do intervalo não estão no registo.
- Transferências: procurado a 29/12/2026 com o ecrã (19 entradas, 26 saídas), e não encontrado. As verbas exactas aparecem nas notícias, nos recordes do clube (`tc_record_man.dat`) e em tabelas por pessoa; o `transfer_man.dat` tem, no fim, registos `para · de (índices de clube) · data · tipo · pessoa`, mas só 12 do clube.
- De fora até serem conferidos com prints: transferências, tácticas, capitães, palmarés, prémios individuais, antigos jogadores e olheiros. O `transfer_man.dat` não tem os registos na forma do FM24.
- Caras e moeda diferente de euro não estão tratadas.
- Calendário (0.24.0): o mesmo `fix_man.dat`, com marcador 0x1f, 16 bytes por golo na lista e o resultado a poder começar 54 bytes depois do registo anterior. O lugar dos adversários sai dos blocos por equipa do `comp_N.dat`. Conferido contra o fmsave 0.26.2 (51 jogos iguais, 31 com resultado) e, nos jogos da liga, o lugar contra a tabela (34 em 34). Falta conferir contra o jogo.

### 0.29.0 (31/12/2026), conferido contra ecrãs do jogo

- **Capitães:** a lista é a do FM24 com a marca `44 00` (`tacticas::capitaes`). Os dois conferidos.
- **Pódios:** o formato do FM24. Os vencedores e vencidos reais da liga, taça, supertaça e taça da liga batem com o ecrã do historial do clube.
- **Troféus:** o `tc_record_man.dat` já não diz de quem é cada lista. A das ligas é a única que acerta nos resultados reais (92 épocas); a das taças não se achou e não é precisa: troféus e finais perdidas saem dos pódios desde 2026. Ainda não visto com uma época acabada.
- **Conferido no ecrã:** tabela da liga (18 equipas), calendário e resultados, finanças do mês, lesões, jogos, golos, assistências e nota de sete jogadores.
- **Táticas:** o bloco da equipa vem sem escolhidos e sem táticas. Em `tactics_man.dat` há 19 táticas com marca `22 44 00 1b 02 00 01` (nome em +8, mentalidade 14 bytes depois do nome; lugares `44 00 02`, papel em +18, uma entrada por fase), e nenhuma tem os papéis do ecrã.
- **Transferências:** voltaram a não se achar (datas, verbas e número de pessoa).

### 0.32.0 (31/12/2026): transferências, listas e olheiros no FM27

Dois saves da mesma carreira (29/12/2026 e 14/1/2027), com prints.

- **O que faltava era um byte.** O registo de `transfer_man.dat` começa por `07` (FM24: `06`) e o bloco de `scout_man.dat` também (FM24: `04`). O resto é igual. Vale a pena tentar o mesmo nos ficheiros que ainda não se leem (prémios).
- Conferido: uma venda (valor e valor com objetivos) e um empréstimo, com datas; a lista preferencial (3 em 3); a mentalidade «Positiva» e o onze com «AvR».
- As transferências que o jogo mostra no dia 6/7/2026 (arranque) não estão em `transfer_man.dat`.
- A fila do ecrã «Observação» (quem está para ser observado) não se lê: só vêm os relatórios feitos.
- Mentalidade: o byte 14 depois do nome (4 equilibrada, 5 positiva). O byte 12 não muda.
- Papéis sem bola: na segunda entrada, 8 bytes depois do último `02 02 02 · 8 zeros · ff` (GRL 1, DC 3, DL 9, MC 20, MOT 32, MAE 36, AE 43). Os 11 batem com o ecrã.
- Prémios: os ficheiros e os números dos prémios são os do FM24 (os vencedores de 2025 são os reais).
- Castigos (`src/castigos.rs`): formato do fmsave. O único caso do clube nestes saves é da equipa B, que não entra na exportação.
- Historial de antes da carreira: ver a secção seguinte.

### 0.37.0 (2/1/2027): o historial de antes da carreira vem da base de dados do jogo

- Está em `shared/data/database/db/2700/2700_fm` (`pl_hist_index.dat`, `pl_hist_id.dat`, `pl_hist_dt.dat`), na instalação do FM27. Formato no topo de `src/base_do_jogo.rs`. As linhas são as do save com mais 4 bytes no fim. São 648 329 pessoas e 5,7 milhões de linhas.
- **Conferido** com prints do separador Carreira de três jogadores: anos, clubes, jogos, golos e empréstimos iguais. Os valores de compra podem ser mais baixos do que no ecrã (num deles 15,3 contra 16,25 milhões de libras), como já acontecia no FM24.
- Uma pessoa que já tenha lista no save usa a do save. Linhas a partir de 2026 não saem: são da carreira.
- Procura-se no Steam (incluindo as outras bibliotecas), na Epic e na Xbox. Só o Steam foi visto num PC verdadeiro; os outros dois caminhos vêm de guias da internet. `FMHUB_JOGO` indica a pasta à mão.
- Usa-se a pasta com o número mais alto da edição (2700, 2710…). A instalação do FM27 também traz as bases do FM23, FM24 e FM26, sem uso aqui.
- Os ficheiros do jogo nunca entram no repositório: os testes usam uma base inventada.

### 0.33.0 (31/12/2026): historial de antes da carreira no FM27

- **O formato é o do FM24** (`pl_hist_dt.cmt`, `pl_hist_ls.dat` e a tabela IDU → lista em `game_db.dat`); só muda o tipo, que traz mais 0x40. Já se lê.
- **A meio da primeira época só lá estão três jogadores**, nenhum do clube. Num deles as épocas batem com a carreira real, ano a ano, valores incluídos.
- **O resto não está no save.** Num save do FM24 do primeiro dia o ficheiro também está vazio, e no de 2035 tem 10 761 listas: o jogo mostra o que está na base de dados instalada e só mais tarde o escreve no save. Não se sabe quando; o mais provável é na passagem de época. Por confirmar com um save do FM27 da segunda época.
- **Procurado e não achado,** com três jogadores de carreira conhecida: jogos por época a passo fixo (até 640 bits, para a frente e para trás, em 7 e 8 bits, nas duas ordens de bits; testado com valores plantados), e jogos com golos a distância fixa do número de pessoa ou do ID, uma ocorrência por época.
- `match_stats_cfg.dat`, o segundo bloco sem nome, `award_man.dat` e `transfer_man.dat` têm blocos zstd lá dentro. Também foram abertos: nada de épocas antigas. A procura por bits não correu em `news.dat`, `tc_record*`, `press*` e `weather*`.

### Cores dos equipamentos (31/12/2026): não achadas no save do FM27

- Os registos do clube e da equipa em `game_db.dat` não mostram campo de cor: nos clubes pequenos o registo é curto (150 a 260 bytes) e tem só nomes, reputações, prémios e rivais.
- Procurado em todos os ficheiros e nos blocos zstd, com 22 clubes vermelhos e 20 azuis: cor (RGB e BGR de 24 bits, 555, 565) ou código de 1 byte até 300 bytes de cada referência ao clube ou à equipa. O melhor resultado foi 0,87 em 2, espalhado por blocos sem relação; com cores plantadas o teste dá 2,0. Também uma tabela por ordem de clube ou de equipa, com passo de 2 a 48 bytes: no máximo 30 em 42.

**A saída foi o kitpack.** `caras.rs` lê `team/<ID>/kits/home` (ou `club/<ID>/kits/home`) e manda a imagem 2D do nosso clube em `#k|<nome>`. A app não a mostra: só lhe tira as cores para o modo dinâmico. Ensaiado com um pacote inventado; falta um verdadeiro.

### 0.31.0 (31/12/2026): táticas no FM27

Um segundo save do mesmo dia já traz o onze (26 escolhidos no bloco da equipa) e a tática; no primeiro o bloco vinha vazio. Formato no topo de `src/tacticas.rs`. Onze, posições, lados, mentalidade equilibrada e os onze papéis com bola batem com o ecrã. Sem bola não sai: a app só tem um papel por lugar. Outras mentalidades e outros papéis ficam vazios até se verem.

### 0.38.0 (2/1/2027): palmarés de qualquer país

- `comp_history_dt.cmt` traz os pódios reais desde o século XIX (ano de início 0). O número da prova liga-se ao nome pela base do jogo: `server_db.dat` (`ff · u32 número · u32 UID · u32 UID · 00 00 00`) e `lang_db.dat` (`u32 UID · 3 × (u32 n · texto · 1 byte)`, uma secção por língua; a portuguesa reconhece-se por «Polónia»). Código em `src/base_do_jogo.rs`. Num save do FM27, 3603 de 3608 provas ficam com nome.
- `palmares::titulos(save, equipa)` serve para qualquer equipa. Os de antes da carreira vão à app no registo `historial`, que não conta para conquistas.
- Por ler, e já confirmado que o fmsave 0.26.3 lê nestes saves: equipa técnica (`readers/staff.py`), estádio (`readers/stadiums.py`) e instalações (`readers/facilities.py`).

### 0.39.0 (2/1/2027): campeão fora de Portugal e Inglaterra

Na época da carreira, o jogo nem sempre põe o campeão da liga em `comp_history_dt` (visto num save com a Ligue 1 2026/27 ganha). A lista das ligas do clube tem a linha, com o lugar: sai como classificação e, em 1.º, como troféu. Os títulos das camadas jovens ficam de fora.

## Emblemas trocados (0.22.1)

O mapa de nome para ID dos clubes usava o `uid` do leitor de origem, que é o do clube anterior. Cada clube levava o emblema de outro, o nosso incluído. Agora usa o da entrada seguinte, e os emblemas dos outros passaram de `#c|nome` para `#e|nome`, para a app largar os errados que já estavam guardados.

## Calendário e tabela completa (0.22.0)

- **Calendário:** `rgman/fix_man.dat`; formato em `src/calendario.rs`. Traz os jogos já marcados e, antes de cada jogo jogado, o resultado. Conferido em dois saves do FM24: os jogos da liga dão a tabela certa (J, V, E, D e golos).
- **Prova de cada jogo:** fase → prova na tabela de fases do `game_db.dat`. O nome vem dos pódios (`palmares::nomes`); os particulares ficam sem nome.
- **Adversários:** lugar na liga (`tabela::lugares`) e forma (últimos 5 oficiais, do mesmo `fix_man.dat`). Um 0-0 não tem lista de golos. Com os jogos de liga de cada equipa refaz-se a tabela certa (18 em 18, em dois saves).
- **Tabela completa:** sai se se souber o nome de todas as equipas.
- **Por confirmar:** prolongamentos, penáltis e o FM27 contra o jogo.

`outros`, no registo do calendário, são os jogos oficiais já jogados esta época pelas equipas da liga e pelos nossos adversários (casa, fora, golos, prova). Conferido num save FM24: as tabelas das 18 equipas, refeitas a partir deles, batem certo com a classificação.

## Validação com os saves reais (Sync 0.24.0, 30/12/2026)

Três carreiras de FM24 (uma longa, de ~170 mil pessoas; uma inglesa de divisão baixa; uma no primeiro dia com equipa B). Todas lêem sem erros.

- Importar na app: repetir não muda nada; cada carreira fica na sua base e volta a entrar nela, sem misturar jogadores nem história.
- Actualizar de um ficheiro feito por um Sync mais antigo para o actual: nada se perde; juntam-se a classificação e o calendário. Só muda o `quando`, que é a data do ficheiro do save.
- Não há um save de FM27 entre estes: o FM27 desta versão só está conferido pelos testes com dados inventados.

Falta ler ou provar no FM24: 4 tipos de cláusula (1, 4, 12, 17; faltam prints de contratos), pontos retirados na classificação, prolongamentos e penáltis, equipa do ano da liga, final europeia ganha, moedas que não sejam euro nem libra.

## Moeda da carreira (30/12/2026)

- O save guarda o dinheiro em libras. Quem joga em libras escolhe-o na página do PC (ou `--libras`): o Sync não converte, arredonda com os mesmos passos e escreve «£». A escolha fica em `moeda.txt`, ao lado da chave. O programa não sabe descobrir sozinho a moeda da carreira.
- Conferido com 16 pares de ecrã (os mesmos contratos em euros e em libras, FM27): todos batem certo com uma só taxa e a tabela `PASSOS`. Falta correr sobre esse save e comparar.
- O ficheiro leva `carreira.moeda = {simbolo, euros_por_libra}`. A app usa o símbolo nos seus totais e converte pela taxa os valores antigos guardados na outra moeda.


## Carreiras, pastas e leituras por entregar (0.34.0, 01/01/2027)

- **Identificação da carreira no FM27.** Até à 0.33.0 saía vazia. A data de criação está em `game_info.dat` 30 bytes depois da versão (FM24: 50). É igual em quatro saves de uma carreira, com duas datas de jogo. Falta um save de outra carreira do FM27 para a ver mudar.
- **Outra carreira.** Com os dois IDs, só eles contam: duas carreiras no mesmo clube já não se confundem. Sem um deles, vale o clube.
- **Pastas.** `OneDrive*`, os Documentos que o Windows indica (`SHGetKnownFolderPath`) e uma pasta posta à mão na página (`pasta-dos-saves.txt`, ao lado da chave).
- **Leituras por entregar** (`src/leituras.rs`). O ficheiro novo leva os registos e perfis das datas anteriores que estavam no que substitui, até 24 (12 na 0.34.0), só com o mesmo ID e a mesma moeda. Datas à frente da nova saem, porque a pessoa voltou atrás no jogo. Da `historia`, só as finais, que o save esquece. Cada data ocupa cerca de 40 KB. Pelo endereço, as mais antigas saem até caber. A app descarta as datas que já tem ou que a pessoa apagou.

## Aviso, confirmação e saves antigos (0.35.0, 01/01/2027)

- **`GET /<chave>/novo`** devolve a marca da leitura (hora do save, número de datas e versão do Sync) e a data do jogo. A app compara com a última que recebeu (`fmhub.pcVisto`), ao abrir e de minuto a minuto enquanto o PC responder. Só pergunta com a autorização de rede já dada.
- **`POST /<chave>/recebido`**, com a marca, depois de a app gravar. A página diz quando e em que aparelho. Pelo endereço (iPhone, Firefox) não há confirmação.
- **Saves antigos** (`anteriores`, em `main.rs`). Abre até 80 saves; só lê por inteiro os que têm a mesma data de criação da carreira e uma data de jogo que falta. Da `historia` só vêm as finais. Com três saves do FM27 e um do FM24, 4 segundos.

## FM20 (Sync 0.26.0 e 0.27.0)

Um save 20.4.4, conferido contra ecrãs da mesma data: lista do plantel, três perfis (um guarda-redes), um contrato e as finanças.

- **Contentor:** versão 7 e um fluxo zlib por ficheiro (byte 0x19 = 1). O diretório é igual. Os ficheiros começam por `02 01` em vez de `03 01`.
- **Jogador:** o registo do FM24 com o cabeçalho 4 bytes mais curto (`header_len` 15) e uma só data. Atributos, identidade, valor, altura e peso iguais.
- **Nomes:** os três números sem os bytes de separação. Personalidade a +13.
- **Clubes:** o nome vem depois de uma parte de tamanho variável e os números das equipas logo a seguir ao nome curto (`clubs::locate_fm20`).
- **Contratos:** `n` em `k+13`, acontecimentos começados por 02, `w` sem o tipo e sem o zero. `01 FF FF FF` é o contrato com o clube de quem está emprestado. De quem nos está emprestado, o ecrã mostra o salário e o fim do empréstimo. Cláusulas em `contratos::condicoes_fm20`; a 27 (rescisão para clubes na Liga dos Campeões) ainda não sai.
- **Camisola:** como no FM24, sem o byte a seguir à data 1/1/1900.
- **Finanças:** no início do registo do clube (`financas::ler_fm20`). Lucro do mês, desta época e da passada batem ao euro. Saem só as parcelas conferidas: bilheteira, salários de jogadores e prémios.
- **Lesões (0.27.0):** `injury_manager.dat` é a versão 7 com um byte a mais antes da primeira lista. Na ficha, a lesão começa por `01`, há dois bytes entre o tipo e o «foi num jogo» e os bytes do jogo são 23. Nomes, duração e datas conferidos com o departamento clínico.
- **Táticas e capitães (0.27.0):** formato em `src/tacticas.rs`. Onze, papéis, tarefas, mentalidade e capitães conferidos com o ecrã. O papel do bit 3 é «Ala» (`Al`), também no FM24 (confirmado pelo Gonçalo a 30/12; estava como «AI»).
- **Transferências (0.27.0):** registo do FM24 começado por `02`, com 56 bytes. Datas, valores e valores com objetivos da época conferidos.
- **Estatísticas da época (0.27.0):** na ficha do jogador, `14 01 · u32 equipa · u32 n (até 20)` e um registo por jogo (`src/jogos_fm20.rs`). Só há os últimos 20 jogos de cada equipa: se a lista estiver cheia e o primeiro já for desta época, não sai nada. Só a equipa A.
- **Índices (0.27.0):** os pares `_ls.dat`/`_dt.cmt` têm um byte a mais no cabeçalho e o índice guarda o próprio byte de cada linha, sem somar o anterior.
- **Palmarés (0.27.0):** pódios de `comp_history_dt.cmt` com 54 bytes; as provas reconhecem-se pelo número (os resultados reais param em 2019). Os sete troféus e finais do ecrã batem.
- **Tabela, calendário e resultados (0.27.0):** `rgman`, como no FM24. O caminho das ligas usa `\`; o marcador dos jogos é 0x14 e há um 0xff a mais depois dos golos da casa; o registo que dá o número da prova é mais curto.
- **Historial e antigos (0.27.0):** linhas de 96 bytes, com o começo igual ao das do FM24. Conferido com um jogador (sete épocas) e com quatro antigos. As épocas de antes da carreira não vêm.
- **Por ler:** olheiros e listas preferenciais, prémios, cláusula 27. Da equipa B não saem as estatísticas da época em curso. Antigos sem clube parecem ficar de fora.

## Inglês na janela e no telemóvel (0.36.0, 02/01/2027)

- `src/idioma.rs` traduz a janela preta (`diga!` em vez de `println!`) quando o Windows não está em português, e as páginas do telemóvel pelo `Accept-Language`. Usa também o `EN` de `painel.html`. O relatório fica em português.
- A página do PC, sem escolha feita, abre na língua do navegador.
