import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BlankDOCX } from 'superdoc';
import Editor from './Editor';
import { Doc, Recent, pick, recents, reopen } from './storage';
import './app.css';

function App() {
  const [doc, setDoc] = useState<Doc | null>(null), [list, setList] = useState<Recent[]>([]), [error, setError] = useState('');
  useEffect(() => { if (!doc) recents().then(setList); }, [doc]);
  const run = (job: () => Promise<Doc | null>) => { setError(''); job().then(d => d && setDoc(d)).catch(e => setError(`Could not open: ${e}`)); };
  if (doc) return <Editor initial={doc} onClose={() => setDoc(null)} />;
  return <main className="home">
    <h1>Folio Write</h1><p className="tag">v0.2.2 · Private, offline documents</p>
    <button className="card" onClick={() => run(pick)}>Open a .docx</button>
    <button className="card" onClick={() => run(async () => ({ id: crypto.randomUUID(), name: 'Untitled.docx', bytes: new Uint8Array(await (await fetch(BlankDOCX)).arrayBuffer()) }))}>New document</button>
    {error && <p role="alert">{error}</p>}
    <h2>Recent</h2>
    {list.length === 0 && <p>Files you open or save appear here.</p>}
    {list.map(r => <button className="row" key={r.id} onClick={() => run(() => reopen(r))}>{r.name}</button>)}
  </main>;
}
createRoot(document.getElementById('root')!).render(<App />);
