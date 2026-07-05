import { useState, useEffect } from 'react';
import { fetchUserProgress, UserProgress, invalidateProgressCache } from '../../services/progressService'; // Adjusted path from hooks/
import { loadPersistedState } from '../utils/persistence'; // Adjusted path from hooks/

export interface MockExamSidebarState {
  status: 'running' | 'break';
  timeRemaining: number;
}

export const formatTimer = (totalSeconds: number) => {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export const useDashboard = () => {
  const [metrics, setMetrics] = useState<UserProgress>({
    quizzesAnswered: 0,
    totalQuizzes: 50,
    caseStudyPoints: 0,
    maxCaseStudyPoints: 100,
    caseProgressPercent: 0,
    mockExamsTaken: 0,
    totalMockExams: 5,
    overallAccuracy: 0,
    latestBoardScore: 0,
    overallBoardScore: 0,
    studyStreak: 0,
    timeSpentHours: 0,
    slotsRemaining: 5,
    used: 0,
    available: true,
    reset_at: null,
    weaknesses: [],
    weaknessRecommendation: ''
  });

  const [loadingMetrics, setLoadingMetrics] = useState(true);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const savedTheme = localStorage.getItem('theme');
    return savedTheme === 'dark';
  });

  const [mockExamSidebarInfo, setMockExamSidebarInfo] = useState<MockExamSidebarState | null>(() => {
    if (typeof window === 'undefined') return null;
    const status = loadPersistedState<'selection' | 'running' | 'break' | 'deferred_lock'>('mockExam.examStatus', 'selection');
    const phaseEndTs = loadPersistedState<number>('mockExam.phaseEndTimestamp', 0);
    if (status === 'running' || status === 'break') {
      const timeRemaining = Math.max(0, Math.ceil((phaseEndTs - Date.now()) / 1000));
      return { status, timeRemaining };
    }
    return null;
  });

  const fetchProgress = async (uid?: string, forceRefresh: boolean = false) => {
    const userUid = uid || localStorage.getItem('user_uid');
    if (!userUid) {
      setLoadingMetrics(false);
      return;
    }
    
    setLoadingMetrics(true);
    try {
      const progress = await fetchUserProgress(userUid, forceRefresh);
      setMetrics(progress);
    } catch (error) {
      console.error('Failed to fetch progress:', error);
    } finally {
      setLoadingMetrics(false);
    }
  };

  // Initial load effect
  useEffect(() => {
    const uid = localStorage.getItem('user_uid');
    if (!uid) {
      setLoadingMetrics(false);
      return;
    }
    fetchProgress(uid);
  }, []);

  // Global feature completion listeners
  useEffect(() => {
    const handleFeatureComplete = (event: Event) => {
      const customEvent = event as CustomEvent;
      const uid = customEvent.detail?.uid || localStorage.getItem('user_uid');
      
      if (uid) {
        invalidateProgressCache();
        fetchProgress(uid, true);
      }
    };

    window.addEventListener('quiz-generated', handleFeatureComplete);
    window.addEventListener('case-completed', handleFeatureComplete);
    window.addEventListener('exam-submitted', handleFeatureComplete);
    window.addEventListener('refresh-progress', handleFeatureComplete);

    return () => {
      window.removeEventListener('quiz-generated', handleFeatureComplete);
      window.removeEventListener('case-completed', handleFeatureComplete);
      window.removeEventListener('exam-submitted', handleFeatureComplete);
      window.removeEventListener('refresh-progress', handleFeatureComplete);
    };
  }, []);

  // Theme synchronization effect
  useEffect(() => {
    if (darkMode) {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Exam Countdown polling sync
  useEffect(() => {
    const syncMockExamCountdown = () => {
      const status = loadPersistedState<'selection' | 'running' | 'break' | 'deferred_lock'>('mockExam.examStatus', 'selection');
      const phaseEndTs = loadPersistedState<number>('mockExam.phaseEndTimestamp', 0);

      if (status === 'running' || status === 'break') {
        const timeRemaining = Math.max(0, Math.ceil((phaseEndTs - Date.now()) / 1000));
        setMockExamSidebarInfo({ status, timeRemaining });
      } else {
        setMockExamSidebarInfo(null);
      }
    };

    syncMockExamCountdown();
    const intervalId = window.setInterval(syncMockExamCountdown, 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  const toggleTheme = () => setDarkMode(!darkMode);

  return {
    metrics,
    loadingMetrics,
    darkMode,
    mockExamSidebarInfo,
    toggleTheme,
    fetchProgress
  };
};