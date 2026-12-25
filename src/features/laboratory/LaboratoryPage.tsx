import { useState } from 'react';
import { Page, Panel } from '../../Components/common/Page';
import { Button, LinkButton } from '../../Components/ui/Button';
import { Field, Input, SearchInput, Select } from '../../Components/ui/Fields';
import { ROUTES } from '../../Components/navigation/navConfig';
import { compareLabValue, labCategories, labTests, type LabTest } from './labData';
import { labCases, type LabCase } from './labCases';

function LabExplorer({ test }: { test: LabTest }) {
  const [rangeIndex, setRangeIndex] = useState(0);
  const [custom, setCustom] = useState(false);
  const [low, setLow] = useState('');
  const [high, setHigh] = useState('');
  const [value, setValue] = useState('');
  const range = test.ranges[rangeIndex];
  const lower = custom ? Number(low) : range.low;
  const upper = custom ? Number(high) : range.high;
  const validRange = !custom || (low.trim() !== '' && high.trim() !== '' && Number.isFinite(lower) && Number.isFinite(upper) && lower < upper);
  const result = value.trim() && validRange ? compareLabValue(Number(value), lower, upper) : null;
  return (
    <Panel>
      <div>
        <h2 className="text-lg font-semibold">{test.name}</h2>
        <p className="text-muted">{test.specimen} | {test.unit}</p>
      </div>
      <p>{test.measures}</p>
      <Field label="Reference source and age / population">
        <Select value={rangeIndex} onChange={(e) => { setRangeIndex(Number(e.target.value)); }}>
          {test.ranges.map((r, i) => <option key={i} value={i}>{r.population} - {r.source}</option>)}
        </Select>
      </Field>
      <div className="rounded-md bg-tint p-4">
        <p className="text-xl font-semibold tabular-nums">{range.low}-{range.high} <span className="text-sm font-normal text-muted">{test.unit}</span></p>
        <p className="text-muted">{range.population}</p>
        <a className="text-accent underline" href={range.url} target="_blank" rel="noreferrer">{range.source}</a>
      </div>
      <p className="text-sm text-muted">Selected teaching examples only; age groups not listed are not covered. Source sex labels are preserved. Confirm the applicable population, specimen, method, and units on the performing laboratory's report. Sources checked December 23, 2026; the Iowa appendix includes historical reference material.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-md border border-line p-4">
          <h3 className="font-semibold">Below the interval</h3>
          <p className="mt-1 text-muted">{test.lowMeaning}</p>
        </div>
        <div className="rounded-md border border-line p-4">
          <h3 className="font-semibold">Above the interval</h3>
          <p className="mt-1 text-muted">{test.highMeaning}</p>
        </div>
      </div>
      <p className="border-l-2 border-accent pl-3 text-muted">{test.context}</p>

      <div className="space-y-3 rounded-md bg-soft p-4">
        <h3 className="font-semibold">Compare a fictional result</h3>
        <label className="flex items-start gap-2 text-sm">
          <input className="mt-1" type="checkbox" checked={custom} onChange={(e) => setCustom(e.target.checked)} />
          <span>Use an age-appropriate interval supplied in my teaching case</span>
        </label>
        {custom && <div className="grid gap-3 sm:grid-cols-2">
          <Field label={`Case lower limit (${test.unit})`}><Input type="number" min="0" step="any" value={low} onChange={(e) => setLow(e.target.value)} /></Field>
          <Field label={`Case upper limit (${test.unit})`}><Input type="number" min="0" step="any" value={high} onChange={(e) => setHigh(e.target.value)} /></Field>
        </div>}
        <Field label={`Fictional result (${test.unit})`}><Input type="number" min="0" step="any" placeholder="Enter a sample value" value={value} onChange={(e) => setValue(e.target.value)} /></Field>
        <div role="status" aria-live="polite" className="rounded-md border border-line bg-panel p-3">
          {value.trim()
            ? result
              ? <>
                  <p className="font-semibold">{result}</p>
                  <p className="mt-1 text-sm text-muted">Compared with {lower}-{upper} {test.unit} ({custom ? 'your teaching-case interval' : range.population}). This comparison does not diagnose a condition or determine urgency.</p>
                </>
              : <p className="text-sm text-muted">Enter a finite, nonnegative result and limits with the lower limit less than the upper limit.</p>
            : <p className="text-sm text-muted">Enter a result to compare it with the selected interval.</p>}
        </div>
      </div>
    </Panel>
  );
}

