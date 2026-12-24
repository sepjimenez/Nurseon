import { useEffect, useRef, useState } from 'react';
import { Page, Panel, StudyNotice } from '../../Components/common/Page';
import { Notice } from '../../Components/ui/Feedback';
import { Button } from '../../Components/ui/Button';
import { Field, Textarea, SearchInput } from '../../Components/ui/Fields';
import { UnsavedChanges } from '../../Components/common/UnsavedChanges';
import { useCaseStudies } from './useCaseStudies';

export default function CasesPage() {
  const c = useCaseStudies();
  const [dossier,setDossier]=useState(false);
  const [library,setLibrary]=useState('patients');
  const [query,setQuery]=useState('');
  const [selectedStage,setStage]=useState<string|null>(null);
  const d = c.detail;
  const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [d?.messages.length, c.sending]);
  const patient = d?.session.patient_snapshot;
  const active = d?.session.session_status === 'active';
  const stage = selectedStage ?? (active ? 'interview' : d?.assessments.length ? 'evaluation' : 'plan');
  const dirty = !!d && (!!c.draft.trim() || (!active && !d.student_submission && c.interventions.some(v=>v.trim())));
  const leave = () => { if (!dirty || window.confirm('Leave this case and discard unsaved writing?')) { c.back(); setStage(null); } };
  return <Page title="Case studies" eyebrow="Practice / Patient simulations" description="Listen to the patient, connect the findings, and explain your nursing decisions.">
    <UnsavedChanges dirty={dirty}/>

    <Notice>{c.error}</Notice>
    <div aria-label="Assessment allowance" className="space-y-2">
      <p role="status" className="font-medium">{c.usage ? `${c.usage.remaining}/${c.usage.max_limit} assessments remaining` : c.usageLoading ? 'Loading assessment allowance...' : 'Assessment allowance unavailable'}</p>
      {c.usageError && <><Notice>{c.usageError}</Notice><Button disabled={c.usageLoading} onClick={() => void c.refreshUsage()}>Retry allowance</Button></>}
      {c.usage?.remaining === 0 && <p>You can complete assessments again at {new Date(c.usage.reset_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })} (your local time). You can still review your history.</p>}
    </div>
    <p className="text-sm text-muted">Practice patient interviews with reusable educational cases. Your conversations are saved to your account.</p>
    <p role="status" className="text-sm font-medium">Each patient interview allows 5 assessment messages. Use them to ask relevant questions about the patient’s findings.</p>
    {!d ? <div className="space-y-6"><div className="flex flex-wrap items-center justify-between gap-4"><nav aria-label="Simulation library" className="flex gap-2"><Button tone={library==='patients'?'primary':'secondary'} onClick={()=>setLibrary('patients')}>Patient cases</Button><Button tone={library==='history'?'primary':'secondary'} onClick={()=>setLibrary('history')}>My sessions</Button></nav><SearchInput aria-label="Search patient cases" placeholder="Search case or complaint" value={query} onChange={e=>setQuery(e.target.value)}/></div>
      {library==='patients' && <section aria-label="Available patients" className="patient-collection">
        <div className="flex items-center justify-between py-3"><h2 className="font-semibold">Available patients</h2><Button disabled={c.busy} onClick={c.refresh}>Refresh patients</Button></div>
        {!c.loaded && <p className="py-6">{c.busy ? 'Loading patient records...' : 'Patient records could not be loaded. Use Refresh patients to try again.'}</p>}
        {c.loaded && !c.patients.length && <p className="py-6">No patient cases are available yet. Check back for published learning cases.</p>}
        {c.loaded && c.patients.length>0 && !c.patients.some(p=>(p.case_title+' '+p.chief_complaint).toLowerCase().includes(query.toLowerCase())) && <p className="py-8 text-muted">No cases match your search.</p>}
        {c.patients.filter(p=>(p.case_title+' '+p.chief_complaint).toLowerCase().includes(query.toLowerCase())).map(p => <article key={p.id} className="case-card">
          <div className="space-y-2"><p className="text-sm text-muted">{p.difficulty_level} / {p.age} years / {p.sex}</p>
            <h2 className="text-lg font-semibold">{p.case_title}</h2><p>{p.patient_name} / {p.chief_complaint}</p>
            <p className="text-sm text-muted">{p.scenario_description}</p></div>
          <Button disabled={c.busy} onClick={() => c.start(p.id)}>Start simulation</Button>
        </article>)}
      </section>}
      {library==='history' && <section aria-label="Session history"><h2 className="mb-3 text-lg font-semibold">Your simulation history</h2>
        {!c.sessions.length && <p>No previous sessions.</p>}
        <div className="collection-grid">{c.sessions.filter(s=>s.patient_snapshot.case_title.toLowerCase().includes(query.toLowerCase())).map(s => <div key={s.id} className="work-surface flex flex-wrap items-center justify-between gap-3">
          <div><p className="font-medium">{s.patient_snapshot.case_title}</p><p className="text-sm text-muted">{new Date(s.case_assessments?.[0]?.released_at ?? s.started_at).toLocaleString()} / {s.case_assessments?.[0]?.released_at ? `Completed ? ${s.case_assessments[0].assessment_data.percentage_score ?? s.case_assessments[0].assessment_data.score}%` : s.session_status === 'active' ? 'Interview in progress' : 'Awaiting evaluation'}</p></div>
          <Button disabled={c.busy} onClick={() => c.open(s.id)}>{s.session_status === 'active' ? 'Continue' : 'Review'}</Button>
        </div>)}</div>
      </section>}
    </div> : <>
      <div className="flex flex-wrap items-center gap-3"><Button disabled={c.busy} onClick={leave}>All patients</Button>
        <span className="text-sm">{active ? 'Interview in progress' : d.assessments.length ? 'Assessment completed' : 'Interview ended'}</span>
        {active && <Button disabled={c.busy || !!d.session.pending_request} onClick={async()=>{await c.end();setStage(null);}}>End interview and plan interventions</Button>}
        <Button disabled={c.busy} onClick={() => {if(!dirty || window.confirm('Refresh and discard unsaved writing?')) void c.open(d.session.id);}}>Refresh conversation</Button>
      </div>
      <nav aria-label="Case workflow" className="flex flex-wrap gap-2 border-y border-line py-3">{[['interview','01 · Interview'],['plan','02 · Interventions'],['evaluation','03 · Evaluation']].map(([id,label])=><Button key={id} tone={stage===id?'primary':'quiet'} aria-pressed={stage===id} disabled={(id==='plan' && active)||(id==='evaluation' && !d.assessments.length)} onClick={()=>setStage(id)}>{label}</Button>)}</nav>
      <div className="learning-flow">
        <aside className="context-toolbar patient-dossier"><p className="eyebrow">Patient dossier</p>
          <h2 className="text-lg font-semibold">{patient?.patient_name}</h2>
          <p>{patient?.age} years / {patient?.sex}</p><p>{patient?.chief_complaint}</p>
          <p className="text-sm text-muted">{patient?.scenario_description}</p>
          <Button tone="secondary" className="inline-flex" aria-expanded={dossier} onClick={()=>setDossier(!dossier)}>{dossier?'Hide':'Show'} patient details</Button><div className={(dossier?'':'hidden ')+'patient-details'}><h3 className="font-semibold">Patient background</h3><p className="text-sm">{patient?.patient_background || 'Not recorded'}</p>
          {(['symptoms', 'medical_history'] as const).map(key => <div key={key}><h3 className="font-semibold">{key === 'symptoms' ? 'Presenting symptoms' : 'Medical history'}</h3>
            {patient?.[key]?.length ? <ul className="list-disc pl-5 text-sm">{patient[key]?.map((item, i) => <li key={i}>{item}</li>)}</ul> : <p className="text-sm text-muted">Not recorded</p>}</div>)}
          <h3 className="font-semibold">Recorded vital signs</h3>
          {!Object.keys(patient?.vitals ?? {}).length && <p className="text-sm text-muted">Not recorded</p>}
          <dl className="space-y-2">{Object.entries(patient?.vitals ?? {}).map(([key, value]) => <div key={key}><dt className="text-sm text-muted">{key.replaceAll('_', ' ')}</dt><dd>{value}</dd></div>)}</dl>
        </div></aside>
        <section className="min-w-0 space-y-5" aria-label="Patient conversation">
          {stage==='interview' && <><p role="status" className="text-sm font-medium">Messages with this patient: {c.studentMessages}/{c.messageLimit} ({c.messagesRemaining} remaining). You can only communicate with each patient in 5 messages, so ask relevant questions and do not send confirmations unrelated to the case.</p>
          <div role="log" aria-live="polite" className="max-h-[60vh] space-y-5 overflow-y-auto">
            {!d.messages.length && <p className="py-8 text-muted">Begin with a focused assessment question about this patient’s findings.</p>}
            {d.messages.map(m => <article key={m.id} className={`max-w-[90%] rounded-lg border border-line p-4 ${m.sender_type === 'student' ? 'ml-auto bg-accent/10' : 'mr-auto'}`}><p className="mb-1 text-sm font-semibold">{m.sender_type === 'student' ? 'You' : patient?.patient_name}</p><p className="whitespace-pre-wrap break-words">{m.message_content}</p>{m.created_at && <time className="mt-2 block text-xs text-muted" dateTime={m.created_at}>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>}</article>)}
            {c.sending && <div role="status" className="space-y-3">
              {!d.messages.some(m => m.request_id === d.session.pending_request) && <p className="ml-auto max-w-[90%] rounded-lg border border-line bg-accent/10 p-4 whitespace-pre-wrap">{c.outgoing}</p>}
              <p className="text-sm text-muted">{patient?.patient_name} is responding...</p>
            </div>}
            <div ref={bottom} />
          </div>
          {active && (c.messagesRemaining === 0 && !c.retryPending ? <Panel><p>Message limit reached for this patient. End the interview and submit your nursing interventions for evaluation.</p></Panel> : <form className="space-y-3" onSubmit={e => { e.preventDefault(); void c.send(); }}>
            <Field label="Ask the patient"><Textarea rows={3} maxLength={2000} required value={c.draft} disabled={c.busy || c.retryPending} onChange={e => c.setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (!c.busy) void c.send(); } }} /></Field>
            <p className="text-xs text-muted">Enter to send. Shift+Enter for a new line.</p>
            <Button type="submit" disabled={c.busy || !c.draft.trim()}>{c.busy ? 'Waiting for patient...' : c.retryPending ? 'Retry question' : 'Send question'}</Button>
          </form>)}
          </>}
          {!active && stage==='plan' && <Panel><h2 className="font-semibold">Nursing interventions</h2>
            {d.student_submission ? <><p className="text-sm">Submitted interventions (read-only)</p><ol className="list-decimal space-y-2 pl-5">{(() => { try { return (JSON.parse(d.student_submission) as string[]).map((v, i) => <li key={i} className="whitespace-pre-wrap">{v}</li>); } catch { return <li>{d.student_submission}</li>; } })()}</ol>
              {!d.assessments.length && <><p>Your submission is locked. Evaluation is pending or needs a retry. No daily assessment is consumed until the result is saved.</p><Button disabled={c.busy || c.usage?.remaining === 0} onClick={async()=>{await c.assess();setStage(null);}}>{c.busy ? 'Evaluating?' : 'Retry evaluation'}</Button></>}</> : <>
              <div id="intervention-guidance" className="space-y-2 text-sm text-muted">
                <p>Write one specific nursing action per entry, based on this patient's findings. Explain what you would do, when or how often, why it is needed, and how you would check the outcome.</p>
                <p>Use this structure: I would [action] for [patient finding], [timing], because [reason]. I would evaluate the response by [what to reassess].</p>
                <p>Writing example: “I would ask the patient to rate and describe their reported pain before and after a comfort measure, to compare their response and document whether it helped.” Adapt your answer to this case; the example is not an answer key.</p>
              </div>
              {c.interventions.map((value, index) => <div key={index} className="space-y-2">
                <Field label={`Intervention ${index + 1}`}><Textarea rows={3} maxLength={1000} value={value} disabled={c.busy} aria-describedby="intervention-guidance"
                  placeholder="I would [specific action] because [reason based on the case]. I would do this [when/how often] and reassess [expected response]."
                  onChange={e => c.setInterventions(c.interventions.map((v, i) => i === index ? e.target.value : v))} /></Field>
                <Button disabled={c.busy || c.interventions.length === 1} onClick={() => c.setInterventions(c.interventions.filter((_, i) => i !== index))}>Remove intervention</Button>
              </div>)}
              <Button disabled={c.busy || c.interventions.length >= 20} onClick={() => c.setInterventions([...c.interventions, ''])}>Add intervention</Button>
              <Button disabled={c.busy || !c.usage || c.usage.remaining === 0 || !c.interventions.some(v => v.trim())} onClick={c.assess}>{c.busy ? 'Evaluating interventions...' : 'Submit for evaluation'}</Button>
            </>}
            <p role="status">{c.notice}</p>
          </Panel>}
          {stage==='evaluation' && d.assessments.map((a, i) => <Panel key={i}>
            <Button disabled={c.busy} onClick={leave}>{c.usage?.remaining === 0 ? 'Review patients and history' : 'Choose another patient'}</Button>
            <h2 className="text-2xl font-semibold">{a.assessment_data.percentage_score ?? a.assessment_data.score}%</h2>
            <p>{a.assessment_data.overall_feedback ?? a.assessment_data.feedback}</p>
            <h3 className="font-semibold">How your score was determined</h3><p>{a.assessment_data.scoring_basis ?? 'Legacy assessment'}</p>{a.assessment_data.scoring_breakdown?.map((row, j) => <p key={j}><strong>{row.criterion}: {row.earned_points}/{row.available_points}</strong> - {row.explanation}</p>)}
            {(['correct_interventions', 'partially_correct_interventions', 'incorrect_interventions', 'missed_interventions'] as const).map(k => <section key={k} className="border-t border-line pt-3">
              <h3 className="font-semibold capitalize">{k.replaceAll('_', ' ')}</h3>
              {a.assessment_data[k]?.length ? a.assessment_data[k]?.map((v, j) => <div key={j} className="py-2"><p className="font-medium">{v.intervention}</p><p>{v.explanation}</p></div>) : <p className="text-sm text-muted">None identified</p>}
            </section>)}
            {(['safety_concerns', 'improvement_suggestions', 'clinical_explanations'] as const).map(k => <section key={k}><h3 className="font-semibold capitalize">{k.replaceAll('_', ' ')}</h3><ul className="list-disc pl-5">{a.assessment_data[k]?.map((v, j) => <li key={j}>{v}</li>)}</ul></section>)}
            <p className="text-sm text-muted">Educational feedback only. This evaluation does not replace clinical supervision.</p>
          </Panel>)}
        </section>
      </div>
    </>}
    <StudyNotice />
  </Page>;
}
