import { API_BASE_URL } from '../../config/api.config';
import { authService } from '../auth/authService';
import { isMaintenanceStatus, MAINTENANCE_MESSAGE, toFriendlyErrorMessage } from '../../utils/apiError';
import type {
  SmartNote,
  SmartNoteHistoryItem,
  SmartNotesUsage,
  StreamEvent,
} from './smartNotesTypes';

const BASE = `${API_BASE_URL}/api/smart-notes`;

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  try {
    const headers = new Headers(init.headers);
    const auth = await authService.authorizationHeader();
    Object.entries(auth).forEach(([key, value]) => headers.set(key, value));
    if (init.body && !headers.has('Content-Type') && !(init.body instanceof FormData)) {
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
    throw new Error(toFriendlyErrorMessage(error, 'Unable to reach Smart Notes service.'));
  }
}

export const smartNotesService = {
  getUsage: () => requestJson<SmartNotesUsage>('/usage'),

  listNotes: () => requestJson<{ notes: SmartNoteHistoryItem[] }>('/notes'),

  getNote: (noteId: string) => requestJson<SmartNote>(`/notes/${noteId}`),

  deleteNote: (noteId: string) =>
    requestJson<{ deleted_id: string }>(`/notes/${noteId}`, { method: 'DELETE' }),

  async summarizePdf(
    file: File,
    instruction: string,
    onEvent: (event: StreamEvent) => void,
    idempotencyKey?: string,
  ): Promise<SmartNote> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (instruction.trim()) {
        formData.append('instruction', instruction.trim());
      }

      const auth = await authService.authorizationHeader();
      const headers: Record<string, string> = {
        ...auth,
        Accept: 'application/x-ndjson',
      };
      if (idempotencyKey) {
        headers['Idempotency-Key'] = idempotencyKey;
      }

      onEvent({ stage: 'uploading', message: 'Uploading PDF…' });

      const response = await fetch(`${BASE}/summarize`, {
        method: 'POST',
        headers,
        body: formData,
      });

      if (isMaintenanceStatus(response.status)) throw new Error(MAINTENANCE_MESSAGE);
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.detail || `Failed to process PDF (HTTP ${response.status}).`);
      }

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/x-ndjson') || !response.body) {
        const note = (await response.json()) as SmartNote;
        onEvent({ stage: 'completed', message: 'Smart Notes ready.', note, slots_remaining: note.slots_remaining });
        return note;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finalNote: SmartNote | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line) continue;
          const event = JSON.parse(line) as StreamEvent;
          onEvent(event);
          if (event.stage === 'failed') {
            throw new Error(event.detail || 'Smart Notes processing failed.');
          }
          if (event.stage === 'completed' && event.note) {
            finalNote = event.note;
          }
        }
      }

      if (!finalNote) {
        throw new Error('Smart Notes stream ended before completion.');
      }
      return finalNote;
    } catch (error) {
      throw new Error(toFriendlyErrorMessage(error, 'Failed to process PDF.'));
    }
  },
};
