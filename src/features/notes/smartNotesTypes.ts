export const MAX_PDF_BYTES = 15 * 1024 * 1024;

export type ProcessingStage =
  | 'idle'
  | 'uploading'
  | 'extracting'
  | 'preparing_markdown'
  | 'summarizing'
  | 'saving'
  | 'completed'
  | 'failed';

export const PROCESSING_STAGES: { id: Exclude<ProcessingStage, 'idle' | 'failed'>; label: string }[] = [
  { id: 'uploading', label: 'Uploading PDF' },
  { id: 'extracting', label: 'Extracting document content' },
  { id: 'preparing_markdown', label: 'Preparing Markdown' },
  { id: 'summarizing', label: 'Generating summary' },
  { id: 'saving', label: 'Saving notes' },
  { id: 'completed', label: 'Completed' },
];

export const NOTE_SECTIONS: { key: keyof NoteSections; title: string }[] = [
  { key: 'overview', title: 'Document Overview' },
  { key: 'main_topics', title: 'Main Topics' },
  { key: 'important_concepts', title: 'Important Concepts' },
  { key: 'key_definitions', title: 'Key Definitions' },
  { key: 'detailed_explanations', title: 'Detailed Explanations' },
  { key: 'important_takeaways', title: 'Important Takeaways' },
  { key: 'quick_review', title: 'Quick Review' },
];

export interface NoteSections {
  overview: string;
  main_topics: string;
  important_concepts: string;
  key_definitions: string;
  detailed_explanations: string;
  important_takeaways: string;
  quick_review: string;
}

export interface SmartNote {
  id: string;
  document_id?: string;
  original_filename: string;
  title: string;
  custom_instruction: string;
  file_size_bytes: number;
  processing_status: ProcessingStage;
  error_message?: string | null;
  extracted_markdown: string;
  summary_markdown: string;
  summary: string;
  sections: Partial<NoteSections>;
  chunk_count: number;
  created_at: string;
  updated_at: string;
  is_cached?: boolean;
  slots_remaining?: number;
}

export interface SmartNoteHistoryItem {
  id: string;
  original_filename: string;
  title: string;
  file_size_bytes: number;
  status: ProcessingStage;
  error_message?: string | null;
  preview: string;
  chunk_count: number;
  created_at: string;
  updated_at: string;
}

export interface SmartNotesUsage {
  slots_remaining: number;
  max_limit: number;
  used: number;
  available: boolean;
  reset_at: string | null;
}

export interface StreamEvent {
  stage: ProcessingStage;
  message?: string;
  detail?: string;
  status_code?: number;
  chunk?: number;
  total_chunks?: number;
  extracted_chars?: number;
  note?: SmartNote;
  slots_remaining?: number;
}
