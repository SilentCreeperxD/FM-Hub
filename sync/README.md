# FM HUB Sync (experimental)

Lê um save do Football Manager 2024 no computador e prepara os dados para o FM HUB. O save só é lido, nada sai do computador e a extracção não usa inteligência artificial.

É um programa à parte: não altera a app. O estado, as decisões e o plano estão em [NOTAS.md](NOTAS.md).

## Usar no Windows

1. Pôr `fmhub-sync.exe` numa pasta com uma cópia da app (`fmhub-....json`).
2. Abrir com duplo clique. Usa o save mais recente da pasta do jogo, ou um `.fm` que esteja na mesma pasta.
3. Fica um `importar-no-FM-HUB.json`. Na app, em Dados, carrega-se como uma cópia: junta-se ao que já existe.

Pela linha de comandos, `fmhub-sync ajuda` mostra as opções. `--saida` com `--investigar` cria um ficheiro para estudar o formato, com os registos em bruto, incluindo o que o jogo esconde. **Todos os ficheiros criados são privados: não os pôr neste repositório.**

## Compilar e testar

    cd sync
    cargo test                       # leitor, identidade e conversão, com saves inventados
    node tests/app.cjs               # importa o resultado na app verdadeira (precisa do Playwright)
    cargo build --release

Para Windows a partir de Linux: `rustup target add x86_64-pc-windows-gnu`, instalar o mingw-w64 e juntar `--target x86_64-pc-windows-gnu`.

Leitor de saves: [fm-open-scout](https://github.com/YanivGabay/fm-open-scout), licença MIT, em `vendor/`. Projecto independente, sem ligação à Sports Interactive nem à SEGA.
