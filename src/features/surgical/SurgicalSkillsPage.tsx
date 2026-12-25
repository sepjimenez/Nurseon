import { useEffect, useState } from 'react';
import { Page, Panel, StudyNotice } from '../../Components/common/Page';
import { Button } from '../../Components/ui/Button';
import { Empty, Loading, Notice } from '../../Components/ui/Feedback';
import { SearchInput } from '../../Components/ui/Fields';
import { API_BASE_URL } from '../../config/api.config';

interface Step { id: string; position: number; title: string; instruction: string; rationale: string; checkpoint: string }
interface Skill {
  id: string; title: string; summary: string; category: string; objectives: string[];
  equipment: string[]; preparation: string; safety: string; reflection: string; answer: string;
  sources: { title: string; url: string }[]; steps: Step[];
}

function SkillFlow({ skill, back }: { skill: Skill; back: () => void }) {
  const [index, setIndex] = useState(0);
  const [reviewed, setReviewed] = useState<string[]>([]);
  const [preparing, setPreparing] = useState(true);
  const step = skill.steps[index];
  const complete = reviewed.length === skill.steps.length;
  return <div className="mx-auto w-full max-w-3xl space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5"><Button tone="quiet" onClick={back}>← Procedure library</Button><span className="status-tag">{preparing ? 'Preparation' : complete ? 'Review complete' : 'Guided review'}</span></div>
    <div><p className="eyebrow">{skill.category}</p><h2 className="mt-1 font-display text-2xl font-normal">{skill.title}</h2><p className="mt-1.5 text-sm text-muted">{skill.summary}</p></div>
    {preparing ? <div className="feature-columns"><Panel className="feature-column"><h3 className="section-heading">Before you begin</h3><p className="text-sm">{skill.preparation}</p><h3 className="section-heading">Learning goals</h3><ul className="list-disc space-y-1 pl-5 text-sm">{skill.objectives.map(x => <li key={x}>{x}</li>)}</ul><div className="border-t border-line pt-3"><Button onClick={() => setPreparing(false)}>Begin step-by-step review →</Button></div></Panel><aside className="context-rail feature-column"><h3 className="section-heading">Equipment & preparation</h3><ul className="list-disc space-y-1 pl-5 text-sm">{skill.equipment.map(x => <li key={x}>{x}</li>)}</ul><div className="border-t border-line pt-3"><h3 className="text-sm font-medium">When to pause</h3><p className="mt-1 text-xs text-muted">{skill.safety}</p></div></aside></div> : <div className="feature-columns">
      <aside className="context-toolbar feature-column"><p className="eyebrow">Learning sequence</p><p role="status" className="text-xs">{reviewed.length} / {skill.steps.length} steps reviewed</p><nav aria-label="Procedure steps">{skill.steps.map((item,i) => <button className="rail-button" key={item.id} aria-pressed={index===i} onClick={() => setIndex(i)}><span className="text-[11px]">{reviewed.includes(item.id)?'✓':i+1}</span>{item.title}</button>)}</nav><div className="flex flex-wrap gap-2 pt-1"><Button tone="quiet" onClick={() => setPreparing(true)}>Equipment & safety</Button><Button tone="quiet" onClick={() => {setIndex(0);setReviewed([]);}}>Restart review</Button></div></aside>
      <Panel className="feature-column"><div aria-live="polite"><p className="eyebrow">Step {index+1} / {skill.steps.length}</p><h3 className="mt-1 text-lg font-medium">{step.title}</h3></div><p className="text-sm leading-6">{step.instruction}</p><div className="grid gap-4 border-y border-line py-3 sm:grid-cols-2"><div><h4 className="mb-1 text-xs font-medium">Why this matters</h4><p className="text-xs text-muted">{step.rationale}</p></div><div><h4 className="mb-1 text-xs font-medium">Check before continuing</h4><p className="text-xs text-muted">{step.checkpoint}</p></div></div><label className="flex min-h-9 items-center gap-2 text-xs"><input type="checkbox" checked={reviewed.includes(step.id)} onChange={e => setReviewed(current => e.target.checked ? [...current,step.id] : current.filter(id=>id!==step.id))}/>I have reviewed this step</label><div className="flex justify-between gap-2"><Button tone="secondary" disabled={!index} onClick={() => setIndex(i=>i-1)}>Previous</Button><Button disabled={index===skill.steps.length-1} onClick={() => setIndex(i=>i+1)}>Next step</Button></div>{complete && <div role="status" className="feature-highlight text-xs"><h4 className="font-medium">Review complete</h4><p>Review is not a competency assessment. Discuss your technique with your instructor.</p></div>}</Panel>
    </div>}
    <details className="feature-divider"><summary className="text-sm font-medium">Reflection & references</summary><div className="mt-3 space-y-3 text-sm"><p>{skill.reflection}</p><details><summary className="text-xs text-accent">Show explanation</summary><p className="mt-2 text-xs text-muted">{skill.answer}</p></details><ul className="space-y-1 text-xs">{skill.sources.map(s => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="text-accent transition-colors hover:text-muted">{s.title}</a></li>)}</ul></div></details>
  </div>;
}
export default function SurgicalSkillsPage() {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All topics');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError('');
    void (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/surgical-skills`, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]) });
        if (!response.ok) throw new Error('Unavailable');
        const data: Skill[] = await response.json();
        if (!Array.isArray(data) || data.some(s => !s.id || !s.title || !Array.isArray(s.steps) || !s.steps.length)) throw new Error('Invalid catalog');
        if (!controller.signal.aborted) setSkills(data);
      } catch {
        if (!controller.signal.aborted) setError('We could not load surgical skills. Please retry.');
      } finally { if (!controller.signal.aborted) setLoading(false); }
    })();
    return () => controller.abort();
  }, [attempt]);
  const skill = skills.find(s => s.id === selected);
  const categories = ['All topics', ...new Set(skills.map(s => s.category))];
  const matches = skills.filter(s => (category === 'All topics' || s.category === category)
    && `${s.title} ${s.category} ${s.summary}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <Page title="Surgical Skills" eyebrow="Study / Prepare" description="Explore foundational surgical nursing skills, then review each learning flow at your own pace. Practice with an instructor and follow your facility's approved procedures.">
    <Notice>{error}</Notice>
    {error && <Button onClick={() => setAttempt(a => a + 1)}>Retry loading skills</Button>}
    {loading ? <Loading>Loading surgical skills...</Loading> : error ? null : skill ? <SkillFlow key={skill.id} skill={skill} back={() => setSelected(null)} /> : <>
      <div className="skill-toolbar"><SearchInput aria-label="Search surgical skills" placeholder="Search skills or categories" value={query} onChange={e => setQuery(e.target.value)} />
      <div className="flex flex-wrap gap-1 border-b border-line pb-1" role="group" aria-label="Filter surgical skills by topic">
        {categories.map(topic => <button key={topic} type="button" aria-pressed={category === topic} onClick={() => setCategory(topic)} className={`rounded-none border-b-2 px-2.5 py-1 text-xs transition-colors ${category === topic ? 'border-accent font-medium text-ink' : 'border-transparent text-muted hover:text-ink'}`}>{topic}</button>)}
      </div>
      </div>
      {!skills.length ? <Empty>No surgical skills have been published yet.</Empty> : !matches.length ? <Empty>No skills match your search.</Empty> :
        <div className="divide-y divide-line">{matches.map(item => <button key={item.id} type="button" onClick={() => setSelected(item.id)} className="document-card">
          <span>
            <span className="eyebrow">{item.category} · {item.steps.length} steps</span>
            <strong className="mt-1 block text-sm font-medium">{item.title}</strong>
            <span className="mt-0.5 block max-w-2xl text-xs text-muted">{item.summary}</span>
          </span>
        </button>)}</div>}
    </>}
    <StudyNotice />
  </Page>;
}
