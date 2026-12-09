#!/bin/sh
# Versionnosto (CLAUDE.md › Julkaisu): sh tools/bump.sh VANHA UUSI   esim. sh tools/bump.sh 3.47 3.48
# Päivittää index.html (versio, window.HV, kaikki ?v=), core.js __JSV, main.js __JSV2, boot.js __BJV, style.css --css-v.
cd "$(dirname "$0")/.." && sed -i "s/?v=$1/?v=$2/g; s/versio $1/versio $2/; s/window.HV='$1'/window.HV='$2'/" index.html && \
sed -i "s/window.__JSV='$1'/window.__JSV='$2'/" js/core.js && sed -i "s/window.__JSV2='$1'/window.__JSV2='$2'/" js/main.js && \
sed -i "s/window.__BJV='$1'/window.__BJV='$2'/" js/boot.js && sed -i "s/--css-v:'$1'/--css-v:'$2'/" css/style.css && grep -c "$2" index.html
