# FM HUB

App pessoal para consultar um save do Football Manager 2024 no telemóvel. Sem ligação à Sports Interactive nem à SEGA.

Os dados ficam só no navegador de quem usa a app. Este repositório tem apenas o código: **não enviar cópias JSON, prints, fotografias nem exportações do FM.**

## Onde mexer
O `index.html` é **montado**: não se edita à mão. O código está em `fonte/`:
- `fonte/pagina.html`: o HTML e o número da versão;
- `fonte/estilo.css`: o aspecto;
- `fonte/js/`: o código, um ficheiro por assunto. É um só script, juntado pela ordem do número no nome.

Depois de mexer em `fonte/`, correr `node testes/montar.cjs`.

## Publicar uma versão
1. Mudar o número da versão em `fonte/pagina.html` e em `sw.js` (têm de ser iguais).
2. Correr `node testes/montar.cjs`: refaz o `index.html` e a impressão digital da política de segurança.
3. Correr `node testes/testes.cjs` (precisa do Playwright).
4. Enviar para `main`. O GitHub Pages publica a partir daí.

O GitHub corre os testes da app e do Sync em cada envio (`.github/workflows/testes.yml`). Não impede a publicação: enviar primeiro para outro ramo e só passar para `main` com os testes certos.
Um tipo novo em `historia` tem de entrar em `historiaOk` e em `tiposHistoria`; a app deixa de fora os que não conhece.

Bandeiras: [flag-icons](https://github.com/lipis/flag-icons), licença MIT.
