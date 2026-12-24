import { useCallback, useEffect, useRef, useState } from 'react';
import { smartNotesService } from './smartNotesService';
import {
  MAX_PDF_BYTES,
  type ProcessingStage,
  type SmartNote,
  type SmartNoteHistoryItem,
  type SmartNotesUsage,
} from './smartNotesTypes';

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validatePdfFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  if (!lowerName.endsWith('.pdf')) {
    return 'Only PDF (.pdf) files are supported for Smart Notes.';
  }
  if (file.type && file.type !== 'application/pdf' && file.type !== 'application/octet-stream') {
    return 'Invalid file type. Please choose a valid PDF document.';
  }
  if (file.size === 0) {
    return 'The selected PDF file is empty.';
  }
  if (file.size > MAX_PDF_BYTES) {
    return 'PDF exceeds the maximum allowed size of 15 MB.';
  }
  return null;
}

export function useSmartNotes() {
  const fileInput = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [instruction, setInstruction] = useState<string>('');
  const [activeNote, setActiveNote] = useState<SmartNote | null>(null);
  const [history, setHistory] = useState<SmartNoteHistoryItem[]>([]);
  const [usage, setUsage] = useState<SmartNotesUsage | null>(null);

  const [stage, setStage] = useState<ProcessingStage>('idle');
  const [stageMessage, setStageMessage] = useState<string>('');
  const [processing, setProcessing] = useState<boolean>(false);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(true);
  const [loadingNote, setLoadingNote] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [notice, setNotice] = useState<string>('');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [showMarkdownSource, setShowMarkdownSource] = useState<boolean>(false);
  const [deleteTarget, setDeleteTarget] = useState<SmartNoteHistoryItem | SmartNote | null>(null);

  const isLimitReached = usage !== null && !usage.available;

  const refreshData = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const [usageData, historyData] = await Promise.all([
        smartNotesService.getUsage(),
        smartNotesService.listNotes(),
      ]);
      setUsage(usageData);
      setHistory(historyData.notes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Smart Notes.');
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
    const noteId = new URLSearchParams(window.location.search).get('note');
    if (noteId) void openNote(noteId);
  }, [refreshData]);

  const selectFile = useCallback((candidate: File | null) => {
    setError('');
    setNotice('');
    if (!candidate) {
      setFile(null);
      return;
    }
    const validationError = validatePdfFile(candidate);
    if (validationError) {
      setFile(null);
      setError(validationError);
      if (fileInput.current) fileInput.current.value = '';
      return;
    }
    setFile(candidate);
  }, []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    selectFile(event.target.files?.[0] ?? null);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (processing || isLimitReached) return;
    const dropped = event.dataTransfer.files?.[0] ?? null;
    selectFile(dropped);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!processing && !isLimitReached) setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const clearUpload = () => {
    setFile(null);
    setInstruction('');
    if (fileInput.current) fileInput.current.value = '';
  };

  const generateNotes = async () => {
    if (processing) return;
    if (!file) {
      setError('Please select a PDF file to upload.');
      return;
    }
    const validationError = validatePdfFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setProcessing(true);
    setError('');
    setNotice('');
    setActiveNote(null);
    setShowMarkdownSource(false);
    setStage('uploading');
    setStageMessage('Uploading PDF…');

    const idempotencyKey =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    try {
      const note = await smartNotesService.summarizePdf(
        file,
        instruction,
        (event) => {
          setStage(event.stage);
          if (event.message) setStageMessage(event.message);
          if (typeof event.slots_remaining === 'number') {
            setUsage((prev) =>
              prev
                ? {
                    ...prev,
                    slots_remaining: event.slots_remaining!,
                    available: event.slots_remaining! > 0,
                  }
                : prev,
            );
          }
        },
        idempotencyKey,
      );

      setActiveNote(note);
      setStage('completed');
      setNotice(
        note.is_cached
          ? 'Loaded existing notes for this PDF without using your daily allowance.'
          : 'Smart Notes generated and saved.',
      );
      clearUpload();
      await refreshData();
    } catch (err) {
      setStage('failed');
      setError(err instanceof Error ? err.message : 'Unable to generate Smart Notes.');
    } finally {
      setProcessing(false);
    }
  };

  const openNote = async (noteId: string) => {
    if (loadingNote || processing) return;
    setLoadingNote(true);
    setError('');
    setNotice('');
    setShowMarkdownSource(false);
    try {
      const note = await smartNotesService.getNote(noteId);
      setActiveNote(note);
      setStage('idle');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open saved note.');
    } finally {
      setLoadingNote(false);
    }
  };

  const confirmDeleteNote = async (noteId: string) => {
    setError('');
    setNotice('');
    try {
      await smartNotesService.deleteNote(noteId);
      setHistory((prev) => prev.filter((item) => item.id !== noteId));
      if (activeNote?.id === noteId) {
        setActiveNote(null);
      }
      setNotice('Note deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete note.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const copyActiveNote = async () => {
    if (!activeNote) return;
    const text = `# ${activeNote.title}\n\n${activeNote.summary_markdown || activeNote.summary}`;
    try {
      await navigator.clipboard.writeText(text);
      setNotice('Notes copied to clipboard.');
    } catch {
      setError('Unable to copy notes to clipboard.');
    }
  };

  const limitDisplay = usage
    ? usage.available
      ? `${usage.slots_remaining} / ${usage.max_limit} left`
      : usage.reset_at
        ? `Resets at ${new Date(usage.reset_at).toLocaleTimeString()}`
        : 'Limit reached'
    : 'Checking…';

  return {
    fileInput,
    file,
    instruction,
    setInstruction,
    activeNote,
    setActiveNote,
    history,
    usage,
    isLimitReached,
    limitDisplay,
    stage,
    stageMessage,
    processing,
    loadingHistory,
    loadingNote,
    error,
    setError,
    notice,
    setNotice,
    isDragging,
    showMarkdownSource,
    setShowMarkdownSource,
    deleteTarget,
    setDeleteTarget,
    handleFileChange,
    handleDrop,
    handleDragOver,
    handleDragLeave,
    clearUpload,
    generateNotes,
    openNote,
    confirmDeleteNote,
    copyActiveNote,
  };
}
