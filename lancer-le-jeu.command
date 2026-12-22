#!/bin/sh
# Mac et Linux : nécessite Node.js 18 ou plus récent (https://nodejs.org)
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null || { echo "Installe d'abord Node.js : https://nodejs.org"; read -r _; exit 1; }
[ -d node_modules/ws ] || npm install --omit=dev
node serveur/index.js
