#!/bin/sh
set -e
rm -rf upstream app/src/main/assets
git init -q upstream && cd upstream
git fetch -q --depth 1 https://github.com/ranuts/document f9ffc10acf56a67a981e6f3ba7c0b528734747bd && git checkout -q FETCH_HEAD
corepack enable
pnpm install --frozen-lockfile
# Cleaner editor: compact bars, always-enabled Save, Save As event, no side menu or status bar
sed -i 's/hideRightMenu: true,/hideRightMenu: true, compactToolbar: true, compactHeader: true, forcesave: true, layout: { leftMenu: false, statusBar: false },/' lib/onlyoffice-editor.ts
sed -i 's/onDownloadAs: () => {},/onDownloadAs: () => {}, onRequestSaveAs: (e: unknown) => { window.dispatchEvent(new CustomEvent("folio-save-as", { detail: (e as { data?: unknown })?.data })); },/' lib/onlyoffice-editor.ts
grep -q 'compactToolbar: true' lib/onlyoffice-editor.ts
grep -q 'onRequestSaveAs' lib/onlyoffice-editor.ts
# WebView never gets a service worker controller, so skip the 15 s wait on every open
sed -i "s/if (!worker) return false;/if (!worker || location.hostname === 'appassets.androidplatform.net') return false;/" lib/offline-worker-control.ts
grep -q "appassets.androidplatform.net" lib/offline-worker-control.ts
pnpm run build
cp ../overlay/foliooffice.js LICENSE NOTICE dist/
sed -i 's#<head>#<head><script src="/foliooffice.js"></script>#' dist/index.html dist/editor.html dist/history.html
# Our own start page replaces the project's website, with consistent viewport metadata on Home and Recent
printf '%s' '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover"><title>FolioOffice</title><style>html,body{margin:0;overflow:hidden;background:#121116}</style><script src="/foliooffice.js"></script></head><body><div id="landing-hero"></div></body></html>' > dist/index.html
node -e 'const fs=require("fs");for(const f of ["dist/index.html","dist/history.html"]){const v="<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0, viewport-fit=cover\">";let s=fs.readFileSync(f,"utf8");s=/<meta[^>]*name=.?viewport/i.test(s)?s.replace(/<meta[^>]*name=.?viewport[^>]*>/i,v):s.replace(/<head>/i,"<head>"+v);fs.writeFileSync(f,s)}'
grep -q 'viewport-fit=cover' dist/index.html
grep -q 'viewport-fit=cover' dist/history.html
# Unused on a phone: embed and form viewers, desktop-site extras
rm -rf dist/web-apps/apps/*/embed dist/web-apps/apps/*/forms dist/web-apps/apps/*/mobile dist/social
# Android serves assets without Content-Encoding, so unpack the converter in place
node -e 'const fs=require("fs"),p="dist/sdkjs/common/wasm/x2t/x2t.wasm.br";fs.writeFileSync(p,require("zlib").brotliDecompressSync(fs.readFileSync(p)))'
mkdir -p ../app/src/main && mv dist ../app/src/main/assets
