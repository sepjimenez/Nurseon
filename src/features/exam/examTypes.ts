import type { Weakness } from '../../services/progressService';

export const MIN_EXAM_QUESTIONS = 1;
export const MAX_EXAM_QUESTIONS = 50;
export const QUESTION_COUNT_PRESETS = [10, 25, 50] as const;

export type ExamChoice = 'A' | 'B' | 'C' | 'D';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type ExamStatus = 'in_progress' | 'completed' | 'expired';

export interface SubjectInfo {
  name: string;
  count: number;
  topics: string[];
}

export interface ExamCatalog {
  max_questions: number;
  min_questions: number;
  min_duration_minutes: number;
  max_duration_minutes: number;
  passing_percentage: number;
  total_questions: number;
  subjects: SubjectInfo[];
  difficulty_counts: Record<DifficultyLevel, number>;
  topic_counts: Record<string, number>;
}

export interface DifficultyDistribution {
  easy: number;
  medium: number;
  hard: number;
}

export interface ExamConfigPayload {
  question_count: number;
  subjects: string[];
  topics: string[];
  difficulty_distribution: DifficultyDistribution | null;
  duration_minutes: number;
}

export interface ExamQuestion {
  id: string;
  position: number;
  subject: string;
  topic: string;
  difficulty: DifficultyLevel;
  question: string;
  options: Record<ExamChoice, string>;
  selected_answer: ExamChoice | null;
  correct_answer?: ExamChoice;
  rationale?: string;
  is_correct?: boolean;
}

export interface ExamScore {
  correct: number;
  total: number;
  percentage: number;
}

export interface ExamSession {
  session_id: string;
  exam_status: ExamStatus;
  question_count: number;
  duration_seconds: number;
  subjects: string[];
  topics: string[];
  difficulty_distribution: Partial<DifficultyDistribution>;
  started_at: string;
  expires_at: string;
  completed_at: string | null;
  saved_answers: Record<string, ExamChoice>;
  questions: ExamQuestion[];
  score?: ExamScore;
  passed?: boolean;
  weak_areas?: Weakness[];
  recommendation?: string;
}

export interface ExamHistoryItem {
  session_id: string;
  exam_status: ExamStatus;
  question_count: number;
  duration_seconds: number;
  subjects: string[];
  topics: string[];
  difficulty_distribution: Partial<DifficultyDistribution>;
  started_at: string;
  expires_at: string;
  completed_at: string | null;
  score: ExamScore;
  passed: boolean;
}
