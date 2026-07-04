import { API_BASE_URL } from '../src/config/api.config';
import { loadPersistedState, savePersistedState } from '../src/utils/persistence';

export interface Weakness {
    subject: string;
    percent: number;
    priority: 'critical' | 'medium' | 'low';
}

export interface UserProgress {
    quizzesAnswered: number;
    totalQuizzes: number;
    caseStudyPoints: number;
    maxCaseStudyPoints: number;
    caseProgressPercent: number;
    mockExamsTaken: number;
    totalMockExams: number;
    overallAccuracy: number;
    latestBoardScore: number;
    overallBoardScore: number;
    studyStreak: number;
    timeSpentHours: number;
    slotsRemaining: number;
    used: number;
    available: boolean;
    reset_at: string | null;
    weaknesses: Weakness[];
    weaknessRecommendation: string;
}

const CACHE_KEY = 'progressData';
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export async function fetchUserProgress(uid: string, forceRefresh: boolean = false): Promise<UserProgress> {
    try {
        // Check cache first
        if (!forceRefresh) {
            const cached = loadPersistedState<{
                data: UserProgress;
                timestamp: number;
            } | null>(CACHE_KEY, null);
            
            if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
                return cached.data;
            }
        }

        const response = await fetch(`${API_BASE_URL}/api/progress/${uid}`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        const data: UserProgress = await response.json();
        
        // Cache result
        savePersistedState(CACHE_KEY, {
            data,
            timestamp: Date.now()
        });

        return data;
    } catch (error) {
        console.error('Progress fetch failed:', error);
        
        // Return safe defaults
        return {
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
            weaknessRecommendation: 'Data unavailable - complete activities to get insights'
        };
    }
}

export async function updateCaseStudyProgress(uid: string, difficulty: string, score?: number): Promise<{
    success: boolean, 
    slotsRemaining?: number, 
    caseStudyPoints?: number,
    caseProgressPercent?: number,
    reset_at?: string
}> {
    try {
        const response = await fetch(`${API_BASE_URL}/api/progress/update-case-study`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid, difficulty, score })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || `API error: ${response.status}`);
        }

        const data = await response.json();
        
        // Invalidate cache so next fetch gets fresh data
        invalidateProgressCache();
        
        // Dispatch refresh event with complete data
        window.dispatchEvent(new CustomEvent('refresh-progress', {
            detail: { 
                uid,
                caseStudyPoints: data.case_study_points,
                caseProgressPercent: data.case_progress_percent,
                slotsRemaining: data.slots_remaining,
                reset_at: data.reset_at
            }
        }));

        return {
            success: true,
            slotsRemaining: data.slots_remaining,
            caseStudyPoints: data.case_study_points,
            caseProgressPercent: data.case_progress_percent,
            reset_at: data.reset_at
        };
    } catch (error) {
        console.error('Failed to update case study progress:', error);
        return { success: false };
    }
}

export async function updateQuizProgress(uid: string, score: number, questionsAnswered: number, correctCount: number): Promise<boolean> {
    try {
        const response = await fetch(`${API_BASE_URL}/api/progress/update-quiz`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                uid, 
                score, 
                questions_answered: questionsAnswered,
                correct_count: correctCount // Direct integer value that ticks up the 50 max progress pool
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            console.error('Quiz progress update failed:', errorData);
            throw new Error(errorData.detail || `API error: ${response.status}`);
        }

        const data = await response.json();
        console.log('Quiz progress updated:', data);

        // Invalidate cache so next fetch gets fresh data
        invalidateProgressCache();
        
        // Dispatch refresh event
        window.dispatchEvent(new CustomEvent('refresh-progress', {
            detail: { uid }
        }));

        // Also dispatch quiz-generated event for dashboard
        window.dispatchEvent(new CustomEvent('quiz-generated', {
            detail: { uid, score, questions_answered: questionsAnswered, correct_count: correctCount }
        }));

        return true;
    } catch (error) {
        console.error('Failed to update quiz progress:', error);
        return false;
    }
}

export async function updateMockExamProgress(uid: string, score: number): Promise<boolean> {
    try {
        const response = await fetch(`${API_BASE_URL}/api/progress/update-mock-exam`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid, score })
        });

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        invalidateProgressCache();
        window.dispatchEvent(new CustomEvent('refresh-progress', {
            detail: { uid }
        }));

        return true;
    } catch (error) {
        console.error('Failed to update mock exam progress:', error);
        return false;
    }
}

export function invalidateProgressCache(): void {
    savePersistedState(CACHE_KEY, null);
}