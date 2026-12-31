(() => {
  const seed = window.Native?.accent() || '#6750a4';
  const mix = (p) => `color-mix(in srgb, ${seed} ${p}%, var(--docon-base))`;
  const css = `:root{--docon-base:#fff}
  [class*=theme-dark],[class*=theme-night]{--docon-base:#141218}
  body{--background-toolbar:${mix(8)}!important;--toolbar-header-document:${mix(14)}!important;--toolbar-header-spreadsheet:${mix(14)}!important;--toolbar-header-presentation:${mix(14)}!important;--highlight-button-hover:${mix(16)}!important;--highlight-button-pressed:${mix(30)}!important;--border-toolbar:transparent!important;--highlight-header-tab-underline:${seed}!important}
  .toolbar{font-family:Roboto,system-ui,sans-serif}
  .toolbar .box-tabs .ribtab>a{border-radius:99px;margin:3px 2px;padding:0 14px}
  .toolbar .box-tabs .ribtab.active>a{background:${mix(24)};font-weight:600}
  .toolbar .btn,.toolbar .btn-toolbar{border-radius:12px!important}
  .toolbar .box-panels{border-radius:0 0 20px 20px}
  .dropdown-menu,.modal-dialog,.asc-window{border-radius:16px!important}
  input.form-control{border-radius:8px!important}`;
  const seenDocs = new WeakSet();
  const seenFrames = new WeakSet();
  const hookFrame = (f) => {
    if (!seenFrames.has(f)) {
      seenFrames.add(f);
      f.addEventListener('load', () => style(f.contentWindow));
    }
    style(f.contentWindow);
  };
  const style = (win) => {
    try {
      const d = win?.document;
      if (!d) return;
      if (d.head && !d.getElementById('docon')) d.head.append(Object.assign(d.createElement('style'), { id: 'docon', textContent: css }));
      if (!seenDocs.has(d) && d.documentElement) {
        seenDocs.add(d);
        new MutationObserver((mutations) => {
          if (d.head && !d.getElementById('docon')) d.head.append(Object.assign(d.createElement('style'), { id: 'docon', textContent: css }));
          for (const m of mutations) {
            for (const node of m.addedNodes) {
              if (node.nodeType !== 1) continue;
              if (node.localName === 'iframe') hookFrame(node);
              else node.querySelectorAll?.('iframe').forEach(hookFrame);
            }
          }
        }).observe(d.documentElement, { childList: true, subtree: true });
      }
      d.querySelectorAll('iframe').forEach(hookFrame);
    } catch {}
  };
  style(window);
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => style(window), { once: true });

  // WebView cannot download blob: links, so hand the bytes to Android.
  const send = (a) => {
    if (!window.Native || !a.download || !/^(blob|data):/.test(a.href)) return false;
    fetch(a.href).then((r) => r.blob()).then((b) => {
      const reader = new FileReader();
      reader.onload = () => window.Native.save(a.download, String(reader.result).split(',')[1]);
      reader.readAsDataURL(b);
    });
    return true;
  };
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (!send(this)) click.call(this); };
  addEventListener('click', (e) => { const a = e.target.closest?.('a[download]'); if (a && send(a)) e.preventDefault(); }, true);
})();

// Home screen: drop the website text and add the native tools.
addEventListener('DOMContentLoaded', () => {
  if (!window.Native || !document.getElementById('landing-hero')) return;
  document.head.insertAdjacentHTML('beforeend', `<style>header.bar,footer.foot,main .section,nav{display:none!important}
  #folio{position:fixed;left:16px;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));display:flex;gap:12px;z-index:99}
  #folio button{flex:1;min-height:56px;border:0;border-radius:28px;font:600 16px system-ui;color:#fff;background:${window.Native.accent()}}</style>`);
  const box = Object.assign(document.createElement('div'), { id: 'folio' });
  for (const [label, run] of [['Scan to PDF', () => window.Native.scan()], ['Read PDF', () => window.Native.readPdf()]])
    box.append(Object.assign(document.createElement('button'), { textContent: label, onclick: run }));
  document.body.append(box);
});
