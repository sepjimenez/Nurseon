import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../Sidebar';
import NurseonFeatures from '../NurseonFeatures';
import ReadDocuments from './ReadDocuments'; 
import SmartNotes from './SmartNotes';
import Quiz from './Quiz';
import CaseStudy from './CaseStudies';
import NurseonAI from './NurseonAIChat';
import MockBoardExam from './MockBoardExam';
import Profile from './Profile'; // Import Profile component

// Progress service & utility imports
import { fetchUserProgress, UserProgress, invalidateProgressCache } from '../../../services/progressService';
import { loadPersistedState } from '../../utils/persistence';

// Asset imports
import LightMode from '../../assets/Light-mode-icon.png';
import DarkMode from '../../assets/Dark-mode-icon.png';

// Stylesheet imports
import '../../Styles/theme.css';
import '../../Styles/PagesStyle/NurseonDashboard.css';

interface DashboardProps {
  view?: 'default' | 'documents' | 'smart-notes' | 'quiz' | 'case-studies' | 'nurseon-ai' | 'mock-board-exam' | 'profile' | 'progress' | 'insights';
}

interface MockExamSidebarState {
  status: 'running' | 'break';
  timeRemaining: number;
}

const formatTimer = (totalSeconds: number) => {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

const Dashboard: React.FC<DashboardProps> = ({ view = 'default' }) => {
  const navigate = useNavigate();

  // Check authentication on mount
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    const userUid = localStorage.getItem('user_uid');
    
    if (!token || !userUid) {
      navigate('/');
    }
  }, []);

  // STATE: Metrics matching the comprehensive UserProgress interface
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

  // STATE: Theme management
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const savedTheme = localStorage.getItem('theme');
    return savedTheme === 'dark';
  });
  
  // STATE: Mock Exam Sidebar Countdown Sync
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

  /**
   * Fetch user progress with optional force refresh
   */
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

  // EFFECT: Fetch Initial Metrics from Service
  useEffect(() => {
    const uid = localStorage.getItem('user_uid');
    if (!uid) {
      setLoadingMetrics(false);
      return;
    }

    fetchProgress(uid);
  }, []);

  // EFFECT: Live listener for feature custom events to invalidate cache and refresh live stats
  useEffect(() => {
    const handleFeatureComplete = (event: Event) => {
      const customEvent = event as CustomEvent;
      const uid = customEvent.detail?.uid || localStorage.getItem('user_uid');
      
      if (uid) {
        // Invalidate cache first
        invalidateProgressCache();
        // Then fetch fresh data
        fetchProgress(uid, true);
      }
    };

    // Listen for all progress-related events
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

  // EFFECT: Theme switching synchronization
  useEffect(() => {
    if (darkMode) {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // EFFECT: Mock exam active tracker countdown interval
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

  // Handle view switching
  const renderView = () => {
    switch(view) {
      case 'documents':
        return <ReadDocuments />;
      case 'smart-notes':
        return <SmartNotes />;
      case 'quiz':
        return <Quiz />;
      case 'case-studies':
        return <CaseStudy />;
      case 'nurseon-ai':
        return <NurseonAI />;
      case 'mock-board-exam':
        return <MockBoardExam />;
      case 'profile':
        return <Profile />;
      case 'progress':
        return <NurseonFeatures metrics={metrics} loading={loadingMetrics} onRefresh={(uid) => fetchProgress(uid, true)} />;
      case 'insights':
        return <NurseonFeatures metrics={metrics} loading={loadingMetrics} onRefresh={(uid) => fetchProgress(uid, true)} />;
      default:
        return (
          <NurseonFeatures 
            metrics={metrics} 
            loading={loadingMetrics} 
            onRefresh={(uid) => fetchProgress(uid, true)}
          />
        );
    }
  };

  return (
    <div className="dashboard-container">
      <Sidebar mockExamSidebarInfo={mockExamSidebarInfo} />
      
      <div className="main-content-area">
        <header className="top-navbar">
          <button onClick={toggleTheme} className="theme-toggle-btn" aria-label="Toggle theme">
            <img
              src={darkMode ? LightMode : DarkMode}
              className="toggle-icon"
              alt="Theme Toggle"
            />
          </button>
        </header>
        
        <div className="background-container">
          {renderView()}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;