// components/NursingCarePlan.tsx
import React from 'react';
import { useNursingCarePlan } from '../../hooks/useNursingCarePlan';
import '../../Styles/PagesStyle/NursingCarePlan.css';
import PinIcon from '../../assets/pin.png';
import DeleteIcon from '../../assets/delete.png';
import CopyIcon from '../../assets/copy.png';

const NursingCarePlan: React.FC = () => {
  const {
    carePlans,
    currentPlan,
    searchQuery,
    setSearchQuery,
    loading,
    saving,
    error,
    setError,
    showHistory,
    setShowHistory,
    editingId,
    setEditingId,
    editName,
    setEditName,
    showDeleteConfirm,
    setShowDeleteConfirm,
    navigate,
    loadCarePlan,
    createNewPlan,
    handleFieldChange,
    handleRename,
    handleDuplicate,
    handleDelete,
    handleToggleFavorite,
    sortedPlans,
    formatRelativeTime
  } = useNursingCarePlan();

  return (
    <div className="ncp-container">
      <header className="ncp-header">
        <button className="back-btn" onClick={() => navigate('/dashboard')}>
          &larr; Back to Dashboard
        </button>
        <h1 className="ncp-title">Care Plan</h1>
        <div className="ncp-header-actions">
          <button className="ncp-btn ncp-btn-primary" onClick={createNewPlan}>
            + New Care Plan
          </button>
          <button className="ncp-btn ncp-btn-secondary" onClick={() => setShowHistory(!showHistory)}>
            {showHistory ? 'Hide History' : 'Show History'}
          </button>
        </div>
      </header>

      {error && (
        <div className="ncp-alert error">
          {error}
          <button className="ncp-alert-close" onClick={() => setError('')}>×</button>
        </div>
      )}

      <div className="ncp-layout">
        {/* History Sidebar Panel Layout Grid Column */}
        {showHistory && (
          <div className="ncp-history-panel">
            <div className="ncp-search">
              <input
                type="text"
                placeholder="Search care plans..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="ncp-search-input"
              />
            </div>

            <div className="ncp-history-list">
              {loading ? (
                <div className="ncp-loading">Loading...</div>
              ) : sortedPlans.length === 0 ? (
                <div className="ncp-empty">
                  <p>No care plans found</p>
                  <button className="ncp-btn ncp-btn-primary" onClick={createNewPlan}>
                    Create your first care plan
                  </button>
                </div>
              ) : (
                sortedPlans.map(plan => (
                  <div
                    key={plan.id}
                    className={`ncp-history-item ${currentPlan?.id === plan.id ? 'active' : ''}`}
                    onClick={() => loadCarePlan(plan.id)}
                  >
                    <div className="ncp-history-item-header">
                      <span className="ncp-history-name">
                        {plan.favorite && (
                          <img 
                            src={PinIcon} 
                            alt="Pinned" 
                            className="ncp-icon ncp-icon-pin" 
                          />
                        )}
                        {plan.patient_name}
                      </span>
                      <div className="ncp-history-actions">
                        <button
                          className="ncp-history-btn favorite"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleFavorite(plan.id);
                          }}
                          title={plan.favorite ? 'Unpin' : 'Pin'}
                        >
                          <img 
                            src={PinIcon} 
                            alt={plan.favorite ? 'Unpin' : 'Pin'} 
                            className={`ncp-icon ncp-icon-pin ${plan.favorite ? 'active' : ''}`} 
                          />
                        </button>
                        <button
                          className="ncp-history-btn duplicate"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDuplicate(plan.id);
                          }}
                          title="Duplicate"
                        >
                          <img src={CopyIcon} alt="Duplicate" className="ncp-icon ncp-icon-copy" />
                        </button>
                        <button
                          className="ncp-history-btn delete"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowDeleteConfirm(plan.id);
                          }}
                          title="Delete"
                        >
                          <img src={DeleteIcon} alt="Delete" className="ncp-icon ncp-icon-delete" />
                        </button>
                      </div>
                    </div>
                    <div className="ncp-history-meta">
                      <span className="ncp-history-status">{plan.status}</span>
                      <span className="ncp-history-time">
                        Edited {formatRelativeTime(plan.updated_at)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Form Interactive Editor Main View Window */}
        <div className="ncp-editor">
          {currentPlan ? (
            <>
              <div className="ncp-editor-header">
                {editingId === currentPlan.id ? (
                  <form 
                    className="ncp-rename-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleRename();
                    }}
                  >
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="ncp-rename-input"
                      autoFocus
                    />
                    <button type="submit" className="ncp-btn ncp-btn-primary">Save</button>
                    <button 
                      type="button" 
                      className="ncp-btn ncp-btn-secondary"
                      onClick={() => {
                        setEditingId(null);
                        setEditName('');
                      }}
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <div className="ncp-title-section">
                    <h2 className="ncp-patient-name">
                      {currentPlan.favorite && (
                        <img 
                          src={PinIcon} 
                          alt="Pinned" 
                          className="ncp-icon ncp-icon-pin ncp-icon-pin-large" 
                        />
                      )}
                      {currentPlan.patient_name}
                      <span className="ncp-status-badge">{currentPlan.status}</span>
                    </h2>
                    <div className="ncp-title-actions">
                      <button
                        className="ncp-btn ncp-btn-secondary"
                        onClick={() => {
                          setEditingId(currentPlan.id);
                          setEditName(currentPlan.patient_name);
                        }}
                      >
                        Rename
                      </button>
                      <button
                        className="ncp-btn ncp-btn-secondary"
                        onClick={() => handleDuplicate(currentPlan.id)}
                      >
                        Duplicate
                      </button>
                      <select
                        className="ncp-status-select"
                        value={currentPlan.status}
                        onChange={(e) => handleFieldChange('status', e.target.value)}
                      >
                        <option value="Draft">Draft</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </div>
                  </div>
                )}
                {saving && <span className="ncp-saving">Saving...</span>}
              </div>

              <div className="ncp-section">
                <label className="ncp-section-label">Assessment</label>
                <textarea
                  className="ncp-textarea"
                  value={currentPlan.assessment || ''}
                  onChange={(e) => handleFieldChange('assessment', e.target.value)}
                  placeholder="Enter your assessment findings..."
                  rows={4}
                />
              </div>

              <div className="ncp-section">
                <label className="ncp-section-label">Nursing Diagnosis</label>
                <textarea
                  className="ncp-textarea"
                  value={currentPlan.diagnosis || ''}
                  onChange={(e) => handleFieldChange('diagnosis', e.target.value)}
                  placeholder="Enter nursing diagnosis..."
                  rows={3}
                />
              </div>

              <div className="ncp-section">
                <label className="ncp-section-label">Planning</label>
                <textarea
                  className="ncp-textarea"
                  value={currentPlan.planning || ''}
                  onChange={(e) => handleFieldChange('planning', e.target.value)}
                  placeholder="Enter your plan of care..."
                  rows={4}
                />
              </div>

              <div className="ncp-section">
                <label className="ncp-section-label">Implementation</label>
                <textarea
                  className="ncp-textarea"
                  value={currentPlan.implementation || ''}
                  onChange={(e) => handleFieldChange('implementation', e.target.value)}
                  placeholder="Enter implementation details..."
                  rows={4}
                />
              </div>

              <div className="ncp-section">
                <label className="ncp-section-label">Scientific Rationale</label>
                <textarea
                  className="ncp-textarea"
                  value={currentPlan.rationale || ''}
                  onChange={(e) => handleFieldChange('rationale', e.target.value)}
                  placeholder="Enter scientific rationale..."
                  rows={3}
                />
              </div>

              <div className="ncp-section">
                <label className="ncp-section-label">Evaluation</label>
                <textarea
                  className="ncp-textarea"
                  value={currentPlan.evaluation || ''}
                  onChange={(e) => handleFieldChange('evaluation', e.target.value)}
                  placeholder="Enter evaluation..."
                  rows={3}
                />
              </div>
            </>
          ) : (
            <div className="ncp-empty-editor">
              <h2>No Care Plan Selected</h2>
              <p>Create a new care plan or select one from the history panel.</p>
              <button className="ncp-btn ncp-btn-primary" onClick={createNewPlan}>
                + Create New Care Plan
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Popup Overlay Modal */}
      {showDeleteConfirm && (
        <div className="ncp-modal-overlay">
          <div className="ncp-modal">
            <h3>Delete Nursing Care Plan?</h3>
            <p>This action cannot be undone.</p>
            <div className="ncp-modal-actions">
              <button
                className="ncp-btn ncp-btn-danger"
                onClick={() => handleDelete(showDeleteConfirm)}
              >
                Delete
              </button>
              <button
                className="ncp-btn ncp-btn-secondary"
                onClick={() => setShowDeleteConfirm(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NursingCarePlan;