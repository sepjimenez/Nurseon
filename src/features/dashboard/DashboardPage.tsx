import { Link } from 'react-router-dom';
import { ArrowRight, Award, ClipboardList, RefreshCw } from 'lucide-react';
import { studyTools, practiceTools } from '../../Components/navigation/navConfig';
import { Page, Panel } from '../../Components/common/Page';
import { ReviewAreas } from '../../Components/common/ReviewAreas';
import { Loading, Notice } from '../../Components/ui/Feedback';
import { Button } from '../../Components/ui/Button';
import { useDashboard } from './useDashboard';
import { ReviewNextSteps } from './ReviewNextSteps';

export function DashboardPage() {
  const { metrics, records, errors, loading, refresh } = useDashboard();
  return <Page variant="dashboard" title="Your study workspace" actions={<Button tone="secondary" disabled={loading} onClick={refresh}><RefreshCw/>Refresh</Button>}>
    {!!errors.length && <Notice>{errors[0].startsWith('Sign in') ? errors[0] : errors.join(', ') + ' could not be loaded. Retry with Refresh.'}</Notice>}
    <div className="dashboard-overview">
      <Panel framed className="recent-work"><h2 className="section-heading">Recent Works</h2><p className="text-muted">From your saved practice progress.</p>
        {loading ? <Loading>Finding your saved work…</Loading> : <>
          <div className="dashboard-metrics">{[{label:'Quiz questions answered',value:metrics?.quizzesAnswered,icon:Award},{label:'Mock exams completed',value:metrics?.mockExamsTaken,icon:ClipboardList}].map(({label,value,icon:Icon},i)=><div className="dashboard-metric" key={label}><div><strong>{typeof value === 'number' && Number.isFinite(value) ? value : '—'}</strong><span className={'metric-icon metric-icon-'+i}><Icon size={23}/></span></div><p>{label}</p></div>)}</div>
          <div className="recent-records">{records.length ? records.slice(0,6).map(record=><Link className="record-row" key={record.type+record.id} to={record.path}><span><strong className="block font-medium">{record.title}</strong><span className="text-xs text-muted">{record.type} · {record.status}</span></span>{record.active ? <span className="status-tag">Continue <ArrowRight size={13}/></span> : <span className="status-tag">Saved record</span>}</Link>) : <p className="py-4 text-muted">{errors.length ? 'Sign in or refresh to see your saved records.' : 'No recent practice attempts yet.'}</p>}</div>
        </>}
      </Panel>
      <Panel framed className="dashboard-review"><h2 className="section-heading">Areas to review</h2><p className="text-muted">Based on your latest practice and mock exams</p>{loading ? <Loading>Loading feedback…</Loading> : <>{metrics ? <ReviewAreas chart areas={metrics.weaknesses ?? []} recommendation={metrics.weaknessRecommendation || 'Complete practice to discover areas to revisit.'}/> : <div className="review-empty"><p>Your feedback will appear here.</p><p className="text-sm text-muted">Complete practice and refresh to see your areas to review.</p></div>}<ReviewNextSteps areas={metrics?.weaknesses ?? []}/></>}</Panel>
    </div>
    <div className="dashboard-tools">{[{name:'Study',tools:studyTools},{name:'Practice',tools:practiceTools}].map(group=><section key={group.name}><h2 className="section-heading">{group.name}</h2>{group.tools.map(tool=><Link className="record-row" key={tool.path} to={tool.path}><div className="tool-icon"><tool.icon className={tool.color} size={19}/></div><span className="flex-1"><strong className="block font-medium">{tool.label}</strong><span className="text-sm text-muted">{tool.description}</span></span><ArrowRight size={18}/></Link>)}</section>)}</div>
  </Page>;
}
