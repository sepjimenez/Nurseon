// hooks/useQuiz.ts
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadPersistedState, savePersistedState } from '../../src/utils/persistence';
import { API_BASE_URL } from '../../src/config/api.config';
import { updateQuizProgress } from '.../../../services/progressService';

interface QuestionItem {
  question: string;
  options: string[];
  correct_answer: string;
  rationale: string;
}

interface UsageResponse {
  status: string;
  slots_remaining: number;
  used: number;
  max_limit: number;
  is_limit_reached: boolean;
  reset_at?: string | null;
  available: boolean;
}

export const useQuiz = () => {
  const [topic, setTopic] = useState<string>(() => loadPersistedState('quiz.topic', ''));
  const [numQuestions, setNumQuestions] = useState<number>(() => loadPersistedState('quiz.numQuestions', 5));
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [slotsRemaining, setSlotsRemaining] = useState<number | null>(() => loadPersistedState('quiz.slotsRemaining', null));
  const [resetAt, setResetAt] = useState<string | null>(() => loadPersistedState('quiz.resetAt', null));
  const [quizQuestions, setQuizQuestions] = useState<QuestionItem[]>(() => loadPersistedState('quiz.questions', []));
  const [selectedAnswers, setSelectedAnswers] = useState<{ [key: number]: string }>(() => loadPersistedState('quiz.selectedAnswers', {}));
  const [showResults, setShowResults] = useState<boolean>(() => loadPersistedState('quiz.showResults', false));
  const [isLimitReached, setIsLimitReached] = useState<boolean>(() => loadPersistedState('quiz.isLimitReached', false));

  const navigate = useNavigate();
  const limitReached = slotsRemaining !== null && slotsRemaining <= 0;

  useEffect(() => {
    savePersistedState('quiz.topic', topic);
    savePersistedState('quiz.numQuestions', numQuestions);
    savePersistedState('quiz.slotsRemaining', slotsRemaining);
    savePersistedState('quiz.resetAt', resetAt);
    savePersistedState('quiz.questions', quizQuestions);
    savePersistedState('quiz.selectedAnswers', selectedAnswers);
    savePersistedState('quiz.showResults', showResults);
    savePersistedState('quiz.isLimitReached', isLimitReached);
  }, [topic, numQuestions, slotsRemaining, resetAt, quizQuestions, selectedAnswers, showResults, isLimitReached]);

  const fetchCurrentUsage = async () => {
    const uid = localStorage.getItem('user_uid');
    if (!uid) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/quiz/usage/${uid}`);
      if (response.ok) {
        const data: UsageResponse = await response.json();
        setSlotsRemaining(data.slots_remaining);
        setIsLimitReached(data.is_limit_reached);
        if (data.reset_at) {
          setResetAt(data.reset_at);
        }

        if (data.is_limit_reached && quizQuestions.length === 0) {
          const resetMsg = data.reset_at ? ` You can try again at ${data.reset_at}.` : ' Please try again later.';
          setErrorMessage(`Quiz generation limit reached.${resetMsg}`);
        }
      }
    } catch (error) {
      console.error('Failed to fetch usage:', error);
    }
  };

  useEffect(() => {
    fetchCurrentUsage();
  }, []);

  const handleGenerateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();

    if (limitReached) {
      const resetMsg = resetAt ? ` You can try again at ${resetAt}.` : ' Please try again later.';
      setErrorMessage(`Quiz generation limit reached.${resetMsg}`);
      return;
    }

    if (!topic.trim() || loading) return;

    if (quizQuestions.length > 0 && !showResults) {
      const confirmed = window.confirm('You have an ongoing quiz. Starting a new one will discard it. Continue?');
      if (!confirmed) return;
    }

    const uid = localStorage.getItem('user_uid');
    if (!uid) {
      setErrorMessage('User session not found. Please log in again.');
      return;
    }

    setLoading(true);
    setErrorMessage('');
    setQuizQuestions([]);
    setSelectedAnswers({});
    setShowResults(false);

    try {
      const response = await fetch(`${API_BASE_URL}/api/quiz/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          uid, 
          topic, 
          num_questions: numQuestions 
        }),
      });

      const data = await response.json();

      if (data.slots_remaining !== undefined) {
        setSlotsRemaining(data.slots_remaining);
      }

      if (data.is_limit_reached || response.status === 429) {
        setIsLimitReached(true);
        setSlotsRemaining(0);
        if (data.reset_at) {
          setResetAt(data.reset_at);
          setErrorMessage(`Quiz generation limit reached. You can try again at ${data.reset_at}.`);
        } else {
          setErrorMessage('Quiz generation limit reached. Please try again later.');
        }
        setQuizQuestions([]);
        setLoading(false);
        return;
      }

      setIsLimitReached(false);

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to generate quiz.');
      }

      if (data.status === 'success') {
        setQuizQuestions(data.questions || []);
        if (errorMessage.includes('limit')) {
          setErrorMessage('');
        }

        window.dispatchEvent(new CustomEvent('quiz-generated', {
          detail: { uid, topic }
        }));
      }
    } catch (error: any) {
      console.error('Quiz initialization failure:', error);
      setErrorMessage(error.message || 'An explicit server communication failure occurred.');
    } finally {
      setLoading(false);
    }
  };

  const calculateScore = () => {
    let correctCount = 0;
    quizQuestions.forEach((item, index) => {
      if (selectedAnswers[index] === item.correct_answer) {
        correctCount++;
      }
    });
    const percentage = Math.round((correctCount / quizQuestions.length) * 100);
    return { correctCount, percentage };
  };

  const scoreInfo = showResults ? calculateScore() : null;

  const handleShowResults = async () => {
    const uid = localStorage.getItem('user_uid');
    if (!uid) {
      setErrorMessage('User session not found. Please log in again.');
      return;
    }

    const { correctCount, percentage } = calculateScore();
    
    try {
      await updateQuizProgress(uid, percentage, quizQuestions.length, correctCount);
      console.log('Quiz progress metrics committed:', { correctCount, percentage, total: quizQuestions.length });
    } catch (error) {
      console.error('Failed to update quiz progress tracker:', error);
    }

    setShowResults(true);
  };

  const handleResetSession = () => {
    if (loading) return;

    if (quizQuestions.length > 0 && !showResults) {
      if (!window.confirm('Are you sure you want to reset? Your current quiz will be cleared.')) {
        return;
      }
    }

    setTopic('');
    setNumQuestions(5);
    setQuizQuestions([]);
    setSelectedAnswers({});
    setShowResults(false);
    setErrorMessage('');
    fetchCurrentUsage();
  };

  const isGenerateDisabled = loading || !topic.trim() || limitReached;

  const getLimitDisplayMessage = () => {
    if (limitReached && resetAt) {
      return `Resets at ${resetAt}`;
    }
    return `${slotsRemaining !== null ? slotsRemaining : 5} / 5 Left`;
  };

  return {
    topic,
    setTopic,
    numQuestions,
    setNumQuestions,
    loading,
    setLoading,
    errorMessage,
    setErrorMessage,
    slotsRemaining,
    setSlotsRemaining,
    resetAt,
    setResetAt,
    quizQuestions,
    setQuizQuestions,
    selectedAnswers,
    setSelectedAnswers,
    showResults,
    setShowResults,
    isLimitReached,
    setIsLimitReached,
    limitReached,
    navigate,
    fetchCurrentUsage,
    handleGenerateQuiz,
    calculateScore,
    scoreInfo,
    handleShowResults,
    handleResetSession,
    isGenerateDisabled,
    getLimitDisplayMessage
  };
};