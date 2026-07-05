import React from 'react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import '../../Styles/PagesStyle/NurseonAIChat.css';
import { useNurseonAIChat } from '../../hooks/useNurseonAIChat';

const NurseonAI: React.FC = () => {
  const navigate = useNavigate();
  const uid = localStorage.getItem('user_uid') || "mock_user_id";

  const {
    messages, userInput, setUserInput, hasQueried, loading, errorMessage, setErrorMessage,
    askLimit, resetAt, currentSessionId, editingSessionId, editTitle, setEditTitle,
    showUndoToast, setShowUndoToast, chatBottomRef, limitReached, sortedSessions,
    handleNewChat, handleSelectSession, handleDeleteSession, handleUndoDelete,
    handleRenameSession, saveRenameSession, handleTogglePinSession, handleSearchSubmit,
    getLimitDisplayMessage
  } = useNurseonAIChat(uid);

  const handleSafeDashboardRedirect = () => {
    if (!localStorage.getItem('user_uid')) {
      setErrorMessage('User session not found. Please log in again.');
      return;
    }
    navigate('/dashboard');
  };

  return (
    <div className="nurseon-global-container">
      {showUndoToast && (
        <div className="undo-action-banner-toast">
          <span>Delete this chat? This action cannot be undone. Click 'x' to confirm.</span>
          <button className="undo-trigger-action" onClick={handleUndoDelete}>Undo Action</button>
          <button className="undo-close-toast" onClick={() => setShowUndoToast(false)}>✕</button>
        </div>
      )}

      <header className="nurseon-global-top-bar">
        <div className="top-bar-left">
          <button className="back-btn" onClick={handleSafeDashboardRedirect} disabled={loading}>
            &larr; Back to Dashboard
          </button>
          <div className="case-title-text-group">
            <h1 className="case-section-heading">Nurse Tutor</h1>
            <p className="case-section-subheading">Need clarifications or inquiry? Ask Nurse Tutor!</p>
          </div>
        </div>
        <div className="top-bar-right" style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button className="new-chat-action-btn" onClick={handleNewChat} disabled={loading}>
            + New Chat
          </button>
          <div className={`nurseon-ai-limit-pill ${limitReached ? 'limit-reached' : ''}`}>
            {askLimit !== null ? (
              `Ask Limits: ${getLimitDisplayMessage()}`
            ) : (
              <span className="limit-loading-skeleton">Updating limit...</span>
            )}
            {limitReached && <span className="limit-warning"> Limit Reached</span>}
          </div>
        </div>
      </header>

      <div className="nurseon-app-layout-standalone">
        {/* SIDE BAR HISTORICAL TIMELINE */}
        <div className="nurseon-history-text-column">
          <h3 className="history-text-title">Recents</h3>
          {sortedSessions.length === 0 ? (
            <p className="history-text-empty">No recent chats yet.</p>
          ) : (
            <div className="history-text-links-stack">
              {sortedSessions.map((session) => (
                <div
                  key={session.id}
                  onClick={() => handleSelectSession(session.id)}
                  className={`history-text-link-item ${currentSessionId === session.id ? 'active-link' : ''} ${loading ? 'disabled-item' : ''}`}
                >
                  {editingSessionId === session.id ? (
                    <form onSubmit={(e) => saveRenameSession(session.id, e)} className="rename-form-inline" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="rename-input-inline"
                        autoFocus
                        onBlur={(e) => saveRenameSession(session.id, e)}
                      />
                    </form>
                  ) : (
                    <div className="link-item-main-row">
                      <span className="link-item-title">
                        {session.pinned && <span className="pin-marker-indicator">📌 </span>}
                        {session.title}
                      </span>
                      <div className="history-action-trigger-buttons">
                        <button className="action-inline-btn" disabled={loading} onClick={(e) => handleTogglePinSession(session.id, session.pinned, e)}>
                          {session.pinned ? 'Unpin' : 'Pin'}
                        </button>
                        <button className="action-inline-btn" disabled={loading} onClick={(e) => handleRenameSession(session.id, e)}>
                          Rename
                        </button>
                        <button className="action-inline-btn delete-btn" disabled={loading} onClick={(e) => handleDeleteSession(session.id, e)}>
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                  <span className="link-item-date">{session.date}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* CORE CONVERSATION TERMINAL PLATFORM */}
        <div className="nurseon-ai-wrapper">
          <main className="nurseon-ai-content-core">
            {!hasQueried ? (
              <div className="nurseon-ai-hero-center">
                <h1 className="nurseon-ai-main-title">Hi, I'm your Nurseon AI. How can I help you today?</h1>
                <form onSubmit={handleSearchSubmit} className="nurseon-ai-chat-form">
                  <div className="nurseon-ai-input-wrapper">
                    <input
                      type="text"
                      placeholder={limitReached ? `Limit reached. Resets ${resetAt || 'later'}` : "Ask anything"}
                      value={userInput}
                      disabled={loading || limitReached}
                      onChange={(e) => setUserInput(e.target.value)}
                      className={`nurseon-ai-chat-input ${limitReached ? 'limit-reached-input' : ''}`}
                    />
                    <button type="submit" disabled={!userInput.trim() || loading || limitReached} className="nurseon-ai-send-btn">
                      &rarr;
                    </button>
                  </div>
                </form>
                {errorMessage && <div className="nurseon-ai-error-block">{errorMessage}</div>}
              </div>
            ) : (
              <div className="nurseon-ai-document-view">
                <div className="nurseon-ai-markdown-paper">
                  {messages.map((msg, index) => (
                    <div key={index} className={msg.role === 'user' ? 'nurseon-ai-question' : 'nurseon-ai-answer'}>
                      {msg.role === 'user' ? (
                        <><strong>You:</strong> {msg.parts}</>
                      ) : (
                        <div className="nurseon-ai-markdown-render">
                          <ReactMarkdown>{msg.parts}</ReactMarkdown>
                        </div>
                      )}
                    </div>
                  ))}

                  {loading && (
                    <div className="nurseon-ai-answer" style={{ opacity: 0.7 }}>
                      <p className="nurseon-ai-text-para"><i>Thinking...</i></p>
                    </div>
                  )}
                  <div ref={chatBottomRef} />
                </div>

                <div className="nurseon-ai-active-footer-form">
                  <form onSubmit={handleSearchSubmit} className="nurseon-ai-chat-form">
                    <div className="nurseon-ai-input-wrapper">
                      <input
                        type="text"
                        placeholder={loading ? "Nurseon AI is processing..." : limitReached ? `Limit reached. Resets ${resetAt || 'later'}` : "Ask a follow-up question..."}
                        value={userInput}
                        disabled={loading || limitReached}
                        onChange={(e) => setUserInput(e.target.value)}
                        className={`nurseon-ai-chat-input ${limitReached ? 'limit-reached-input' : ''}`}
                      />
                      <button type="submit" disabled={!userInput.trim() || loading || limitReached} className="nurseon-ai-send-btn">
                        {loading ? '...' : '→'}
                      </button>
                    </div>
                  </form>
                  {errorMessage && <div className="nurseon-ai-error-block">{errorMessage}</div>}
                </div>
              </div>
            )}
          </main>

          <div className="case-disclaimer-banner">
            <div className="case-disclaimer-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
            </div>
            <p className="case-disclaimer-text">
              <strong className="disclaimer-highlight">Educational Purposes Only:</strong> This simulation is built to enhance knowledge and boost critical thinking in clinical field and it may carry inappropriate information. For absolute professional practice, please also include and verify with real-world professional nursing guidelines and data-driven textbook knowledge.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NurseonAI;