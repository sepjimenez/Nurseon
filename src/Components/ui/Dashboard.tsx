import React from 'react';
import Sidebar from '../Sidebar';
import NurseonFeatures from '../NurseonFeatures';
import ReadDocuments from './ReadDocuments'; 
import SmartNotes from './SmartNotes';
import Quiz from './Quiz';
import CaseStudy from './CaseStudies';
import NurseonAI from './NurseonAIChat';
import MockBoardExam from './MockBoardExam';
import Profile from './Profile';
import NursingCarePlan from './NursingCarePlan';
import AnatomyLab from './AnatomyLab';

import { useDashboard } from '../../hooks/useDashboard';

import LightMode from '../../assets/Light-mode-icon.png';
import DarkMode from '../../assets/Dark-mode-icon.png';
import '../../Styles/theme.css';
import '../../Styles/PagesStyle/NurseonDashboard.css';

interface DashboardProps {
  view?: 'default' | 'documents' | 'smart-notes' | 'quiz' | 'case-studies' | 'nurseon-ai' | 'mock-board-exam' | 'profile' | 'progress' | 'insights' | 'nursing-care-plan' | 'anatomy-lab';
}

const Dashboard: React.FC<DashboardProps> = ({ view = 'default' }) => {
  const {
    metrics,
    loadingMetrics,
    darkMode,
    mockExamSidebarInfo,
    toggleTheme,
    fetchProgress
  } = useDashboard();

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
      case 'nursing-care-plan':
        return <NursingCarePlan />;
      case 'anatomy-lab':
        return <AnatomyLab />;
      case 'progress':
      case 'insights':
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