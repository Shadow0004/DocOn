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

// Own home screen laid over the editor project's website.
addEventListener('DOMContentLoaded', () => {
  if (!window.Native || !document.getElementById('landing-hero')) return;
  const accent = window.Native.accent();
  const go = (type) => { location.href = '/editor?locale=en&new=' + type; };
  const open = () => [...document.querySelectorAll('button,a')].find((e) => !home.contains(e) && e.textContent.trim() === 'Open a file')?.click();
  const home = Object.assign(document.createElement('div'), { id: 'folio' });
  home.innerHTML = '<style>#folio{position:fixed;inset:0;z-index:2147483647;overflow:auto;padding:56px 20px 24px;background:#07070b;color:#f4f4f8;font:16px system-ui}#folio h1{font-size:34px;margin:0 0 4px}#folio p.sub{margin:0 0 24px;font-size:13px;opacity:.6}#folio div.g{display:grid;grid-template-columns:1fr 1fr;gap:12px}#folio button{min-height:104px;border:1px solid #ffffff1a;border-radius:24px;background:linear-gradient(145deg,#ffffff14,#ffffff05);color:inherit;font:600 16px system-ui;text-align:left;padding:18px}#folio button.w{grid-column:1/-1;background:' + accent + '}#folio button.c{grid-column:1/-1;min-height:64px;background:linear-gradient(145deg,#ffffff1e,#ffffff0a);border-color:' + accent + '}</style><h1>FolioOffice</h1><p class="sub">v0.2.2 · Offline</p><div class="g"></div>';
  const grid = home.lastChild;
  for (const [label, run] of [['Open a file', open], ['New Word', () => go('docx')], ['New Excel', () => go('xlsx')], ['New PowerPoint', () => go('pptx')], ['Scan to PDF', () => window.Native.scan()], ['Read PDF', () => window.Native.readPdf()], ['Saved Documents', () => { location.href = '/history?locale=en'; }]])
    grid.append(Object.assign(document.createElement('button'), { textContent: label, onclick: run, className: label === 'Open a file' ? 'w' : '' }));
  document.body.append(home);

  const findContinue = () => [...document.querySelectorAll('button,a')].find((e) => !home.contains(e) && !e.hidden && getComputedStyle(e).display !== 'none' && /continue editing/i.test(e.textContent || ''));
  let contBtn = null;
  const syncContinue = () => {
    const target = findContinue();
    if (!target || contBtn) return false;
    contBtn = Object.assign(document.createElement('button'), {
      textContent: 'Continue Editing',
      className: 'c',
      onclick: () => findContinue()?.click(),
    });
    grid.prepend(contBtn);
    return true;
  };
  if (!syncContinue()) {
    const obs = new MutationObserver(() => { if (syncContinue()) obs.disconnect(); });
    obs.observe(document.body, { childList: true, subtree: true });
  }
});
