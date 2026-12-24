import { useState, useEffect, useRef, useCallback } from 'react';

import { carePlanService, CarePlan, CarePlanData } from './carePlanService';
import { toFriendlyErrorMessage } from '../../utils/apiError';

export const useNursingCarePlan = () => {
  const uid = localStorage.getItem('user_uid') || '';

  const [carePlans, setCarePlans] = useState<CarePlan[]>([]);
  const [currentPlan, setCurrentPlan] = useState<CarePlan | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveState, setSaveState] = useState<'idle'|'unsaved'|'saving'|'saved'|'error'>('idle');
  const inFlight = useRef<Promise<boolean> | null>(null);
  const [error, setError] = useState('');
  const [showHistory, setShowHistory] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPlan = useRef<CarePlan | null>(null);

  const loadCarePlan = useCallback(
    async (id: string) => {
      if (!uid) return;
      try {
        setLoading(true);
        const plan = await carePlanService.getCarePlan(uid, id);
        setCurrentPlan(plan);
        setSaveState('idle');
        setError('');
      } catch (err) {
        setError(toFriendlyErrorMessage(err, 'Failed to load care plan'));
      } finally {
        setLoading(false);
      }
    },
    [uid],
  );

  useEffect(() => {
    let active = true;
    async function loadCarePlans() {
      if (!uid) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const response = await carePlanService.getCarePlans(uid);
        if (!active) return;
        if (response.status === 'success' && response.care_plans) {
          setCarePlans(response.care_plans);

          if (response.care_plans.length > 0) {
            const requested = new URLSearchParams(window.location.search).get('plan');
            const mostRecent = response.care_plans.find(p => p.id === requested) || response.care_plans[0];
            await loadCarePlan(mostRecent.id);
          }
        } else {
          setError(response.message || 'Unable to load care plans.');
          setCarePlans([]);
        }
      } catch (err) {
        console.error('Load care plans error:', err);
        setCarePlans([]);
        setError(toFriendlyErrorMessage(err, 'Unable to load care plans.'));
      } finally {
        setLoading(false);
      }
    }
    void loadCarePlans();
    return () => {
      active = false;
    };
  }, [loadCarePlan, uid]);

  const createNewPlan = async () => {
    if (!uid) {
      setError('Sign in to create a care plan.');
      return;
    }
    try {
      if (!(await flushEdits())) return;
      const newPlan: CarePlanData = {
        patient_name: 'New Patient',
        assessment: '',
        diagnosis: '',
        planning: '',
        implementation: '',
        rationale: '',
        evaluation: '',
        status: 'Draft',
      };

      const response = await carePlanService.createCarePlan(uid, newPlan);
      if (response.status === 'success' && response.care_plan) {
        setCarePlans((prev) => [response.care_plan!, ...prev]);
        setCurrentPlan(response.care_plan);
        setError('');
      } else {
        setError(response.message || 'Failed to create care plan');
      }
    } catch (err) {
      setError(toFriendlyErrorMessage(err, 'Failed to create care plan'));
    }
  };

  const flushEdits = useCallback((): Promise<boolean> => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    if (inFlight.current) return inFlight.current;
    if (!pendingPlan.current || !uid) return Promise.resolve(true);
    const save = async () => {
      setSaving(true); setSaveState('saving');
      try {
        while (pendingPlan.current) {
          const plan = pendingPlan.current;
          pendingPlan.current = null;
          const { id, ...data } = plan;
          try {
            await carePlanService.autoSave(uid, id, data);
          } catch (err) {
            pendingPlan.current ??= plan;
            setError(toFriendlyErrorMessage(err, 'Unable to save changes.'));
            setSaveState('error');
            return false;
          }
          setCarePlans(prev => prev.map(item => item.id === id ? { ...item, ...data, updated_at: new Date().toISOString() } : item));
        }
        setSaveState('saved'); setError('');
        return true;
      } finally { setSaving(false); inFlight.current = null; }
    };
    inFlight.current = save();
    return inFlight.current;
  }, [uid]);

  useEffect(
    () => () => {
      void flushEdits();
    },
    [flushEdits, currentPlan?.id],
  );
  const selectPlan = async (id: string) => {
    if (id === currentPlan?.id) return;
    if (!(await flushEdits())) return;
    await loadCarePlan(id);
  };

  const handleFieldChange = (field: keyof CarePlanData, value: string) => {
    if (!currentPlan) return;
    const next = { ...currentPlan, [field]: value };
    setCurrentPlan(next);
    pendingPlan.current = next;
    setSaveState('unsaved');
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(flushEdits, 2000);
  };
  const handleRename = async () => {
    if (!currentPlan || !uid || !editName.trim()) return;

    try {
      if (!(await flushEdits())) return;
      await carePlanService.renameCarePlan(uid, currentPlan.id, editName.trim());
      setCurrentPlan((current) =>
        current?.id === currentPlan.id ? { ...current, patient_name: editName.trim() } : current,
      );
      setCarePlans((prev) =>
        prev.map((p) => (p.id === currentPlan.id ? { ...p, patient_name: editName.trim() } : p)),
      );
      setEditingId(null);
      setEditName('');
    } catch (err) {
      setError(toFriendlyErrorMessage(err, 'Failed to rename care plan'));
    }
  };

  const handleDuplicate = async (planId: string) => {
    if (!uid) return;

    try {
      if (!(await flushEdits())) return;
      const newPlan = await carePlanService.duplicateCarePlan(uid, planId);
      if (newPlan) {
        setCarePlans((prev) => [newPlan, ...prev]);
        setCurrentPlan(newPlan);
      }
    } catch (err) {
      setError(toFriendlyErrorMessage(err, 'Failed to duplicate care plan'));
    }
  };

  const handleDelete = async (id: string) => {
    if (!uid) return;

    try {
      if (pendingPlan.current?.id === id && !(await flushEdits())) return;
      await carePlanService.deleteCarePlan(uid, id);

      const remaining = carePlans.filter((plan) => plan.id !== id);
      setCarePlans(remaining);
      if (currentPlan?.id === id) {
        setCurrentPlan(null);
        if (remaining.length) await loadCarePlan(remaining[0].id);
      }
    } catch (err) {
      setError(toFriendlyErrorMessage(err, 'Failed to delete care plan'));
    }
  };

  const handleToggleFavorite = async (id: string) => {
    if (!uid) return;

    try {
      if (!(await flushEdits())) return;
      const newFavorite = await carePlanService.toggleFavorite(uid, id);
      setCarePlans((prev) => prev.map((p) => (p.id === id ? { ...p, favorite: newFavorite } : p)));
      if (currentPlan?.id === id) {
        setCurrentPlan((current) =>
          current?.id === id ? { ...current, favorite: newFavorite } : current,
        );
      }
    } catch (err) {
      setError(toFriendlyErrorMessage(err, 'Failed to toggle favorite'));
    }
  };

  const filteredPlans = carePlans.filter((plan) => {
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
    saveState, flushEdits,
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
    loadCarePlan,
    selectPlan,
    createNewPlan,
    handleFieldChange,
    handleRename,
    handleDuplicate,
    handleDelete,
    handleToggleFavorite,
    sortedPlans,
    formatRelativeTime,
  };
};
