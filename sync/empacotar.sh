#!/bin/sh
# Faz o .zip para Windows: sh sync/empacotar.sh <ficheiro.zip> [programa.exe]
# Leva só o programa e dois textos. Nunca leva cópias, saves nem ficheiros criados.
set -e
[ -n "$1" ] || { echo "Falta o nome do .zip" >&2; exit 1; }
case "$1" in /*) zip="$1" ;; *) zip="$PWD/$1" ;; esac
case "$2" in /*) programa="$2" ;; *) programa="$PWD/$2" ;; esac
cd "$(dirname "$0")"
cargo build --release --target x86_64-pc-windows-gnu
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/FM HUB Sync"
cp target/x86_64-pc-windows-gnu/release/fmhub-sync.exe LEIA-ME.txt "$tmp/FM HUB Sync/"
cargo run -q --release -- licencas > "$tmp/FM HUB Sync/LICENCAS.txt"
(cd "$tmp" && zip -qr novo.zip "FM HUB Sync")
n=$(unzip -Z1 "$tmp/novo.zip" | grep -vc '/$')
[ "$n" -eq 3 ] || { echo "O .zip tem $n ficheiros em vez de 3" >&2; exit 1; }
cp "$tmp/novo.zip" "$zip"
# o botão "Atualizar" da página do PC vai buscar só o programa
[ -z "$2" ] || cp target/x86_64-pc-windows-gnu/release/fmhub-sync.exe "$programa"
sha256sum "$zip" target/x86_64-pc-windows-gnu/release/fmhub-sync.exe
