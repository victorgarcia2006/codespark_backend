export interface LevelProgress {
  levelCode: string;
  order: number;
  name: string;
  completed: number;
  total: number;
  isComplete: boolean;
  isUnlocked: boolean;
}

export interface EarnedBadge {
  code: string;
  name: string;
  category: string;
  rewardXp: number;
}

export interface AttemptResult {
  correct: boolean;
  /** El ejercicio ya estaba completado antes de este intento. */
  alreadyCompleted: boolean;
  exerciseCompleted: boolean;
  xpEarned: number;
  xpTotal: number;
  lives: number;
  livesMax: number;
  nextLifeAt: Date | null;
  streak: number;
  streakBonusXp: number;
  newBadges: EarnedBadge[];
}

export interface ProgressStats {
  xp: number;
  lives: number;
  livesMax: number;
  nextLifeAt: Date | null;
  streak: number;
  lastActivityDate: Date | null;
  attempts: { total: number; correct: number };
  completion: {
    exercisesCompleted: number;
    exercisesTotal: number;
    percent: number;
    levels: LevelProgress[];
  };
  badges: EarnedBadge[];
}
