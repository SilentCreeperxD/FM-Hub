# Origem

Cópia de `fm_save_parser/` do projecto [fm-open-scout](https://github.com/YanivGabay/fm-open-scout), de Yaniv Gabay, licença MIT (ver `LICENSE`).

- Commit: `f526f4a4fe839296b7a9a47437ba5632b21b2802`
- Copiados: `Cargo.toml` e `src/`. Ficaram de fora os testes com saves reais, o servidor MCP e o leitor em JavaScript.
- Documentação do formato: `FORMAT.md` nesse repositório.

## Alterações do FM HUB

Em `src/container.rs` e `src/version.rs`, assinaladas com "FM HUB patch":

1. Aceita saves sem compressão (byte 0x19 igual a 0).
2. Limita a 64 MB o índice descomprimido.
3. Um cabeçalho estragado dá erro em vez de rebentar.
4. Lê os arquivos de imagens do próprio jogo (data/*.fmf), que cortam cada ficheiro em blocos com o tamanho à frente.
5. Lê saves do FM20: zlib, cabeçalho `02 01`, registo do jogador, nomes e clubes (`layout::FM20`, `clubs::locate_fm20`).
