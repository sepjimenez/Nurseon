import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import QuizItIcon from '../assets/quiz-it-icon.png';
import ReadDocIcon from '../assets/Read-docs-icon.png';
import SmartNoteIcon from '../assets/smart-note-icon.png';
import NurseTutorIcon from '../assets/nurse-tutor-icon.png';
import MockExamIcon from '../assets/mock-exam-icon.png';
import CaseStudiesIcon from '../assets/case-studies-icon.png';
import InsightsIcon from '../assets/insights-icon.png';
import ProgressIcon from '../assets/progress-icon.png';
import CarePlanIcon from '../assets/care-plan.png'; // Add this - you'll need to add the icon

import '../Styles/NurseonFeatures.css';

interface FeaturesMetrics {
  quizzesAnswered: number;
  totalQuizzes: number;
  caseStudyPoints: number;
  maxCaseStudyPoints: number;
  caseProgressPercent: number;
  mockExamsTaken: number;
  totalMockExams: number;
  overallAccuracy: number;
  studyStreak: number;
  timeSpentHours: number;
  slotsRemaining?: number;
  used?: number;
  available?: boolean;
  reset_at?: string | null;
  weaknesses: Array<{
    subject: string;
    percent: number;
    priority: 'critical' | 'medium' | 'low';
    count?: number;
  }>;
  weaknessRecommendation: string;
  totalCarePlans?: number; // Add this
}

interface NurseonFeaturesProps {
  metrics?: FeaturesMetrics;
  loading?: boolean;
  onRefresh?: (uid: string) => void;
}

