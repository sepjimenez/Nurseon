import { Check, Maximize, Minus, Plus, RotateCcw, Stethoscope, X } from 'lucide-react';
import { Page, StudyNotice } from '../../Components/common/Page';
import { Button, IconButton } from '../../Components/ui/Button';
import { SearchInput, Select } from '../../Components/ui/Fields';
import { Empty, Loading, Notice } from '../../Components/ui/Feedback';
import { useAnatomyLab, type StructureSummary } from './useAnatomyLab';
import { BODY_REGIONS } from './bodyRegions';

type Lab = ReturnType<typeof useAnatomyLab>;
function BodyMap({ lab }: { lab: Lab }) {
  return (
    <section aria-label="Interactive body map" className="anatomy-map feature-column space-y-3">
      <div className="flex flex-wrap items-center justify-center gap-1 text-xs">
        <IconButton label="Zoom out" disabled={lab.zoom <= 0.6} onClick={lab.zoomOut}>
          <Minus />
        </IconButton>
        <span className="w-12 text-center tabular-nums">{Math.round(lab.zoom * 100)}%</span>
        <IconButton label="Zoom in" disabled={lab.zoom >= 2.5} onClick={lab.zoomIn}>
          <Plus />
        </IconButton>
        <IconButton label="Reset zoom" onClick={lab.resetZoom}>
          <Maximize />
        </IconButton>
        <Button tone="quiet" onClick={lab.resetExplorer}>
          <RotateCcw />
          Full body
        </Button>
      </div>
      <div className="anatomy-viewport">
        <svg
          viewBox="-45 0 390 660"
          width={Math.round(340 * lab.zoom)}
          height={Math.round(570 * lab.zoom)}
          className="mx-auto max-w-none"
          role="group"
          aria-label="Front view of body regions"
        >
          {BODY_REGIONS.map((region) => {
            const regionId = lab.regions.some((r) => r.id === region.id)
              ? region.id
              : region.id.replace(/_[lr]$/, '');
            const systems = lab.structures
              .filter((s) => s.region === regionId)
              .map((s) => lab.systems.find((system) => system.name === s.category)?.id);
            const layer = systems.find((id) => id && lab.activeLayers.includes(id));
            const dim = lab.selectedSystem !== 'all' && !systems.includes(lab.selectedSystem);
            const selected = lab.selectedRegionId === regionId;
            const choose = () => lab.selectRegion(regionId);
            return (
              <g
                key={region.id}
                role="button"
                tabIndex={0}
                aria-label={
                  region.label +
                  (region.id.endsWith('_l')
                    ? ' (anatomical right)'
                    : region.id.endsWith('_r')
                      ? ' (anatomical left)'
                      : '')
                }
                aria-pressed={selected}
                onClick={choose}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    choose();
                  }
                }}
                data-system={layer || undefined}
                className={'anatomy-region cursor-pointer ' + (dim && !selected ? 'opacity-40' : '')}
              >
                <path
                  d={region.path}
                  transform={region.mirror ? 'translate(300 0) scale(-1 1)' : undefined}
                  className="anatomy-region-shape"
                />
                <text
                  x={region.mirror ? 300 - region.labelX : region.labelX}
                  y={region.labelY}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="pointer-events-none fill-ink text-sm font-medium"
                >
                  {region.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="text-xs text-muted">Front view. Left and right refer to the person's anatomical sides.</p>
      <Button tone="quiet" aria-pressed={lab.selectedRegionId === 'back'} onClick={() => lab.selectRegion('back')}>Explore back and spine</Button>
      <div className="feature-divider space-y-2 pt-3">
        <p className="eyebrow">Highlight body systems</p>
        <div className="flex flex-wrap justify-center gap-1">
          {lab.layers.map((layer) => (
            <button
              key={layer.id}
              aria-pressed={lab.activeLayers.includes(layer.id)}
              data-system={layer.id}
              className="anatomy-system-toggle"
              onClick={() => lab.toggleLayer(layer.id)}
            >
              <span className="anatomy-system-dot" aria-hidden="true"/>
              {layer.name}
              {lab.activeLayers.includes(layer.id) && <Check size={12} aria-hidden="true"/>}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Structures({
  items,
  select,
}: {
  items: StructureSummary[];
  select: (item: StructureSummary) => void;
}) {
  return (
    <div className="divide-y divide-line">
      {items.map((s) => (
        <button
          key={s.id}
          onClick={() => select(s)}
          className="flex min-h-8 w-full flex-wrap items-center justify-between gap-2 px-1 py-2 text-left text-xs transition-colors hover:text-muted sm:text-sm"
        >
          <span className="font-normal text-ink">{s.name}</span>
          <span className="text-[11px] text-muted">{s.category}</span>
        </button>
      ))}
    </div>
  );
}

function AnatomyDetails({ lab }: { lab: Lab }) {
  const s = lab.selectedStructure;
  if (lab.structureLoading) return <Loading>Loading structure…</Loading>;
  if (!s && !lab.selectedRegionId)
    return (
      <Empty>
        Select a body region or search for a structure to see its function and clinical relevance.
      </Empty>
    );
  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-base font-medium">{s?.name || lab.activeRegion?.label || 'Region'}</h2>
        <IconButton label="Clear selection" onClick={lab.resetExplorer}>
          <X />
        </IconButton>
      </div>
      {s ? (
        <>
          {lab.activeRegion && <Button tone="quiet" onClick={() => lab.selectRegion(lab.activeRegion!.id)}>Back to {lab.activeRegion.label}</Button>}
          <p className="text-muted">{[s.category, s.type, s.location].filter(Boolean).join(' · ')}</p>
          {s.function && (
            <div>
              <h3 className="font-semibold">Function</h3>
              <p>{s.function}</p>
            </div>
          )}
          {!!s.key_facts?.length && (
            <div>
              <h3 className="font-semibold">Key facts</h3>
              <ul className="list-disc pl-5">
                {s.key_facts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          )}
          {!!s.anatomical_landmarks?.length && (
            <div>
              <h3 className="font-semibold">Anatomical landmarks</h3>
              <p>{s.anatomical_landmarks.join(' · ')}</p>
            </div>
          )}
          {s.clinical_relevance && (
            <div>
              <h3 className="font-semibold">Clinical relevance</h3>
              <p>{s.clinical_relevance}</p>
            </div>
          )}
          {!!s.related_structures_details?.length && (
            <div>
              <h3 className="font-semibold">Related structures</h3>
              <Structures items={s.related_structures_details} select={lab.resolveSearchResult} />
            </div>
          )}
          <Button onClick={() => lab.askNurseTutor(s)}>
            <Stethoscope />
            Ask Nurse tutor
          </Button>
        </>
      ) : <>
        <p>{lab.activeRegion?.overview}</p>
        <h3 className="font-semibold">Landmarks</h3>
        <p>{lab.activeRegion?.landmarks.join(' · ')}</p>
        <h3 className="font-semibold">Nursing relevance</h3>
        <p>{lab.activeRegion?.clinical_relevance}</p>
        <h3 className="font-semibold">Explore structures</h3>
        {lab.regionStructures.length ? <Structures items={lab.regionStructures} select={lab.resolveSearchResult} />
          : <Empty>No structures in this region match the selected system. Choose All systems to see this region's content.</Empty>}
      </>}
      {!!lab.activeRegion?.sources.length && <div className="space-y-1 text-sm"><h3 className="font-semibold">Regional anatomy reference</h3>
        {lab.activeRegion.sources.map(source => <a key={source.url} className="block underline" href={source.url} target="_blank" rel="noreferrer">{source.title}</a>)}
      </div>}
    </div>
  );
}

export default function AnatomyPage() {
  const lab = useAnatomyLab();
  return (
    <Page title="Anatomy lab" eyebrow="Study / Explore" description="Start with a region. Explore the structures and connect them to nursing practice.">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem]">
        <SearchInput
          aria-label="Search structures"
          value={lab.searchQuery}
          placeholder="Search structures"
          onChange={(e) => lab.handleSearch(e.target.value)}
          onFocus={() => lab.searchQuery.trim() && lab.setSearchActive(true)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') lab.setSearchActive(false);
          }}
        />
        <Select
          aria-label="Body system"
          value={lab.selectedSystem}
          onChange={(e) => lab.setSelectedSystem(e.target.value)}
        >
          <option value="all">All systems</option>
          {lab.systems.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
      </div>
      {lab.searchActive && (
        <div className="max-h-64 overflow-auto rounded-md border border-line bg-panel">
          {lab.searching ? (
            <Loading>Searching…</Loading>
          ) : lab.searchResults.length ? (
            <Structures items={lab.searchResults} select={lab.resolveSearchResult} />
          ) : (
            <Empty>No matching structures</Empty>
          )}
        </div>
      )}
      <Notice>{lab.errorMessage}</Notice>
      {lab.errorMessage && <Button onClick={lab.retry}>Retry loading anatomy</Button>}
      {lab.loading ? <Loading>Loading anatomy content...</Loading> : !lab.regions.length ? <Empty>Anatomy content is unavailable. Retry to load the catalog.</Empty> : <>
        <section className="context-toolbar" aria-label="Body regions">
          <p className="eyebrow">Body regions</p>
          <nav aria-label="Choose a body region">
            {lab.regions.map(region => <button className="rail-button" key={region.id} aria-pressed={lab.selectedRegionId === region.id} onClick={() => lab.selectRegion(region.id)}>{region.label}</button>)}
          </nav>
        </section>
      <div className="anatomy-workbench feature-columns">
        <BodyMap lab={lab} />
        <section aria-label="Structure inspector" className="anatomy-inspector feature-column" aria-live="polite">
          <p className="eyebrow mb-5">Structure inspector</p>
          <AnatomyDetails lab={lab} />
        </section>
      </div>
      </>}
      <StudyNotice />
    </Page>
  );
}
