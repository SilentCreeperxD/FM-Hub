# FM HUB Sync (experimental)

Lê um save do Football Manager 2024 no computador e prepara os dados para o FM HUB. O save só é lido, nada sai do computador e a extracção não usa inteligência artificial.

É um programa à parte: não altera a app. O estado, as decisões e o plano estão em [NOTAS.md](NOTAS.md).

## Usar no Windows

1. Pôr `fmhub-sync.exe` numa pasta com uma cópia da app (`fmhub-....json`).
2. Abrir com duplo clique. Usa o save mais recente da pasta do jogo, ou um `.fm` que esteja na mesma pasta.
3. Fica um `ENVIAR-resultado.json` com a extracção, a comparação com a cópia e material de investigação. **É privado: não o pôr neste repositório.** Traz os registos dos jogadores em bruto, incluindo o que o jogo esconde, por decifrar.

Pela linha de comandos, `fmhub-sync ajuda` mostra as opções. O ficheiro para importar na app é outro, só com campos validados:

    fmhub-sync extrair carreira.fm --copia fmhub.json --app importar.json

## Compilar e testar

    cd sync
    cargo test                       # leitor, identidade e conversão, com saves inventados
    node tests/app.cjs               # importa o resultado na app verdadeira (precisa do Playwright)
    cargo build --release

Para Windows a partir de Linux: `rustup target add x86_64-pc-windows-gnu`, instalar o mingw-w64 e juntar `--target x86_64-pc-windows-gnu`.

Leitor de saves: [fm-open-scout](https://github.com/YanivGabay/fm-open-scout), licença MIT, em `vendor/`. Projecto independente, sem ligação à Sports Interactive nem à SEGA.