const NurseonFeatures: React.FC<NurseonFeaturesProps> = ({ metrics, loading, onRefresh }) => {
    const navigate = useNavigate();

    // Listen for progress refresh events
    useEffect(() => {
        const handleRefreshProgress = (event: Event) => {
            const customEvent = event as CustomEvent;
            if (onRefresh && customEvent.detail?.uid) {
                onRefresh(customEvent.detail.uid);
            }
        };
        
        window.addEventListener('refresh-progress', handleRefreshProgress);
        
        return () => {
            window.removeEventListener('refresh-progress', handleRefreshProgress);
        };
    }, [onRefresh]);

    const data = metrics || {
        quizzesAnswered: 0,
        totalQuizzes: 50,
        caseStudyPoints: 0,
        maxCaseStudyPoints: 100,
        caseProgressPercent: 0,
        mockExamsTaken: 0,
        totalMockExams: 5,
        overallAccuracy: 0,
        studyStreak: 0,
        timeSpentHours: 0,
        slotsRemaining: 5,
        used: 0,
        available: true,
        reset_at: null,
        weaknesses: [],
        weaknessRecommendation: 'Complete more activities to get personalized insights',
        totalCarePlans: 0
    };

    const quizPercent = Math.min(100, Math.round((data.quizzesAnswered / Math.max(1, data.totalQuizzes)) * 100));
    const casePercent = data.caseProgressPercent || 0;
    const mockPercent = Math.min(100, Math.round((data.mockExamsTaken / Math.max(1, data.totalMockExams)) * 100));

    // Get priority badge class
    const getPriorityBadgeClass = (priority: string) => {
        switch(priority) {
            case 'critical': return 'critical';
            case 'medium': return 'medium';
            case 'low': return 'low';
            default: return 'low';
        }
    };

    // Get priority display text
    const getPriorityText = (priority: string) => {
        switch(priority) {
            case 'critical': return 'HIGH PRIORITY';
            case 'medium': return 'MEDIUM PRIORITY';
            case 'low': return 'LOW PRIORITY';
            default: return 'LOW PRIORITY';
        }
    };

    if (loading) {
        return (
            <div className="section-wrapper" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px' }}>
                <p className="section-heading">Loading Your Nurseon Dashboard Metrics...</p>
            </div>
        );
    }

    return (
        <div className="section-wrapper">
            <div>
                <h1 className="section-heading">Features</h1>
                <div className="grid-row-container">
                    
                    <div className="feature-card" id="read-docs" onClick={() => navigate('/read-documents')} style={{ cursor: 'pointer' }}>
                        <div className="card-icon-row">
                            <img src={ReadDocIcon} className="card-icon" alt="Read Documents Icon" />
                        </div>
                        <div className="card-content-wrapper">
                            <h1 className="card-title">Read Documents</h1>
                            <p className="card-description">Build nursing foundation</p>
                            <span className="card-stat-counter">36 Documents Available</span>
                        </div>
                    </div>

                    <div className="feature-card" id="smart-notes" onClick={() => navigate('/smart-notes')} style={{ cursor: 'pointer' }}>
                        <div className="card-icon-row">
                            <img src={SmartNoteIcon} className="card-icon" alt="Smart Notes Icon"/>
                        </div>
                        <div className="card-content-wrapper">
                            <h1 className="card-title">Smart Notes</h1>
                            <p className="card-description">Study smarter, not harder</p>
                            <span className="card-stat-counter">Summarize Notes</span>
                        </div>
                    </div>

                    <div className="feature-card" onClick={() => navigate('/quiz')} style={{ cursor: 'pointer' }}>
                        <div className="card-icon-row">
                            <img src={QuizItIcon} className="card-icon" alt="Quiz Icon" />
                        </div>
                        <div className="card-content-wrapper">
                            <h1 className="card-title">Quiz</h1>
                            <p className="card-description">Strengthen clinical knowledge</p>
                            <span className="card-stat-counter">{data.totalQuizzes} Questions</span>
                        </div>
                    </div>

                    <div className="feature-card" onClick={() => navigate('/case-studies')} style={{ cursor: 'pointer' }}>
                        <div className="card-icon-row">
                            <img src={CaseStudiesIcon} className="card-icon" alt="Case Studies Icon" />
                        </div>
                        <div className="card-content-wrapper">
                            <h1 className="card-title">Case Study</h1>
                            <p className="card-description">Test clinical interventions</p>
                            <span className="card-stat-counter">Practice Clinical Cases</span>
                        </div>
                    </div>

                    <div className="feature-card" onClick={() => navigate('/nurseon-ai')} style={{ cursor: 'pointer' }}>
                        <div className="card-icon-row">
                            <img src={NurseTutorIcon} className="card-icon" alt="Nurse Tutor Icon" />
                            <span className="feature-badge badge-ai">AI</span>
                        </div>
                        <div className="card-content-wrapper">
                            <h1 className="card-title">Nurse Tutor</h1>
                            <p className="card-description">Daily study companion</p>
                            <span className="card-stat-counter">Ask Anything</span>
                        </div>
                    </div>

                    <div className="feature-card" onClick={() => navigate('/mock-board-exam')} style={{ cursor: 'pointer' }}>
                        <div className="card-icon-row">
                            <img src={MockExamIcon} className="card-icon" alt="Mock Exam Icon" />
                            <span className="feature-badge badge-popular">Popular</span>
                        </div>
                        <div className="card-content-wrapper">
                            <h1 className="card-title">Mock Board Exam</h1>
                            <p className="card-description">PNLE Preparation</p>
                            <span className="card-stat-counter">
                                {data.mockExamsTaken} / {data.totalMockExams} Taken
                            </span>
                        </div>
                    </div>

                    {/* Nursing Care Plan Card */}
                    <div className="feature-card" onClick={() => navigate('/nursing-care-plan')} style={{ cursor: 'pointer' }}>
                        <div className="card-icon-row">
                            <img src={CarePlanIcon} className="card-icon" alt="Nursing Care Plan Icon" />
                        </div>
                        <div className="card-content-wrapper">
                            <h1 className="card-title">Nursing Care Plan</h1>
                            <p className="card-description">Create and manage care plans</p>
                            <span className="card-stat-counter">
                                {data.totalCarePlans || 0} Plans
                            </span>
                        </div>
                    </div>

                </div>
            </div>

            <div className="analytics-split-row">
                <div className="analytics-column progress-column">
                    <p className="section-heading progress-heading">Progress</p>
                    <div className="progress-card-box">
                        <div className="detailed-progress-card">
                            <div className="progress-header">
                                <img src={ProgressIcon} className="card-icon" alt="Progress Tracker Icon" />
                                <h1 className="card-title">Progress Tracker</h1>
                            </div>
                            
                            <div className="progress-metrics-list">
                                <div className="metric-row">
                                    <div className="metric-info">
                                        <span className="metric-label">Quizzes Answered</span>
                                        <div className="metric-data-group">
                                            <span className="metric-counter">{data.quizzesAnswered} / {data.totalQuizzes} Qs</span>
                                            <span className="metric-percentage">{quizPercent}%</span>
                                        </div>
                                    </div>
                                    <div className="progress-bar-track">
                                        <div className="progress-bar-fill quiz-fill" style={{ width: `${quizPercent}%` }}></div>
                                    </div>
                                </div>
                                
                                <div className="metric-row">
                                    <div className="metric-info">
                                        <span className="metric-label">Case Studies Progress</span>
                                        <div className="metric-data-group">
                                            <span className="metric-counter">
                                                {data.caseStudyPoints} / {data.maxCaseStudyPoints} Points
                                            </span>
                                            <span className="metric-percentage">{casePercent}%</span>
                                        </div>
                                    </div>
                                    <div className="progress-bar-track">
                                        <div className="progress-bar-fill cases-fill" style={{ width: `${casePercent}%` }}></div>
                                    </div>
                                </div>
                                
                                <div className="metric-row">
                                    <div className="metric-info">
                                        <span className="metric-label">Mock Exams Overview</span>
                                        <div className="metric-data-group">
                                            <span className="metric-counter">{data.mockExamsTaken} / {data.totalMockExams} Taken</span>
                                            <span className="metric-percentage">{mockPercent}%</span>
                                        </div>
                                    </div>
                                    <div className="progress-bar-track">
                                        <div className="progress-bar-fill mock-fill" style={{ width: `${mockPercent}%` }}></div>
                                    </div>
                                </div>
                            </div>

                            <div className="taken-info">
                                <span className="info-tag item-quizzes">Overall Accuracy: {data.overallAccuracy}%</span>
                                <span className="info-tag item-docs">Study Streak: {data.studyStreak} Days</span>
                                <span className="info-tag item-cases">Time Spent: {data.timeSpentHours.toFixed(1)}h total</span>
                                {data.caseStudyPoints > 0 && (
                                    <span className="info-tag item-cases">Points: {data.caseStudyPoints}</span>
                                )}
                                {data.slotsRemaining !== undefined && data.slotsRemaining > 0 && (
                                    <span className="info-tag item-cases">Free Usage: {data.slotsRemaining} remaining</span>
                                )}
                                {data.totalCarePlans !== undefined && data.totalCarePlans > 0 && (
                                    <span className="info-tag item-cases">Care Plans: {data.totalCarePlans}</span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="analytics-column weakness-column">
                    <p className="section-heading progress-heading">Insights</p>
                    <div className="feature-weakness-analysis">
                        <div className="progress-header">
                            <img src={InsightsIcon} className="card-icon" alt="Insights Icon" />
                            <h1 className="card-title">Weakness Analysis</h1>
                        </div>
                        <div className="weakness-content">
                            {data.weaknesses && data.weaknesses.length > 0 ? (
                                <>
                                    <p className="weakness-summary">
                                        Based on your {data.mockExamsTaken} mock exam(s) and {data.caseStudyPoints} case study points, 
                                        here are your areas for improvement:
                                    </p>
                                    <ul className="weakness-details-list">
                                        {data.weaknesses.map((weakness, index) => (
                                            <li key={index} className="weakness-item">
                                                <span className="weakness-subject">{weakness.subject}</span>
                                                <span className={`weakness-badge ${getPriorityBadgeClass(weakness.priority)}`}>
                                                    {getPriorityText(weakness.priority)}
                                                </span>
                                                <span className="weakness-percent">{weakness.percent}% of mistakes</span>
                                            </li>
                                        ))}
                                    </ul>
                                    {data.weaknessRecommendation && (
                                        <div className="weakness-action-tip">
                                            <strong>Recommended Next Step:</strong> {data.weaknessRecommendation}
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div className="weakness-empty-state">
                                    <p className="weakness-summary">
                                        {data.mockExamsTaken === 0 && data.caseStudyPoints === 0 ? (
                                            'Complete your first mock exam or case study to generate personalized insights.'
                                        ) : data.mockExamsTaken === 0 ? (
                                            'Complete a mock exam to analyze your weak areas. Your case study performance is being tracked.'
                                        ) : (
                                            'Complete more activities to generate detailed weakness analysis.'
                                        )}
                                    </p>
                                    <p className="weakness-encouragement">
                                        Keep studying! Every attempt brings you closer to your goals. 🎯
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default NurseonFeatures;