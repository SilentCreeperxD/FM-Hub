# FM HUB Sync (experimental)

Lê um save do Football Manager 2024 ou 27 (no 27 ainda sem transferências, táticas, troféus nem olheiros) no computador e prepara os dados para o FM HUB. O save só é lido, nada sai do computador e a extracção não usa inteligência artificial.

É um programa à parte: não altera a app. O estado, as decisões e o plano estão em [NOTAS.md](NOTAS.md).

## Usar no Windows

1. Pôr `fmhub-sync.exe` numa pasta e abrir com duplo clique. Abre-se uma página no navegador com o estado, o código para o telemóvel e a lista de saves. Usa o mais recente da pasta do jogo, ou um `.fm` que esteja na mesma pasta.
2. Fica um `importar-no-FM-HUB.json` com o plantel inteiro do clube do treinador. Na app, em Dados, carrega-se como uma cópia: junta-se ao que já existe.

**Equipamento principal:** se houver um kitpack na mesma pasta `graphics`, vai a imagem 2D do teu clube, só para a app lhe tirar as cores do modo dinâmico.

**Caras e emblemas:** vão com os dados, tirados, por ordem, de `%USERPROFILE%\Cfm_caras`, da pasta `graphics` do FM do save, das dos outros FM (menos para jogadores criados pelo jogo, que não são os mesmos) e do ficheiro de imagens do FM24 instalado pelo Steam. `FMHUB_CARAS` indica outra pasta ou ficheiro.

Não precisa de uma cópia da app. Se houver uma na pasta (`fmhub-....json`), serve só para conferir e para recusar um save de outra carreira.

Pela linha de comandos, `fmhub-sync ajuda` mostra as opções. `--saida` com `--investigar` cria um ficheiro para estudar o formato, com os registos em bruto, incluindo o que o jogo esconde. **Todos os ficheiros criados são privados: não os pôr neste repositório.**

## Compilar e testar

    cd sync
    cargo test                       # leitor, identidade e conversão, com saves inventados
    node tests/app.cjs               # importa o resultado na app verdadeira (precisa do Playwright)
    node tests/ligacao.cjs           # emparelhar, reiniciar, PC desligado e endereço novo, com um navegador a fazer de telemóvel
    node tests/painel.cjs            # a página do PC: estado, escolha da carreira e segunda abertura
    node tests/actualizar.cjs        # o botão "Atualizar": troca o programa por uma versão mais recente
    cargo build --release
    sh empacotar.sh sync.zip         # .zip para Windows, só com o programa e dois textos

Para Windows a partir de Linux: `rustup target add x86_64-pc-windows-gnu`, instalar o mingw-w64 e juntar `--target x86_64-pc-windows-gnu`.

Leitor de saves: [fm-open-scout](https://github.com/YanivGabay/fm-open-scout), licença MIT, em `vendor/`. Projecto independente, sem ligação à Sports Interactive nem à SEGA.
