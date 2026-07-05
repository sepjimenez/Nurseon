// hooks/useSmartNotes.ts
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadPersistedState, savePersistedState } from '../../src/utils/persistence';
import { API_BASE_URL } from '../../src/config/api.config';

interface LimitStatusResponse {
  status: string;
  slots_remaining: number;
  used: number;
  available: boolean;
  reset_at: string | null;
}

export const useSmartNotes = () => {
  const [file, setFile] = useState<File | null>(null);
  const [instruction, setInstruction] = useState<string>(() => loadPersistedState('smartNotes.instruction', ''));
  const [notes, setNotes] = useState<string>(() => loadPersistedState('smartNotes.notes', ''));
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [slotsRemaining, setSlotsRemaining] = useState<number | null>(() => loadPersistedState('smartNotes.slotsRemaining', null));
  const [resetAt, setResetAt] = useState<string | null>(() => loadPersistedState('smartNotes.resetAt', null));
  const [isCachedNote, setIsCachedNote] = useState<boolean>(false);

  const navigate = useNavigate();

  const isLimitReached = slotsRemaining !== null && slotsRemaining <= 0;

  useEffect(() => {
    savePersistedState('smartNotes.instruction', instruction);
    savePersistedState('smartNotes.notes', notes);
    savePersistedState('smartNotes.slotsRemaining', slotsRemaining);
    savePersistedState('smartNotes.resetAt', resetAt);
  }, [instruction, notes, slotsRemaining, resetAt]);

  const fetchLimitStatus = async () => {
    const uid = localStorage.getItem('user_uid');
    if (!uid) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/smart-notes/limit-status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid })
      });

      if (response.ok) {
        const data: LimitStatusResponse = await response.json();
        if (data.slots_remaining !== undefined) {
          setSlotsRemaining(data.slots_remaining);
        }
        if (data.reset_at) {
          setResetAt(data.reset_at);
        }
      }
    } catch (error) {
      console.error('Failed to fetch limit status:', error);
    }
  };

  useEffect(() => {
    fetchLimitStatus();
  }, []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = event.target.files?.[0] ?? null;
    setFile(uploadedFile);
    setErrorMessage('');
  };

  const handleResetSession = () => {
    if (notes) {
      if (!window.confirm('Are you sure you want to reset? This will clear your generated notes.')) {
        return;
      }
    }
    setInstruction('');
    setNotes('');
    setErrorMessage('');
    setFile(null);
    setIsCachedNote(false);
  };

  const generateNotes = async () => {
    if (isLimitReached) {
      const resetMsg = resetAt ? ` You can try again at ${resetAt}.` : ' Please try again later.';
      setErrorMessage(`Smart Notes limit reached.${resetMsg}`);
      return;
    }

    if (!file) {
      setErrorMessage('Please select a file to upload.');
      return;
    }

    const uid = localStorage.getItem('user_uid');
    if (!uid) {
      setErrorMessage('User session not found. Please log in again.');
      return;
    }

    setLoading(true);
    setErrorMessage('');
    setNotes('');
    setIsCachedNote(false);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('instruction', instruction);
    formData.append('uid', uid);

    try {
      const response = await fetch(`${API_BASE_URL}/api/smart-notes/summarize`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        // Handle Gemini server limits elegantly without clearing the student's personal daily app tokens
        if (response.status === 429) {
          throw new Error(data.detail || 'The AI engine is currently processing at capacity. Please pause for 60 seconds and submit again.');
        }
        throw new Error(data.detail || 'Failed to process the file.');
      }

      setNotes(data.summary || '');
      setIsCachedNote(!!data.is_cached);
      
      if (data.slots_remaining !== undefined) {
        setSlotsRemaining(data.slots_remaining);
      } else if (data.limit_remaining !== undefined) {
        setSlotsRemaining(data.limit_remaining);
      }
      
      if (data.reset_at) {
        setResetAt(data.reset_at);
      }
      
      setFile(null);
      
    } catch (error: any) {
      console.error('Processing error:', error);
      setErrorMessage(error?.message || 'An unexpected server communication fault occurred.');
    } finally {
      setLoading(false);
    }
  };

  const isUploadDisabled = loading || !file || isLimitReached;

  const getLimitDisplayMessage = () => {
    if (isLimitReached && resetAt) {
      return `Resets at ${resetAt}`;
    }
    return `${slotsRemaining !== null ? slotsRemaining : 2} / 2 Left`;
  };

  return {
    // State
    file,
    setFile,
    instruction,
    setInstruction,
    notes,
    setNotes,
    loading,
    setLoading,
    errorMessage,
    setErrorMessage,
    slotsRemaining,
    setSlotsRemaining,
    resetAt,
    setResetAt,
    isCachedNote,
    setIsCachedNote,
    isLimitReached,
    navigate,
    // Functions
    fetchLimitStatus,
    handleFileChange,
    handleResetSession,
    generateNotes,
    isUploadDisabled,
    getLimitDisplayMessage
  };
};