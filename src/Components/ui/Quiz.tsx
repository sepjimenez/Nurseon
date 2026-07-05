// components/Quiz.tsx
import React from 'react';
import { useQuiz } from '../../hooks/useQuiz';
import '../../Styles/PagesStyle/Quiz.css';

const Quiz: React.FC = () => {
  const {
    topic,
    setTopic,
    numQuestions,
    setNumQuestions,
    loading,
    errorMessage,
    setErrorMessage,
    slotsRemaining,
    resetAt,
    quizQuestions,
    setQuizQuestions,
    selectedAnswers,
    setSelectedAnswers,
    showResults,
    setShowResults,
    isLimitReached,
    limitReached,
    navigate,
    handleGenerateQuiz,
    scoreInfo,
    handleShowResults,
    handleResetSession,
    isGenerateDisabled,
    getLimitDisplayMessage
  } = useQuiz();

  return (
    <div className="quiz-wrapper">
      <header className="quiz-action-header">
        <button className="back-btn" onClick={() => navigate('/dashboard')}>
          &larr; Back to Dashboard
        </button>
      </header>

      <div className="quiz-header-meta">
        <div>
          <h1 className="quiz-section-heading">Quiz</h1>
          <p className="quiz-section-subheading">Generate your quiz instantly.</p>
        </div>
        <div className="quiz-header-actions">
          <div className={`quiz-slots-info ${limitReached ? 'limit-reached' : ''}`}>
            Daily Limits: <strong>{getLimitDisplayMessage()}</strong>
            {limitReached && <span className="limit-warning"> Limit Reached</span>}
          </div>
          <button 
            type="button" 
            className="case-reset-btn" 
            onClick={handleResetSession}
            disabled={loading}
            title={loading ? 'Please wait...' : 'Reset quiz'}
          >
            {loading ? 'Please wait...' : 'Reset'}
          </button>
        </div>
      </div>

      <div className="quiz-terminal-container">
        <div className="quiz-terminal-body">
          {errorMessage && (
            <div className="quiz-terminal-alert error" style={{ whiteSpace: 'pre-line' }}>
              {errorMessage}
            </div>
          )}

          {loading && (
            <div className="smart-notes-loading">
              <div className="smart-notes-loading-spinner"></div>
              <span className="smart-notes-loading-text">Generating your quiz...</span>
            </div>
          )}

          {quizQuestions.length === 0 && !loading && !errorMessage && (
            <div className="quiz-terminal-placeholder">
              Take a deep breath before answering the quiz.
            </div>
          )}

          {quizQuestions.length === 0 && !loading && errorMessage && !isLimitReached && (
            <div className="quiz-terminal-placeholder">
              Something went wrong. Please try again.
            </div>
          )}

          {quizQuestions.length > 0 && !loading && (
            <div className="quiz-container-block">
              {quizQuestions.map((item, qIndex) => (
                <div key={qIndex} className="quiz-item-block" style={{ marginBottom: '32px' }}>
                  <p className="quiz-question-text">
                    {qIndex + 1}. {item.question}
                  </p>

                  <div className="quiz-options-container">
                    {item.options.map((option, oIndex) => {
                      const isSelected = selectedAnswers[qIndex] === option;
                      const isCorrect = option === item.correct_answer;

                      let targetClass = "quiz-option-item";
                      if (isSelected) targetClass += " selected";
                      if (showResults) {
                        targetClass += " graded";
                        if (isCorrect) targetClass += " correct";
                        else if (isSelected && !isCorrect) targetClass += " incorrect";
                      }

                      return (
                        <button 
                          key={oIndex}
                          disabled={showResults}
                          onClick={() => setSelectedAnswers(prev => ({ ...prev, [qIndex]: option }))}
                          className={targetClass}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>

                  {showResults && (
                    <div className="quiz-rationale-box">
                      <strong>Clinical Rationale:</strong> {item.rationale}
                    </div>
                  )}
                </div>
              ))}

              {showResults && scoreInfo && (
                <div className="quiz-score-summary-panel">
                  <div className="quiz-score-heading">Quiz Results</div>
                  <div className="quiz-score-row">
                    <div className="quiz-score-stat">
                      <span className="quiz-stat-label">Your score</span>
                      <span className="quiz-stat-value text-teal">{scoreInfo.correctCount} / {quizQuestions.length}</span>
                    </div>
                    <div className="quiz-score-stat">
                      <span className="quiz-stat-label">Your Performance</span>
                      <span className={`quiz-stat-value ${scoreInfo.percentage >= 75 ? 'text-teal' : 'text-red'}`}>
                        {scoreInfo.percentage}%
                      </span>
                    </div>
                  </div>
                  <div className="quiz-score-footer-note">
                    {scoreInfo.percentage >= 75 
                      ? " * Excellent. You've Passed!" 
                      : " * Retake recommended. Focus on clinical rationales."}
                  </div>
                </div>
              )}

              {!showResults && (
                <button 
                  onClick={handleShowResults}
                  disabled={Object.keys(selectedAnswers).length < quizQuestions.length}
                  className="quiz-terminal-send-btn"
                  style={{ width: '100%', marginTop: '12px' }}
                >
                  Submit
                </button>
              )}
            </div>
          )}
        </div>

        <div className="quiz-terminal-footer">
          <form onSubmit={handleGenerateQuiz} className="quiz-input-form-row">
            <select
              value={numQuestions}
              onChange={(e) => setNumQuestions(Number(e.target.value))}
              disabled={loading || limitReached}
              className="quiz-terminal-select"
              title={limitReached ? `Limit reached. Resets ${resetAt || 'later'}` : "Select number of questions"}
            >
              <option value={3}>3 Items (min)</option>
              <option value={5}>5 Items</option>
              <option value={10}>10 Items</option>
              <option value={15}>15 Items</option>
              <option value={20}>20 Items (max)</option>
            </select>

            <input 
              type="text" 
              placeholder={limitReached ? `Limit reached. Resets ${resetAt || 'later'}` : "i.e., Focus on pharmacological interventions for Type 2 Diabetes..."}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              disabled={loading || limitReached}
              className={`quiz-terminal-input ${limitReached ? 'limit-reached-input' : ''}`}
            />
            <button 
              type="submit"
              disabled={isGenerateDisabled}
              className={`quiz-terminal-send-btn ${isGenerateDisabled ? 'disabled-state' : ''}`}
              title={limitReached ? 'Daily limit reached' : (loading ? 'Generating...' : 'Generate quiz')}
            >
              {loading ? 'Making...' : limitReached ? 'Limit Reached' : 'Make'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Quiz;