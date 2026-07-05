import { useState, useEffect, useRef } from 'react';
import { API_BASE_URL } from '../../src/config/api.config';

// Re-using your established interfaces
export interface OptionMap {
  A: string;
  B: string;
  C: string;
  D: string;
  [key: string]: string;
}

export interface QuestionItem {
  id: string;
  question: string;
  options: OptionMap;
}

export interface ExamSession {
  exam_id: string;
  exam_status: 'available' | 'started' | 'in_progress' | 'break' | 'completed' | 'locked';
  current_phase: number;
  current_question_index: number;
  phase_status: {
    easy: 'locked' | 'in_progress' | 'completed';
    medium: 'locked' | 'in_progress' | 'completed';
    hard: 'locked' | 'in_progress' | 'completed';
  };
  break_active: boolean;
  break_end_time: string | null;
  window_start: string | null;
  phase_start_time: string | null;
  score: { correct: number; total: number; percentage: number };
  weak_areas: Array<{ subject: string; percent: number; priority: 'critical' | 'medium' | 'low' }>;
  recommendation: string;
  slots_remaining?: number;
  reset_at?: string | null;
}

export const PHASE_CONFIG = {
  1: { name: 'easy', label: 'Easy (NP I & II)', start: 0, end: 30 },
  2: { name: 'medium', label: 'Medium (NP III)', start: 30, end: 60 },
  3: { name: 'hard', label: 'Hard (NP IV & V)', start: 60, end: 100 }
};

