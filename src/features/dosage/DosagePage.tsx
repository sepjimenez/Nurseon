import { useState } from 'react';
import { Page, Panel } from '../../Components/common/Page';
import { Button, LinkButton } from '../../Components/ui/Button';
import { Field, Input, Select } from '../../Components/ui/Fields';
import { ROUTES } from '../../Components/navigation/navConfig';
import { answerMatches, calculate, calculationKinds, conversions, defaultOptions, fieldsFor, formatNumber, practiceExercise, type CalculationKind, type CalculationOptions, type CalculationResult, type Conversion } from './dosageMath';

function WorkedSolution({ result }: { result: CalculationResult }) {
  return (
    <div className="space-y-3 rounded-md border border-line bg-tint p-4">
      <h3 className="font-semibold">Worked solution</h3>
      <ol className="list-decimal space-y-2 pl-5 text-muted">
        {result.steps.map((step) => <li key={step} className="pl-1">{step}</li>)}
      </ol>
      <p className="text-sm text-muted">{result.rounding}</p>
      <p className="rounded-md bg-panel px-3 py-2 text-lg font-semibold">Exercise answer: <span className="tabular-nums">{formatNumber(result.answer)} {result.unit}</span></p>
    </div>
  );
}

function Calculator({ kind }: { kind: CalculationKind }) {
  const [options, setOptions] = useState<CalculationOptions>(defaultOptions);
  const [values, setValues] = useState<string[]>([]);
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [error, setError] = useState('');
  const fields = fieldsFor(kind, options);

  function changeOptions(next: CalculationOptions) {
    setOptions(next);
    setValues([]);
    setResult(null);
    setError('');
  }

  return (
    <div className="grid items-start gap-5 xl:grid-cols-2"><Panel>
      <div>
        <h2 className="text-lg font-semibold">Explore the mathematics</h2>
        <p className="text-muted">Enter fictional exercise quantities. Convert units first if your source quantities use different units.</p>
      </div>
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault();
        setResult(null);
        try {
          setResult(calculate(kind, fields.map((_, i) => Number(values[i] ?? '')), options));
          setError('');
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Check the exercise values.');
        }
      }}>
        {kind === 'weight' && (
          <Field label="Exercise dose basis">
            <Select value={options.basis} onChange={(e) => changeOptions({ ...options, basis: e.target.value as 'dose' | 'day' })}>
              <option value="dose">mg/kg per dose</option>
              <option value="day">mg/kg per day, divided into equal doses</option>
            </Select>
          </Field>
        )}
        {kind === 'conversion' && (
          <Field label="Conversion">
            <Select value={options.conversion} onChange={(e) => changeOptions({ ...options, conversion: e.target.value as Conversion })}>
              {Object.entries(conversions).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}
            </Select>
          </Field>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((label, i) => (
            <Field key={label} label={label}>
              <Input
                required
                type="number"
                min="0"
                step={kind === 'weight' && options.basis === 'day' && i === 2 ? '1' : 'any'}
                inputMode="decimal"
                value={values[i] ?? ''}
                onChange={(e) => {
                  const next = [...values];
                  next[i] = e.target.value;
                  setValues(next);
                  setResult(null);
                  setError('');
                }}
              />
            </Field>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit">Explain calculation</Button>
          <Button tone="secondary" onClick={() => { setValues([]); setResult(null); setError(''); }}>Clear</Button>
        </div>
      </form>
      {error && <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-danger">{error}</p>}
      </Panel><aside aria-live="polite" className="xl:sticky xl:top-28">{result ? <WorkedSolution result={result} /> : <div className="rounded-xl border border-dashed border-line p-7"><p className="eyebrow">Worked solution</p><h3 className="mt-3 font-display text-3xl">Follow every step.</h3><p className="mt-3 text-muted">Enter the exercise quantities and select Explain calculation to see the formula, unit cancellation, rounding rule, and answer.</p></div>}</aside></div>
  );
}

function PracticeQuestion({ kind, index }: { kind: CalculationKind; index: number }) {
  const [answer, setAnswer] = useState('');
  const [checked, setChecked] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const exercise = practiceExercise(kind, index);
  const result = calculate(kind, exercise.values, exercise.options);
  const correct = checked && answerMatches(answer, result.answer);

  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted">Practice</p>
          <h2 className="text-lg font-semibold">Question {index + 1} of 3</h2>
        </div>
        <span className="rounded-md bg-soft px-3 py-1 text-sm font-medium">Answer in {result.unit}</span>
      </div>
      <p className="text-muted">Use these fictional quantities to calculate the answer in <strong className="text-ink">{result.unit}</strong>.</p>
      {kind === 'weight' && <p className="rounded-md border border-line px-3 py-2 text-sm"><span className="font-medium">Basis:</span> {exercise.options.basis === 'day' ? 'mg/kg/day, divided into equal doses' : 'mg/kg/dose'}</p>}
      {kind === 'conversion' && <p className="rounded-md border border-line px-3 py-2 text-sm"><span className="font-medium">Conversion:</span> {conversions[exercise.options.conversion].label}</p>}
      <dl className="divide-y divide-line rounded-md border border-line">
        {fieldsFor(kind, exercise.options).map((label, i) => (
          <div key={label} className="flex flex-wrap items-baseline justify-between gap-3 px-3 py-2.5">
            <dt className="text-muted">{label}</dt>
            <dd className="font-semibold tabular-nums">{exercise.values[i]}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted">{result.rounding}</p>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); setChecked(true); }}>
        <Field label={`Your answer (${result.unit})`}>
          <Input required type="number" min="0" step="any" inputMode="decimal" value={answer} onChange={(e) => { setAnswer(e.target.value); setChecked(false); }} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={!answer.trim()}>Check answer</Button>
          <Button tone="secondary" onClick={() => setRevealed(!revealed)}>{revealed ? 'Hide' : 'Show'} worked solution</Button>
        </div>
      </form>
      {checked && (
        <p role="status" aria-live="polite" className={`rounded-md px-3 py-2 font-medium ${correct ? 'bg-good/10 text-good' : 'bg-danger/10 text-danger'}`}>
          {correct ? 'Correct - the value and requested unit agree.' : 'Not quite. Check the units, dose basis, and final rounding, or review the worked solution.'}
        </p>
      )}
      {revealed && <WorkedSolution result={result} />}
    </Panel>
  );
}

export default function DosagePage() {
  const [kind,setKind]=useState<CalculationKind>('tablets');
  const [mode,setMode]=useState('calculator');
  const [index,setIndex]=useState(0);
  const selected=calculationKinds.find(x=>x.id===kind);
  return <Page title="Dosage Calculator" eyebrow="Practice / Mathematics" description="Work through the units, understand the formula, and explain your answer." actions={<LinkButton tone="secondary" to={ROUTES.nursingCarePlan}>Care plans</LinkButton>}>
    <div className="dosage-notice"><strong>Education only — not for actual patient care</strong><p className="mt-1 text-sm text-muted">Use fictional quantities. This tool does not assess drug suitability, maximum doses, formulation, renal adjustments, or equipment. Actual care requires approved clinical systems, clinical references, institutional guidance, and appropriate independent verification.</p></div>
    <div className="learning-flow">
      <aside className="context-toolbar"><p className="eyebrow">Calculation topics</p><nav aria-label="Calculation topics">{calculationKinds.map((item,i)=><button className="rail-button" key={item.id} aria-pressed={kind===item.id} onClick={()=>{setKind(item.id);setIndex(0);}}><span className="text-xs">{String(i+1).padStart(2,'0')}</span>{item.label}</button>)}</nav><p className="border-t border-line pt-4 text-xs text-muted">Convert source quantities to the displayed units before calculating.</p></aside>
      <section className="min-w-0 space-y-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">{selected?.label}</h2><div className="flex gap-1 rounded-lg bg-soft p-1">{[['calculator','Explore'],['practice','Practice']].map(([id,label])=><Button key={id} tone={mode===id?'primary':'quiet'} aria-pressed={mode===id} onClick={()=>setMode(id)}>{label}</Button>)}</div></div><div className="border-y border-line py-4"><p className="eyebrow mb-2">Formula</p><p className="text-base font-medium">{selected?.formula}</p></div>
        {mode==='calculator'?<Calculator key={kind} kind={kind}/>:<><PracticeQuestion key={kind+'-'+index} kind={kind} index={index}/><nav className="flex gap-2" aria-label="Practice questions">{[0,1,2].map(i=><Button key={i} tone={i===index?'primary':'secondary'} aria-pressed={i===index} onClick={()=>setIndex(i)}>Question {i+1}</Button>)}</nav></>}
      </section>
    </div>
    <p className="text-xs text-muted">Rounding rules are specific to each exercise, not clinical policy. Practice stays in this session. Reference: <a className="text-accent underline" href="https://www.ncbi.nlm.nih.gov/books/NBK596732/?report=reader" target="_blank" rel="noreferrer">Open RN — Math Calculations</a>.</p>
  </Page>;
}
