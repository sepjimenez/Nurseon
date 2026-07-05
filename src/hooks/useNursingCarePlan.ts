// hooks/useNursingCarePlan.ts
import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { carePlanService, CarePlan, CarePlanData } from '.../../../services/carePlanService';

export const useNursingCarePlan = () => {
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

  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstLoad = useRef(true);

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

  useEffect(() => {
    loadCarePlans();
    return () => {
      if (autoSaveTimer.current) {
        clearTimeout(autoSaveTimer.current);
      }
    };
  }, []);

  const handleFieldChange = (field: keyof CarePlan, value: string) => {
    if (!currentPlan) return;
    setCurrentPlan({ ...currentPlan, [field]: value });
  };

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

  const filteredPlans = carePlans.filter(plan => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      plan.patient_name.toLowerCase().includes(query) ||
      plan.diagnosis.toLowerCase().includes(query) ||
      plan.assessment.toLowerCase().includes(query)
    );
  });

  const sortedPlans = [...filteredPlans].sort((a, b) => {
    if (a.favorite && !b.favorite) return -1;
    if (!a.favorite && b.favorite) return 1;
    return new Date(b.last_opened).getTime() - new Date(a.last_opened).getTime();
  });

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

  return {
    // State
    carePlans,
    setCarePlans,
    currentPlan,
    setCurrentPlan,
    searchQuery,
    setSearchQuery,
    loading,
    setLoading,
    saving,
    setSaving,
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
    uid,
    navigate,
    // Functions
    loadCarePlan,
    loadCarePlans,
    createNewPlan,
    autoSave,
    handleFieldChange,
    handleRename,
    handleDuplicate,
    handleDelete,
    handleToggleFavorite,
    filteredPlans,
    sortedPlans,
    formatRelativeTime
  };
};