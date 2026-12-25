import { useState, useEffect, useRef } from 'react';
import { loadPersistedState, savePersistedState } from '../../utils/persistence';
import { API_BASE_URL } from '../../config/api.config';
import { authService } from '../auth/authService';
import { isBackendOfflineError, isMaintenanceStatus, MAINTENANCE_MESSAGE } from '../../utils/apiError';

export interface MessageLog {
  role: 'user' | 'model';
  parts: string;
}

export interface ChatSessionItem {
  id: string;
  title: string;
  date: string;
  pinned: boolean;
  messages?: MessageLog[];
}

interface LimitCheckResponse {
  status: string;
  limit_remaining: number;
  available: boolean;
  used: number;
  reset_at: string | null;
}

export const useNurseonAIChat = (uid: string) => {
  const [messages, setMessages] = useState<MessageLog[]>(() =>
    loadPersistedState('nurseonAI.messages', []),
  );
  const [userInput, setUserInput] = useState<string>(() =>
    loadPersistedState('nurseonAI.userInput', ''),
  );
  const [hasQueried, setHasQueried] = useState<boolean>(() =>
    loadPersistedState('nurseonAI.hasQueried', false),
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [askLimit, setAskLimit] = useState<number | null>(() =>
    loadPersistedState('nurseonAI.askLimit', null),
  );
  const [resetAt, setResetAt] = useState<string | null>(() =>
    loadPersistedState('nurseonAI.resetAt', null),
  );

  const [historySessions, setHistorySessions] = useState<ChatSessionItem[]>(() =>
    loadPersistedState('nurseonAI.historySessions', []),
  );
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(() =>
    loadPersistedState('nurseonAI.currentSessionId', null),
  );
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState<string>('');

  const [lastDeletedSession, setLastDeletedSession] = useState<{
    item: ChatSessionItem;
    fullMessages: MessageLog[];
  } | null>(null);
  const [showUndoToast, setShowUndoToast] = useState<boolean>(false);

  const chatBottomRef = useRef<HTMLDivElement>(null);
  const limitReached = askLimit !== null && askLimit <= 0;

  useEffect(() => {
    savePersistedState('nurseonAI.messages', messages);
    savePersistedState('nurseonAI.userInput', userInput);
    savePersistedState('nurseonAI.hasQueried', hasQueried);
    savePersistedState('nurseonAI.askLimit', askLimit);
    savePersistedState('nurseonAI.resetAt', resetAt);
    savePersistedState('nurseonAI.historySessions', historySessions);
    savePersistedState('nurseonAI.currentSessionId', currentSessionId);
  }, [messages, userInput, hasQueried, askLimit, resetAt, historySessions, currentSessionId]);

  useEffect(() => {
    if (chatBottomRef.current && messages.length) {
      chatBottomRef.current.parentElement?.scrollTo(0, chatBottomRef.current.offsetTop);
    }
  }, [messages, loading]);

  useEffect(() => {
    fetchLimitOnly();
    fetchHistoryList();
  }, [uid]);

  const fetchLimitOnly = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/nurseon-ai/limit-check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(await authService.authorizationHeader(uid)) },
        body: JSON.stringify({ uid }),
      });
      if (!response.ok) return;
      const data: LimitCheckResponse = await response.json();
      if (data && data.limit_remaining !== undefined) {
        setAskLimit(data.limit_remaining);
      }
      if (data.reset_at) {
        setResetAt(data.reset_at);
      }
    } catch (err) {
      console.error('Failed loading ask limit metrics:', err);
    }
  };

  const fetchHistoryList = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/nurseon-ai/history/${uid}`, {
        headers: await authService.authorizationHeader(uid),
      });
      if (!response.ok) return;
      const data = await response.json();
      if (data && data.status === 'success') {
        setHistorySessions(data.sessions || []);
      }
    } catch (err) {
      console.error('Failed loading basic history items:', err);
    }
  };

  const handleNewChat = () => {
    if (loading) return;
    setMessages([]);
    setCurrentSessionId(null);
    setHasQueried(false);
    setErrorMessage('');
    setUserInput('');
  };

  const handleSelectSession = async (sessionId: string) => {
    if (loading) return;
    setLoading(true);
    setErrorMessage('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/nurseon-ai/history/${uid}/${sessionId}`, {
        headers: await authService.authorizationHeader(uid),
      });
      if (!response.ok) throw new Error('Could not pull your conversation log right now.');
      const data = await response.json();

      setMessages(data.messages || []);
      setCurrentSessionId(sessionId);
      setHasQueried(true);
      await fetchLimitOnly();
    } catch (error) {
      parseFriendlyError(error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (loading) return;
    setErrorMessage('');

    try {
      const fetchResponse = await fetch(`${API_BASE_URL}/api/nurseon-ai/history/${uid}/${sessionId}`, {
        headers: await authService.authorizationHeader(uid),
      });
      if (!fetchResponse.ok) throw new Error('Could not process item removal.');
      const currentThreadData = await fetchResponse.json();

      const itemToDelete = historySessions.find((s) => s.id === sessionId);
      if (itemToDelete) {
        setLastDeletedSession({
          item: itemToDelete,
          fullMessages: currentThreadData.messages || [],
        });
      }

      const response = await fetch(`${API_BASE_URL}/api/nurseon-ai/history/${uid}/${sessionId}`, {
        method: 'DELETE',
        headers: await authService.authorizationHeader(uid),
      });
      if (!response.ok) throw new Error('Could not remove the item.');

      if (currentSessionId === sessionId) {
        handleNewChat();
      }

      setShowUndoToast(true);
      await fetchHistoryList();
    } catch (err) {
      parseFriendlyError(err);
    }
  };

  const handleUndoDelete = async () => {
    if (!lastDeletedSession) return;
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/nurseon-ai/history/${uid}/${lastDeletedSession.item.id}/restore`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(await authService.authorizationHeader(uid)) },
          body: JSON.stringify({
            item: {
              title: lastDeletedSession.item.title,
              pinned: lastDeletedSession.item.pinned,
              messages: lastDeletedSession.fullMessages,
              date: lastDeletedSession.item.date,
            },
          }),
        },
      );
      if (!response.ok) throw new Error('Failed to undo deletion.');

      setShowUndoToast(false);
      setLastDeletedSession(null);
      await fetchHistoryList();
    } catch (err) {
      parseFriendlyError(err);
    }
  };

  const parseFriendlyError = (error: unknown) => {
    if (isBackendOfflineError(error)) {
      setErrorMessage(MAINTENANCE_MESSAGE);
      return;
    }
    let msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('{"detail":') || msg.includes('detail')) {
      try {
        const jsonMatch = msg.match(/\{.*\}/);
        if (jsonMatch) {
          const clean = JSON.parse(jsonMatch[0]);
          msg = clean.detail || msg;
        }
      } catch {
        msg =
          'The system is temporarily busy or your request limit was hit. Please try again in a moment.';
      }
    }
    setErrorMessage(msg);
  };

  const handleRenameSession = (sessionId: string) => {
    const session = historySessions.find((s) => s.id === sessionId);
    if (session) {
      setEditingSessionId(sessionId);
      setEditTitle(session.title);
    }
  };

  const saveRenameSession = async (sessionId: string, e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim()) return;
    try {
      const response = await fetch(`${API_BASE_URL}/api/nurseon-ai/history/${uid}/${sessionId}/rename`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...(await authService.authorizationHeader(uid)) },
        body: JSON.stringify({ title: editTitle.trim() }),
      });
      if (!response.ok) throw new Error('Unable to rename chat.');
      setEditingSessionId(null);
      await fetchHistoryList();
    } catch (err) {
      parseFriendlyError(err);
    }
  };

  const handleTogglePinSession = async (sessionId: string, currentPinStatus: boolean) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/nurseon-ai/history/${uid}/${sessionId}/pin`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...(await authService.authorizationHeader(uid)) },
        body: JSON.stringify({ pinned: !currentPinStatus }),
      });
      if (!response.ok) throw new Error('Unable to pin chat.');
      await fetchHistoryList();
    } catch (err) {
      parseFriendlyError(err);
    }
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanQuery = userInput.trim();

    if (limitReached) {
      const resetMsg = resetAt ? ` You can try again at ${resetAt}.` : ' Please try again later.';
      setErrorMessage(`AI Chat limit reached.${resetMsg}`);
      return;
    }

    if (!cleanQuery || loading) return;

    const currentHistoryState = [...messages];
    const updatedHistoryState: MessageLog[] = [
      ...currentHistoryState,
      { role: 'user', parts: cleanQuery },
    ];

    setMessages(updatedHistoryState);
    setUserInput('');
    setHasQueried(true);
    setLoading(true);
    setErrorMessage('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/nurseon-ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(await authService.authorizationHeader(uid)) },
        body: JSON.stringify({
          uid,
          message: cleanQuery,
          session_id: currentSessionId,
          history: currentHistoryState,
        }),
      });

      if (isMaintenanceStatus(response.status)) throw new Error(MAINTENANCE_MESSAGE);
      if (!response.ok) {
        const errorData = await response.json();
        if (response.status === 429) {
          setAskLimit(0);
          if (errorData.reset_at) {
            setResetAt(errorData.reset_at);
            throw new Error(`AI Chat limit reached. You can try again at ${errorData.reset_at}.`);
          }
          throw new Error('AI Chat limit reached. Please try again later.');
        }
        throw new Error(errorData.detail || `Communication failure: Status ${response.status}`);
      }

      const data = await response.json();
      setMessages([...updatedHistoryState, { role: 'model', parts: data.reply }]);
      if (data.session_id) setCurrentSessionId(data.session_id);
      if (data.limit_remaining !== undefined) setAskLimit(data.limit_remaining);
      if (data.reset_at) setResetAt(data.reset_at);
      await fetchHistoryList();
    } catch (error) {
      parseFriendlyError(error);
    } finally {
      setLoading(false);
    }
  };

  const getLimitDisplayMessage = () => {
    if (limitReached && resetAt) {
      return `Resets at ${resetAt}`;
    }
    return `${askLimit !== null ? askLimit : 5}/5 left`;
  };

  const sortedSessions = [...historySessions].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return 0;
  });

  return {
    messages,
    userInput,
    setUserInput,
    hasQueried,
    loading,
    errorMessage,
    askLimit,
    currentSessionId,
    editingSessionId,
    editTitle,
    setEditTitle,
    showUndoToast,
    setShowUndoToast,
    chatBottomRef,
    limitReached,
    sortedSessions,
    handleNewChat,
    handleSelectSession,
    handleDeleteSession,
    handleUndoDelete,
    handleRenameSession,
    saveRenameSession,
    handleTogglePinSession,
    handleSearchSubmit,
    getLimitDisplayMessage,
  };
};
