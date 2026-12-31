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
  const svg = (d, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const logo = '<svg viewBox="0 0 108 108" width="28" height="28" aria-hidden="true"><defs><linearGradient id="folioLogo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0B0D1A"/><stop offset=".55" stop-color="#312E81"/><stop offset="1" stop-color="#6366F1"/></linearGradient></defs><rect width="108" height="108" rx="28" fill="url(#folioLogo)"/><path d="M34,25H67A5,5 0,0 1,72 30V71A5,5 0,0 1,67 76H34A5,5 0,0 1,29 71V30A5,5 0,0 1,34 25Z" fill="#fff" opacity=".24"/><path d="M39,30H65L78,43V77A5,5 0,0 1,73 82H39A5,5 0,0 1,34 77V35A5,5 0,0 1,39 30Z" fill="#fff"/><path d="M65,30V39A4,4 0,0 0,69 43H78Z" fill="#C7D2FE"/><path d="M45,44H66V50H51.5V55.5H62V61H51.5V72H45Z" fill="#312E81"/></svg>';
  const I = { word: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7', sheet: 'M4 4h16v16H4zM4 10h16M10 4v16', slide: 'M3 5h18v13H3zM8 9h8v5H8z', scan: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3 3 0 100 6 3 3 0 100-6', pdf: 'M4 5c3-1 6 0 8 2 2-2 5-3 8-2v13c-3-1-6 0-8 2-2-2-5-3-8-2zM12 7v13', open: 'M3 6h6l2 2h10v11H3z', saved: 'M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 100-18', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', plus: 'M12 5v14M5 12h14', gear: 'M12 9a3 3 0 100 6 3 3 0 000-6zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z' };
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
  #folio .top-r{display:flex;align-items:center;gap:8px}
  #folio .brand{display:flex;align-items:center;gap:10px;font-weight:800;color:${a};letter-spacing:.04em}
  #folio .pill{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;padding:5px 11px;border-radius:99px;background:#0000000d;border:1px solid #00000014;opacity:.75;transition:background .2s,border-color .2s,color .2s,opacity .2s}
  #folio .pill .dot{width:7px;height:7px;border-radius:50%;background:currentColor;opacity:.55}
  #folio .pill.online{opacity:1;background:rgba(34,197,94,0.16);border-color:rgba(34,197,94,0.45);color:#15803d}
  #folio .pill.online .dot{opacity:1;background:#22c55e;box-shadow:0 0 8px rgba(34,197,94,0.75)}
  #folio .gear{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:#0000000d;border:1px solid #00000014;backdrop-filter:blur(12px)}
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
  @media(prefers-color-scheme:dark){#folio{--bg:#121116;--fg:#f4f2f8;--tile:#211f29}#folio .pill{background:#ffffff12;border-color:#ffffff1a}#folio .pill.online{color:#4ade80}#folio .gear{background:#ffffff14;border-color:#ffffff1f}#folio nav{background:#23202e;border:1px solid #ffffff1a;box-shadow:0 8px 24px #0008}#folio .row{border-color:#ffffff1a}}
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
  <main><div class="top"><div class="brand">${logo}<span>FOLIO</span></div><div class="top-r"><span class="pill"><span class="dot"></span><span class="txt">Offline</span></span><button class="gear" aria-label="Settings" data-k="settings">${svg(I.gear, 18)}</button></div></div><h1>${hello}<strong>Let’s get to work</strong></h1>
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
  const pill = home.querySelector('.pill');
  const pillTxt = pill.querySelector('.txt');
  const syncNet = () => {
    let online = navigator.onLine;
    try {
      if (typeof window.Native?.isOnline === 'function') online = !!window.Native.isOnline();
    } catch {}
    pill.classList.toggle('online', online);
    pillTxt.textContent = online ? 'Online' : 'Offline';
  };
  syncNet();
  addEventListener('online', syncNet);
  addEventListener('offline', syncNet);
  addEventListener('focus', syncNet);
  document.addEventListener('visibilitychange', syncNet);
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

// Folio's own controls: floating toolbar, gesture-friendly typing box, recent files, settings & progress bar.
addEventListener('DOMContentLoaded', () => {
  if (!window.Native) return;
  const accent = window.Native.accent();
  const el = (tag, props, ...kids) => {
    const node = Object.assign(document.createElement(tag), props);
    if (kids.length) node.append(...kids);
    return node;
  };
  document.head.append(el('style', { textContent: `
  .fx-bar{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:2147483646;display:flex;gap:4px;padding:6px;border-radius:32px;background:#1b1a22f2;box-shadow:0 12px 32px #0009,inset 0 1px #ffffff1f}
  .fx-bar button{min-width:44px;height:44px;border:0;border-radius:22px;background:none;color:#fff;font:600 18px system-ui;transition:transform .12s,background .12s}
  .fx-bar button:active{transform:translateY(-5px) scale(1.1);background:#ffffff26}
  .fx-bar .main{background:${accent};padding:0 16px;font-size:14px}
  .fx-scrim{position:fixed;inset:0;z-index:2147483647;background:#0009;animation:fxFade .18s both}
  .fx-sheet{position:fixed;left:0;right:0;bottom:0;z-index:2147483647;max-height:70%;overflow:auto;padding:18px 16px calc(28px + env(safe-area-inset-bottom));border-radius:28px 28px 0 0;background:#1b1a22;color:#fff;box-shadow:0 -10px 40px #000a;font:15px system-ui}
  .fx-sheet textarea{box-sizing:border-box;width:100%;height:110px;border:0;border-radius:18px;padding:14px;background:#ffffff12;color:#fff;font:16px system-ui}
  .fx-sheet button{border:0;border-radius:18px;padding:13px 18px;margin:8px 8px 0 0;background:#ffffff14;color:#fff;font:600 14px system-ui}
  .fx-sheet button:disabled{opacity:.5}
  .fx-sheet .row{display:block;width:100%;text-align:left}
  .fx-sheet .sub{margin:4px 0 14px;opacity:.7;font-size:13px}
  .fx-sheet .stat{margin:10px 0 6px;font-size:14px}
  .fx-sheet .act{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:12px}
  .fx-sheet .act button{margin:0}
  .fx-sheet .pri{background:${accent};color:#fff}
  .fx-prog{position:relative;height:3.5px;border-radius:99px;overflow:hidden;background:color-mix(in srgb,${accent} 22%,transparent);pointer-events:none}
  .fx-prog::before{content:"";position:absolute;inset:0 auto 0 0;width:45%;border-radius:99px;background:${accent};animation:fxSlide 1.25s cubic-bezier(.4,0,.2,1) infinite}
  .fx-prog.top{position:fixed;left:0;right:0;top:0;z-index:2147483647;transition:opacity .3s ease}
  .fx-prog.out{opacity:0}
  @keyframes fxFade{from{opacity:0}}
  @keyframes fxSlide{0%{transform:translateX(-110%)}100%{transform:translateX(260%)}}
  #folio nav{box-shadow:0 14px 34px #0008,inset 0 1px #ffffff26}
  #folio nav button,#folio .fab,#folio .cam{transition:transform .15s,background .15s}
  #folio nav button:active,#folio .fab:active,#folio .cam:active{transform:translateY(-8px) scale(1.12)!important}` }));
  let sheet, scrim;
  const close = () => {
    sheet?.remove();
    scrim?.remove();
    sheet = scrim = null;
    window.__folioUpdate = null;
  };
  const show = (...nodes) => {
    close();
    scrim = el('div', { className: 'fx-scrim', onclick: close });
    sheet = el('div', { className: 'fx-sheet' });
    sheet.append(...nodes);
    document.body.append(scrim, sheet);
  };

  // Recent files, read from the editor's own history database.
  const tab = (key) => document.querySelectorAll('#folio nav button').forEach((n) => n.classList.toggle('sel', (n.dataset.k || 'home') === key));
  const leave = () => { document.querySelector('.fx-page')?.remove(); tab('home'); };
  const page = (...nodes) => {
    leave();
    const view = el('section', { className: 'fx-page' });
    view.append(el('h2', { textContent: 'Recent' }), ...nodes);
    document.querySelector('#folio nav').before(view);
    tab('saved');
  };
  const recent = () => {
    const req = indexedDB.open('document-history');
    const none = () => page(el('p', { textContent: 'No recent files yet.' }), el('span', {}));
    req.onupgradeneeded = () => req.transaction.abort();
    req.onerror = none;
    req.onsuccess = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('docs')) { db.close(); return none(); }
      const all = db.transaction('docs').objectStore('docs').getAll();
      all.onerror = () => { db.close(); none(); };
      all.onsuccess = () => {
        db.close();
        if (!all.result.length) return none();
        const rows = all.result.sort((x, y) => (y.updatedAt > x.updatedAt ? 1 : -1)).map((d) => el('button', { className: 'row', textContent: d.title, onclick: () => { location.href = '/editor?locale=en&saved=' + encodeURIComponent(d.id); } }));
        page(...rows);
      };
    };
  };

  const settings = () => {
    const ver = window.Native.appVersion?.() || '0.2.7';
    const stat = el('p', { className: 'stat', textContent: 'Checking for updates…' });
    const prog = el('div', { className: 'fx-prog' });
    const checkBtn = el('button', { textContent: 'Check for updates' });
    const dlBtn = el('button', { className: 'pri', hidden: true, textContent: 'Download APK' });
    const closeBtn = el('button', { textContent: 'Close', onclick: close });
    const act = el('div', { className: 'act' }, checkBtn, dlBtn, closeBtn);
    show(el('b', { textContent: `FolioOffice v${ver}` }), el('p', { className: 'sub', textContent: 'Editor runs 100% offline' }), prog, stat, act);
    const runCheck = () => {
      if (!sheet) return;
      prog.hidden = false;
      dlBtn.hidden = true;
      checkBtn.disabled = true;
      stat.textContent = 'Checking for updates…';
      window.__folioUpdate = (res) => {
        if (!sheet) return;
        prog.hidden = true;
        checkBtn.disabled = false;
        if (res?.status === 'update') {
          const url = res.url || 'https://github.com/Shadow0004/FolioOffice/releases/latest';
          stat.textContent = `Update available: v${res.latest}`;
          dlBtn.textContent = `Download v${res.latest} APK`;
          dlBtn.onclick = () => window.Native.openUrl(url);
          dlBtn.hidden = false;
        } else if (res?.status === 'latest') {
          stat.textContent = "You're up to date";
        } else {
          stat.textContent = res?.error ? `Could not check for updates (${res.error})` : 'Could not check for updates';
        }
      };
      if (window.Native.checkUpdate) window.Native.checkUpdate();
      else window.__folioUpdate({ status: 'error', error: 'Unavailable' });
    };
    checkBtn.onclick = runCheck;
    runCheck();
  };

  addEventListener('click', (e) => {
    if (e.target.closest?.('#folio nav button[aria-label="Home"]')) leave();
    if (e.target.closest?.('#folio [data-k="saved"]')) { e.stopPropagation(); recent(); }
    else if (e.target.closest?.('#folio [data-k="settings"]')) { e.stopPropagation(); settings(); }
  }, true);

  if (!location.pathname.startsWith('/editor')) return;
  const prog = el('div', { className: 'fx-prog top' });
  document.body.append(prog);
  const find = (win = window) => {
    try {
      const api = win.Asc?.editor || win.editor;
      if (api?.asc_enterText) return api;
      for (const f of win.document.querySelectorAll('iframe')) { const found = find(f.contentWindow); if (found) return found; }
    } catch {}
  };
  let progDone = false;
  const hideProg = () => {
    if (progDone) return;
    progDone = true;
    clearInterval(progPoll);
    clearTimeout(progGuard);
    prog.classList.add('out');
    setTimeout(() => prog.remove(), 320);
  };
  const progPoll = setInterval(() => { if (find()) hideProg(); }, 250);
  const progGuard = setTimeout(hideProg, 25000);
  if (find()) hideProg();
  const call = (...names) => {
    const api = find();
    const name = api && names.find((n) => typeof api[n] === 'function');
    if (name) api[name]();
  };
  const state = {};
  const mark = (word, cell) => () => {
    const api = find();
    if (!api) return;
    state[word] = !state[word];
    (api[cell] || api[word])?.call(api, state[word]);
  };
  const kind = (win = window) => {
    try {
      const hit = /(presentation|spreadsheet)editor/.exec(win.location.pathname);
      if (hit) return hit[1];
      for (const f of win.document.querySelectorAll('iframe')) { const k = kind(f.contentWindow); if (k) return k; }
    } catch {}
  };
  // Text to edit: the whole text box on a slide, the cell in a sheet, the selection in a document.
  const current = (api) => {
    try {
      const type = kind();
      if (type === 'spreadsheet') return api.asc_getCellInfo().asc_getText() || '';
      if (type === 'presentation') api.asc_EditSelectAll();
      return api.asc_GetSelectedText() || '';
    } catch { return ''; }
  };
  const insert = (text) => {
    const api = find();
    if (!api || !text) return;
    if (api.pluginMethod_PasteText) api.pluginMethod_PasteText(text);
    else api.asc_enterText([...text].map((c) => c.codePointAt(0)));
    close();
  };
  const compose = () => {
    const api = find();
    const old = api ? current(api) : '';
    const box = el('textarea', { value: old, placeholder: 'On a slide, tap inside a text box first' });
    show(box, el('button', { textContent: old ? 'Replace text' : 'Insert', onclick: () => insert(box.value) }), el('button', { textContent: 'Close', onclick: close }));
    box.focus();
  };
  // Pictures: shrink large photos, then paste into the document.
  const picker = el('input', { type: 'file', accept: 'image/*', hidden: true });
  picker.onchange = async () => {
    const file = picker.files[0]; picker.value = '';
    const api = find();
    if (!file || !api) return;
    try {
      const img = await createImageBitmap(file);
      const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
      const canvas = el('canvas', { width: img.width * scale, height: img.height * scale });
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.85);
      api.pluginMethod_PasteHtml(`<img src="${url}" width="${Math.min(400, canvas.width)}">`);
    } catch { alert('Could not add that picture'); }
  };
  document.body.append(picker);
  const bar = el('div', { className: 'fx-bar' });
  for (const [label, html, run, cls] of [['Undo', '↶', () => call('asc_Undo', 'Undo')], ['Redo', '↷', () => call('asc_Redo', 'Redo')],
    ['Bold', '<b>B</b>', mark('put_TextPrBold', 'asc_setCellBold')], ['Italic', '<i>I</i>', mark('put_TextPrItalic', 'asc_setCellItalic')],
    ['Underline', '<u>U</u>', mark('put_TextPrUnderline', 'asc_setCellUnderline')], ['Picture', '🖼', () => picker.click()], ['Typing box', '⌨ Type', compose, 'main']]) {
    const b = el('button', { innerHTML: html, onclick: run, className: cls || '' });
    b.setAttribute('aria-label', label);
    b.onpointerdown = (e) => e.preventDefault();
    bar.append(b);
  }
  document.body.append(bar);
});

addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', `<style>
.fx-bar button{min-width:40px!important}
.fx-page{position:absolute;inset:0;overflow:auto;padding:32px 20px 120px;background:var(--bg);animation:fx-in .28s ease-out}
.fx-page h2{font:700 32px system-ui;margin-bottom:18px!important}
.fx-page .row{display:block;width:100%;text-align:left;padding:18px!important;margin-bottom:10px!important;border-radius:22px!important;background:var(--tile)!important}
#folio nav button{background:none!important;color:#fff!important}
#folio nav button.sel,#folio nav:not(:has(.sel)) button:first-child{background:#fff!important;color:#15131c!important;transform:translateY(-6px)}
@keyframes fx-in{from{opacity:0;transform:translateX(40px)}}</style>`));
