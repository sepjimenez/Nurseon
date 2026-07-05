import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import '../../Styles/PagesStyle/MockBoardExam.css';
import { loadPersistedState, savePersistedState } from '../../utils/persistence';
import { API_BASE_URL } from '../../config/api.config';
import { MockBoardExamResultsPopup } from '../MockBoardExamResultsPopup';

interface OptionMap {
  A: string;
  B: string;
  C: string;
  D: string;
  [key: string]: string;
}

interface QuestionItem {
  id: string;
  question: string;
  options: OptionMap;
}

interface ExamSession {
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
  score: {
    correct: number;
    total: number;
    percentage: number;
  };
  weak_areas: Array<{
    subject: string;
    percent: number;
    priority: 'critical' | 'medium' | 'low';
  }>;
  recommendation: string;
  slots_remaining?: number;
  reset_at?: string | null;
}

const PHASE_CONFIG = {
  1: { name: 'easy', label: 'Easy (NP I & II)', start: 0, end: 30 },
  2: { name: 'medium', label: 'Medium (NP III)', start: 30, end: 60 },
  3: { name: 'hard', label: 'Hard (NP IV & V)', start: 60, end: 100 }
};

const BREAK_DURATIONS = {
  1: 600,   // 10 minutes
  2: 1200,  // 20 minutes
  3: 0
};

