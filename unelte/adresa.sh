#!/usr/bin/env bash
# Pune adresa publica a site-ului in pagina: canonical, imaginea de distribuire, logo-ul din datele pentru Google.
# Folosire: bash unelte/adresa.sh https://domeniul-tau.md [fisier]
set -euo pipefail
baza="${1:?Scrie adresa site-ului, de exemplu https://domeniul-tau.md}"
baza="${baza%/}"
f="${2:-site/index.html}"
if grep -q 'rel="canonical"' "$f"; then
  echo "Adresa e deja pusa in $f" >&2
  exit 1
fi
sed -i \
  -e "s#content=\"assets/img/og.jpg\"#content=\"$baza/assets/img/og.jpg\"#" \
  -e "s#\"logo\": \"assets/#\"logo\": \"$baza/assets/#" \
  -e "s#</title>#</title>\n<link rel=\"canonical\" href=\"$baza/\">\n<meta property=\"og:url\" content=\"$baza/\">#" \
  "$f"
echo "Gata: $baza/"
