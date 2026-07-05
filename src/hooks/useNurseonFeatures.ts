// hooks/useNurseonFeatures.ts
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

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
  totalCarePlans?: number;
}

interface NurseonFeaturesProps {
  metrics?: FeaturesMetrics;
  loading?: boolean;
  onRefresh?: (uid: string) => void;
}

export const useNurseonFeatures = (props: NurseonFeaturesProps) => {
    const { metrics, loading, onRefresh } = props;
    const navigate = useNavigate();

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

    const getPriorityBadgeClass = (priority: string) => {
        switch(priority) {
            case 'critical': return 'critical';
            case 'medium': return 'medium';
            case 'low': return 'low';
            default: return 'low';
        }
    };

    const getPriorityText = (priority: string) => {
        switch(priority) {
            case 'critical': return 'HIGH PRIORITY';
            case 'medium': return 'MEDIUM PRIORITY';
            case 'low': return 'LOW PRIORITY';
            default: return 'LOW PRIORITY';
        }
    };

    return {
        navigate,
        loading,
        data,
        quizPercent,
        casePercent,
        mockPercent,
        getPriorityBadgeClass,
        getPriorityText
    };
};