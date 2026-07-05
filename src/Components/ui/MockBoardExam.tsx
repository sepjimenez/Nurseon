import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../../Styles/PagesStyle/MockBoardExam.css';
import { MockBoardExamResultsPopup } from '../MockBoardExamResultsPopup';
import { useMockBoardExam } from '../../hooks/useMockBoardExam';

const MockBoardExam: React.FC = () => {
  const navigate = useNavigate();
  const uid = localStorage.getItem('user_uid') || 'mock_user_id';

  const {
    examSession, allQuestions, loading, errorMessage, showResultsPopup, setShowResultsPopup,
    examResult, selectedAnswers, flaggedItems, setFlaggedItems, currentIndex, activeTier,
    secondsRemaining, breakSecondsRemaining, startUnifiedExam, navigateToQuestion,
    handleSelectAnswer, submitEntireExamForm, fetchExamStatus, getPhaseConfig
  } = useMockBoardExam(uid);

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

  const handleResultsPopupContinue = () => {
    setShowResultsPopup(false);
    navigate('/dashboard');
  };

  const getLimitDisplayMessage = () => {
    if (!examSession) return '1 / 1';
    if (examSession.exam_status === 'locked' && examSession.reset_at) {
      return `Resets at ${examSession.reset_at}`;
    }
    return `${examSession.slots_remaining !== undefined ? examSession.slots_remaining : 1} / 1`;
  };

  const isLimitReached = examSession?.exam_status === 'locked' || 
    (examSession?.slots_remaining !== undefined && examSession.slots_remaining <= 0);

  // VIEW 1: PRE-EXAM LOADING LANDING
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

        {errorMessage && <div className="exam-terminal-alert error">{errorMessage}</div>}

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
      </div>
    );
  }

  // VIEW 2: REST BREAK ELEMENT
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

  // VIEW 3: COMPLETED SCORECARD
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
            <button className="return-dashboard-btn exam-btn-back" onClick={() => navigate('/dashboard')}>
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

  // CORE WORKSPACE PARAMETERS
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

      <header className="board-exam-meta-header">
        <div className="meta-left">
          <span className="exam-pill-badge">{tierMeta?.label}</span>
          <span className="progress-text-track">{tierMeta?.range} — Current: Item #{currentIndex + 1}</span>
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
            {currentQuestion?.options ? (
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
              <p className="exam-formatting-text">Formatting choices...</p>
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
              <button className="footer-submit-action-btn" onClick={submitEntireExamForm} disabled={loading}>
                {loading ? 'Submitting...' : 'Complete & Submit Form'}
              </button>
            ) : (
              <button className="footer-nav-btn next-action-btn" onClick={() => navigateToQuestion(currentIndex + 1)}>
                Next / Skip &rarr;
              </button>
            )}
          </footer>
        </div>

        {/* SIDE BAR SECTIONS */}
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