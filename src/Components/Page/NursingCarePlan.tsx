import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { carePlanService, CarePlan, CarePlanData } from '../../../services/carePlanService';
import '../../Styles/PagesStyle/NursingCarePlan.css';
import PinIcon from '../../assets/pin.png';
import DeleteIcon from '../../assets/delete.png';
import CopyIcon from '../../assets/copy.png';

const NursingCarePlan: React.FC = () => {
  const navigate = useNavigate();
  const uid = localStorage.getItem('user_uid') || '';

  // State
  const [carePlans, setCarePlans] = useState<CarePlan[]>([]);
  const [currentPlan, setCurrentPlan] = useState<CarePlan | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showHistory, setShowHistory] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  // Auto-save timer
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstLoad = useRef(true);

  // Load specific care plan details
  const loadCarePlan = async (id: string) => {
    if (!uid) return;
    try {
      setLoading(true);
      const plan = await carePlanService.getCarePlan(uid, id);
      setCurrentPlan(plan);
    } catch (err: any) {
      setError(err.message || 'Failed to load care plan');
    } finally {
      setLoading(false);
    }
  };

  // Load care plans index list
  const loadCarePlans = useCallback(async () => {
    if (!uid) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await carePlanService.getCarePlans(uid);
      if (response.status === 'success' && response.care_plans) {
        setCarePlans(response.care_plans);
        
        // Auto-load most recent plan if none is selected
        if (!currentPlan && response.care_plans.length > 0) {
          const mostRecent = response.care_plans[0];
          await loadCarePlan(mostRecent.id);
        }
      } else {
        setCarePlans([]);
      }
    } catch (err: any) {
      console.error('Load care plans error:', err);
      setCarePlans([]);
      setError('');
    } finally {
      setLoading(false);
    }
  }, [uid, currentPlan]);

  // Create new care plan
  const createNewPlan = async () => {
    if (!uid) return;

    try {
      const newPlan: CarePlanData = {
        patient_name: 'New Patient',
        assessment: '',
        diagnosis: '',
        planning: '',
        implementation: '',
        rationale: '',
        evaluation: '',
        status: 'Draft'
      };

      const response = await carePlanService.createCarePlan(uid, newPlan);
      if (response.status === 'success' && response.care_plan) {
        setCarePlans(prev => [response.care_plan!, ...prev]);
        setCurrentPlan(response.care_plan);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to create care plan');
    }
  };

  // Auto-save logic backend sync
  const autoSave = useCallback(async () => {
    if (!currentPlan || !uid) return;

    try {
      setSaving(true);
      const { id, ...updateData } = currentPlan;
      await carePlanService.autoSave(uid, id, updateData);
      
      setCarePlans(prev => 
        prev.map(p => 
          p.id === id 
            ? { ...p, ...updateData, updated_at: new Date().toISOString() }
            : p
        )
      );
    } catch (err) {
      console.error('Auto-save error:', err);
    } finally {
      setSaving(false);
    }
  }, [currentPlan, uid]);

  // Debounced execution hook tracking care plan contents mutations
  useEffect(() => {
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      return;
    }

    if (autoSaveTimer.current) {
      clearTimeout(autoSaveTimer.current);
    }

    autoSaveTimer.current = setTimeout(() => {
      autoSave();
    }, 2000);

    return () => {
      if (autoSaveTimer.current) {
        clearTimeout(autoSaveTimer.current);
      }
    };
  }, [
    currentPlan?.assessment, 
    currentPlan?.diagnosis, 
    currentPlan?.planning, 
    currentPlan?.implementation, 
    currentPlan?.rationale, 
    currentPlan?.evaluation, 
    autoSave
  ]);

  // Initial dashboard mounting effect hook
  useEffect(() => {
    loadCarePlans();
    return () => {
      if (autoSaveTimer.current) {
        clearTimeout(autoSaveTimer.current);
      }
    };
  }, []);

  // Handle local text inputs changes
  const handleFieldChange = (field: keyof CarePlan, value: string) => {
    if (!currentPlan) return;
    setCurrentPlan({ ...currentPlan, [field]: value });
  };

  // Handle document renaming operations
  const handleRename = async () => {
    if (!currentPlan || !uid || !editName.trim()) return;

    try {
      await carePlanService.renameCarePlan(uid, currentPlan.id, editName.trim());
      setCurrentPlan({ ...currentPlan, patient_name: editName.trim() });
      setCarePlans(prev => 
        prev.map(p => 
          p.id === currentPlan.id 
            ? { ...p, patient_name: editName.trim() }
            : p
        )
      );
      setEditingId(null);
      setEditName('');
    } catch (err: any) {
      setError(err.message || 'Failed to rename care plan');
    }
  };

  // Handle target file replication
  const handleDuplicate = async (planId: string) => {
    if (!uid) return;

    try {
      const newPlan = await carePlanService.duplicateCarePlan(uid, planId);
      if (newPlan) {
        setCarePlans(prev => [newPlan, ...prev]);
        setCurrentPlan(newPlan);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to duplicate care plan');
    }
  };

  // Functional state wrapper for deletion 
  const handleDelete = async (id: string) => {
    if (!uid) return;

    try {
      await carePlanService.deleteCarePlan(uid, id);
      
      setCarePlans(prevPlans => {
        const remaining = prevPlans.filter(p => p.id !== id);
        
        if (currentPlan?.id === id) {
          if (remaining.length > 0) {
            loadCarePlan(remaining[0].id);
          } else {
            setCurrentPlan(null);
          }
        }
        return remaining;
      });
      
      setShowDeleteConfirm(null);
    } catch (err: any) {
      setError(err.message || 'Failed to delete care plan');
    }
  };

  // Handle toggle favorites attributes
  const handleToggleFavorite = async (id: string) => {
    if (!uid) return;

    try {
      const newFavorite = await carePlanService.toggleFavorite(uid, id);
      setCarePlans(prev => 
        prev.map(p => 
          p.id === id ? { ...p, favorite: newFavorite } : p
        )
      );
      if (currentPlan?.id === id) {
        setCurrentPlan({ ...currentPlan, favorite: newFavorite });
      }
    } catch (err: any) {
      setError(err.message || 'Failed to toggle favorite');
    }
  };

  // Filter care plans
  const filteredPlans = carePlans.filter(plan => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      plan.patient_name.toLowerCase().includes(query) ||
      plan.diagnosis.toLowerCase().includes(query) ||
      plan.assessment.toLowerCase().includes(query)
    );
  });

  // Sort: favorites first, then by last_opened
  const sortedPlans = [...filteredPlans].sort((a, b) => {
    if (a.favorite && !b.favorite) return -1;
    if (!a.favorite && b.favorite) return 1;
    return new Date(b.last_opened).getTime() - new Date(a.last_opened).getTime();
  });

  // Format relative elapsed metrics display textual markers
  const formatRelativeTime = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString();
  };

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