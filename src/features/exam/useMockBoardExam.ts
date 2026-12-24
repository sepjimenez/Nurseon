import { useCallback, useEffect, useMemo, useState } from 'react';
import { invalidateProgressCache } from '../../services/progressService';
import { examService } from './examService';
import {
  MAX_EXAM_QUESTIONS,
  MIN_EXAM_QUESTIONS,
  type DifficultyDistribution,
  type ExamCatalog,
  type ExamChoice,
  type ExamHistoryItem,
  type ExamSession,
} from './examTypes';

export type ExamView = 'configure' | 'active' | 'results' | 'history';

export function useMockBoardExam() {
  const [view, setView] = useState<ExamView>('configure');
  const [catalog, setCatalog] = useState<ExamCatalog | null>(null);
  const [history, setHistory] = useState<ExamHistoryItem[]>([]);
  const [session, setSession] = useState<ExamSession | null>(null);

  // Configuration state (strict max 50)
  const [questionCount, setQuestionCount] = useState<number>(25);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [useDifficultyMix, setUseDifficultyMix] = useState<boolean>(false);
  const [distribution, setDistribution] = useState<DifficultyDistribution>({
    easy: 8,
    medium: 9,
    hard: 8,
  });
  const [durationMinutes, setDurationMinutes] = useState<number>(38);

  // Active exam state
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, ExamChoice>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);

  // UI state
  const [loading, setLoading] = useState<boolean>(true);
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const availableTopics = useMemo(() => {
    if (!catalog) return [];
    const subjects = selectedSubjects.length
      ? catalog.subjects.filter((s) => selectedSubjects.includes(s.name))
      : catalog.subjects;
    return Array.from(new Set(subjects.flatMap((s) => s.topics))).sort();
  }, [catalog, selectedSubjects]);

  const eligibleQuestionCount = useMemo(() => {
    if (!catalog) return 0;
    if (selectedTopics.length) {
      return selectedTopics.reduce((sum, topic) => sum + (catalog.topic_counts[topic] ?? 0), 0);
    }
    if (selectedSubjects.length) {
      return catalog.subjects
        .filter((s) => selectedSubjects.includes(s.name))
        .reduce((sum, s) => sum + s.count, 0);
    }
    return catalog.total_questions;
  }, [catalog, selectedSubjects, selectedTopics]);

  const maxAllowedQuestions = useMemo(() => {
    return Math.min(MAX_EXAM_QUESTIONS, catalog?.max_questions ?? MAX_EXAM_QUESTIONS);
  }, [catalog]);

  const syncQuestionCount = useCallback(
    (next: number) => {
      const clamped = Math.max(MIN_EXAM_QUESTIONS, Math.min(maxAllowedQuestions, Math.round(next || MIN_EXAM_QUESTIONS)));
      setQuestionCount(clamped);
      setDurationMinutes(Math.max(5, Math.min(180, Math.ceil(clamped * 1.5))));
      const easy = Math.floor(clamped / 3);
      const hard = Math.floor(clamped / 3);
      const medium = clamped - easy - hard;
      setDistribution({ easy, medium, hard });
    },
    [maxAllowedQuestions],
  );

  const toggleSubject = useCallback((subject: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(subject) ? prev.filter((item) => item !== subject) : [...prev, subject],
    );
    setSelectedTopics([]);
  }, []);

  const toggleTopic = useCallback((topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((item) => item !== topic) : [...prev, topic],
    );
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      const data = await examService.getHistory();
      setHistory(data.sessions);
    } catch {
      // Non-fatal on initial load
    }
  }, []);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [configData, activeData, historyData] = await Promise.all([
        examService.getConfig(),
        examService.getActive(),
        examService.getHistory(),
      ]);
      setCatalog(configData);
      setHistory(historyData.sessions);
      if (activeData.active && activeData.session) {
        setSession(activeData.session);
        setAnswers(activeData.session.saved_answers || {});
        setCurrentIndex(0);
        setView('active');
      } else {
        const review = new URLSearchParams(window.location.search).get('review');
        if (review) { const result = await examService.getResults(review); setSession(result); setView('results'); }
        else setView('configure');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Mock Board Exam.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  const submitExam = useCallback(async () => {
    if (!session || busy) return;
    setBusy(true);
    setError('');
    try {
      const graded = await examService.submitExam(session.session_id, answers);
      setSession(graded);
      setView('results');
      invalidateProgressCache();
      window.dispatchEvent(new CustomEvent('refresh-progress'));
      await loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit exam.');
    } finally {
      setBusy(false);
    }
  }, [session, answers, busy, loadHistory]);

  // Countdown timer for active exam
  useEffect(() => {
    if (view !== 'active' || !session?.expires_at) return;
    const deadline = Date.parse(session.expires_at);
    if (!Number.isFinite(deadline)) return;

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSecondsRemaining(remaining);
      return remaining;
    };

    tick();
    const timer = window.setInterval(() => {
      if (tick() === 0) {
        window.clearInterval(timer);
        void submitExam();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [view, session?.expires_at, submitExam]);

  const validateConfiguration = (): string | null => {
    if (!Number.isInteger(questionCount) || questionCount < MIN_EXAM_QUESTIONS) {
      return `Please select at least ${MIN_EXAM_QUESTIONS} question.`;
    }
    if (questionCount > MAX_EXAM_QUESTIONS) {
      return `Mock Board Exams are strictly limited to ${MAX_EXAM_QUESTIONS} questions maximum.`;
    }
    if (questionCount > eligibleQuestionCount) {
      return `Only ${eligibleQuestionCount} eligible questions match your filters. Reduce the question count or broaden your selection.`;
    }
    if (useDifficultyMix) {
      const total = distribution.easy + distribution.medium + distribution.hard;
      if (total !== questionCount) {
        return `Difficulty distribution (${total}) must equal your selected question count (${questionCount}).`;
      }
    }
    if (durationMinutes < 5 || durationMinutes > 180) {
      return 'Duration must be between 5 and 180 minutes.';
    }
    return null;
  };

  const startExam = async () => {
    const validationError = validateConfiguration();
    if (validationError) {
      setError(validationError);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const created = await examService.startExam({
        question_count: questionCount,
        subjects: selectedSubjects,
        topics: selectedTopics,
        difficulty_distribution: useDifficultyMix ? distribution : null,
        duration_minutes: durationMinutes,
      });
      setSession(created);
      setAnswers(created.saved_answers || {});
      setFlagged({});
      setCurrentIndex(0);
      setView('active');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start examination.');
    } finally {
      setBusy(false);
    }
  };

  const selectAnswer = async (questionId: string, choice: ExamChoice) => {
    if (!session || view !== 'active') return;
    setAnswers((prev) => ({ ...prev, [questionId]: choice }));
    try {
      await examService.saveAnswer(session.session_id, questionId, choice);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save answer.');
    }
  };

  const toggleFlag = (questionId: string) => {
    setFlagged((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  const openHistoryResults = async (sessionId: string) => {
    setBusy(true);
    setError('');
    try {
      const graded = await examService.getResults(sessionId);
      setSession(graded);
      setView('results');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load exam results.');
    } finally {
      setBusy(false);
    }
  };

  const startNewConfig = () => {
    setSession(null);
    setAnswers({});
    setFlagged({});
    setCurrentIndex(0);
    setError('');
    setView('configure');
  };

  return {
    view,
    setView,
    catalog,
    history,
    session,
    questionCount,
    maxAllowedQuestions,
    syncQuestionCount,
    selectedSubjects,
    toggleSubject,
    selectedTopics,
    toggleTopic,
    availableTopics,
    eligibleQuestionCount,
    useDifficultyMix,
    setUseDifficultyMix,
    distribution,
    setDistribution,
    durationMinutes,
    setDurationMinutes,
    currentIndex,
    setCurrentIndex,
    answers,
    flagged,
    toggleFlag,
    secondsRemaining,
    loading,
    busy,
    error,
    setError,
    startExam,
    selectAnswer,
    submitExam,
    openHistoryResults,
    startNewConfig,
    reload: loadInitial,
  };
}
