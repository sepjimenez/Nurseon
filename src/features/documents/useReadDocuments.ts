import { useState, useEffect } from 'react';

import { loadPersistedState, savePersistedState } from '../../utils/persistence';
import { API_BASE_URL } from '../../config/api.config';
import { isMaintenanceStatus, MAINTENANCE_MESSAGE, toFriendlyErrorMessage } from '../../utils/apiError';

export interface DocumentContent {
  type: 'paragraph' | 'heading';
  text: string;
}

export interface DocumentSource {
  id: string;
  text: string;
}

export interface DocumentData {
  id: string;
  title: string;
  category: string;
  readTime: string;
  description: string;
  publishDate: string;
  content: DocumentContent[];
  sources: DocumentSource[];
}

export const useReadDocuments = () => {
  const [attempt, setAttempt] = useState(0);
  const [documents, setDocuments] = useState<DocumentData[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [activeDocument, setActiveDocument] = useState<DocumentData | null>(() =>
    loadPersistedState('readDocuments.activeDocument', null),
  );
  const [recentDocumentId, setRecentDocumentId] = useState<string | null>(() =>
    loadPersistedState('readDocuments.recentDocumentId', null),
  );
  const [savedScrollPosition, setSavedScrollPosition] = useState<number>(() =>
    loadPersistedState('readDocuments.savedScrollPosition', 0),
  );

  useEffect(() => {
    savePersistedState('readDocuments.activeDocument', activeDocument);
    savePersistedState('readDocuments.recentDocumentId', recentDocumentId);
    savePersistedState('readDocuments.savedScrollPosition', savedScrollPosition);
  }, [activeDocument, recentDocumentId, savedScrollPosition]);

  useEffect(() => {
    const fetchDocuments = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch(`${API_BASE_URL}/api/documents/`);

        if (isMaintenanceStatus(response.status)) throw new Error(MAINTENANCE_MESSAGE);
        if (!response.ok) throw new Error(`Server error: ${response.status}`);

        const data = await response.json();
        setDocuments(data);
      } catch (err) {
        setError(toFriendlyErrorMessage(err, 'Unable to load documents.'));
      } finally {
        setLoading(false);
      }
    };

    fetchDocuments();
  }, [attempt]);

  const handleBackToList = () => {
    setSavedScrollPosition(window.scrollY);
    setActiveDocument(null);
  };

  const handleReadDocument = (doc: DocumentData, isResume: boolean) => {
    if (!isResume) {
      setSavedScrollPosition(0);
    }
    setActiveDocument(doc);
    setRecentDocumentId(doc.id);
  };

  useEffect(() => {
    if (!loading) window.scrollTo(0, activeDocument ? savedScrollPosition : 0);
  }, [loading, activeDocument, savedScrollPosition]);

  const recentDoc = documents.find((d) => d.id === recentDocumentId);
  const remainingDocs = documents.filter((d) => d.id !== recentDocumentId);

  return {
    documents,
    retry: () => setAttempt(v => v + 1),
    loading,
    error,
    activeDocument,
    savedScrollPosition,
    handleBackToList,
    handleReadDocument,
    recentDoc,
    remainingDocs,
  };
};
