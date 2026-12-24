import { useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from '../../config/api.config';
import { authService } from '../auth/authService';

export interface PatientCase {
  id: string; case_title: string; patient_name: string; age: number; sex: string;
  chief_complaint: string; scenario_description: string; difficulty_level: string;
  vitals: Record<string, string>; symptoms?: string[]; medical_history?: string[]; patient_background?: string;
}
interface Session {
  id: string; patient_snapshot: PatientCase; session_status: string; started_at: string;
  pending_request: string | null;
  case_assessments?: { assessment_data: Assessment; released_at: string | null; created_at: string }[];
}
interface Message { id: string; request_id: string; sender_type: string; message_content: string; created_at?: string }
interface Assessment {
  scoring_breakdown?: { criterion: string; available_points: number; earned_points: number; explanation: string }[];
  percentage_score?: number; overall_feedback?: string; scoring_basis?: string;
  correct_interventions?: { intervention: string; explanation: string }[];
  partially_correct_interventions?: { intervention: string; explanation: string }[];
  incorrect_interventions?: { intervention: string; explanation: string }[];
  missed_interventions?: { intervention: string; explanation: string }[];
  safety_concerns?: string[]; improvement_suggestions?: string[]; clinical_explanations?: string[];
  score?: number; feedback?: string;
}
interface Allowance { remaining: number; max_limit: number; reset_at: string }
interface Detail { session: Session; messages: Message[]; student_submission: string | null; assessments: { assessment_data: Assessment }[] }
const PATIENT_MESSAGE_LIMIT = 5;

export function useCaseStudies() {
  const [usage, setUsage] = useState<Allowance | null>(null);
  const [usageLoading, setUsageLoading] = useState(true);
  const [usageError, setUsageError] = useState('');
  const [patients, setPatients] = useState<PatientCase[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [sending, setSending] = useState(false);
  const [outgoing, setOutgoing] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [interventions, setInterventions] = useState<string[]>(['']);
  const [notice, setNotice] = useState('');
  const lock = useRef(false);
  const pending = useRef<{ request_id: string; content: string } | null>(null);
  const startKey = useRef<{ patient_case_id: string; request_id: string } | null>(null);
  async function api<T>(path: string, body?: unknown): Promise<T> {
    const uid = localStorage.getItem('user_uid');
    if (!uid) throw new Error('Please sign in again.');
    const response = await fetch(`${API_BASE_URL}/api/case-studies${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      signal: AbortSignal.timeout(270000),
      headers: { 'Content-Type': 'application/json', ...(await authService.authorizationHeader(uid)) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (response.status === 401) throw new Error('Your sign-in has expired. Sign in again to resume your saved interview.');
    if (response.status === 503) throw new Error(path.endsWith('/assessment')
      ? 'We could not complete your evaluation because of a service problem. This does not mean your interventions are incorrect. Try again later. If this continues, contact support.'
      : 'We could not complete this request because of a service problem. Your previously saved conversation is still available. Try again later.');
    if (response.status === 404 && path === '/usage') throw new Error('Assessment allowance endpoint was not found. Restart or update the Nurseon backend, then retry.');
    const data = await response.json().catch(() => { throw new Error('The server returned an invalid response. Please retry.'); });
    if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Request failed. Please retry.');
    return data;
  }
  async function refreshUsage() {
    setUsageLoading(true); setUsageError('');
    try {
      const u = await api<Allowance>('/usage');
      if (!Number.isInteger(u.remaining) || u.remaining < 0 || u.remaining > u.max_limit || u.max_limit !== 5 || !Number.isFinite(Date.parse(u.reset_at))) {
        throw new Error('The server returned an invalid assessment allowance. Please retry.');
      }
      setUsage(u);
    } catch (e) {
      setUsage(null);
      setUsageError(e instanceof Error ? e.message : 'Assessment allowance could not be loaded. Please retry.');
    } finally { setUsageLoading(false); }
  }
  async function refresh() {
    await Promise.all([refreshUsage(), (async () => {
      const [p, s] = await Promise.all([api<PatientCase[]>('/patients'), api<Session[]>('/sessions')]);
      setPatients(p); setSessions(s); setLoaded(true);
    })()]);
  }
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError('');
    try { await action(); } catch (e) { setError(e instanceof Error ? e.message : 'Connection failed. Please retry.'); }
    finally { lock.current = false; setBusy(false); }
  }
  useEffect(() => { void run(async () => {
    const id = new URLSearchParams(window.location.search).get('session');
    await refresh();
    if (id) restore(await api<Detail>(`/sessions/${encodeURIComponent(id)}`));
  }); }, []);
  useEffect(() => {
    if (!usage || usage.remaining !== 0) return;
    const delay = Date.parse(usage.reset_at) - Date.now();
    if (delay <= 0) return;
    const timer = window.setTimeout(() => { void refreshUsage(); }, Math.min(delay + 1000, 2147483647));
    return () => window.clearTimeout(timer);
  }, [usage]);
  function remember(id: string | null) {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set('session', id); else url.searchParams.delete('session');
    window.history.replaceState(null, '', url);
  }
  function restore(d: Detail) {
    setDetail(d); remember(d.session.id); setNotice(''); setInterventions(['']);
    const unanswered = d.messages.find(m => m.request_id === d.session.pending_request && m.sender_type === 'student');
    pending.current = unanswered ? { request_id: unanswered.request_id, content: unanswered.message_content } : null;
    setDraft(unanswered?.message_content ?? '');
  }
  const studentMessages = detail?.messages.filter(m => m.sender_type === 'student').length ?? 0;
  const messagesRemaining = Math.max(0, PATIENT_MESSAGE_LIMIT - studentMessages);
  return {
    usage, usageLoading, usageError, refreshUsage, patients, sessions, detail, busy, loaded, sending, outgoing, retryPending: !!pending.current, error, draft, setDraft, interventions, setInterventions, notice,
    messageLimit: PATIENT_MESSAGE_LIMIT, studentMessages, messagesRemaining,
    refresh: () => run(refresh),
    back: () => { remember(null); setDetail(null); pending.current = null; setDraft(''); void run(refresh); },
    open: (id: string) => run(async () => restore(await api<Detail>(`/sessions/${id}`))),
    start: (id: string) => run(async () => {
      if (startKey.current?.patient_case_id !== id) startKey.current = { patient_case_id: id, request_id: crypto.randomUUID() };
      const s = await api<Session>('/sessions', startKey.current);
      restore(await api<Detail>(`/sessions/${s.id}`)); startKey.current = null; await refresh();
    }),
    send: () => run(async () => {
      if (!detail || detail.session.session_status !== 'active' || !draft.trim()) return;
      if (!pending.current && messagesRemaining === 0) {
        setError('You have used all 5 messages for this patient. End the interview and submit your nursing interventions.');
        return;
      }
      pending.current ??= { request_id: crypto.randomUUID(), content: draft.trim() };
      setSending(true); setOutgoing(pending.current.content);
      try {
        const d = await api<Detail>(`/sessions/${detail.session.id}/messages`, pending.current);
        setDetail(d); pending.current = null; setDraft('');
      } catch (e) {
        try {
          const saved = await api<Detail>(`/sessions/${detail.session.id}`);
          setDetail(saved);
          if (saved.messages.some(m => m.request_id === pending.current?.request_id && m.sender_type === 'patient')) {
            pending.current = null; setDraft(''); return;
          }
        } catch { /* Preserve the request ID and draft for retry when offline. */ }
        throw e;
      } finally { setSending(false); setOutgoing(''); }
    }),
    end: () => run(async () => {
      if (detail && window.confirm('End this interview? You can review it, but cannot send more patient questions.')) { setDetail(await api<Detail>(`/sessions/${detail.session.id}/end`, {})); await refresh(); }
    }),
    assess: () => run(async () => {
      if (!detail || detail.session.session_status !== 'completed') return;
      const answers: string[] = detail.student_submission ? JSON.parse(detail.student_submission) : interventions.map(v => v.trim()).filter(Boolean);
      if (!answers.length || !window.confirm('Submit these interventions for evaluation? Your submission will be locked immediately. Retry the same submission if evaluation fails.')) return;
      try {
        const saved = await api<Detail>(`/sessions/${detail.session.id}/assessment`, { interventions: answers });
        setDetail(saved); setNotice('Your interventions and evaluation have been saved.');
      } catch (e) {
        try {
          const saved = await api<Detail>(`/sessions/${detail.session.id}`);
          setDetail(saved);
          if (saved.assessments.length) {
            setNotice('Your interventions and evaluation have been saved.');
            return;
          }
          setNotice(saved.student_submission
            ? 'Your interventions are saved. Your evaluation is not ready yet. You do not need to retype your answers; use Retry evaluation later.'
            : 'We could not confirm that your interventions were saved. Keep a copy of your answers before leaving this page.');
        } catch {
          setNotice('We could not check whether your interventions were saved. Keep a copy of your answers before leaving this page.');
        }
        throw e;
      } finally { await refresh(); }
    }),
  };
}
