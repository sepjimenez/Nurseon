import { useState } from 'react';
import { Copy, History, Plus, Pin, ArrowLeft, ArrowRight, FlaskConical } from 'lucide-react';
import { Page, Panel } from '../../Components/common/Page';
import { UnsavedChanges } from '../../Components/common/UnsavedChanges';
import { HistoryItem } from '../../Components/common/HistoryItem';
import { Button, IconButton, LinkButton } from '../../Components/ui/Button';
import { ROUTES } from '../../Components/navigation/navConfig';
import { Input, SearchInput, Select, Textarea } from '../../Components/ui/Fields';
import { Empty, Loading, Notice } from '../../Components/ui/Feedback';
import { ConfirmDialog, Dialog } from '../../Components/ui/Dialog';
import { useNursingCarePlan } from './useNursingCarePlan';
const sections = [
  {field:'assessment',label:'Assessment',hint:'Record the subjective and objective findings that inform this plan.'},
  {field:'diagnosis',label:'Nursing diagnosis',hint:'Connect the assessment findings to the nursing problem.'},
  {field:'planning',label:'Goals & outcomes',hint:'Describe the expected outcomes and how they will be measured.'},
  {field:'implementation',label:'Interventions',hint:'Document the planned nursing actions and their timing.'},
  {field:'rationale',label:'Scientific rationale',hint:'Explain the reasoning and supporting references for the interventions.'},
  {field:'evaluation',label:'Evaluation',hint:'Review the response against the expected outcomes.'},
] as const;
export default function CarePlansPage() {
  const p=useNursingCarePlan();
  const [history,setHistory]=useState(false);
  const [index,setIndex]=useState(0);
  const [review,setReview]=useState(false);
  const plan=p.currentPlan;
  const current=sections[index];
  return <Page title="Care Plans" eyebrow="Practice / Clinical reasoning" description="Connect assessment, action, and evaluation in one considered plan." actions={<><Button tone="secondary" onClick={() => setHistory(true)}><History/>Plan library</Button><Button disabled={p.saving} onClick={() => {void p.createNewPlan();setReview(false);setIndex(0);}}><Plus/>New care plan</Button></>}>
    <UnsavedChanges dirty={['unsaved','saving','error'].includes(p.saveState)}/>
    <Notice onClose={() => p.setError('')}>{p.error}</Notice>
    {p.loading ? <Loading>Opening care plans…</Loading> : plan ? <div className="mx-auto w-full max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-2.5">
          {p.editingId===plan.id ? (
            <form className="flex flex-wrap items-center gap-2" onSubmit={e => {e.preventDefault();void p.handleRename();}}>
              <Input required autoFocus aria-label="Patient or case name" value={p.editName} onChange={e => p.setEditName(e.target.value)} className="w-56"/>
              <Button type="submit" disabled={!p.editName.trim()}>Save</Button>
              <Button tone="quiet" onClick={() => p.setEditingId(null)}>Cancel</Button>
            </form>
          ) : (
            <>
              <h2 className="text-lg font-medium">{plan.favorite && <Pin className="mr-1.5 inline size-3.5 text-accent"/>}{plan.patient_name}</h2>
              <button type="button" className="text-xs text-muted transition-colors hover:text-ink" onClick={() => {p.setEditingId(plan.id);p.setEditName(plan.patient_name);}}>Rename</button>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-36">
            <Select aria-label="Plan status" value={plan.status} onChange={e => p.handleFieldChange('status',e.target.value)}>
              {['Draft','In Progress','Completed'].map(s => <option key={s}>{s}</option>)}
            </Select>
          </div>
          <Button tone="secondary" aria-pressed={review} onClick={() => setReview(!review)}>{review?'Edit sections':'Review plan'}</Button>
          <IconButton label="Duplicate care plan" onClick={() => void p.handleDuplicate(plan.id)}><Copy/></IconButton>
          <LinkButton tone="quiet" to={ROUTES.laboratoryValues}><FlaskConical size={14}/>Labs</LinkButton>
        </div>
      </div>

      <nav aria-label="Care plan sections" className="flex flex-wrap gap-1 border-b border-line">
        {sections.map((s,i) => (
          <button
            key={s.field}
            type="button"
            aria-pressed={!review&&index===i}
            onClick={() => {setIndex(i);setReview(false);}}
            className={`inline-flex items-center gap-1.5 rounded-none border-b-2 px-2.5 py-2 text-xs transition-colors ${!review&&index===i ? 'border-accent font-medium text-ink' : 'border-transparent text-muted hover:text-ink'}`}
          >
            <span className="text-[11px] tabular-nums">{String(i+1).padStart(2,'0')}</span>
            <span>{s.label}</span>
            {plan[s.field]?.trim() && <span aria-label="Contains content" className="size-1.5 rounded-full bg-accent"/>}
          </button>
        ))}
      </nav>

      {review ? (
        <div className="space-y-4">
          {sections.map(s => (
            <section key={s.field} className="border-b border-line pb-4 last:border-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-medium">{s.label}</h3>
                <Button tone="quiet" onClick={() => {setIndex(sections.indexOf(s));setReview(false);}}>Edit</Button>
              </div>
              <p className="mt-1.5 whitespace-pre-wrap text-sm text-muted">{plan[s.field] || 'No content entered.'}</p>
            </section>
          ))}
        </div>
      ) : (
        <section className="space-y-3">
          <div className="space-y-0.5">
            <p className="eyebrow">Section {index+1} of {sections.length}</p>
            <h3 className="text-lg font-medium">{current.label}</h3>
            <p className="text-xs text-muted">{current.hint}</p>
          </div>
          <Textarea aria-label={current.label} rows={10} value={plan[current.field] || ''} onChange={e => p.handleFieldChange(current.field,e.target.value)}/>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button tone="secondary" disabled={index===0} onClick={() => setIndex(i=>i-1)}><ArrowLeft/>Previous</Button>
            {index<sections.length-1 ? <Button onClick={() => setIndex(i=>i+1)}>Next section<ArrowRight/></Button> : <Button onClick={() => setReview(true)}>Review plan<ArrowRight/></Button>}
          </div>
        </section>
      )}

      <div className="save-bar bottom-20 md:bottom-3">
        <span role="status" className={`text-xs ${p.saveState==='error'?'text-danger':'text-muted'}`}>
          {({idle:'Saved plan loaded',unsaved:'Changes waiting to save…',saving:'Saving changes…',saved:'All changes saved',error:'Changes not saved — retry before leaving'})[p.saveState]}
        </span>
        <Button tone="secondary" disabled={p.saving || p.saveState==='idle' || p.saveState==='saved'} onClick={() => void p.flushEdits()}>{p.saveState==='error'?'Retry save':'Save now'}</Button>
      </div>
    </div> : <Panel><h2 className="text-base font-medium">Start with a patient scenario</h2><Empty>{p.error ? 'Care plans could not be loaded. Open the library or retry your connection.' : 'Create a care plan, or open an existing plan from your library.'}</Empty><Button onClick={p.createNewPlan}><Plus/>Create care plan</Button></Panel>}
    {history && <Dialog drawer title="Plan library" onClose={() => setHistory(false)}><div className="p-3"><SearchInput aria-label="Search care plans" placeholder="Search patient or assessment" value={p.searchQuery} onChange={e => p.setSearchQuery(e.target.value)}/></div><div className="flex-1 overflow-auto p-2">{!p.sortedPlans.length && <Empty>No matching care plans.</Empty>}{p.sortedPlans.map(item => <HistoryItem key={item.id} title={item.patient_name} meta={item.status+' · '+p.formatRelativeTime(item.updated_at)} active={plan?.id===item.id} pinned={item.favorite} onSelect={() => {void p.selectPlan(item.id);setHistory(false);}} onPin={() => p.handleToggleFavorite(item.id)} onDelete={() => p.setShowDeleteConfirm(item.id)}><IconButton label={'Duplicate '+item.patient_name} onClick={() => void p.handleDuplicate(item.id)}><Copy/></IconButton></HistoryItem>)}</div></Dialog>}
    {p.showDeleteConfirm && <ConfirmDialog title="Delete care plan?" action="Delete plan" onClose={() => p.setShowDeleteConfirm(null)} onConfirm={() => void p.handleDelete(p.showDeleteConfirm!)}>This permanently removes the selected care plan.</ConfirmDialog>}
  </Page>;
}
