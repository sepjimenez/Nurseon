import { useState, useEffect, useRef } from 'react';
import { loadPersistedState, savePersistedState } from '../../src/utils/persistence';
import { API_BASE_URL } from '../../src/config/api.config';
import { updateCaseStudyProgress } from '.../../../services/progressService';

export interface PatientCase {
  patient_name: string;
  title: string;
  patient_complaint: string;
  context: string;
}

export interface CaseEvaluation {  
  score_percentage: number;
  clinical_rating: string;
  professional_critique: string;
  recommended_response: string;
  medical_references: string;
}

interface LimitStatusResponse {
  status: string;
  slots_remaining: number;
  used: number;
  available: boolean;
  reset_at: string | null;
}

export const useCaseStudies = () => {
  const [topic, setTopic] = useState<string>(() => loadPersistedState('caseStudies.topic', ''));
  const [difficulty, setDifficulty] = useState<string>(() => loadPersistedState('caseStudies.difficulty', 'Standard'));
  const [loading, setLoading] = useState<boolean>(false);
  const [evaluating, setEvaluating] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const [slotsRemaining, setSlotsRemaining] = useState<number | null>(() => loadPersistedState('caseStudies.slotsRemaining', null));
  const [resetAt, setResetAt] = useState<string | null>(() => loadPersistedState('caseStudies.resetAt', null));
  const [activeCase, setActiveCase] = useState<PatientCase | null>(() => loadPersistedState('caseStudies.activeCase', null));
  const [studentReply, setStudentReply] = useState<string>(() => loadPersistedState('caseStudies.studentReply', ''));
  const [evaluationResult, setEvaluationResult] = useState<CaseEvaluation | null>(() => loadPersistedState('caseStudies.evaluationResult', null));

  const terminalEndRef = useRef<HTMLDivElement | null>(null);
  const limitReached = slotsRemaining !== null && slotsRemaining <= 0;

  // Persist State
  useEffect(() => {
    savePersistedState('caseStudies.topic', topic);
    savePersistedState('caseStudies.difficulty', difficulty);
    savePersistedState('caseStudies.slotsRemaining', slotsRemaining);
    savePersistedState('caseStudies.resetAt', resetAt);
    savePersistedState('caseStudies.activeCase', activeCase);
    savePersistedState('caseStudies.studentReply', studentReply);
    savePersistedState('caseStudies.evaluationResult', evaluationResult);
  }, [topic, difficulty, slotsRemaining, resetAt, activeCase, studentReply, evaluationResult]);

  // Handle Autoscroll
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeCase, evaluating, evaluationResult]);

  const fetchLimitStatus = async () => {
    const uid = localStorage.getItem('user_uid');
    if (!uid) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/case-studies/limit-status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid })
      });

      if (response.ok) {
        const data: LimitStatusResponse = await response.json();
        if (data.slots_remaining !== undefined) setSlotsRemaining(data.slots_remaining);
        if (data.reset_at) setResetAt(data.reset_at);
      }
    } catch (error) {
      console.error('Failed to fetch limit status:', error);
    }
  };

  useEffect(() => {
    fetchLimitStatus();
  }, []);

  const handleGenerateCase = async (e: React.FormEvent) => {
    e.preventDefault();

    if (limitReached) {
      const resetMessage = resetAt ? ` You can try again at ${resetAt}.` : ' Please try again later.';
      setErrorMessage(`Case Study limit reached.${resetMessage}`);
      return;
    }

    if (!topic.trim() || loading) return;

    const uid = localStorage.getItem('user_uid');
    if (!uid) {
      setErrorMessage('User session not found. Please sign in again.');
      return;
    }

    setLoading(true);
    setErrorMessage('');
    setActiveCase(null);
    setStudentReply('');
    setEvaluationResult(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/case-studies/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid, topic, difficulty }),
      });

      const data = await response.json();

      if (response.status === 429) {
        setSlotsRemaining(0);
        if (data.reset_at) {
          setResetAt(data.reset_at);
          setErrorMessage(`Case Study limit reached. You can try again at ${data.reset_at}.`);
        } else {
          setErrorMessage('Case Study limit reached. Please try again later.');
        }
        setLoading(false);
        return;
      }

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to generate patient scenario.');
      }

      setActiveCase(data.case);
      if (data.slots_remaining !== undefined) setSlotsRemaining(data.slots_remaining);
      if (data.reset_at) setResetAt(data.reset_at);
    } catch (error: any) {
      setErrorMessage(error.message || 'An error occurred while connecting to the clinical simulator.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentReply.trim() || !activeCase || evaluating) return;

    const uid = localStorage.getItem('user_uid');
    if (!uid) {
      setErrorMessage('User session not found. Please log in again.');
      return;
    }

    setEvaluating(true);
    setErrorMessage('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/case-studies/evaluate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid,
          patient_scenario: `${activeCase.context} - Complaint: ${activeCase.patient_complaint}`,
          student_response: studentReply,
          difficulty: difficulty,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Evaluation failed.');

      setEvaluationResult(data.evaluation);

      if (data.evaluation && data.evaluation.score_percentage !== undefined) {
        const updateResult = await updateCaseStudyProgress(uid, difficulty, data.evaluation.score_percentage);
        
        if (updateResult.success) {
          if (updateResult.slotsRemaining !== undefined) setSlotsRemaining(updateResult.slotsRemaining);
          if (updateResult.reset_at) setResetAt(updateResult.reset_at);
        }
      }

      window.dispatchEvent(new CustomEvent('case-completed', {
        detail: { uid, difficulty, score: data.evaluation?.score_percentage }
      }));
      
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to transmit intervention response.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleResetSimulator = () => {
    setActiveCase(null);
    setEvaluationResult(null);
    setStudentReply('');
    setTopic('');
    setErrorMessage('');
  };

  const getLimitDisplayMessage = () => {
    if (limitReached && resetAt) return `Resets at ${resetAt}`;
    return `${slotsRemaining !== null ? slotsRemaining : 5} / 5`;
  };

  return {
    topic, setTopic,
    difficulty, setDifficulty,
    loading,
    evaluating,
    errorMessage,
    activeCase,
    studentReply, setStudentReply,
    evaluationResult,
    terminalEndRef,
    limitReached,
    resetAt,
    handleGenerateCase,
    handleSendResponse,
    handleResetSimulator,
    getLimitDisplayMessage
  };
};