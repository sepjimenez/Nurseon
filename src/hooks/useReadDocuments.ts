// hooks/useReadDocuments.ts
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadPersistedState, savePersistedState } from '../../src/utils/persistence';
import { API_BASE_URL } from '../../src/config/api.config';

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
    const navigate = useNavigate();
    const readerRef = useRef<HTMLDivElement>(null);
    
    const [documents, setDocuments] = useState<DocumentData[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    
    const [activeDocument, setActiveDocument] = useState<DocumentData | null>(() => loadPersistedState('readDocuments.activeDocument', null));
    const [recentDocumentId, setRecentDocumentId] = useState<string | null>(() => loadPersistedState('readDocuments.recentDocumentId', null)); 
    const [savedScrollPosition, setSavedScrollPosition] = useState<number>(() => loadPersistedState('readDocuments.savedScrollPosition', 0));

    useEffect(() => {
        savePersistedState('readDocuments.activeDocument', activeDocument);
        savePersistedState('readDocuments.recentDocumentId', recentDocumentId);
        savePersistedState('readDocuments.savedScrollPosition', savedScrollPosition);
    }, [activeDocument, recentDocumentId, savedScrollPosition]);

    useEffect(() => {
        const fetchDocuments = async () => {
            try {
                setLoading(true);
                const response = await fetch(`${API_BASE_URL}/api/documents/`);

                if (!response.ok) throw new Error(`Server error: ${response.status}`);

                const data = await response.json();
                setDocuments(data);
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchDocuments();
    }, []);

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
        if (activeDocument && savedScrollPosition > 0) {
            const timer = setTimeout(() => {
                window.scrollTo({
                    top: savedScrollPosition,
                    behavior: 'smooth' 
                });
            }, 60);
            
            return () => clearTimeout(timer);
        }
    }, [activeDocument, savedScrollPosition]);

    const recentDoc = documents.find(d => d.id === recentDocumentId);
    const remainingDocs = documents.filter(d => d.id !== recentDocumentId);

    return {
        // State
        documents,
        setDocuments,
        loading,
        setLoading,
        error,
        setError,
        activeDocument,
        setActiveDocument,
        recentDocumentId,
        setRecentDocumentId,
        savedScrollPosition,
        setSavedScrollPosition,
        readerRef,
        navigate,
        // Functions
        handleBackToList,
        handleReadDocument,
        recentDoc,
        remainingDocs
    };
};