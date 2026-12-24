import { API_BASE_URL } from '../../config/api.config';
import { authService } from '../auth/authService';
import { isMaintenanceStatus, MAINTENANCE_MESSAGE, toFriendlyErrorMessage } from '../../utils/apiError';
import type {
  ExamCatalog,
  ExamChoice,
  ExamConfigPayload,
  ExamHistoryItem,
  ExamSession,
} from './examTypes';

const BASE = `${API_BASE_URL}/api/mock-board-exam`;

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  try {
    const headers = new Headers(init.headers);
    const auth = await authService.authorizationHeader();
    Object.entries(auth).forEach(([key, value]) => headers.set(key, value));
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const response = await fetch(`${BASE}${path}`, { ...init, headers });
    if (isMaintenanceStatus(response.status)) throw new Error(MAINTENANCE_MESSAGE);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.detail || `Request failed (HTTP ${response.status})`);
    }
    return data as T;
  } catch (error) {
    throw new Error(toFriendlyErrorMessage(error, 'Unable to reach the Mock Board Exam service.'));
  }
}

export const examService = {
  getConfig: () => request<ExamCatalog>('/config'),

  getActive: () =>
    request<{ active: boolean; session: ExamSession | null }>('/active'),

  getHistory: () =>
    request<{ sessions: ExamHistoryItem[] }>('/history'),

  startExam: (config: ExamConfigPayload) =>
    request<ExamSession>('/start', {
      method: 'POST',
      body: JSON.stringify(config),
    }),

  getResults: (sessionId: string) =>
    request<ExamSession>(`/sessions/${sessionId}/results`),

  saveAnswer: (sessionId: string, questionId: string, answer: ExamChoice) =>
    request<{ question_id: string; selected_answer: ExamChoice }>(
      `/sessions/${sessionId}/answer`,
      {
        method: 'POST',
        body: JSON.stringify({ question_id: questionId, answer }),
      },
    ),

  submitExam: (sessionId: string, answers: Record<string, ExamChoice>) =>
    request<ExamSession>(`/sessions/${sessionId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),
};
