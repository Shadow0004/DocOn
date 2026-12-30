#!/bin/sh
set -e
rm -rf upstream app/src/main/assets
git init -q upstream && cd upstream
git fetch -q --depth 1 https://github.com/ranuts/document f9ffc10acf56a67a981e6f3ba7c0b528734747bd && git checkout -q FETCH_HEAD
corepack enable
pnpm install --frozen-lockfile
pnpm run build
cp ../overlay/docon.js LICENSE NOTICE dist/
sed -i 's#<head>#<head><script src="/docon.js"></script>#' dist/index.html dist/editor.html
# Unused on a phone: embed and form viewers, desktop-site extras
rm -rf dist/web-apps/apps/*/embed dist/web-apps/apps/*/forms dist/web-apps/apps/*/mobile dist/social
# Android serves assets without Content-Encoding, so unpack the converter in place
node -e 'const fs=require("fs"),p="dist/sdkjs/common/wasm/x2t/x2t.wasm.br";fs.writeFileSync(p,require("zlib").brotliDecompressSync(fs.readFileSync(p)))'
mkdir -p ../app/src/main && mv dist ../app/src/main/assets
