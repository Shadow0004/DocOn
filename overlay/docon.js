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
  const a = window.Native.accent();
  const go = (q) => { location.href = '/editor?locale=en&' + q; };
  // Same hand-off the editor's own History page uses: store the file, then load the editor.
  const input = Object.assign(document.createElement('input'), { type: 'file', hidden: true, accept: '.docx,.xlsx,.pptx,.doc,.xls,.ppt,.csv,.pdf' });
  input.onchange = () => {
    const file = input.files[0]; input.value = '';
    if (!file) return;
    const req = indexedDB.open('document-handoff', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('files');
    req.onerror = () => alert('Could not open the file');
    req.onsuccess = () => {
      const tx = req.result.transaction('files', 'readwrite');
      tx.objectStore('files').put(file, 'pending');
      tx.oncomplete = () => { req.result.close(); go('open=local'); };
      tx.onerror = tx.onabort = () => alert('Could not open the file');
    };
  };
  const svg = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const logo = '<svg viewBox="0 0 108 108" width="28" height="28" aria-hidden="true"><defs><linearGradient id="folioLogo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0B0D1A"/><stop offset=".55" stop-color="#312E81"/><stop offset="1" stop-color="#6366F1"/></linearGradient></defs><rect width="108" height="108" rx="28" fill="url(#folioLogo)"/><path d="M34,25H67A5,5 0,0 1,72 30V71A5,5 0,0 1,67 76H34A5,5 0,0 1,29 71V30A5,5 0,0 1,34 25Z" fill="#fff" opacity=".24"/><path d="M39,30H65L78,43V77A5,5 0,0 1,73 82H39A5,5 0,0 1,34 77V35A5,5 0,0 1,39 30Z" fill="#fff"/><path d="M65,30V39A4,4 0,0 0,69 43H78Z" fill="#C7D2FE"/><path d="M45,44H66V50H51.5V55.5H62V61H51.5V72H45Z" fill="#312E81"/></svg>';
  const I = { word: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7', sheet: 'M4 4h16v16H4zM4 10h16M10 4v16', slide: 'M3 5h18v13H3zM8 9h8v5H8z', scan: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3 3 0 100 6 3 3 0 100-6', pdf: 'M4 5c3-1 6 0 8 2 2-2 5-3 8-2v13c-3-1-6 0-8 2-2-2-5-3-8-2zM12 7v13', open: 'M3 6h6l2 2h10v11H3z', saved: 'M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 100-18', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', plus: 'M12 5v14M5 12h14' };
  const run = { open: () => input.click(), word: () => go('new=docx'), sheet: () => go('new=xlsx'), slide: () => go('new=pptx'), scan: () => window.Native.scan(), pdf: () => window.Native.readPdf(), saved: () => { location.href = '/history?locale=en'; } };
  const h = new Date().getHours();
  const hello = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const card = (key, title, sub, cls) => `<button class="card ${cls}" data-k="${key}"><i>${svg(I[key])}</i><span><b>${title}</b><small>${sub}</small></span></button>`;
  const home = Object.assign(document.createElement('div'), { id: 'folio' });
  home.innerHTML = `<style>
  #folio{--bg:#f4f2f8;--fg:#15131c;--tile:#fff;position:fixed;inset:0;z-index:2147483647;background:var(--bg);color:var(--fg);font:15px system-ui}
  #folio *{box-sizing:border-box;margin:0;padding:0}#folio button{border:0;font:inherit;color:inherit;background:none;transition:transform .15s}#folio button:active{transform:scale(.95)}
  #folio main{height:100%;overflow:auto;padding:28px 20px 190px;scrollbar-width:none;-ms-overflow-style:none}#folio main::-webkit-scrollbar{display:none}
  #folio .top{display:flex;align-items:center;justify-content:space-between;gap:12px}
  #folio .brand{display:flex;align-items:center;gap:10px;font-weight:800;color:${a};letter-spacing:.04em}
  #folio .pill{font-size:12px;font-weight:600;padding:5px 11px;border-radius:99px;background:#0000000d;border:1px solid #00000014;opacity:.75}
  #folio h1{font:300 40px/1.1 system-ui;margin-top:22px;color:inherit}#folio h1 strong{display:block;font-weight:700}
  #folio .date{opacity:.55;margin:10px 0 22px}
  #folio .bento{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  #folio .card{display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;text-align:left;min-height:128px;padding:16px;border-radius:30px;background:var(--tile);animation:rise .45s both}
  #folio .card i{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#fff;color:#15131c}
  #folio b,#folio small{display:block}#folio b{font-size:17px;margin-top:14px}#folio small{opacity:.65;font-size:12px}
  #folio .hero{grid-column:1/-1;min-height:150px;background:#b7a5ff;color:#15131c}
  #folio .tall{grid-row:span 2;background:#ffbe5c;color:#15131c}#folio .lime{background:#e4fb9d;color:#15131c}#folio .pink{background:#ffb1ee;color:#15131c}
  #folio .row{width:100%;margin-top:12px;padding:16px 20px;border-radius:99px;background:var(--tile);border:1px solid #00000014;font-weight:600;text-align:left}
  #folio nav{display:flex!important;position:absolute;left:18px;bottom:20px;gap:6px;padding:7px;border-radius:40px;background:#15131c;color:#fff}
  #folio nav button{display:grid;place-items:center;width:50px;height:50px;border-radius:50%}#folio nav button:first-child{background:#fff;color:#15131c}
  @media(prefers-color-scheme:dark){#folio{--bg:#121116;--fg:#f4f2f8;--tile:#211f29}#folio .pill{background:#ffffff12;border-color:#ffffff1a}#folio nav{background:#23202e;border:1px solid #ffffff1a;box-shadow:0 8px 24px #0008}#folio .row{border-color:#ffffff1a}}
  #folio .fab{position:absolute;right:18px;bottom:20px;width:64px;height:64px;border-radius:22px;background:${a};color:#fff;display:grid;place-items:center;box-shadow:0 8px 24px #0006}
  #folio .cam{position:absolute;right:22px;bottom:96px;width:56px;height:56px;border-radius:18px;background:#ffd8f5;color:#4a1942;display:grid;place-items:center}
  #folio .fab svg{transition:transform .25s}#folio.on .fab{border-radius:50%}#folio.on .fab svg{transform:rotate(45deg)}
  #folio .shade{position:absolute;inset:0;background:#000b;opacity:0;pointer-events:none;transition:opacity .2s}#folio.on .shade{opacity:1;pointer-events:auto}
  #folio .dial{position:absolute;right:18px;bottom:96px;display:flex;flex-direction:column;align-items:flex-end;gap:8px;visibility:hidden}
  #folio.on .dial{visibility:visible}#folio.on .cam{visibility:hidden}
  #folio .dial button{display:flex;gap:12px;align-items:center;height:56px;padding:0 24px;border-radius:30px;background:#e3dcff;color:#21144d;font-weight:600}
  #folio.on .dial button{animation:rise .25s both}
  #folio.on .dial button:nth-last-child(1){animation-delay:0ms}
  #folio.on .dial button:nth-last-child(2){animation-delay:25ms}
  #folio.on .dial button:nth-last-child(3){animation-delay:50ms}
  #folio.on .dial button:nth-last-child(4){animation-delay:75ms}
  #folio.on .dial button:nth-last-child(5){animation-delay:100ms}
  #folio.on .dial button:nth-last-child(6){animation-delay:125ms}
  @keyframes rise{from{opacity:0;transform:translateY(16px)}}</style>
  <main><div class="top"><div class="brand">${logo}<span>FOLIO</span></div><span class="pill">Offline</span></div><h1>${hello}<strong>Let’s get to work</strong></h1>
  <p class="date">${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
  <div class="bento">${card('open', 'Open a file', 'Word, Excel, PowerPoint, PDF', 'hero')}${card('word', 'Document', 'New Word file', 'tall')}${card('sheet', 'Sheet', 'New Excel file', 'lime')}${card('slide', 'Slides', 'New deck', 'pink')}</div></main>
  <nav><button aria-label="Home">${svg(I.home)}</button><button aria-label="Saved documents" data-k="saved">${svg(I.saved)}</button><button aria-label="Read PDF" data-k="pdf">${svg(I.pdf)}</button></nav>
  <div class="shade"></div>
  <button class="cam" aria-label="Scan" data-k="scan">${svg(I.scan)}</button>
  <div class="dial">${[['slide', 'Slides'], ['sheet', 'Sheet'], ['word', 'Document'], ['scan', 'Scan to PDF'], ['pdf', 'Read PDF'], ['open', 'Open file']].map(([k, t]) => `<button data-k="${k}">${svg(I[k])}${t}</button>`).join('')}</div>
  <button class="fab" aria-label="Create or open">${svg(I.plus)}</button>`;
  home.onclick = (e) => {
    const t = e.target.closest('button,.shade');
    if (!t) return;
    if (t.matches('.fab')) return home.classList.toggle('on');
    home.classList.remove('on');
    run[t.dataset.k]?.();
  };
  home.append(input);
  const find = () => [...document.querySelectorAll('button,a')].find((e) => !home.contains(e) && !e.hidden && /continue editing/i.test(e.textContent));
  let added = false;
  let obs;
  const sync = () => { if (!added && find()) {
    added = true;
    obs?.disconnect();
    home.querySelector('main').append(Object.assign(document.createElement('button'), { className: 'row', textContent: '↩ Continue editing', onclick: () => find()?.click() }));
  } };
  document.body.append(home);
  sync();
  if (!added) {
    obs = new MutationObserver(sync);
    obs.observe(document.body, { childList: true, subtree: true, attributes: true });
  }
});

// Saved documents page: hide the website header and footer.
addEventListener('DOMContentLoaded', () => {
  if (location.pathname.startsWith('/history'))
    document.head.insertAdjacentHTML('beforeend', '<style>header.bar,footer.foot{display:none!important}main{padding-top:24px}</style>');
});
