# FM HUB

App pessoal para consultar um save do Football Manager 2024 no telemóvel. Sem ligação à Sports Interactive nem à SEGA.

Os dados ficam só no navegador de quem usa a app. Este repositório tem apenas o código: **não enviar cópias JSON, prints, fotografias nem exportações do FM.**

## Onde mexer
O `index.html` é **montado**: não se edita à mão. O código está em `fonte/`:
- `fonte/pagina.html`: o HTML e o número da versão;
- `fonte/estilo.css`: o aspecto;
- `fonte/pc.css`: a disposição em ecrãs de computador (a partir de 1000px);
- `fonte/js/`: o código, um ficheiro por assunto. É um só script, juntado pela ordem do número no nome.

Depois de mexer em `fonte/`, correr `node testes/montar.cjs`.

O site de apresentação está no repositório [fm-hub-site](https://github.com/SilentCreeperxD/fm-hub-site); `/site/` só encaminha para lá.

## Publicar uma versão
1. Mudar o número da versão em `fonte/pagina.html` e em `sw.js` (têm de ser iguais) e reescrever `NOVIDADES` em `sw.js`: é o que a app mostra antes de atualizar.
2. Correr `node testes/montar.cjs`: refaz o `index.html` e a impressão digital da política de segurança.
3. Correr `node testes/testes.cjs` e `node testes/recuperacao.cjs` (precisam do Playwright).
4. Enviar para `main`. O GitHub corre os testes (`.github/workflows/testes.yml`) e só se passarem publica (`.github/workflows/publicar.yml`).

No GitHub, em Settings → Pages → Source, tem de estar **GitHub Actions**. Com "Deploy from a branch" tudo o que entra no `main` é publicado, mesmo com testes falhados.

A publicação junta ao site o Sync para Windows (`FM-HUB-Sync-Windows.zip`), feito na altura com `sync/empacotar.sh`; a app aponta para ele na primeira entrada.

Cada publicação fica marcada com uma etiqueta `publicada/app-X-sync-Y-commit`, e o site diz o mesmo em `versao.json`.

### Voltar a uma versão anterior
Actions → Publicar → Run workflow, no `main`, e escrever a etiqueta `publicada/...` da versão pretendida. É temporário: o próximo envio para `main` com testes certos publica outra vez o `main`, por isso reverter lá o que estava mal. Se a versão nova mudou o número da base de dados (`indexedDB.open` em `fonte/js/02-base-e-leitura.js`), a antiga não a consegue abrir: nesse caso corrigir para a frente.
Um tipo novo em `historia` tem de entrar em `historiaOk` e em `tiposHistoria`; a app deixa de fora os que não conhece.

Bandeiras: [flag-icons](https://github.com/lipis/flag-icons), licença MIT.
Lista GOAT: conquistas dos jogadores reais tiradas da Wikipédia (CC BY-SA); ordem cruzada de listas publicadas (FourFourTwo, Daily Mail, 90min, Daily Sabah, LigaToday, IFFHS, Ranker).