function CasePractice({ item }: { item: LabCase }) {
  const [choice, setChoice] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  return (
    <Panel>
      <div>
        <p className="text-sm font-medium text-muted">Patient case</p>
        <h3 className="text-lg font-semibold">{item.title}</h3>
      </div>
      <p>{item.scenario}</p>
      <fieldset className="space-y-2">
        <legend className="mb-2 font-medium">Choose the best interpretation</legend>
        {item.options.map((option, index) => (
          <label key={option} className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors hover:bg-soft ${choice === index ? 'border-accent bg-tint' : 'border-line'}`}>
            <input className="mt-1" type="radio" name={`case-answer-${item.title}`} checked={choice === index} onChange={() => { setChoice(index); setChecked(false); }} />
            <span>{option}</span>
          </label>
        ))}
      </fieldset>
      <Button disabled={choice === null} onClick={() => setChecked(true)}>Check interpretation</Button>
      {checked && choice !== null && (
        <div role="status" aria-live="polite" className="rounded-md bg-tint p-4">
          <p className="font-semibold">{choice === item.answer ? 'Correct interpretation' : 'Review the interpretation'}</p>
          <p className="mt-1 text-muted">{item.rationale}</p>
        </div>
      )}
    </Panel>
  );
}

export default function LaboratoryPage() {
  const [category, setCategory] = useState<string>(labCategories[0]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('hb');
  const [mode, setMode] = useState('reference');
  const [caseIndex, setCaseIndex] = useState(0);
  const tests = labTests.filter((t) => t.category === category && `${t.name} ${t.measures} ${t.specimen}`.toLowerCase().includes(query.toLowerCase().trim()));
  const test = tests.find((t) => t.id === selected) ?? tests[0];
  const cases = labCases.filter((c) => c.category === category);
  const item = cases[caseIndex] ?? cases[0];

  function pickCategory(next: string) {
    setCategory(next);
    setQuery('');
    setCaseIndex(0);
    const first = labTests.find((t) => t.category === next);
    if (first) setSelected(first.id);
  }

  return (
    <Page title="Nursing Laboratory Values" actions={<LinkButton tone="secondary" to={ROUTES.nursingCarePlan}>Back to care plans</LinkButton>}>
      <p className="text-muted">Explore what tests measure, compare age- and laboratory-specific intervals, and interpret fictional patient cases.</p>
      <div className="border-l-2 border-accent pl-3 text-xs text-muted">
        <p className="font-medium text-ink">Educational reference</p>
        <p className="mt-0.5">Intervals vary by age, laboratory, assay, and population. Use the performing laboratory's report in clinical care. These exercises do not provide diagnoses, critical-value alerts, or treatment recommendations.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Laboratory topic">
          <Select value={category} onChange={(e) => pickCategory(e.target.value)}>
            {labCategories.map((c) => <option key={c}>{c}</option>)}
          </Select>
        </Field>
        <Field label="Learning mode">
          <Select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="reference">Explore reference</option>
            <option value="cases">Practice patient cases</option>
          </Select>
        </Field>
      </div>

      {category === 'ABG interpretation' && (
        <Panel>
          <h2 className="font-semibold">A structured approach to ABGs</h2>
          <p className="text-muted">Use a consistent order before naming the disorder.</p>
          <ol className="list-decimal space-y-2 pl-5">
            <li>Confirm arterial sample, age, oxygen support, timing, and the laboratory's intervals.</li>
            <li>Read pH: adult teaching examples often use 7.35-7.45.</li>
            <li>Compare PaCO2 (teaching interval 35-45 mmHg) and HCO3- (22-26 mEq/L). Higher CO2 drives acidity; higher bicarbonate drives alkalinity.</li>
            <li>Identify the primary process, then evaluate expected compensation. A value within range does not rule out a mixed disorder.</li>
            <li>Assess oxygenation separately using PaO2, oxygen support, and clinical context.</li>
          </ol>
          <a className="text-accent underline" href="https://www.merckmanuals.com/professional/nephrology/acid-base-regulation-and-disorders/acid-base-disorders" target="_blank" rel="noreferrer">Merck Manual: acid-base disorders and expected compensation</a>
        </Panel>
      )}

      {mode === 'reference' ? (
        <div className="space-y-4">
          <SearchInput aria-label="Search tests in this topic" placeholder="Search this topic" value={query} onChange={(e) => setQuery(e.target.value)} />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Tests in this topic">
            {tests.map((t) => (
              <Button key={t.id} tone={test?.id === t.id ? 'primary' : 'secondary'} aria-pressed={test?.id === t.id} onClick={() => setSelected(t.id)}>
                {t.name}
              </Button>
            ))}
          </div>
          {!tests.length && <p className="text-sm text-muted">No matching tests.</p>}
          {test ? <LabExplorer key={test.id} test={test} /> : <Panel><p>No matching tests in this topic.</p><Button tone="secondary" onClick={() => setQuery('')}>Clear search</Button></Panel>}
        </div>
      ) : (
        <div className="space-y-4">
          {cases.length ? (
            <>
              <Field label="Patient case">
                <Select value={caseIndex} onChange={(e) => setCaseIndex(Number(e.target.value))}>
                  {cases.map((c, i) => <option key={c.title} value={i}>{c.title}</option>)}
                </Select>
              </Field>
              {item && <CasePractice key={item.title} item={item} />}
            </>
          ) : (
            <Panel><p className="text-muted">No practice cases are available for this topic yet.</p></Panel>
          )}
        </div>
      )}
    </Page>
  );
}
