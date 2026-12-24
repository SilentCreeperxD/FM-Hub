# FM HUB

App pessoal para consultar um save do Football Manager 2024 no telemóvel. Sem ligação à Sports Interactive nem à SEGA.

Os dados ficam só no navegador de quem usa a app. Este repositório tem apenas o código: **não enviar cópias JSON, prints, fotografias nem exportações do FM.**

## Publicar uma versão
1. Mudar o número da versão em `index.html` e em `sw.js` (têm de ser iguais).
2. Correr `node testes/testes.cjs` (precisa do Playwright).
3. Enviar para `main`. O GitHub Pages publica a partir daí.

Bandeiras: [flag-icons](https://github.com/lipis/flag-icons), licença MIT.
