import { useState } from 'react';
import { ArrowLeft, ArrowUpRight, Bookmark, Search } from 'lucide-react';
import { Page } from '../../Components/common/Page';
import { Empty, Loading, Notice } from '../../Components/ui/Feedback';
import { Button } from '../../Components/ui/Button';
import { SearchInput, Select } from '../../Components/ui/Fields';
import { useReadDocuments } from './useReadDocuments';
export default function DocumentsPage() {
  const d = useReadDocuments();
  const [query,setQuery] = useState('');
  const [category,setCategory] = useState('All categories');
  const doc = d.activeDocument;
  const documents = d.documents.filter(item => (category === 'All categories' || item.category === category) && (item.title+' '+item.description).toLowerCase().includes(query.toLowerCase()));
  if (doc) return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4"><Button tone="quiet" onClick={d.handleBackToList}><ArrowLeft/>Document library</Button><span className="flex items-center gap-2 text-xs text-muted"><Bookmark size={14}/>{d.savedScrollPosition > 0 ? 'Reading position saved on this device' : 'Position saved when returning to library'}</span></div>
    <div className="learning-flow">
      <aside><details className="context-toolbar"><summary className="eyebrow">In this reading</summary><nav aria-label="Document contents" className="mt-4">{doc.content.map((item,i) => item.type === 'heading' ? <a className="block py-1 text-sm text-muted hover:text-accent" key={i} href={'#reading-'+i}>{item.text}</a> : null)}<a className="block border-t border-line pt-3 text-sm text-accent" href="#reading-references">References</a></nav></details></aside>
      <article className="work-surface px-6 py-10 sm:px-10"><div className="reading-copy"><p className="eyebrow">{doc.category}{doc.readTime ? ' · '+doc.readTime : ''}</p><h1 className="my-5 font-display text-4xl leading-tight sm:text-5xl">{doc.title}</h1>{doc.publishDate && <p className="mb-10 border-b border-line pb-6 text-sm text-muted">{doc.publishDate}</p>}
        {doc.content.map((item,i) => item.type === 'heading' ? <h2 id={'reading-'+i} key={i} className="mb-3 mt-10 text-xl font-semibold">{item.text}</h2> : <p key={i} className="mb-5">{item.text}</p>)}
        <footer id="reading-references" className="mt-12 border-t border-line pt-6"><h2 className="section-heading">References</h2><ul className="mt-4 space-y-3 text-sm text-muted">{doc.sources.map(s => <li key={s.id}>[{s.id}] {s.text}</li>)}</ul></footer>
      </div></article>
    </div>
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
    <section aria-label="Documents" className="document-library">{d.loading ? <Loading>Loading document library…</Loading> : documents.length ? <div><div className="flex justify-between pb-1 text-xs text-muted"><span>Reading</span><span>{documents.length} available</span></div><div className="collection-grid">{documents.map(item => <button key={item.id} onClick={() => d.handleReadDocument(item,false)} className="document-card"><span><span className="eyebrow">{item.category}</span><strong className="mt-2 block text-xl font-semibold">{item.title}</strong><span className="mt-1 block max-w-2xl text-muted">{item.description}</span>{item.readTime && <span className="mt-2 block text-xs text-muted">{item.readTime}</span>}</span><ArrowUpRight className="size-5 shrink-0 text-accent"/></button>)}</div></div> : !d.error && <div className="work-surface"><Search className="mx-auto size-7 text-muted"/><Empty>{d.documents.length ? 'No readings match your filters.' : 'No documents have been published yet.'}</Empty>{d.documents.length > 0 && <Button tone="secondary" onClick={() => {setQuery('');setCategory('All categories');}}>Clear filters</Button>}</div>}</section>
  </Page>;
}
