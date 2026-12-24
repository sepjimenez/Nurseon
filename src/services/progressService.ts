import { API_BASE_URL } from '../config/api.config';
import { authService } from '../features/auth/authService';
import { loadPersistedState, savePersistedState } from '../utils/persistence';
import { isBackendOfflineError, isMaintenanceStatus, MAINTENANCE_MESSAGE } from '../utils/apiError';

export interface Weakness {
  subject: string;
  percent: number;
  priority: 'critical' | 'medium' | 'low';
}

export interface UserProgress {
  totalCarePlans?: number;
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

export const initialMetrics: UserProgress = {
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
  weaknessRecommendation: '',
};
const CACHE_KEY = 'progressData';
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export async function fetchUserProgress(
  uid: string,
  forceRefresh: boolean = false,
  throwOnError: boolean = false,
): Promise<UserProgress> {
  try {
    if (!forceRefresh) {
      const cached = loadPersistedState<{
        uid: string;
        data: UserProgress;
        timestamp: number;
      } | null>(CACHE_KEY, null);

      if (cached && cached.uid === uid && Date.now() - cached.timestamp < CACHE_DURATION) {
        return cached.data;
      }
    }

    const response = await fetch(`${API_BASE_URL}/api/progress/${uid}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json', ...(await authService.authorizationHeader(uid)) },
    });

    if (isMaintenanceStatus(response.status)) {
      throw new Error(MAINTENANCE_MESSAGE);
    }

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data: UserProgress = await response.json();

    savePersistedState(CACHE_KEY, {
      uid,
      data,
      timestamp: Date.now(),
    });

    return data;
  } catch (error) {
    console.error('Progress fetch failed:', error);
    if (throwOnError) throw error;

    const offline =
      isBackendOfflineError(error) ||
      (error instanceof Error && error.message === MAINTENANCE_MESSAGE);
    return {
      ...initialMetrics,
      weaknessRecommendation: offline
        ? MAINTENANCE_MESSAGE
        : 'Progress is unavailable. Please try again later.',
    };
  }
}

export async function updateCaseStudyProgress(
  uid: string,
  difficulty: string,
  score?: number,
): Promise<{
  success: boolean;
  slotsRemaining?: number;
  caseStudyPoints?: number;
  caseProgressPercent?: number;
  reset_at?: string;
}> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/progress/update-case-study`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await authService.authorizationHeader(uid)) },
      body: JSON.stringify({ uid, difficulty, score }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || `API error: ${response.status}`);
    }

    const data = await response.json();

    invalidateProgressCache();

    window.dispatchEvent(
      new CustomEvent('refresh-progress', {
        detail: {
          uid,
          caseStudyPoints: data.case_study_points,
          caseProgressPercent: data.case_progress_percent,
          slotsRemaining: data.slots_remaining,
          reset_at: data.reset_at,
        },
      }),
    );

    return {
      success: true,
      slotsRemaining: data.slots_remaining,
      caseStudyPoints: data.case_study_points,
      caseProgressPercent: data.case_progress_percent,
      reset_at: data.reset_at,
    };
  } catch (error) {
    console.error('Failed to update case study progress:', error);
    return { success: false };
  }
}

export async function updateQuizProgress(
  uid: string,
  score: number,
  questionsAnswered: number,
  correctCount: number,
): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/progress/update-quiz`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await authService.authorizationHeader(uid)) },
      body: JSON.stringify({
        uid,
        score,
        questions_answered: questionsAnswered,
        correct_count: correctCount,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Quiz progress update failed:', errorData);
      throw new Error(errorData.detail || `API error: ${response.status}`);
    }

    invalidateProgressCache();

    window.dispatchEvent(
      new CustomEvent('refresh-progress', {
        detail: { uid },
      }),
    );

    window.dispatchEvent(
      new CustomEvent('quiz-generated', {
        detail: { uid, score, questions_answered: questionsAnswered, correct_count: correctCount },
      }),
    );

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
      headers: { 'Content-Type': 'application/json', ...(await authService.authorizationHeader(uid)) },
      body: JSON.stringify({ uid, score }),
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    invalidateProgressCache();
    window.dispatchEvent(
      new CustomEvent('refresh-progress', {
        detail: { uid },
      }),
    );

    return true;
  } catch (error) {
    console.error('Failed to update mock exam progress:', error);
    return false;
  }
}

export function invalidateProgressCache(): void {
  savePersistedState(CACHE_KEY, null);
}
