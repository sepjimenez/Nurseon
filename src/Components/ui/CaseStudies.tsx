import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useCaseStudies } from '../../hooks/useCaseStudies'; // Adjust this import path as needed
import '../../Styles/PagesStyle/CaseStudies.css';

const CaseStudies: React.FC = () => {
  const navigate = useNavigate();

  const {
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
  } = useCaseStudies();

  return (
    <div className="case-wrapper">
      <header className="case-action-header">
        <button className="back-btn" onClick={() => navigate('/dashboard')}>
          &larr; Back to Dashboard
        </button>
      </header>

      <div className="case-header-meta">
        <div>
          <h1 className="case-section-heading">Case Study</h1>
          <p className="case-section-subheading">Make a case and share your interventions.</p>
        </div>
        <div className="case-header-actions">
          <div className={`case-slots-info ${limitReached ? 'limit-reached' : ''}`}>
            Daily Limit: <strong>{getLimitDisplayMessage()}</strong>
            {limitReached && <span className="limit-warning"> Limit Reached</span>}
          </div>
          <button type="button" className="case-reset-btn" onClick={handleResetSimulator}>
            Reset
          </button>
        </div>
      </div>

      <div className="case-terminal-container">
        <div className="case-terminal-body">
          {errorMessage && (
            <div className="case-terminal-alert error">
              {errorMessage}
            </div>
          )}

          {loading && (
            <div className="smart-notes-loading">
              <div className="smart-notes-loading-spinner"></div>
              <span className="smart-notes-loading-text">Admitting patient and preparing medical records...</span>
            </div>
          )}

          {!activeCase && !loading && !errorMessage && (
            <div className="case-terminal-placeholder">
              Put yourself in a real scenario where a patient needs your care and support.
            </div>
          )}

          {activeCase && (
            <div className="case-transcript-timeline">
              <div className="case-scene-banner">
                <h3>📌 {activeCase.title || 'Acute Ward Scenario'}</h3>
                <p><strong>Patient Clinical History:</strong> {activeCase.context}</p>
              </div>

              <div className="dialogue-bubble patient">
                <span className="speaker-label">{activeCase.patient_name || 'Patient'}:</span>
                <p className="dialogue-text">"{activeCase.patient_complaint}"</p>
              </div>

              {evaluationResult && (
                <div className="dialogue-bubble student"> 
                  <span className="speaker-label">Your Intervention Response:</span>
                  <p className="dialogue-text">"{studentReply}"</p>
                </div>
              )}

              {evaluating && (
                <div className="smart-notes-loading mini">
                  <div className="smart-notes-loading-spinner"></div>
                  <span>Please wait while validating your intervention...</span>
                </div>
              )}

              {evaluationResult && !evaluating && (
                <div className="ai-feedback-workspace">
                  <div className="feedback-score-badge">
                    <span>Clinical Safety Score</span>
                    <strong style={{ color: evaluationResult.score_percentage >= 75 ? '#2dd4bf' : '#f87171' }}>
                      {evaluationResult.score_percentage}%
                    </strong>
                  </div>

                  <div className="feedback-item">
                    <h4>Clinical Competency Rating</h4>
                    <p className={`rating-tag ${evaluationResult.score_percentage >= 75 ? 'passed' : 'failed'}`}>
                      {evaluationResult.clinical_rating}
                    </p>
                  </div>

                  <div className="feedback-item">
                    <h4>Clinical Critique Insights</h4>
                    <p>{evaluationResult.professional_critique}</p>
                  </div>

                  <div className="feedback-item">
                    <h4>Recommended Professional Response Protocol</h4>
                    <blockquote className="professional-recommendation">
                      {evaluationResult.recommended_response}
                    </blockquote>
                  </div>

                  <div className="feedback-item references">
                    <h4>Academic Textbook References</h4>
                    <p>{evaluationResult.medical_references}</p>
                  </div>

                  <button onClick={handleResetSimulator} className="case-terminal-reset-btn">
                    Dismiss Patient
                  </button>
                </div>
              )}

              <div ref={terminalEndRef} />
            </div>
          )}
        </div>

        <div className="case-terminal-footer">
          {!activeCase ? (
            <form onSubmit={handleGenerateCase} className="case-input-form-row">
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                disabled={loading || limitReached}
                className="case-terminal-select"
                title={limitReached ? `Limit reached. Resets ${resetAt || 'later'}` : "Select difficulty"}
              >
                <option value="Easy">Easy</option>
                <option value="Standard">Standard</option>
                <option value="Hard">Hard</option>
              </select>
          
              <input
                type="text"
                placeholder={limitReached ? `Limit reached. Resets ${resetAt || 'later'}` : "Enter a typical disease (e.g., Cataract, Sepsis, Asthma)..."}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                disabled={loading || limitReached}
                className="case-terminal-input"
              />
              
              <button
                type="submit"
                disabled={loading || !topic.trim() || limitReached}
                className={`case-terminal-send-btn ${(loading || !topic.trim() || limitReached) ? 'disabled-state' : ''}`}
              >
                {loading ? 'Finding Patient...' : limitReached ? 'Limit Reached' : 'Find'}
              </button>
            </form>
          ) : (
            !evaluationResult && (
              <form onSubmit={handleSendResponse} className="case-input-form-row">
                <input
                  type="text"
                  placeholder="What to do?... You can ask Nurse Tutor..."
                  value={studentReply}
                  onChange={(e) => setStudentReply(e.target.value)}
                  disabled={evaluating}
                  className="case-terminal-input"
                />
                
                <button
                  type="submit"
                  disabled={!studentReply.trim() || evaluating}
                  className="case-terminal-send-btn execution"
                >
                  {evaluating ? 'Evaluating...' : 'Assess'}
                </button>
              </form>
            )
          )}
        </div>
      </div>

      <div className="case-disclaimer-banner">
        <div className="case-disclaimer-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
        </div>
        <p className="case-disclaimer-text">
          <strong className="disclaimer-highlight">Knowledge Assessment Only:</strong> This simulation is built to assess your knowledge only. It does not replace your dynamic clinical decision-making or judgment. For absolute professional practice, please also include and verify with real-world professional nursing guidelines and textbook clinical knowledge.
        </p>
      </div>
    </div>
  );
};

export default CaseStudies;