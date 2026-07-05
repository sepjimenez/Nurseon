// components/SmartNotes.tsx
import React from 'react';
import ReactMarkdown from 'react-markdown';
import { useSmartNotes } from '../../hooks/useSmartNotes';
import '../../Styles/PagesStyle/SmartNotes.css';

const SmartNotes: React.FC = () => {
  const {
    file,
    setFile,
    instruction,
    setInstruction,
    notes,
    loading,
    errorMessage,
    setErrorMessage,
    resetAt,
    isCachedNote,
    isLimitReached,
    navigate,
    handleFileChange,
    handleResetSession,
    generateNotes,
    isUploadDisabled,
    getLimitDisplayMessage
  } = useSmartNotes();

  return (
    <div className="smart-notes-wrapper">
      <header className="smart-notes-action-header">
        <button className="back-btn" onClick={() => navigate('/dashboard')}>
          &larr; Back to Dashboard
        </button>
      </header>

      <div className="smart-notes-header-meta">
        <div>
          <h1 className="smart-notes-section-heading">Smart Notes</h1>
          <p className="smart-notes-section-subheading">
            Upload Nursing-related documents or images.
          </p>
        </div>

        <div className="smart-notes-header-actions">
          <div className={`smart-notes-slots-info ${isLimitReached ? 'limit-reached' : ''}`}>
            Daily Limits: <strong>{getLimitDisplayMessage()}</strong>
            {isLimitReached && <span className="limit-warning"> Limit Reached</span>}
          </div>
          <button 
            type="button" 
            className="smart-notes-reset-btn" 
            onClick={handleResetSession}
            disabled={loading}
            title="Reset"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="smart-notes-form-card">
        <div className="smart-notes-card-header">
          <h1 className="smart-notes-card-title">Documents and Images Summarizer</h1>
          <span className={`smart-notes-badge ${isLimitReached ? 'smart-notes-badge-limit' : 'smart-notes-badge-upload'}`}>
            {isLimitReached ? 'Limit Reached' : 'Upload'}
          </span>
        </div>
        
        <div className="smart-notes-form">
          <div className="smart-notes-input-group">
            <label className="smart-notes-input-label">
              Upload or Drag File/Image From Your Folder:
            </label>
            <input 
              type="file" 
              accept=".pdf, .png, .jpg, .jpeg, .jfif"
              onChange={handleFileChange}
              className="smart-notes-form-input smart-notes-file-input"
              disabled={loading || isLimitReached}
            />
            {isLimitReached && (
              <p className="smart-notes-limit-message" style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px' }}>
                You've reached your daily limit. Please try again {resetAt ? `at ${resetAt}` : 'later'}.
              </p>
            )}
          </div>

          <div className="smart-notes-input-group">
            <label className="smart-notes-input-label">
              What To Focus? (Optional):
            </label>
            <input 
              type="text" 
              placeholder={isLimitReached ? `Limit reached. Resets ${resetAt || 'later'}` : "e.g., Focus heavily on clinical diagnostics, medical management, or nursing care procedures..."}
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              className="smart-notes-form-input smart-notes-text-input"
              disabled={loading || isLimitReached}
            />
          </div>

          <div className="smart-notes-submit-row">
            <button 
              onClick={generateNotes} 
              disabled={isUploadDisabled}
              className={`smart-notes-submit-btn ${isUploadDisabled ? 'disabled-state' : ''}`}
              title={isLimitReached ? `Daily limit reached. Resets ${resetAt || 'later'}` : (loading ? 'Processing...' : 'Upload & Process')}
            >
              {loading ? 'Processing...' : isLimitReached ? 'Limit Reached' : 'Upload & Process'}
            </button>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="smart-notes-error-banner" style={{
          color: '#721c24',
          backgroundColor: '#f8d7da',
          border: '1px solid #f5c6cb',
          padding: '14px',
          borderRadius: '6px',
          margin: '20px auto 0 auto', 
          maxWidth: '600px',
          fontSize: '14px',
          fontWeight: '500',
          textAlign: 'center'
        }}>
          {errorMessage}
        </div>
      )}

      {loading && (
        <div className="smart-notes-loading">
          <div className="smart-notes-loading-spinner"></div>
          <span className="smart-notes-loading-text">Generating your smart notes...This may take a while</span>
        </div>
      )}

      {notes && !loading && (
        <div className="smart-notes-output-card smart-notes-fade-in">
          <div className="smart-notes-card-header">
            <h1 className="smart-notes-card-title">Generated Notes</h1>
            <span className={`smart-notes-badge ${isCachedNote ? 'smart-notes-badge-upload' : 'smart-notes-badge-ai'}`}>
              {isCachedNote ? 'Delivered from Cache' : 'Summary'}
            </span>
          </div>
          
          <div className="smart-notes-markdown-body">
            <ReactMarkdown>{notes}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
};

export default SmartNotes;