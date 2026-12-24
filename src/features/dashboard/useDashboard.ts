import { useCallback, useEffect, useState } from 'react';
import { fetchUserProgress, type UserProgress } from '../../services/progressService';
import { authService } from '../auth/authService';
import { carePlanService } from '../care-plans/carePlanService';
import { smartNotesService } from '../notes/smartNotesService';
import { examService } from '../exam/examService';
import { API_BASE_URL } from '../../config/api.config';
import { loadPersistedState } from '../../utils/persistence';

export type WorkRecord = { id: string; type: string; title: string; status: string; date?: string; path: string; active?: boolean };
export function useDashboard() {
  const [metrics, setMetrics] = useState<UserProgress | null>(null);
  const [records, setRecords] = useState<WorkRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState<string[]>([]);
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion(v => v + 1), []);
  useEffect(() => {
    window.addEventListener('refresh-progress', refresh);
    window.addEventListener('progressUpdated', refresh);
    return () => { window.removeEventListener('refresh-progress', refresh); window.removeEventListener('progressUpdated', refresh); };
  }, [refresh]);
  useEffect(() => {
    let live = true;
    setLoading(true);
    setErrors([]);
    const uid = authService.getCurrentUser()?.uid;
    if (!uid) { setMetrics(null); setRecords([]); setErrors(['Sign in to load your saved work.']); setLoading(false); return; }
    async function load() {
      const tasks = await Promise.allSettled([
        fetchUserProgress(uid!, true, true),
        carePlanService.getCarePlans(uid!),
        smartNotesService.listNotes(),
        examService.getActive(),
        examService.getHistory(),
        (async () => {
          const r = await fetch(API_BASE_URL + '/api/case-studies/sessions', { headers: await authService.authorizationHeader(uid) });
          if (!r.ok) throw new Error('Patient simulations unavailable');
          return r.json() as Promise<{ id: string; started_at: string; session_status: string; patient_snapshot: { case_title: string } }[]>;
        })(),
      ]);
      if (!live) return;
      const work: WorkRecord[] = [];
      const failed: string[] = [];
      const names = ['Progress', 'Care plans', 'Smart notes', 'Active exam', 'Exam history', 'Patient simulations'];
      tasks.forEach((r,i) => { if (r.status === 'rejected') failed.push(names[i]); });
      const [progress, plans, notes, active, history, cases] = tasks;
      setMetrics(progress.status === 'fulfilled' ? progress.value : null);
      if (plans.status === 'fulfilled') {
        if (plans.value.status !== 'success') failed.push('Care plans');
        else for (const p of plans.value.care_plans ?? []) work.push({id:p.id,type:'Care plan',title:p.patient_name,status:p.status,date:p.updated_at,path:'/nursing-care-plan?plan=' + encodeURIComponent(p.id)});
      }
      if (notes.status === 'fulfilled') for (const n of notes.value.notes) work.push({id:n.id,type:'Smart note',title:n.title,status:n.status,date:n.updated_at,path:'/smart-notes?note=' + encodeURIComponent(n.id)});
      if (active.status === 'fulfilled' && active.value.active && active.value.session) {
        const s = active.value.session;
        work.push({id:s.session_id,type:'Mock exam',title:s.question_count + '-question exam',status:'In progress · timer continues',date:s.started_at,path:'/mock-board-exam',active:true});
      }
      if (history.status === 'fulfilled') for (const s of history.value.sessions.filter(s => s.exam_status !== 'in_progress')) work.push({id:s.session_id,type:'Mock exam',title:s.question_count + '-question exam',status:s.exam_status,date:s.completed_at ?? s.started_at,path:'/mock-board-exam?review=' + encodeURIComponent(s.session_id)});
      if (cases.status === 'fulfilled' && Array.isArray(cases.value)) for (const s of cases.value) work.push({id:s.id,type:'Patient simulation',title:s.patient_snapshot.case_title,status:s.session_status,date:s.started_at,path:'/case-studies?session=' + encodeURIComponent(s.id),active:s.session_status === 'active'});
      const questions = loadPersistedState<unknown[]>('quiz.questions', []);
      if (questions.length && !loadPersistedState('quiz.showResults', false)) work.push({id:'local-quiz',type:'Quiz',title:loadPersistedState('quiz.topic','Current quiz'),status:'Saved on this device',path:'/quiz',active:true});
      const doc = loadPersistedState<{title:string}|null>('readDocuments.activeDocument',null);
      if (doc) work.push({id:'local-document',type:'Document',title:doc.title,status:'Reading position on this device',path:'/read-documents',active:true});
      work.sort((a,b) => (Date.parse(b.date ?? '') || 0) - (Date.parse(a.date ?? '') || 0));
      setRecords(work); setErrors(failed); setLoading(false);
    }
    void load();
    return () => { live = false; };
  }, [version]);
  return { metrics, records, errors, loading, refresh };
}
