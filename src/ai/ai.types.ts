/** De dónde salió la respuesta: 'ai' = Gemini; 'fallback' = contenido genérico. */
export type AiSource = 'ai' | 'fallback';

export interface PersonalizedStatement {
  prompt: string;
  personalized: boolean;
  source: AiSource;
  promptVersion?: string;
}

export interface ProgressiveHint {
  hint: string;
  level: number;
  source: AiSource;
  promptVersion?: string;
}

export type NextDifficulty = 'easier' | 'same' | 'harder';

export interface DifficultySuggestion {
  difficulty: NextDifficulty;
  rationale: string;
  accuracyPercent: number | null;
  source: AiSource;
  promptVersion?: string;
}

export interface CodeEvaluation {
  correct: boolean;
  feedback: string;
  source: AiSource;
  promptVersion?: string;
}
