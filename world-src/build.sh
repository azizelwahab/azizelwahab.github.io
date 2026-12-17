#!/bin/sh
# Rebuilds Backend City. First run: npm install. Add --fast for a quick, rougher bake.
set -e; cd "$(dirname "$0")"
node src-data.mjs
[ "$1" = "js" ] || { node bake.mjs $1; python3 -c "from PIL import Image; Image.open('/tmp/ground.ppm').save('../world/ground.webp', quality=86, method=6)"; }
npx esbuild app.mjs --bundle --minify --format=iife --target=es2022 --legal-comments=none --outfile=../world.js
npx esbuild gate.mjs --bundle --minify --format=iife --target=es2022 --legal-comments=none --outfile=../gate.js
ls -l ../world.js ../world
