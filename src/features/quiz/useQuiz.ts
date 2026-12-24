import { useEffect, useState } from 'react';

import { loadPersistedState, savePersistedState } from '../../utils/persistence';
import { API_BASE_URL } from '../../config/api.config';
import { authService } from '../auth/authService';
import { invalidateProgressCache } from '../../services/progressService';
import { isMaintenanceStatus, MAINTENANCE_MESSAGE, toFriendlyErrorMessage } from '../../utils/apiError';

interface QuestionItem {
  id: string;
  question: string;
  options: string[];
  correct_answer?: string;
  rationale?: string;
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
  const [numQuestions, setNumQuestions] = useState<number>(() =>
    loadPersistedState('quiz.numQuestions', 5),
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [slotsRemaining, setSlotsRemaining] = useState<number | null>(() =>
    loadPersistedState('quiz.slotsRemaining', null),
  );
  const [resetAt, setResetAt] = useState<string | null>(() => loadPersistedState('quiz.resetAt', null));
  const [quizQuestions, setQuizQuestions] = useState<QuestionItem[]>(() =>
    loadPersistedState('quiz.questions', []),
  );
  const [selectedAnswers, setSelectedAnswers] = useState<{ [key: number]: string }>(() =>
    loadPersistedState('quiz.selectedAnswers', {}),
  );
  const [quizId, setQuizId] = useState<string | null>(() => loadPersistedState('quiz.id', null));
  const [serverScore, setServerScore] = useState<{correctCount: number; percentage: number} | null>(() => loadPersistedState('quiz.serverScore', null));
  const [showResults, setShowResults] = useState<boolean>(() =>
    !!loadPersistedState('quiz.id', null) && !!loadPersistedState('quiz.serverScore', null) &&
    loadPersistedState('quiz.showResults', false),
  );

  const limitReached = slotsRemaining !== null && slotsRemaining <= 0;

  useEffect(() => {
    savePersistedState('quiz.id', quizId);
    savePersistedState('quiz.serverScore', serverScore);
    savePersistedState('quiz.topic', topic);
    savePersistedState('quiz.numQuestions', numQuestions);
    savePersistedState('quiz.slotsRemaining', slotsRemaining);
    savePersistedState('quiz.resetAt', resetAt);
    savePersistedState('quiz.questions', quizQuestions);
    savePersistedState('quiz.selectedAnswers', selectedAnswers);
    savePersistedState('quiz.showResults', showResults);
  }, [topic, numQuestions, slotsRemaining, resetAt, quizQuestions, selectedAnswers, showResults, quizId, serverScore]);

  const fetchCurrentUsage = async () => {
    const uid = localStorage.getItem('user_uid');
    if (!uid) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/quiz/usage/${uid}`, {
        headers: await authService.authorizationHeader(uid),
      });
      if (response.ok) {
        const data: UsageResponse = await response.json();
        setSlotsRemaining(data.slots_remaining);

        if (data.reset_at) {
          setResetAt(data.reset_at);
        }

        if (data.is_limit_reached && quizQuestions.length === 0) {
          const resetMsg = data.reset_at
            ? ` You can try again at ${data.reset_at}.`
            : ' Please try again later.';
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

  const handleGenerateQuiz = async () => {
    if (limitReached) {
      const resetMsg = resetAt ? ` You can try again at ${resetAt}.` : ' Please try again later.';
      setErrorMessage(`Quiz generation limit reached.${resetMsg}`);
      return;
    }

    if (!topic.trim() || loading) return;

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
    setQuizId(null);
    setServerScore(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/quiz/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(await authService.authorizationHeader(uid)) },
        body: JSON.stringify({
          uid,
          topic,
          num_questions: numQuestions,
        }),
      });

      if (isMaintenanceStatus(response.status)) throw new Error(MAINTENANCE_MESSAGE);
      const data = await response.json();

      if (data.slots_remaining !== undefined) {
        setSlotsRemaining(data.slots_remaining);
      }

      if (data.is_limit_reached || response.status === 429) {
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

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to generate quiz.');
      }

      if (data.status === 'success') {
        if (typeof data.quiz_id !== 'string' || !Array.isArray(data.questions) || !data.questions.length ||
            data.questions.some((question: QuestionItem) => !question.id || !Array.isArray(question.options))) {
          throw new Error('The quiz response is incomplete. Please try again.');
        }
        setQuizId(data.quiz_id);
        setQuizQuestions(data.questions);

        window.dispatchEvent(
          new CustomEvent('quiz-generated', {
            detail: { uid, topic },
          }),
        );
      }
    } catch (error) {
      console.error('Quiz initialization failure:', error);
      setErrorMessage(
        toFriendlyErrorMessage(error, 'Unable to generate a quiz. Please try again.'),
      );
    } finally {
      setLoading(false);
    }
  };

  const scoreInfo = showResults ? serverScore : null;
  const legacyQuiz = quizQuestions.length > 0 && !quizId;
  const [submitting, setSubmitting] = useState(false);
  const handleShowResults = async () => {
    if (submitting) return;
    const uid = localStorage.getItem('user_uid');
    if (!uid) { setErrorMessage('User session not found. Please log in again.'); return; }
    if (!quizId) { setErrorMessage('This older quiz is missing its submission ID. Start a new quiz to receive a verified score and explanations.'); return; }
    if (!quizQuestions.length || quizQuestions.some((question, index) => !question.options.includes(selectedAnswers[index]))) {
      setErrorMessage('Answer every question before submitting.'); return;
    }
    setSubmitting(true);
    setErrorMessage('');
    try {
      const response = await fetch(API_BASE_URL + '/api/quiz/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(await authService.authorizationHeader(uid)) },
        body: JSON.stringify({uid, quiz_id: quizId, answers: Object.fromEntries(quizQuestions.map((question, index) => [question.id, selectedAnswers[index]]))}),
      });
      if (isMaintenanceStatus(response.status)) throw new Error(MAINTENANCE_MESSAGE);
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Could not submit your quiz. Your answers are kept; please retry.');
      if (data.status !== 'success' || !Array.isArray(data.questions) || data.questions.length !== quizQuestions.length ||
          !Number.isFinite(data.score) || data.score < 0 || data.score > 100 ||
          !Number.isInteger(data.correct) || data.correct < 0 || data.correct > quizQuestions.length) {
        throw new Error('The grading response is incomplete. Your answers are kept; please retry.');
      }
      const reviewed = quizQuestions.map(question => data.questions.find((item: QuestionItem) => item.id === question.id));
      if (reviewed.some((question: QuestionItem | undefined) => !question || !question.correct_answer ||
          !question.options?.includes(question.correct_answer) || !question.rationale?.trim())) {
        throw new Error('The answer key or explanations could not be loaded. Your answers are kept; please retry.');
      }
      setQuizQuestions(reviewed);
      setServerScore({correctCount:data.correct, percentage:data.score});
      setShowResults(true);
      invalidateProgressCache();
      window.dispatchEvent(new CustomEvent('refresh-progress', {detail:{uid}}));
      window.scrollTo(0, 0);
    } catch (error) {
      setErrorMessage(toFriendlyErrorMessage(error, 'Could not submit your quiz. Your answers are kept; please retry.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSession = () => {
    if (loading || submitting) return;

    setTopic('');
    setNumQuestions(5);
    setQuizQuestions([]);
    setSelectedAnswers({});
    setShowResults(false);
    setQuizId(null);
    setServerScore(null);
    setErrorMessage('');
    fetchCurrentUsage();
  };

  const getLimitDisplayMessage = () => {
    if (limitReached && resetAt) {
      return `Resets at ${resetAt}`;
    }
    return slotsRemaining === null ? 'Allowance unavailable' : `${slotsRemaining} / 5 left`;
  };

  return {
    topic,
    setTopic,
    numQuestions,
    setNumQuestions,
    loading,
    errorMessage: errorMessage || (legacyQuiz ? 'This older quiz is missing its submission ID. Its previous result could not be verified. Start a new quiz to receive a score and explanations.' : ''),
    legacyQuiz,
    quizQuestions,
    selectedAnswers,
    setSelectedAnswers,
    showResults,
    limitReached,
    handleGenerateQuiz,
    scoreInfo,
    submitting,
    handleShowResults,
    handleResetSession,
    getLimitDisplayMessage,
  };
};
