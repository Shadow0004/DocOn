(() => {
  const seed = window.Native?.accent() || '#6750a4';
  const mix = (p) => `color-mix(in srgb, ${seed} ${p}%, var(--folio-base))`;
  const css = `:root{--folio-base:#fff}
  [class*=theme-dark],[class*=theme-night]{--folio-base:#141218}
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
      if (d.head && !d.getElementById('folio-theme')) d.head.append(Object.assign(d.createElement('style'), { id: 'folio-theme', textContent: css }));
      if (!seenDocs.has(d) && d.documentElement) {
        seenDocs.add(d);
        new MutationObserver((mutations) => {
          if (d.head && !d.getElementById('folio-theme')) d.head.append(Object.assign(d.createElement('style'), { id: 'folio-theme', textContent: css }));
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
  const run = { open: () => input.click(), word: () => go('new=docx'), sheet: () => go('new=xlsx'), slide: () => go('new=pptx'), scan: () => window.Native.scan(), pdf: () => window.Native.readPdf() };
  const h = new Date().getHours();
  const hello = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const card = (key, title, sub, cls) => `<button class="card ${cls}" data-k="${key}"><i>${svg(I[key])}</i><span><b>${title}</b><small>${sub}</small></span></button>`;
  const initTheme = window.Native.getThemeMode?.() || localStorage.getItem('folio_theme') || 'system';
  const home = Object.assign(document.createElement('div'), { id: 'folio' });
  home.dataset.theme = initTheme;
  home.innerHTML = `<style>
  #folio{--bg:#f4f2f8;--fg:#15131c;--tile:#fff;position:fixed;inset:0;z-index:2147483647;background:var(--bg);color:var(--fg);font:15px system-ui}
  #folio *{box-sizing:border-box;margin:0;padding:0}#folio button{border:0;font:inherit;color:inherit;background:none;transition:transform .15s}#folio button:active{transform:scale(.95)}
  #folio .fx-vp{position:relative;width:100%;height:100%;overflow:hidden}
  #folio .fx-track{display:flex;width:200%;height:100%;transition:transform .34s cubic-bezier(0.22,1,0.36,1);will-change:transform}
  #folio.recent .fx-track{transform:translateX(-50%)}
  #folio .fx-pane{width:50%;height:100%;overflow:auto;padding:28px 20px 190px;scrollbar-width:none;-ms-overflow-style:none}#folio .fx-pane::-webkit-scrollbar{display:none}
  #folio .top{display:flex;align-items:center;justify-content:space-between;gap:12px}
  #folio .top-r{display:flex;align-items:center;gap:8px}
  #folio .brand{display:flex;align-items:center;gap:10px;font-weight:800;color:${a};letter-spacing:.04em}
  #folio .pill{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;padding:5px 11px;border-radius:99px;background:#0000000d;border:1px solid #00000014;opacity:.75;transition:background .2s,border-color .2s,color .2s,opacity .2s}
  #folio .pill .dot{width:7px;height:7px;border-radius:50%;background:currentColor;opacity:.55}
  #folio .top-r .pill.online{opacity:1;background:rgba(34,197,94,0.16);border-color:rgba(34,197,94,0.45);color:#15803d}
  #folio .top-r .pill.online .dot{opacity:1;background:#22c55e;box-shadow:0 0 8px rgba(34,197,94,0.75)}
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
  #folio .fx-recent h2{font:700 32px system-ui;margin-bottom:18px}
  #folio .fx-recent .row{margin:0 0 10px;padding:18px;border-radius:22px}
  #folio .fx-recent .empty{opacity:.65;padding:8px 0}
  #folio nav{display:flex!important;position:absolute;left:18px;bottom:20px;gap:4px;padding:6px;border-radius:99px;background:#15131c;color:#fff;box-shadow:0 14px 34px #0008,inset 0 1px #ffffff26;touch-action:none;user-select:none}
  #folio nav .nav-pill{position:absolute;left:6px;top:6px;width:112px;height:46px;border-radius:99px;background:#fff;transition:transform .34s cubic-bezier(0.22,1,0.36,1);pointer-events:none}
  #folio.recent nav .nav-pill{transform:translateX(52px)}
  #folio nav button{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;width:48px;height:46px;border-radius:99px;color:#ffffffb3;overflow:hidden;white-space:nowrap;transition:width .34s cubic-bezier(0.22,1,0.36,1),color .22s ease}
  #folio nav button:active{transform:none}
  #folio nav button.sel{width:112px;color:#15131c;font-weight:600}
  #folio nav button svg{flex:none}
  #folio nav button span{max-width:0;opacity:0;overflow:hidden;transition:max-width .34s cubic-bezier(0.22,1,0.36,1),opacity .2s ease,margin .34s cubic-bezier(0.22,1,0.36,1)}
  #folio nav button.sel span{max-width:72px;opacity:1;margin-left:8px}
  #folio nav.scrub .nav-pill,#folio nav.scrub button,#folio nav.scrub button span,#folio .fx-track.scrub{transition:none!important}
  @media(prefers-color-scheme:dark){
    #folio:not([data-theme="light"]){--bg:#121116;--fg:#f4f2f8;--tile:#211f29}
    #folio:not([data-theme="light"]) .pill{background:#ffffff12;border-color:#ffffff1a}
    #folio:not([data-theme="light"]) .top-r .pill.online{color:#4ade80}
    #folio:not([data-theme="light"]) .gear{background:#ffffff14;border-color:#ffffff1f}
    #folio:not([data-theme="light"]) nav{background:#23202e;border:1px solid #ffffff1a;box-shadow:0 8px 24px #0008}
    #folio:not([data-theme="light"]) .row{border-color:#ffffff1a}
  }
  #folio[data-theme="dark"]{--bg:#121116;--fg:#f4f2f8;--tile:#211f29}
  #folio[data-theme="dark"] .pill{background:#ffffff12;border-color:#ffffff1a}
  #folio[data-theme="dark"] .top-r .pill.online{color:#4ade80}
  #folio[data-theme="dark"] .gear{background:#ffffff14;border-color:#ffffff1f}
  #folio[data-theme="dark"] nav{background:#23202e;border:1px solid #ffffff1a;box-shadow:0 8px 24px #0008}
  #folio[data-theme="dark"] .row{border-color:#ffffff1a}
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
  <div class="fx-vp"><div class="fx-track">
    <main class="fx-pane"><div class="top"><div class="brand">${logo}<span>FOLIO</span></div><div class="top-r"><span class="pill"><span class="dot"></span><span class="txt">Offline</span></span><button class="gear" aria-label="Settings" data-k="settings">${svg(I.gear, 18)}</button></div></div><h1>${hello}<strong>Let’s get to work</strong></h1>
    <p class="date">${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
    <div class="bento">${card('open', 'Open a file', 'Word, Excel, PowerPoint, PDF', 'hero')}${card('word', 'Document', 'New Word file', 'tall')}${card('sheet', 'Sheet', 'New Excel file', 'lime')}${card('slide', 'Slides', 'New deck', 'pink')}</div></main>
    <section class="fx-pane fx-recent"><h2>Recent</h2><div class="fx-list"></div></section>
  </div></div>
  <nav><span class="nav-pill" aria-hidden="true"></span><button class="sel" data-tab="home" aria-label="Home">${svg(I.home, 20)}<span>Home</span></button><button data-tab="saved" aria-label="Recent">${svg(I.saved, 20)}<span>Recent</span></button></nav>
  <div class="shade"></div>
  <button class="cam" aria-label="Scan" data-k="scan">${svg(I.scan)}</button>
  <div class="dial">${[['slide', 'Slides'], ['sheet', 'Sheet'], ['word', 'Document'], ['scan', 'Scan to PDF'], ['pdf', 'Read PDF'], ['open', 'Open file']].map(([k, t]) => `<button data-k="${k}">${svg(I[k])}${t}</button>`).join('')}</div>
  <button class="fab" aria-label="Create or open">${svg(I.plus)}</button>`;

  const nav = home.querySelector('nav');
  const track = home.querySelector('.fx-track');
  const navPill = nav.querySelector('.nav-pill');
  const navBtns = [...nav.querySelectorAll('button')];
  const loadRecent = () => home.dispatchEvent(new CustomEvent('folio:recent'));
  const setTab = (key) => {
    const isRecent = key === 'saved';
    home.classList.toggle('recent', isRecent);
    navBtns[0].classList.toggle('sel', !isRecent);
    navBtns[1].classList.toggle('sel', isRecent);
    if (isRecent) loadRecent();
  };
  home._setTab = setTab;

  let scrub = null;
  nav.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    scrub = { id: e.pointerId, x0: e.clientX, moved: false, loaded: false, p: home.classList.contains('recent') ? 1 : 0 };
  });
  nav.addEventListener('pointermove', (e) => {
    if (!scrub || e.pointerId !== scrub.id) return;
    if (!scrub.moved && Math.abs(e.clientX - scrub.x0) < 5) return;
    if (!scrub.moved) {
      scrub.moved = true;
      nav.setPointerCapture?.(e.pointerId);
      nav.classList.add('scrub');
      track.classList.add('scrub');
      if (!scrub.loaded) { scrub.loaded = true; loadRecent(); }
    }
    const r = nav.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (e.clientX - r.left - 34) / Math.max(1, r.width - 68)));
    scrub.p = p;
    navPill.style.transform = `translateX(${(p * 52).toFixed(2)}px)`;
    navBtns[0].style.width = `${(112 - 64 * p).toFixed(2)}px`;
    navBtns[1].style.width = `${(48 + 64 * p).toFixed(2)}px`;
    track.style.transform = `translateX(${(-50 * p).toFixed(2)}%)`;
  });
  const endScrub = (e) => {
    if (!scrub || e.pointerId !== scrub.id) return;
    const wasMoved = scrub.moved;
    const p = scrub.p;
    scrub = null;
    if (!wasMoved) return;
    nav.classList.remove('scrub');
    track.classList.remove('scrub');
    navPill.style.transform = '';
    navBtns[0].style.width = '';
    navBtns[1].style.width = '';
    track.style.transform = '';
    setTab(p >= 0.5 ? 'saved' : 'home');
    nav._skipClick = Date.now();
  };
  nav.addEventListener('pointerup', endScrub);
  nav.addEventListener('pointercancel', endScrub);

  home.onclick = (e) => {
    const t = e.target.closest('button,.shade');
    if (!t) return;
    if (t.dataset.tab) {
      if (nav._skipClick && Date.now() - nav._skipClick < 250) return;
      home.classList.remove('on');
      return setTab(t.dataset.tab);
    }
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
  setTimeout(() => {
    fetch('/editor.html', { cache: 'force-cache' }).catch(() => {});
    fetch('/sdkjs/common/wasm/x2t/x2t.wasm.br', { cache: 'force-cache' }).catch(() => {});
  }, 800);
});

// Saved documents page: hide the website header and footer.
addEventListener('DOMContentLoaded', () => {
  if (location.pathname.startsWith('/history'))
    document.head.insertAdjacentHTML('beforeend', '<style>header.bar,footer.foot{display:none!important}main{padding-top:24px}</style>');
});

// Folio's own controls: floating toolbar, rich Type box, recent files, settings & progress bar.
addEventListener('DOMContentLoaded', () => {
  if (!window.Native) return;
  const accent = window.Native.accent();
  const el = (tag, props, ...kids) => {
    const node = Object.assign(document.createElement(tag), props);
    if (kids.length) node.append(...kids);
    return node;
  };
  document.head.append(el('style', { textContent: `
  .fx-bar{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:2147483646;display:flex;gap:4px;padding:6px;border-radius:32px;background:#1b1a22f2;box-shadow:0 12px 32px #0009,inset 0 1px #ffffff1f;max-width:calc(100vw - 16px);overflow-x:auto;scrollbar-width:none}
  .fx-bar::-webkit-scrollbar{display:none}
  .fx-bar button{flex:none;min-width:40px;height:44px;border:0;border-radius:22px;background:none;color:#fff;font:600 18px system-ui;transition:transform .12s,background .12s}
  .fx-bar button:active{transform:scale(.94);background:#ffffff26}
  .fx-bar .main{background:${accent};padding:0 14px;font-size:14px}
  .fx-bar .auto{padding:0 12px;font-size:13px;border:1px solid #ffffff26;color:#ffffffcc}
  .fx-bar .auto.on{background:color-mix(in srgb,${accent} 34%,transparent);border-color:${accent};color:#fff}
  .fx-scrim{position:fixed;inset:0;z-index:2147483647;background:#0009;animation:fxFade .18s both}
  .fx-sheet{position:fixed;left:0;right:0;bottom:0;z-index:2147483647;max-height:76%;overflow:auto;padding:18px 16px calc(28px + env(safe-area-inset-bottom));border-radius:28px 28px 0 0;background:#1b1a22;color:#fff;box-shadow:0 -10px 40px #000a;font:15px system-ui}
  .fx-sheet .fx-rich{box-sizing:border-box;width:100%;min-height:112px;max-height:220px;overflow:auto;border:1px solid #ffffff1a;border-radius:18px;padding:14px;background:#ffffff12;color:#fff;font:16px/1.45 system-ui;outline:none}
  .fx-sheet .fx-rich:focus{border-color:${accent}}
  .fx-sheet .fx-rich:empty::before{content:attr(data-placeholder);opacity:.5;pointer-events:none}
  .fx-sheet .fx-fmt{display:flex;gap:8px;margin-top:10px}
  .fx-sheet .fx-fmt button{min-width:44px;height:40px;padding:0 12px;border-radius:14px;font-size:16px}
  .fx-sheet .fx-fmt button.on{background:${accent};color:#fff}
  .fx-sheet button{border:0;border-radius:18px;padding:13px 18px;margin:8px 8px 0 0;background:#ffffff14;color:#fff;font:600 14px system-ui}
  .fx-sheet button:disabled{opacity:.5}
  .fx-sheet .sub{margin:4px 0 14px;opacity:.7;font-size:13px}
  .fx-sheet .lbl{margin:12px 0 8px;opacity:.75;font-size:12px;font-weight:600;letter-spacing:.03em;text-transform:uppercase}
  .fx-sheet .seg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:4px;border-radius:18px;background:#ffffff10;margin-bottom:14px}
  .fx-sheet .seg button{margin:0;padding:10px 8px;border-radius:14px;background:none;font-size:13px;font-weight:600;color:#ffffffb3}
  .fx-sheet .seg button.on{background:${accent};color:#fff}
  .fx-sheet .stat{margin:12px 0 6px;font-size:14px}
  .fx-sheet .act{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:12px}
  .fx-sheet .act button{margin:0}
  .fx-sheet .pri{background:${accent};color:#fff}
  .fx-prog{position:relative;height:3.5px;border-radius:99px;overflow:hidden;background:color-mix(in srgb,${accent} 22%,transparent);pointer-events:none}
  .fx-prog::before{content:"";position:absolute;inset:0 auto 0 0;width:45%;border-radius:99px;background:${accent};animation:fxSlide 1.25s cubic-bezier(.4,0,.2,1) infinite}
  .fx-prog.top{position:fixed;left:0;right:0;top:0;z-index:2147483647;transition:opacity .3s ease}
  .fx-prog.out{opacity:0}
  @keyframes fxFade{from{opacity:0}}
  @keyframes fxSlide{0%{transform:translateX(-110%)}100%{transform:translateX(260%)}}` }));
  let sheet, scrim, onScrim;
  const close = () => {
    sheet?.remove();
    scrim?.remove();
    sheet = scrim = onScrim = null;
    window.__folioUpdate = null;
  };
  const show = (...nodes) => {
    close();
    scrim = el('div', { className: 'fx-scrim', onclick: () => (onScrim ? onScrim() : close()) });
    sheet = el('div', { className: 'fx-sheet' });
    sheet.append(...nodes);
    document.body.append(scrim, sheet);
  };

  window.__folioBack = () => {
    if (sheet) { close(); return true; }
    const f = document.getElementById('folio');
    if (f?.classList.contains('on')) { f.classList.remove('on'); return true; }
    if (f?.classList.contains('recent')) { f._setTab?.('home'); return true; }
    return false;
  };

  // Recent files, read from the editor's own history database.
  const recent = () => {
    const list = document.querySelector('#folio .fx-recent .fx-list');
    if (!list) return;
    const render = (...nodes) => { list.replaceChildren(...nodes); };
    const none = () => render(el('p', { className: 'empty', textContent: 'No recent files yet.' }));
    const req = indexedDB.open('document-history');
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
        const rows = all.result.sort((x, y) => (y.updatedAt > x.updatedAt ? 1 : -1))
          .map((d) => el('button', { className: 'row', textContent: d.title, onclick: () => { location.href = '/editor?locale=en&saved=' + encodeURIComponent(d.id); } }));
        render(...rows);
      };
    };
  };
  document.getElementById('folio')?.addEventListener('folio:recent', recent);

  const settings = () => {
    const ver = window.Native.appVersion?.() || '0.2.8';
    const curTheme = document.getElementById('folio')?.dataset.theme || window.Native.getThemeMode?.() || localStorage.getItem('folio_theme') || 'system';
    const seg = el('div', { className: 'seg' });
    const themeBtns = [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']].map(([mode, label]) => {
      const btn = el('button', { textContent: label, className: curTheme === mode ? 'on' : '' });
      btn.onclick = () => {
        themeBtns.forEach((b) => b.classList.remove('on'));
        btn.classList.add('on');
        const f = document.getElementById('folio');
        if (f) f.dataset.theme = mode;
        try { localStorage.setItem('folio_theme', mode); } catch {}
        window.Native.setThemeMode?.(mode);
      };
      seg.append(btn);
      return btn;
    });

    const stat = el('p', { className: 'stat', textContent: 'Checking for updates…' });
    const prog = el('div', { className: 'fx-prog' });
    const checkBtn = el('button', { textContent: 'Check for updates' });
    const dlBtn = el('button', { className: 'pri', hidden: true, textContent: 'Download APK' });
    const closeBtn = el('button', { textContent: 'Close', onclick: close });
    const act = el('div', { className: 'act' }, checkBtn, dlBtn, closeBtn);
    show(
      el('b', { textContent: `FolioOffice v${ver}` }),
      el('p', { className: 'sub', textContent: 'Editor runs 100% offline' }),
      el('div', { className: 'lbl', textContent: 'Personalization · Appearance' }),
      seg,
      prog,
      stat,
      act,
    );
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
    if (e.target.closest?.('#folio [data-k="settings"]')) { e.stopPropagation(); settings(); }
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
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const cleanHtml = (root) => {
    const walk = (node) => {
      if (node.nodeType === 3) return esc(node.nodeValue || '');
      if (node.nodeType !== 1) return '';
      const tag = node.localName;
      if (tag === 'br') return '<br>';
      let inner = [...node.childNodes].map(walk).join('');
      if (tag === 'b' || tag === 'strong') return `<b>${inner}</b>`;
      if (tag === 'i' || tag === 'em') return `<i>${inner}</i>`;
      if (tag === 'u') return `<u>${inner}</u>`;
      if (tag === 'span' && node.style) {
        const st = node.style;
        if (st.textDecorationLine?.includes('underline') || st.textDecoration?.includes('underline')) inner = `<u>${inner}</u>`;
        if (st.fontStyle === 'italic') inner = `<i>${inner}</i>`;
        if (st.fontWeight === 'bold' || parseInt(st.fontWeight, 10) >= 600) inner = `<b>${inner}</b>`;
      }
      if (tag === 'div' || tag === 'p') return `\n${inner.replace(/<br>$/, '')}`;
      return inner;
    };
    return [...root.childNodes].map(walk).join('').replace(/^\n/, '').replace(/\n/g, '<br>');
  };
  const insertPlain = (api, text) => {
    if (api.pluginMethod_PasteText) api.pluginMethod_PasteText(text);
    else api.asc_enterText([...text].map((c) => c.codePointAt(0)));
  };
  const compose = () => {
    const api = find();
    const old = api ? current(api) : '';
    const box = el('div', { className: 'fx-rich', contentEditable: 'true', role: 'textbox', spellcheck: true });
    box.setAttribute('aria-multiline', 'true');
    box.setAttribute('autocorrect', 'on');
    box.setAttribute('autocapitalize', 'sentences');
    box.dataset.placeholder = 'On a slide, tap inside a text box first';
    if (old) box.textContent = old;

    const fmtRow = el('div', { className: 'fx-fmt' });
    const fmtBtns = [['bold', '<b>B</b>', 'Bold'], ['italic', '<i>I</i>', 'Italic'], ['underline', '<u>U</u>', 'Underline']].map(([cmd, html, label]) => {
      const b = el('button', { innerHTML: html, type: 'button' });
      b.setAttribute('aria-label', label);
      b.onpointerdown = (e) => e.preventDefault();
      b.onmousedown = (e) => e.preventDefault();
      b.onclick = () => {
        box.focus();
        document.execCommand(cmd, false);
        syncFmt();
      };
      fmtRow.append(b);
      return [cmd, b];
    });
    const syncFmt = () => {
      for (const [cmd, b] of fmtBtns) {
        let on = false;
        try { on = document.queryCommandState(cmd); } catch {}
        b.classList.toggle('on', on);
      }
    };
    box.onkeyup = box.onmouseup = syncFmt;

    const commit = () => {
      const plain = box.innerText.replace(/\r/g, '').replace(/\n$/, '');
      const hasFormat = !!box.querySelector('b,strong,i,em,u') ||
        /font-weight\s*:\s*(bold|[6-9]\d\d)|font-style\s*:\s*italic|text-decoration[^;]*underline/i.test(box.innerHTML);
      const activeApi = find() || api;
      close();
      if (!activeApi || !plain) return;
      if (kind() === 'spreadsheet' || plain.startsWith('=') || !hasFormat) {
        insertPlain(activeApi, plain);
      } else if (activeApi.pluginMethod_PasteHtml) {
        activeApi.pluginMethod_PasteHtml(cleanHtml(box));
      } else {
        insertPlain(activeApi, plain);
      }
    };

    const doneBtn = el('button', { className: 'pri', textContent: 'Done', onclick: commit });
    const cancelBtn = el('button', { textContent: 'Cancel', onclick: close });
    const act = el('div', { className: 'act' }, doneBtn, cancelBtn);
    show(box, fmtRow, act);
    onScrim = commit;
    box.focus();
    if (old) {
      const range = document.createRange();
      range.selectNodeContents(box);
      range.collapse(false);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
    syncFmt();
  };

  let autoType = false;
  try { autoType = localStorage.getItem('folio_auto_type') === '1'; } catch {}
  let lastAuto = 0;
  const hookedWins = new WeakSet();
  const attachAuto = (win) => {
    try {
      const d = win?.document;
      if (!d) return;
      if (!hookedWins.has(win)) {
        hookedWins.add(win);
        let down = null;
        d.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; }, true);
        d.addEventListener('pointerup', (e) => {
          if (!autoType || sheet || !down) return;
          const dist = Math.hypot(e.clientX - down.x, e.clientY - down.y);
          down = null;
          if (dist > 12 || Date.now() - lastAuto < 500) return;
          const t = e.target;
          if (t?.closest?.('.toolbar,.menubar,.modals-container,.dropdown-menu,.asc-window,button,a,input,select')) return;
          if (!t?.closest?.('canvas,#id_viewer,[contenteditable]')) return;
          setTimeout(() => {
            if (!autoType || sheet) return;
            const api = find();
            if (!api) return;
            const type = kind();
            if (type === 'spreadsheet') {
              try { if (!api.asc_getCellInfo?.()) return; } catch { return; }
            } else if (type === 'presentation') {
              const active = d.activeElement;
              if (!(active?.tagName === 'TEXTAREA' || d.querySelector('[class*=caret]'))) return;
            }
            lastAuto = Date.now();
            compose();
          }, 180);
        }, true);
      }
      d.querySelectorAll('iframe').forEach((f) => {
        if (!f.dataset.fxAuto) {
          f.dataset.fxAuto = '1';
          f.addEventListener('load', () => attachAuto(f.contentWindow));
        }
        attachAuto(f.contentWindow);
      });
    } catch {}
  };
  attachAuto(window);
  new MutationObserver((mutations) => {
    for (const m of mutations) {
      for (const n of m.addedNodes) {
        if (n.nodeType === 1 && (n.localName === 'iframe' || n.querySelector?.('iframe'))) {
          attachAuto(window);
          return;
        }
      }
    }
  }).observe(document.documentElement, { childList: true, subtree: true });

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
  let autoBtn;
  const toggleAuto = () => {
    autoType = !autoType;
    try { localStorage.setItem('folio_auto_type', autoType ? '1' : '0'); } catch {}
    autoBtn?.classList.toggle('on', autoType);
    if (autoType) attachAuto(window);
  };
  for (const [label, html, run, cls] of [['Undo', '↶', () => call('asc_Undo', 'Undo')], ['Redo', '↷', () => call('asc_Redo', 'Redo')],
    ['Bold', '<b>B</b>', mark('put_TextPrBold', 'asc_setCellBold')], ['Italic', '<i>I</i>', mark('put_TextPrItalic', 'asc_setCellItalic')],
    ['Underline', '<u>U</u>', mark('put_TextPrUnderline', 'asc_setCellUnderline')], ['Picture', '🖼', () => picker.click()],
    ['Auto Type', '⚡ Auto', toggleAuto, autoType ? 'auto on' : 'auto'], ['Typing box', '⌨ Type', compose, 'main']]) {
    const b = el('button', { innerHTML: html, onclick: run, className: cls || '' });
    if (label === 'Auto Type') autoBtn = b;
    b.setAttribute('aria-label', label);
    b.onpointerdown = (e) => e.preventDefault();
    bar.append(b);
  }
  document.body.append(bar);
});
