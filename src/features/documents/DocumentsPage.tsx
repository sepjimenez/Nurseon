import { useEffect, useState } from 'react';
import { ArrowLeft, Bookmark, Highlighter, Search, X } from 'lucide-react';
import { Page } from '../../Components/common/Page';
import { Empty, Loading, Notice } from '../../Components/ui/Feedback';
import { Button } from '../../Components/ui/Button';
import { Input, SearchInput, Select } from '../../Components/ui/Fields';
import { loadPersistedState, savePersistedState } from '../../utils/persistence';
import { useReadDocuments } from './useReadDocuments';

function renderHighlighted(text: string, terms: string[]) {
  if (!terms.length) return text;
  const escaped = terms
    .filter((t) => t.trim())
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!escaped.length) return text;
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark key={idx} className="rounded-[2px] bg-warn/25 px-0.5 text-ink">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

export default function DocumentsPage() {
  const d = useReadDocuments();
  const [query,setQuery] = useState('');
  const [category,setCategory] = useState('All categories');
  const [highlightInput, setHighlightInput] = useState('');
  const [highlightMap, setHighlightMap] = useState<Record<string, string[]>>(() =>
    loadPersistedState('readDocuments.highlights', {}),
  );
  useEffect(() => {
    savePersistedState('readDocuments.highlights', highlightMap);
  }, [highlightMap]);
  const doc = d.activeDocument;
  const highlights = doc ? (highlightMap[doc.id] ?? []) : [];
  const addHighlight = (raw: string) => {
    if (!doc) return;
    const term = raw.trim();
    if (!term || term.length > 80) return;
    setHighlightMap((prev) => {
      const existing = prev[doc.id] ?? [];
      if (existing.some((item) => item.toLowerCase() === term.toLowerCase())) return prev;
      return { ...prev, [doc.id]: [...existing, term] };
    });
    setHighlightInput('');
  };
  const removeHighlight = (term: string) => {
    if (!doc) return;
    setHighlightMap((prev) => ({
      ...prev,
      [doc.id]: (prev[doc.id] ?? []).filter((item) => item !== term),
    }));
  };
  const highlightSelection = () => {
    const selected = window.getSelection()?.toString().trim() ?? '';
    if (selected) addHighlight(selected);
  };
  const documents = d.documents.filter(item => (category === 'All categories' || item.category === category) && (item.title+' '+item.description).toLowerCase().includes(query.toLowerCase()));
  if (doc) return <div className="mx-auto w-full max-w-3xl space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3"><Button tone="quiet" onClick={d.handleBackToList}><ArrowLeft/>Document library</Button><span className="flex items-center gap-1.5 text-xs text-muted"><Bookmark size={13}/>{d.savedScrollPosition > 0 ? 'Reading position saved' : 'Saved on return'}</span></div>
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-2.5">
      <details><summary className="eyebrow cursor-pointer">In this reading</summary><nav aria-label="Document contents" className="mt-2 flex flex-wrap gap-x-4 gap-y-1">{doc.content.map((item,i) => item.type === 'heading' ? <a className="text-xs text-muted transition-colors hover:text-ink" key={i} href={'#reading-'+i}>{item.text}</a> : null)}<a className="text-xs text-accent transition-colors hover:text-muted" href="#reading-references">References</a></nav></details>
      <form className="flex flex-wrap items-center gap-1.5" onSubmit={(e) => { e.preventDefault(); addHighlight(highlightInput); }}>
        <div className="w-40"><Input aria-label="Keyword to highlight" placeholder="Highlight keyword" value={highlightInput} onChange={(e) => setHighlightInput(e.target.value)} /></div>
        <Button type="submit" tone="secondary" disabled={!highlightInput.trim()}><Highlighter />Add</Button>
        <Button type="button" tone="quiet" onClick={highlightSelection}>Selection</Button>
      </form>
    </div>
    {highlights.length > 0 && (
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted">Highlighted:</span>
        {highlights.map((term) => (
          <button
            key={term}
            type="button"
            onClick={() => removeHighlight(term)}
            aria-label={`Remove highlight ${term}`}
            className="inline-flex items-center gap-1 rounded-[2px] bg-warn/25 px-1.5 py-0.5 text-ink transition-colors hover:text-muted"
          >
            {term}
            <X size={11} />
          </button>
        ))}
        <button
          type="button"
          className="text-[11px] text-muted transition-colors hover:text-ink"
          onClick={() => setHighlightMap((prev) => ({ ...prev, [doc.id]: [] }))}
        >
          Clear
        </button>
      </div>
    )}
    <article className="px-1"><div className="reading-copy"><p className="eyebrow">{doc.category}{doc.readTime ? ' · '+doc.readTime : ''}</p><h1 className="my-3 font-display text-2xl font-normal leading-snug sm:text-3xl">{doc.title}</h1>{doc.publishDate && <p className="mb-6 border-b border-line pb-4 text-xs text-muted">{doc.publishDate}</p>}
      {doc.content.map((item,i) => item.type === 'heading' ? <h2 id={'reading-'+i} key={i} className="mb-2 mt-7 text-base font-medium">{renderHighlighted(item.text, highlights)}</h2> : <p key={i} className="mb-3.5 text-sm leading-6">{renderHighlighted(item.text, highlights)}</p>)}
      <footer id="reading-references" className="mt-8 border-t border-line pt-4"><h2 className="section-heading">References</h2><ul className="mt-3 space-y-2 text-xs text-muted">{doc.sources.map(s => <li key={s.id}>[{s.id}] {s.text}</li>)}</ul></footer>
    </div></article>
  </div>;
  return <Page title="Document library" eyebrow="Study / Read" description="Find a reading, follow the references, and return to your saved position.">
    <Notice>{d.error}</Notice>{d.error && <Button tone="secondary" onClick={d.retry}>Retry library</Button>}
    <div className="library-filters">
      <div className="space-y-3"><p className="eyebrow">Find your next reading</p>
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1"><SearchInput aria-label="Search documents" placeholder="Title or description" value={query} onChange={e => setQuery(e.target.value)}/></div>
        <div className="w-full sm:w-52 sm:shrink-0"><Select aria-label="Document category" value={category} onChange={e => setCategory(e.target.value)}><option>All categories</option>{[...new Set(d.documents.map(x => x.category))].map(c => <option key={c}>{c}</option>)}</Select></div>
      </div>
      </div>{d.recentDoc && <div className="library-resume"><div className="min-w-0"><p className="eyebrow">On this device</p><h2 className="mt-1 truncate font-semibold">{d.recentDoc.title}</h2></div><Button tone="secondary" onClick={() => d.handleReadDocument(d.recentDoc!,true)}>Resume reading</Button></div>}
    </div>
    <section aria-label="Documents" className="document-library">{d.loading ? <Loading>Loading document library…</Loading> : documents.length ? <div><div className="flex justify-between pb-1 text-xs text-muted"><span>Reading</span><span>{documents.length} available</span></div><div className="divide-y divide-line">{documents.map(item => <button key={item.id} onClick={() => d.handleReadDocument(item,false)} className="document-card"><span><span className="eyebrow">{item.category}</span><strong className="mt-1 block text-sm font-medium">{item.title}</strong><span className="mt-0.5 block max-w-2xl text-xs text-muted">{item.description}</span>{item.readTime && <span className="mt-1 block text-[11px] text-muted">{item.readTime}</span>}</span></button>)}</div></div> : !d.error && <div className="py-8 text-center"><Search className="mx-auto size-6 text-muted"/><Empty>{d.documents.length ? 'No readings match your filters.' : 'No documents have been published yet.'}</Empty>{d.documents.length > 0 && <Button tone="quiet" onClick={() => {setQuery('');setCategory('All categories');}}>Clear filters</Button>}</div>}</section>
  </Page>;
}