export const useMockBoardExam = (uid: string) => {
  const [examSession, setExamSession] = useState<ExamSession | null>(null);
  const [allQuestions, setAllQuestions] = useState<QuestionItem[]>([]);
  const [examId, setExamId] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [showResultsPopup, setShowResultsPopup] = useState<boolean>(false);
  const [examResult, setExamResult] = useState<{ score: number; passed: boolean } | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [flaggedItems, setFlaggedItems] = useState<Record<string, boolean>>({});
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [activeTier, setActiveTier] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [secondsRemaining, setSecondsRemaining] = useState<number>(5400);
  const [breakSecondsRemaining, setBreakSecondsRemaining] = useState<number>(0);

  const pollIntervalRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const breakIntervalRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const updateActiveTier = (index: number) => {
    if (index < 30) setActiveTier('easy');
    else if (index < 60) setActiveTier('medium');
    else setActiveTier('hard');
  };

  const getPhaseConfig = () => {
    if (!examSession) return null;
    return PHASE_CONFIG[examSession.current_phase as keyof typeof PHASE_CONFIG];
  };

  const fetchExamResults = async (targetExamId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/mock-board-exam/results/${uid}/${targetExamId}`);
      if (!response.ok) throw new Error('Failed to fetch exam results');
      const data = await response.json();
      if (data.status === 'success') {
        const percentage = data.score?.percentage || 0;
        setExamResult({ score: percentage, passed: percentage >= 75 });
        setShowResultsPopup(true);
      }
    } catch (error) {
      console.error('Failed to fetch exam results:', error);
    }
  };

  const loadExamQuestions = async (targetExamId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/mock-board-exam/questions/${targetExamId}`);
      if (!response.ok) throw new Error('Failed to load exam questions');
      const data = await response.json();
      if (data.status === 'success') {
        setAllQuestions(data.questions || []);
        if (examSession) {
          setCurrentIndex(examSession.current_question_index || 0);
          updateActiveTier(examSession.current_question_index || 0);
        }
      }
    } catch (error) {
      console.error('Failed to load exam questions:', error);
    }
  };

  const fetchExamStatus = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/mock-board-exam/status/${uid}`);
      if (!response.ok) throw new Error('Failed to fetch exam status');
      const data = await response.json();

      if (data.status === 'success') {
        const wasBreak = examSession?.exam_status === 'break';
        const isNowInProgress = data.exam_status === 'in_progress';

        if (wasBreak && isNowInProgress) {
          const phaseStartTime = data.phase_start_time || new Date().toISOString();
          const nextIndex = data.current_question_index || 0;

          setExamSession({
            exam_id: data.exam_id || '',
            exam_status: data.exam_status,
            current_phase: data.current_phase || 1,
            current_question_index: nextIndex,
            phase_status: data.phase_status || { easy: 'locked', medium: 'locked', hard: 'locked' },
            break_active: data.break_active || false,
            break_end_time: data.break_end_time || null,
            window_start: data.window_start || null,
            phase_start_time: phaseStartTime,
            score: data.score || { correct: 0, total: 100, percentage: 0 },
            weak_areas: data.weak_areas || [],
            recommendation: data.recommendation || '',
            slots_remaining: data.slots_remaining,
            reset_at: data.reset_at
          });
          setSecondsRemaining(5400);
          setCurrentIndex(nextIndex);
          updateActiveTier(nextIndex);

          if (data.exam_id) await loadExamQuestions(data.exam_id);
          return;
        }

        setExamSession({
          exam_id: data.exam_id || '',
          exam_status: data.exam_status,
          current_phase: data.current_phase || 1,
          current_question_index: data.current_question_index || 0,
          phase_status: data.phase_status || { easy: 'locked', medium: 'locked', hard: 'locked' },
          break_active: data.break_active || false,
          break_end_time: data.break_end_time || null,
          window_start: data.window_start || null,
          phase_start_time: data.phase_start_time || examSession?.phase_start_time || null,
          score: data.score || { correct: 0, total: 100, percentage: 0 },
          weak_areas: data.weak_areas || [],
          recommendation: data.recommendation || '',
          slots_remaining: data.slots_remaining,
          reset_at: data.reset_at
        });

        if (data.exam_id && data.exam_id !== examId) {
          setExamId(data.exam_id);
          if (['started', 'in_progress', 'break'].includes(data.exam_status)) {
            await loadExamQuestions(data.exam_id);
          }
        }

        if (data.exam_status === 'break' && data.break_end_time) {
          const breakEnd = new Date(data.break_end_time).getTime();
          const remaining = Math.max(0, Math.floor((breakEnd - Date.now()) / 1000));
          setBreakSecondsRemaining(remaining);
        }

        if (data.exam_status === 'completed') {
          await fetchExamResults(data.exam_id);
        }
      }
    } catch (error) {
      console.error('Failed to fetch exam status:', error);
    }
  };

  const advancePhase = async () => {
    if (!examId) return;
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/mock-board-exam/advance-phase`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid, exam_id: examId })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Failed to advance phase');

      if (data.exam_status === 'completed') {
        await fetchExamResults(examId);
      } else if (data.exam_status === 'break') {
        setExamSession(prev => prev ? {
          ...prev,
          exam_status: 'break',
          break_active: true,
          break_end_time: data.break_end_time,
          phase_start_time: null
        } : null);
        setBreakSecondsRemaining(data.break_duration_seconds || 600);
      }
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to advance phase');
    } finally {
      setLoading(false);
    }
  };

  const startUnifiedExam = async () => {
    if (!uid) return;
    setLoading(true);
    setErrorMessage('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/mock-board-exam/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid })
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(data.detail || 'Failed to start exam.');
        setLoading(false);
        return;
      }

      if (data.status === 'success') {
        const now = new Date().toISOString();
        setExamId(data.exam_id);
        setAllQuestions(data.questions || []);
        setCurrentIndex(0);
        setActiveTier('easy');
        setSelectedAnswers({});
        setFlaggedItems({});
        setSecondsRemaining(5400);
        setExamSession({
          exam_id: data.exam_id,
          exam_status: 'in_progress',
          current_phase: 1,
          current_question_index: 0,
          phase_status: { easy: 'in_progress', medium: 'locked', hard: 'locked' },
          break_active: false,
          break_end_time: null,
          window_start: now,
          phase_start_time: now,
          score: { correct: 0, total: 100, percentage: 0 },
          weak_areas: [],
          recommendation: '',
          slots_remaining: data.limit_remaining
        });
        await fetchExamStatus();
      }
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to connect to the examination service.');
    } finally {
      setLoading(false);
    }
  };

  const navigateToQuestion = async (index: number) => {
    const targetQNum = index + 1;
    const phaseConfig = getPhaseConfig();
    if (!phaseConfig) return;

    if (targetQNum > phaseConfig.end) {
      await advancePhase();
      return;
    }

    if (targetQNum < phaseConfig.start + 1) return;

    setCurrentIndex(index);
    updateActiveTier(index);
  };

  const handleSelectAnswer = async (questionId: string, answer: string) => {
    if (!examId) return;
    setSelectedAnswers(prev => ({ ...prev, [questionId]: answer }));

    try {
      await fetch(`${API_BASE_URL}/api/mock-board-exam/submit-answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid, exam_id: examId, question_index: currentIndex, answer })
      });
    } catch (error) {
      console.error('Failed to submit answer:', error);
    }
  };

  const submitEntireExamForm = async () => {
    if (!examId) return;
    setLoading(true);
    setErrorMessage('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/mock-board-exam/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid, exam_id: examId, answers: selectedAnswers })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Submission failed.');

      setExamResult({ score: data.percentage || 0, passed: data.passed || false });
      setShowResultsPopup(true);

      window.dispatchEvent(new CustomEvent('exam-submitted', {
        detail: { uid, score: data.percentage || 0 }
      }));
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to submit exam.');
    } finally {
      setLoading(false);
    }
  };

  // Setup Global Synchronization Intervals
  useEffect(() => {
    fetchExamStatus();
    pollIntervalRef.current = setInterval(fetchExamStatus, 5000);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      if (breakIntervalRef.current) clearInterval(breakIntervalRef.current);
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [uid]);

  // Handle Dynamic Examination Phase Countdown Timer
  useEffect(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    if (examSession?.exam_status === 'in_progress' || examSession?.exam_status === 'started') {
      const phaseStartTime = examSession.phase_start_time;
      if (phaseStartTime) {
        const elapsed = Math.floor((Date.now() - new Date(phaseStartTime).getTime()) / 1000);
        setSecondsRemaining(Math.max(0, 5400 - elapsed));
      } else {
        setSecondsRemaining(5400);
      }

      timerIntervalRef.current = setInterval(() => {
        setSecondsRemaining(prev => {
          if (prev <= 1) {
            if (timerIntervalRef.current) {
              clearInterval(timerIntervalRef.current);
              timerIntervalRef.current = null;
            }
            if (examSession.current_phase < 3) {
              advancePhase();
            } else {
              submitEntireExamForm();
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      };
    }
  }, [examSession?.exam_status, examSession?.current_phase, examSession?.phase_start_time]);

  // Handle Rest Interval Break Intersections
  useEffect(() => {
    if (examSession?.exam_status === 'break' && examSession.break_end_time) {
      if (breakIntervalRef.current) clearInterval(breakIntervalRef.current);

      breakIntervalRef.current = setInterval(() => {
        const breakEnd = new Date(examSession.break_end_time!).getTime();
        const remaining = Math.max(0, Math.floor((breakEnd - Date.now()) / 1000));
        setBreakSecondsRemaining(remaining);
        if (remaining <= 0) {
          if (breakIntervalRef.current) clearInterval(breakIntervalRef.current);
          fetchExamStatus();
        }
      }, 1000);

      return () => {
        if (breakIntervalRef.current) clearInterval(breakIntervalRef.current);
      };
    }
  }, [examSession?.break_end_time, examSession?.exam_status]);

  return {
    examSession, allQuestions, loading, errorMessage, showResultsPopup, setShowResultsPopup,
    examResult, selectedAnswers, flaggedItems, setFlaggedItems, currentIndex, activeTier,
    secondsRemaining, breakSecondsRemaining, startUnifiedExam, navigateToQuestion,
    handleSelectAnswer, submitEntireExamForm, fetchExamStatus, getPhaseConfig
  };
};