import { useEffect, useRef, useState } from 'react';
import { SuperDoc } from 'superdoc';
import { superdocFonts } from '@superdoc/fonts';
import 'superdoc/style.css';
import { Doc, saveDoc } from './storage';

export default function Editor({ initial, onClose }: { initial: Doc; onClose: () => void }) {
  const page = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null), menu = useRef<HTMLDetailsElement>(null);
  const sd = useRef<SuperDoc | null>(null), doc = useRef(initial), edits = useRef(0);
  const [ready, setReady] = useState(false), [dirty, setDirty] = useState(false);
  const [mode, setMode] = useState<'editing' | 'viewing' | 'suggesting'>('editing');
  const [note, setNote] = useState(''), [leaving, setLeaving] = useState(false), [busy, setBusy] = useState(false);
  const closeMenu = () => { if (menu.current) menu.current.open = false; };

  useEffect(() => {
    // Keep the toolbar above the keyboard
    if (!window.visualViewport) return;
    const view = window.visualViewport, fit = () => document.documentElement.style.setProperty('--vh', `${view.height}px`);
    view.addEventListener('resize', fit); fit();
    return () => view.removeEventListener('resize', fit);
  }, []);
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (menu.current?.open && e.target instanceof Node && !menu.current.contains(e.target)) closeMenu();
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, []);
  const fitted = useRef(0);
  function textSize() {
    const s = sd.current!;
    if (fitted.current) { s.setZoom(fitted.current); fitted.current = 0; }
    else { fitted.current = s.getZoom(); s.setZoom(100); }
  }

  useEffect(() => {
    const keepCaretInView = () => {
      const scroller = page.current?.parentElement;
      if (!scroller) return;
      const caret = page.current?.querySelector('[class*=caret]');
      const sel = window.getSelection();
      const range = !caret && sel && sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
      if (range && page.current && !page.current.contains(range.startContainer)) return;
      let rect = caret?.getBoundingClientRect() ?? range?.getBoundingClientRect() ?? null;
      if (rect && !rect.top && !rect.bottom && !rect.left && !rect.right && range) {
        const node = range.startContainer;
        rect = (node instanceof Element ? node : node.parentElement)?.getBoundingClientRect() ?? null;
      }
      if (!rect) return;
      const box = scroller.getBoundingClientRect();
      const pad = 24;
      if (rect.top < box.top + pad) scroller.scrollTop += rect.top - (box.top + pad);
      else if (rect.bottom > box.bottom - pad) scroller.scrollTop += rect.bottom - (box.bottom - pad);
      if (rect.left < box.left + pad) scroller.scrollLeft += rect.left - (box.left + pad);
      else if (rect.right > box.right - pad) scroller.scrollLeft += rect.right - (box.right - pad);
    };

    const editor = new SuperDoc({
      selector: page.current!,
      document: new File([initial.bytes as BlobPart], initial.name, { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }),
      documentMode: 'editing',
      modules: { toolbar: { selector: '#toolbar', responsiveToContainer: true } },
      fonts: superdocFonts,
      zoom: { mode: 'fit-width' },
      telemetry: { enabled: false },
      onReady: () => setReady(true),
      onEditorUpdate: () => {
        edits.current++; setDirty(true);
        requestAnimationFrame(keepCaretInView);
      },
      onContentError: () => setNote('This file could not be read. It may be damaged or password protected.'),
      onException: () => setNote('The editor hit a problem. Save a copy with Save as.'),
    });
    sd.current = editor;

    let start = 0, from = 100;
    const el = page.current!.parentElement!;
    const gap = (e: TouchEvent) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    const down = (e: TouchEvent) => { if (e.touches.length === 2) { start = gap(e); from = editor.getZoom(); } };
    const move = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !start) return;
      e.preventDefault();
      editor.setZoom(Math.round(Math.min(300, Math.max(25, from * gap(e) / start))));
    };
    const blockContextMenu = (e: Event) => {
      if (window.matchMedia('(pointer: coarse)').matches) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    window.addEventListener('contextmenu', blockContextMenu, true);
    el.addEventListener('touchstart', down, { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    return () => {
      window.removeEventListener('contextmenu', blockContextMenu, true);
      el.removeEventListener('touchstart', down);
      el.removeEventListener('touchmove', move);
      editor.destroy();
      bar.current?.replaceChildren();
    };
  }, [initial]);

  async function save(saveAs: boolean) {
    setBusy(true); setNote('');
    const at = edits.current;
    try {
      const blob = await sd.current!.export({ triggerDownload: false });
      if (!(blob instanceof Blob)) throw new Error('Export returned nothing');
      const next = await saveDoc(doc.current, new Uint8Array(await blob.arrayBuffer()), saveAs);
      if (next) { doc.current = next; setDirty(edits.current !== at); setNote('Saved'); }
    } catch (e) { setNote(`Not saved: ${e}. Try Save as.`); }
    setBusy(false);
  }

  return <main className="editor">
    <header>
      <button onClick={() => (dirty ? setLeaving(true) : onClose())}>Back</button>
      <h1>{dirty && <i aria-label="Unsaved changes">● </i>}{doc.current.name}</h1>
      <button aria-label="Text size" disabled={!ready} onClick={textSize}>Aa</button>
      <details ref={menu}><summary>⋮</summary><div>
      <select aria-label="Mode" value={mode} disabled={!ready} onChange={e => { const m = e.target.value as typeof mode; setMode(m); sd.current!.setDocumentMode(m); closeMenu(); }}>
        <option value="editing">Edit</option><option value="viewing">View</option><option value="suggesting">Suggest</option>
      </select>
      <button disabled={!ready || busy} onClick={() => { closeMenu(); save(false); }}>Save</button>
      <button disabled={!ready || busy} onClick={() => { closeMenu(); save(true); }}>Save as</button>
      </div></details>
    </header>
    {leaving && <p role="alert">Leave without saving? <button onClick={onClose}>Discard changes</button> <button onClick={() => setLeaving(false)}>Keep editing</button></p>}
    {note && <p role="status">{note}</p>}
    <div className="scroll"><div ref={page} /></div>
    <div id="toolbar" ref={bar} />
  </main>;
}
