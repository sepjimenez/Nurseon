import type { Weakness } from '../../services/progressService';

const colors = ['#e5a1b7', '#eab393', '#9bb1d4', '#9bc9bc', '#b8a5ce'];
export function ReviewAreas({ areas, recommendation, chart = false }: { areas: Weakness[]; recommendation?: string; chart?: boolean }) {
  const valid = areas.filter((area) => Number.isFinite(area.percent) && area.percent >= 0 && area.percent <= 100);
  const label = valid.length ? valid.map((area) => `${area.subject}: ${area.percent}% of mistakes`).join(', ') : 'No review data yet';
  return <div className={chart ? 'review-chart' : 'space-y-3'}>
    {chart && <figure className="review-bars" aria-label={label}>
      <figcaption className="review-bars-head">Share of recorded mistakes by subject</figcaption>
      {valid.length ? <>
        <div className="review-bar-plot">
          {valid.map((area, index) => <div className="review-bar-row" key={area.subject + index}>
            <div className="review-bar-category"><span>{area.subject}</span><span className={'review-priority priority-' + area.priority}>{area.priority === 'critical' ? 'High' : area.priority === 'medium' ? 'Medium' : 'Low'}</span></div>
            <div className="review-bar-column">
              <span className="review-bar-fill" style={{ width: area.percent + '%', background: colors[index % colors.length] }} />
              <span className={'review-bar-value' + (area.percent > 80 ? ' review-bar-value-inside' : '')} style={{ left: area.percent + '%' }}>{area.percent}%</span>
            </div>
          </div>)}
        </div>
        <div className="review-bar-axis" aria-hidden="true"><div>{[0,25,50,75,100].map(tick => <span key={tick} style={{left:tick + '%'}}>{tick}%</span>)}</div></div>
        <p className="review-bar-axis-title">Share of mistakes (%)</p>
      </> : <p className="review-bar-empty">No review data yet. Complete a practice session to see your subjects here.</p>}
    </figure>}
    {!chart && areas.length > 0 && <ul className="divide-y divide-line">{areas.map(({ subject, percent, priority }, index) => <li key={index} className="flex flex-wrap items-center justify-between gap-2 py-2"><p className="font-medium">{subject}</p><div className="flex flex-wrap items-center gap-2"><span className="text-xs text-muted">{percent}% of mistakes</span><span className={'review-priority priority-' + priority}>{priority === 'critical' ? 'High' : priority === 'medium' ? 'Medium' : 'Low'}</span></div></li>)}</ul>}
    {recommendation && <p className={chart ? 'review-recommendation' : 'text-muted'}>{recommendation}</p>}
  </div>;
}