const MockBoardExam: React.FC = () => {
  const navigate = useNavigate();
  const uid = localStorage.getItem('user_uid') || 'mock_user_id';

  // State from backend session
  const [examSession, setExamSession] = useState<ExamSession | null>(null);
  const [allQuestions, setAllQuestions] = useState<QuestionItem[]>([]);
  const [examId, setExamId] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [showResultsPopup, setShowResultsPopup] = useState<boolean>(false);
  const [examResult, setExamResult] = useState<{ score: number; passed: boolean } | null>(null);

  // UI State
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [flaggedItems, setFlaggedItems] = useState<Record<string, boolean>>({});
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [activeTier, setActiveTier] = useState<'easy' | 'medium' | 'hard'>('easy');

  // Timer state (display only - backend is source of truth)
  const [secondsRemaining, setSecondsRemaining] = useState<number>(5400);
  const [breakSecondsRemaining, setBreakSecondsRemaining] = useState<number>(0);

  const pollIntervalRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const breakIntervalRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ==========================================
  // POLLING SYSTEM - Backend is source of truth
  // ==========================================

  const fetchExamStatus = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/mock-board-exam/status/${uid}`);
      if (!response.ok) {
        throw new Error('Failed to fetch exam status');
      }
      const data = await response.json();
      
      if (data.status === 'success') {
        // Check if we're transitioning from break to in_progress
        const wasBreak = examSession?.exam_status === 'break';
        const isNowInProgress = data.exam_status === 'in_progress';
        
        // If we were on break and now in progress, this means the break ended
        // and a new phase started - reset the timer
        if (wasBreak && isNowInProgress) {
          const phaseStartTime = data.phase_start_time || new Date().toISOString();
          // Update exam session with new phase data
          setExamSession({
            exam_id: data.exam_id || '',
            exam_status: data.exam_status,
            current_phase: data.current_phase || 1,
            current_question_index: data.current_question_index || 0,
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
          setSecondsRemaining(5400); // Reset to 90 minutes for new phase
          // Load questions for the new phase
          if (data.exam_id) {
            await loadExamQuestions(data.exam_id);
          }
          return;
        }

        // Regular update - preserve existing phase_start_time if not provided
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

        // Update UI state based on backend
        if (data.exam_id && data.exam_id !== examId) {
          setExamId(data.exam_id);
          if (data.exam_status === 'started' || data.exam_status === 'in_progress' || data.exam_status === 'break') {
            await loadExamQuestions(data.exam_id);
          }
        }

        // Handle status-specific logic
        if (data.exam_status === 'break' && data.break_end_time) {
          const breakEnd = new Date(data.break_end_time).getTime();
          const now = Date.now();
          const remaining = Math.max(0, Math.floor((breakEnd - now) / 1000));
          setBreakSecondsRemaining(remaining);
        }

        // If exam is completed, show results
        if (data.exam_status === 'completed') {
          await fetchExamResults(data.exam_id);
        }
      }
    } catch (error) {
      console.error('Failed to fetch exam status:', error);
    }
  };

  const loadExamQuestions = async (examId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/mock-board-exam/questions/${examId}`);
      if (!response.ok) {
        throw new Error('Failed to load exam questions');
      }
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

  const fetchExamResults = async (examId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/mock-board-exam/results/${uid}/${examId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch exam results');
      }
      const data = await response.json();
      if (data.status === 'success') {
        const percentage = data.score?.percentage || 0;
        const passed = percentage >= 75;
        setExamResult({ score: percentage, passed });
        setShowResultsPopup(true);
      }
    } catch (error) {
      console.error('Failed to fetch exam results:', error);
    }
  };

  // ==========================================
  // POLLING SETUP
  // ==========================================

  useEffect(() => {
    fetchExamStatus();
    pollIntervalRef.current = setInterval(fetchExamStatus, 5000);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      if (breakIntervalRef.current) clearInterval(breakIntervalRef.current);
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [uid]);

  // ==========================================
  // TIMER UPDATES
  // ==========================================

  // Phase countdown timer
  useEffect(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    if (examSession?.exam_status === 'in_progress' || examSession?.exam_status === 'started') {
      const phaseStartTime = examSession.phase_start_time;
      if (phaseStartTime) {
        const startTime = new Date(phaseStartTime).getTime();
        const now = Date.now();
        const elapsed = Math.floor((now - startTime) / 1000);
        const remaining = Math.max(0, 5400 - elapsed);
        setSecondsRemaining(remaining);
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
        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current);
          timerIntervalRef.current = null;
        }
      };
    }
  }, [examSession?.exam_status, examSession?.current_phase, examSession?.phase_start_time]);

  // Break countdown timer
  useEffect(() => {
    if (examSession?.exam_status === 'break' && examSession.break_end_time) {
      if (breakIntervalRef.current) clearInterval(breakIntervalRef.current);
      
      breakIntervalRef.current = setInterval(() => {
        const breakEnd = new Date(examSession.break_end_time!).getTime();
        const now = Date.now();
        const remaining = Math.max(0, Math.floor((breakEnd - now) / 1000));
        setBreakSecondsRemaining(remaining);
        if (remaining <= 0) {
          if (breakIntervalRef.current) {
            clearInterval(breakIntervalRef.current);
          }
          fetchExamStatus();
        }
      }, 1000);
      
      return () => {
        if (breakIntervalRef.current) clearInterval(breakIntervalRef.current);
      };
    }
  }, [examSession?.break_end_time, examSession?.exam_status]);

  // ==========================================
  // HELPERS
  // ==========================================

  const updateActiveTier = (index: number) => {
    if (index < 30) setActiveTier('easy');
    else if (index < 60) setActiveTier('medium');
    else setActiveTier('hard');
  };

  const getPhaseConfig = () => {
    if (!examSession) return null;
    return PHASE_CONFIG[examSession.current_phase as keyof typeof PHASE_CONFIG];
  };

  const getTierHeaderMeta = () => {
    switch (activeTier) {
      case 'easy': return { label: 'EASY TIERS (NP I & II)', range: 'Questions 1 - 30' };
      case 'medium': return { label: 'MEDIUM TIERS (NP III)', range: 'Questions 31 - 60' };
      case 'hard': return { label: 'HARD TIERS (NP IV & V)', range: 'Questions 61 - 100' };
    }
  };

  const isPreviousDisabled = () => {
    if (currentIndex === 0) return true;
    if (activeTier === 'medium' && currentIndex === 30) return true;
    if (activeTier === 'hard' && currentIndex === 60) return true;
    return false;
  };

  const formatTimer = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // ==========================================
  // EXAM ACTIONS
  // ==========================================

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
        if (response.status === 429) {
          setErrorMessage(data.detail || 'Exam limit reached. Please try again later.');
        } else {
          setErrorMessage(data.detail || 'Failed to start exam.');
        }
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

    if (targetQNum < phaseConfig.start + 1 && index < 0) {
      return;
    }

    setCurrentIndex(index);
    updateActiveTier(index);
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

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to advance phase');
      }

      if (data.exam_status === 'completed') {
        await fetchExamResults(examId);
      } else if (data.exam_status === 'break') {
        setExamSession({
          ...examSession!,
          exam_status: 'break',
          break_active: true,
          break_end_time: data.break_end_time,
          phase_start_time: null
        });
        setBreakSecondsRemaining(data.break_duration_seconds || 600);
        setTimeout(() => fetchExamStatus(), 1000);
      }
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to advance phase');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAnswer = async (questionId: string, answer: string) => {
    if (!examId) return;

    setSelectedAnswers(prev => ({ ...prev, [questionId]: answer }));

    try {
      await fetch(`${API_BASE_URL}/api/mock-board-exam/submit-answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid,
          exam_id: examId,
          question_index: currentIndex,
          answer
        })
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
        body: JSON.stringify({
          uid,
          exam_id: examId,
          answers: selectedAnswers
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Submission failed.');
      }

      setExamResult({
        score: data.percentage || 0,
        passed: data.passed || false
      });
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

  const handleResultsPopupContinue = () => {
    setShowResultsPopup(false);
    navigate('/dashboard');
  };

  // ==========================================
  // RENDER HELPERS
  // ==========================================

  const getLimitDisplayMessage = () => {
    if (!examSession) return '1 / 1';
    if (examSession.exam_status === 'locked' && examSession.reset_at) {
      return `Resets at ${examSession.reset_at}`;
    }
    const remaining = examSession.slots_remaining !== undefined ? examSession.slots_remaining : 1;
    return `${remaining} / 1`;
  };

  const isLimitReached = examSession?.exam_status === 'locked' || 
    (examSession?.slots_remaining !== undefined && examSession.slots_remaining <= 0);

  // ==========================================
  // RENDER
  // ==========================================

  if (!examSession || examSession.exam_status === 'available' || examSession.exam_status === 'locked') {
    return (
      <div className="exam-selection-viewport">
        <header className="quiz-action-header">
          <button className="back-btn" onClick={() => navigate('/dashboard')}>
            &larr; Back to Dashboard
          </button>
        </header>
        <h2>Comprehensive Mock Board Exam</h2>
        <p className="subtitle">100 items unified questions across three difficulty levels.</p>

        {errorMessage && (
          <div className="exam-terminal-alert error">
            {errorMessage}
          </div>
        )}

        <div className="session-cards-wrapper">
          <div className="session-card">
            <h3>Coverage of the Exam</h3>
            <span className="exam-coverage-text">
              • <b>1 - 30 | Easy:</b> (NP I & II) - Community Health Nursing, and Maternal and Child Nursing<br/>
              • <b>31 - 60 | Medium:</b> (NP III) - Medical-Surgical Nursing <i>(after 10 minutes break)</i><br/>
              • <b>61 - 100 | Hard:</b> (NP IV & V) - Medical-Surgical Nursing with Psychiatric Nursing Concepts <i>(after 20 minutes break)</i>
            </span>

            <p className="exam-slots-count-meta" style={{ marginTop: '15px', color: '#94a3b8' }}>
              Attempts Remaining: <strong>{getLimitDisplayMessage()}</strong>
              {isLimitReached && <span style={{ color: '#ef4444', marginLeft: '8px' }}> Limit Reached</span>}
            </p>

            <p className="exam-simple-notice">
              <strong>Notice:</strong> Once you skip a section, you cannot return to it. Take a deep breath and focus before beginning.
            </p>

            <button
              className={`start-exam-action-btn ${isLimitReached ? 'disabled-state' : ''}`}
              onClick={startUnifiedExam}
              disabled={loading || isLimitReached}
            >
              {loading ? 'Launching...' : isLimitReached ? 'Limit Reached' : 'Launch Comprehensive Board'}
            </button>
          </div>
        </div>

        <div className="exam-external-notice">
          <div className="exam-external-notice-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <p className="exam-external-notice-text">
            <strong className="external-notice-highlight">Knowledge Assessment Only:</strong> This simulation is built to assess your knowledge only. It does not replace your dynamic clinical decision-making or judgment. For absolute professional practice, please verify choices with real-world professional nursing guidelines and textbook clinical knowledge.
          </p>
        </div>
      </div>
    );
  }

  if (examSession.exam_status === 'break') {
    return (
      <div className="exam-status-lockout-center">
        <div className="lockout-card">
          <h2>Mandatory Rest Interval Period</h2>
          <p>Segment completed successfully. Relax your focus before loading the next tier setup.</p>
          <div className="break-timer-digits">{formatTimer(breakSecondsRemaining)}</div>
          <p className="disclaimer-note">The next challenge block automatically unlocks when the countdown ends.</p>
          <button
            className="start-exam-action-btn"
            onClick={() => fetchExamStatus()}
            disabled={breakSecondsRemaining > 0}
          >
            {breakSecondsRemaining > 0 ? 'Waiting...' : 'Continue to Next Phase'}
          </button>
        </div>
      </div>
    );
  }

  if (examSession.exam_status === 'completed') {
    return (
      <div className="exam-status-lockout-center">
        <div className="lockout-card secure-lock">
          <div className="icon-clock">📊</div>
          <h2>Exam Completed</h2>
          <p>Your results are ready.</p>
          <div className="score-reveal-pill">
            Score: {examSession.score?.percentage || 0}%
          </div>
          {examSession.weak_areas && examSession.weak_areas.length > 0 && (
            <div className="weak-areas-summary">
              <h4>Areas to Improve</h4>
              <ul>
                {examSession.weak_areas.map((area, i) => (
                  <li key={i}>
                    <strong>{area.subject}</strong> - {area.percent}% of mistakes
                  </li>
                ))}
              </ul>
              <p className="recommendation-text">{examSession.recommendation}</p>
            </div>
          )}
          <div className="exam-button-group">
            <button
              className="return-dashboard-btn exam-btn-back"
              onClick={() => navigate('/dashboard')}
            >
              Back to Dashboard
            </button>
          </div>
        </div>

        {showResultsPopup && examResult && (
          <MockBoardExamResultsPopup
            score={examResult.score}
            passed={examResult.passed}
            onContinue={handleResultsPopupContinue}
            weakAreas={examSession.weak_areas}
            recommendation={examSession.recommendation}
          />
        )}
      </div>
    );
  }

  // In Progress State
  const currentQuestion = allQuestions[currentIndex];
  const isFlagged = flaggedItems[currentQuestion?.id];
  const tierMeta = getTierHeaderMeta();
  const phaseConfig = getPhaseConfig();
  const isLastQuestion = phaseConfig && currentIndex >= phaseConfig.end - 1;

  return (
    <div className="board-exam-workspace-container">
      <header className="quiz-action-header">
        <button className="back-btn" onClick={() => navigate('/dashboard')}>
          &larr; Back to Dashboard
        </button>
      </header>

      {isLimitReached && (
        <div className="limit-info-banner limit-reached-banner">
           Limit reached. {examSession.reset_at ? `Resets at ${examSession.reset_at}` : 'Please try again later.'}
        </div>
      )}

      <header className="board-exam-meta-header">
        <div className="meta-left">
          <span className="exam-pill-badge">{tierMeta.label}</span>
          <span className="progress-text-track">{tierMeta.range} — Current: Item #{currentIndex + 1}</span>
        </div>
        <div className="meta-right">
          <div className="countdown-timer-box">
            <span className="timer-label">TIME REMAINING</span>
            <span className="timer-countdown">{formatTimer(secondsRemaining)}</span>
          </div>
        </div>
      </header>

      <div className="board-exam-workspace-split">
        <div className="board-question-main-frame">
          <div className="question-content-header-row">
            <button
              className={`flag-toggle-action ${isFlagged ? 'active-flagged' : ''}`}
              onClick={() => setFlaggedItems(prev => ({ ...prev, [currentQuestion?.id]: !prev[currentQuestion?.id] }))}
            >
              🚩 {isFlagged ? 'Flagged' : 'Flag Question'}
            </button>
          </div>

          <div className="question-text-block">
            <p className="clinical-case-scenario">{currentQuestion?.question}</p>
          </div>

          <div className="board-options-shading-matrix">
            {currentQuestion && currentQuestion.options ? (
              Object.entries(currentQuestion.options).map(([key, val]) => {
                const isSelected = selectedAnswers[currentQuestion.id] === key;
                return (
                  <div
                    key={key}
                    className={`shading-option-row ${isSelected ? 'shaded-selected' : ''}`}
                    onClick={() => handleSelectAnswer(currentQuestion.id, key)}
                  >
                    <div className="bullet-circle-indicator"><div className="inner-filled-dot"></div></div>
                    <span className="option-letter">{key}.</span>
                    <span className="option-body-text">{val}</span>
                  </div>
                );
              })
            ) : (
              <p className="exam-formatting-text">Formatting clinical choices block...</p>
            )}
          </div>

          <footer className="workspace-pagination-footer">
            <button
              className="footer-nav-btn"
              onClick={() => navigateToQuestion(currentIndex - 1)}
              disabled={isPreviousDisabled()}
            >
              &larr; Prev
            </button>

            {isLastQuestion ? (
              <button
                className="footer-submit-action-btn"
                onClick={submitEntireExamForm}
                disabled={loading}
              >
                {loading ? 'Submitting...' : 'Complete & Submit Form'}
              </button>
            ) : (
              <button
                className="footer-nav-btn next-action-btn"
                onClick={() => navigateToQuestion(currentIndex + 1)}
              >
                Next / Skip &rarr;
              </button>
            )}
          </footer>
        </div>

        <aside className="board-bullets-navigator-aside">
          <h4 className="navigator-title-custom">
            {activeTier === 'easy' && 'NP I & II Matrix (1 - 30)'}
            {activeTier === 'medium' && 'NP III Matrix (31 - 60)'}
            {activeTier === 'hard' && 'NP IV & V Matrix (61 - 100)'}
          </h4>

          <div className="bullets-grid-container">
            {allQuestions
              .map((q, idx) => ({ q, originalIndex: idx }))
              .filter(({ originalIndex }) => {
                const qNum = originalIndex + 1;
                if (activeTier === 'easy') return qNum <= 30;
                if (activeTier === 'medium') return qNum >= 31 && qNum <= 60;
                if (activeTier === 'hard') return qNum >= 61 && qNum <= 100;
                return false;
              })
              .map(({ q, originalIndex }) => {
                const hasAnswer = !!selectedAnswers[q.id];
                const isItemFlagged = !!flaggedItems[q.id];
                const isCurrent = originalIndex === currentIndex;

                let cellClass = '';
                if (isCurrent) cellClass = 'cell-current';
                else if (isItemFlagged) cellClass = 'cell-flagged';
                else if (hasAnswer) cellClass = 'cell-shaded';

                return (
                  <button
                    key={q.id}
                    className={`matrix-bullet-cell ${cellClass}`}
                    onClick={() => navigateToQuestion(originalIndex)}
                  >
                    <span className="cell-num">{originalIndex + 1}</span>
                    {hasAnswer && <span className="shading-letter-sub">{selectedAnswers[q.id]}</span>}
                  </button>
                );
              })}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default MockBoardExam;