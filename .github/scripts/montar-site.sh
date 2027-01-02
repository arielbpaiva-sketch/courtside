#!/usr/bin/env bash
# Monta a pasta que o GitHub Pages publica.
#   uso: montar-site.sh <pasta da main> <index.html da staging> <pasta de saída>
# A raiz do site sai da main; staging/index.html é o index.html da branch staging (a versão de teste).
# Só entra o que o site usa: servidor do PC, extensão, scripts e vídeo ficam de fora.
set -euo pipefail
main="$1"; teste="$2"; out="$3"

rm -rf "$out"
mkdir -p "$out/staging"
cp "$main/index.html" "$main/sw.js" "$main/manifest.webmanifest" "$main/404.html" "$out/"
for pasta in escudos icons novidades; do cp -R "$main/$pasta" "$out/$pasta"; done
# do histórico só vai o arquivo da automação (corr-*); o wph-* é o que o servidor do PC grava
mkdir -p "$out/historico"
cp "$main"/historico/corr-*.json "$out/historico/"
cp "$teste" "$out/staging/index.html"
touch "$out/.nojekyll"
echo "Site montado em $out:"; (cd "$out" && find . -type f | sort | sed 's/^/  /' | head -60)
