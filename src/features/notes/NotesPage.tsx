import { useState } from 'react';
import { Copy, FileUp, History, Plus, Trash2, UploadCloud } from 'lucide-react';
import { Page, Panel, DailyLimit } from '../../Components/common/Page';
import { Markdown } from '../../Components/common/Markdown';
import { Button, IconButton } from '../../Components/ui/Button';
import { ConfirmDialog, Dialog } from '../../Components/ui/Dialog';
import { Empty, Loading, Notice } from '../../Components/ui/Feedback';
import { Field, Input } from '../../Components/ui/Fields';
import { NOTE_SECTIONS, PROCESSING_STAGES } from './smartNotesTypes';
import { formatFileSize, useSmartNotes } from './useSmartNotes';
export default function NotesPage() {
  const n = useSmartNotes();
  const [history,setHistory] = useState(false);
  const [upload,setUpload] = useState(false);
  const [tab,setTab] = useState('notes');
  const note = n.activeNote;
  const stageIndex = PROCESSING_STAGES.findIndex(s => s.id === n.stage);
  return <Page title="Smart notes" eyebrow="Study / Synthesize" description="Read the source alongside the ideas that matter." actions={<><Button tone="secondary" onClick={() => setHistory(true)}><History/>Saved notes</Button><Button disabled={n.processing} onClick={() => setUpload(!upload)}><Plus/>{upload ? 'Close upload' : 'New PDF'}</Button></>}>
    <div className="allowance-bar"><DailyLimit reached={n.isLimitReached} message={n.limitDisplay} busy={n.processing}/><span className="text-xs text-muted">PDF documents · up to 15 MB</span></div>
    <Notice onClose={() => n.setError('')}>{n.error}</Notice><Notice success onClose={() => n.setNotice('')}>{n.notice}</Notice>
    {(upload || (!note && !n.processing)) && <div className="grid items-start gap-6 lg:grid-cols-2"><Panel><h2 className="text-xl font-semibold">Bring your reading material</h2><p className="text-muted">Upload a readable nursing PDF to create structured notes from its content.</p><form className="space-y-5" onSubmit={e => {e.preventDefault(); setUpload(false); void n.generateNotes();}}>
      <div onDrop={n.handleDrop} onDragOver={n.handleDragOver} onDragLeave={n.handleDragLeave} className={'rounded-xl border-2 border-dashed p-8 text-center '+(n.isDragging ? 'border-accent bg-tint' : 'border-line bg-soft/50')}><UploadCloud className="mx-auto mb-4 size-9 text-accent"/><p className="font-semibold">Drop a PDF here</p><p className="mb-5 text-sm text-muted">or choose a file from your device</p><Input aria-label="PDF file" ref={n.fileInput} type="file" accept=".pdf,application/pdf" disabled={n.processing || n.isLimitReached} onChange={n.handleFileChange} className="mx-auto max-w-sm"/></div>
      {n.file && <div className="flex items-center justify-between gap-3 rounded-lg bg-soft p-3"><span>{n.file.name} <span className="text-xs text-muted">({formatFileSize(n.file.size)})</span></span><Button disabled={n.processing} tone="quiet" onClick={n.clearUpload}>Remove</Button></div>}
      <Field label="What should these notes focus on? (optional)"><Input maxLength={1000} value={n.instruction} disabled={n.processing || n.isLimitReached} placeholder="For example, nursing interventions and key definitions" onChange={e => n.setInstruction(e.target.value)}/></Field>
      <Button className="w-full" type="submit" tone="accent" disabled={n.processing || !n.file || n.isLimitReached}><FileUp/>{n.processing ? 'Processing…' : 'Generate notes'}</Button>
    </form></Panel><aside className="preparation-guide space-y-5"><p className="eyebrow">From source to understanding</p><h2 className="font-display text-3xl">Keep the context.<br />Find the key ideas.</h2><ol className="list-decimal space-y-4 pl-5 text-muted"><li>Choose a readable PDF.</li><li>Add a focus instruction if you need one.</li><li>Compare the generated notes with the extracted source.</li></ol><p className="border-t border-line pt-4 text-xs text-muted">Notes are saved to your account. Verify generated content against the original document.</p></aside></div>}
    {(n.processing || n.stage === 'failed') && <Panel><h2 className="section-heading">{n.stage === 'failed' ? 'Processing could not finish' : 'Preparing your study notes'}</h2><p role="status" className="text-muted">{n.stageMessage}</p><ol className="grid gap-3 sm:grid-cols-3">{PROCESSING_STAGES.map((s,i) => <li key={s.id} className={'rounded-lg p-3 '+(i===stageIndex ? 'bg-tint text-accent' : 'bg-soft text-muted')}><span className="mr-2 text-xs">{i < stageIndex ? '✓' : i+1}</span>{s.label}</li>)}</ol>{n.stage === 'failed' && <Button onClick={() => setUpload(true)}>Review upload and retry</Button>}</Panel>}
    {n.loadingNote && <Loading>Opening saved notes…</Loading>}
    {note && !n.loadingNote && !n.processing && <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="eyebrow">{note.original_filename}</p><h2 className="mt-2 text-2xl font-semibold">{note.title}</h2><p className="mt-1 text-xs text-muted">Saved {new Date(note.created_at).toLocaleString()} · {formatFileSize(note.file_size_bytes)}</p></div><div className="flex gap-2"><Button tone="secondary" onClick={() => void n.copyActiveNote()}><Copy/>Copy notes</Button><IconButton label="Delete this note" onClick={() => n.setDeleteTarget(note)}><Trash2/></IconButton></div></div>
      <div className="flex gap-2 lg:hidden">{['notes','source'].map(t => <Button key={t} aria-pressed={tab===t} tone={tab===t?'primary':'secondary'} onClick={() => setTab(t)}>{t==='notes'?'Study notes':'Source text'}</Button>)}</div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className={(tab==='source'?'':'hidden lg:block ')+'work-surface'}><h3 className="section-heading mb-2">Extracted source</h3><p className="mb-5 text-xs text-muted">Text extracted from your PDF. Layout and images may differ from the original.</p><div className="max-h-[70dvh] overflow-auto pr-3">{note.extracted_markdown ? <Markdown>{note.extracted_markdown}</Markdown> : <Empty>No extracted source is stored for this note.</Empty>}</div></div>
        <div className={(tab==='notes'?'':'hidden lg:block ')+'work-surface'}><h3 className="section-heading mb-5">Study notes</h3><div className="max-h-[70dvh] space-y-7 overflow-auto pr-3">{NOTE_SECTIONS.some(s => note.sections?.[s.key]?.trim()) ? NOTE_SECTIONS.map(s => note.sections?.[s.key]?.trim() ? <section key={s.key}><h4 className="mb-3 border-b border-line pb-2 font-semibold text-accent">{s.title}</h4><Markdown>{note.sections[s.key]!}</Markdown></section> : null) : <Markdown>{note.summary_markdown || note.summary}</Markdown>}</div></div>
      </div>
    </section>}
    {history && <Dialog drawer title="Saved notes" onClose={() => setHistory(false)}><div className="flex-1 overflow-auto p-3">{n.loadingHistory ? <Loading>Loading notes…</Loading> : !n.history.length ? <Empty>No saved notes yet. Upload a PDF to begin.</Empty> : n.history.map(item => <div key={item.id} className="flex items-center gap-2 border-b border-line py-3"><button disabled={n.processing} className="min-w-0 flex-1 text-left" onClick={() => {void n.openNote(item.id);setHistory(false);setUpload(false);}}><strong className="block font-medium">{item.title}</strong><span className="block text-xs text-muted">{item.original_filename}</span><span className="text-xs text-muted">{new Date(item.created_at).toLocaleDateString()} · {item.status}</span></button><IconButton disabled={n.processing} label={'Delete '+item.title} onClick={() => n.setDeleteTarget(item)}><Trash2/></IconButton></div>)}</div></Dialog>}
    {n.deleteTarget && <ConfirmDialog title="Delete saved notes?" action="Delete notes" onClose={() => n.setDeleteTarget(null)} onConfirm={() => void n.confirmDeleteNote(n.deleteTarget!.id)}>This permanently deletes {n.deleteTarget.title}.</ConfirmDialog>}
  </Page>;
}
