import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UsersService } from '../users/users.service';
import { Exercise, ExerciseDocument } from '../courses/schemas/exercise.schema';
import { Level, LevelDocument } from '../courses/schemas/level.schema';
import { Badge, BadgeDocument, BadgeRuleKind } from './schemas/badge.schema';
import {
  UserProgress,
  UserProgressDocument,
} from './schemas/user-progress.schema';
import { RecordAttemptDto } from './dto/record-attempt.dto';
import { MAX_LIVES, nextLifeAt, regenerateLives } from './lives.util';
import { computeStreak } from './streak.util';
import {
  AttemptResult,
  EarnedBadge,
  LevelProgress,
  ProgressStats,
} from './progress.types';

@Injectable()
export class ProgressService {
  constructor(
    @InjectModel(UserProgress.name)
    private readonly progressModel: Model<UserProgressDocument>,
    @InjectModel(Badge.name) private readonly badgeModel: Model<BadgeDocument>,
    @InjectModel(Exercise.name)
    private readonly exerciseModel: Model<ExerciseDocument>,
    @InjectModel(Level.name) private readonly levelModel: Model<LevelDocument>,
    private readonly usersService: UsersService,
  ) {}

  /**
   * Registra el resultado de un intento y dispara toda la gamificación:
   * XP, completado del ejercicio, vidas, racha e insignias automáticas.
   */
  async recordAttempt(
    userId: string,
    dto: RecordAttemptDto,
    now: Date = new Date(),
  ): Promise<AttemptResult> {
    const exercise = await this.exerciseModel.findById(dto.exerciseId).exec();
    if (!exercise) throw new NotFoundException('Ejercicio no encontrado');

    const user = await this.usersService.findById(userId);
    if (!user) throw new NotFoundException('Usuario no encontrado');

    const progress = await this.progressModel
      .findOneAndUpdate(
        { user: new Types.ObjectId(userId) },
        { $setOnInsert: { user: new Types.ObjectId(userId) } },
        { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
      )
      .exec();

    // --- Vidas: regeneración pasiva antes de aplicar el resultado ---
    let lives = regenerateLives(user.lives, progress.livesRefreshedAt, now);

    let xpDelta = 0;
    let exerciseCompleted = false;
    const alreadyCompleted = progress.completedExerciseCodes.includes(
      exercise.code,
    );

    if (dto.correct) {
      if (!alreadyCompleted) {
        progress.completedExerciseCodes.push(exercise.code);
        progress.correctCount += 1;
        xpDelta += xpForExercise(exercise);
        exerciseCompleted = true;
      }
    } else {
      const wasFull = lives.lives >= MAX_LIVES;
      lives = {
        lives: Math.max(0, lives.lives - 1),
        refreshedAt: wasFull ? now : lives.refreshedAt,
      };
    }

    // --- Racha diaria ---
    const streak = computeStreak(user.streak, progress.lastStreakDate, now);
    progress.lastStreakDate = streak.lastStreakDate;
    xpDelta += streak.bonusXp;

    progress.attemptCount += 1;
    progress.livesRefreshedAt = lives.refreshedAt;

    // --- Insignias automáticas ---
    const levelProgress = await this.buildLevelProgress(
      progress.completedExerciseCodes,
    );
    const newBadges = await this.awardBadges(
      progress,
      levelProgress,
      streak.streak,
      user.gender,
    );
    xpDelta += newBadges.reduce((sum, b) => sum + b.rewardXp, 0);

    await progress.save();

    const xpTotal = user.xp + xpDelta;
    await this.usersService.updateGameState(userId, {
      xp: xpTotal,
      lives: lives.lives,
      streak: streak.streak,
      lastActivityDate: now,
    });

    return {
      correct: dto.correct,
      alreadyCompleted,
      exerciseCompleted,
      xpEarned: xpDelta,
      xpTotal,
      lives: lives.lives,
      livesMax: MAX_LIVES,
      nextLifeAt: nextLifeAt(lives),
      streak: streak.streak,
      streakBonusXp: streak.bonusXp,
      newBadges,
    };
  }

  /** Estadísticas agregadas para la pantalla de perfil. */
  async getStats(
    userId: string,
    now: Date = new Date(),
  ): Promise<ProgressStats> {
    const user = await this.usersService.findById(userId);
    if (!user) throw new NotFoundException('Usuario no encontrado');

    const progress = await this.progressModel
      .findOne({ user: new Types.ObjectId(userId) })
      .exec();

    const completedCodes = progress?.completedExerciseCodes ?? [];

    // Persistimos la regeneración para que User.lives no quede obsoleto para
    // otros lectores (p. ej. GET /users/me).
    const lives = regenerateLives(user.lives, progress?.livesRefreshedAt, now);
    if (lives.lives !== user.lives) {
      await this.usersService.updateGameState(userId, { lives: lives.lives });
      if (progress) {
        progress.livesRefreshedAt = lives.refreshedAt;
        await progress.save();
      }
    }

    const [levels, exercisesTotal, badges] = await Promise.all([
      this.buildLevelProgress(completedCodes),
      this.exerciseModel.countDocuments().exec(),
      this.loadBadges(progress?.badgeCodes ?? []),
    ]);

    const exercisesCompleted = completedCodes.length;

    return {
      xp: user.xp,
      lives: lives.lives,
      livesMax: MAX_LIVES,
      nextLifeAt: nextLifeAt(lives),
      streak: user.streak,
      lastActivityDate: user.lastActivityDate ?? null,
      attempts: {
        total: progress?.attemptCount ?? 0,
        correct: progress?.correctCount ?? 0,
      },
      completion: {
        exercisesCompleted,
        exercisesTotal,
        percent:
          exercisesTotal === 0
            ? 0
            : Math.round((exercisesCompleted / exercisesTotal) * 100),
        levels,
      },
      badges,
    };
  }

  /** Estado de avance/bloqueo por nivel. Lo consume también CoursesModule. */
  async getLevelProgress(userId: string): Promise<LevelProgress[]> {
    const progress = await this.progressModel
      .findOne({ user: new Types.ObjectId(userId) })
      .exec();
    return this.buildLevelProgress(progress?.completedExerciseCodes ?? []);
  }

  // ---------------------------------------------------------------------------

  private async buildLevelProgress(
    completedCodes: string[],
  ): Promise<LevelProgress[]> {
    const levels = await this.levelModel.find().sort({ order: 1 }).exec();

    const totals = await this.exerciseModel.aggregate<{
      _id: string;
      total: number;
    }>([{ $group: { _id: '$levelCode', total: { $sum: 1 } } }]);
    const totalByLevel = new Map(totals.map((t) => [t._id, t.total]));

    let completedByLevel = new Map<string, number>();
    if (completedCodes.length > 0) {
      const rows = await this.exerciseModel
        .find({ code: { $in: completedCodes } }, 'levelCode')
        .exec();
      completedByLevel = rows.reduce((map, row) => {
        map.set(row.levelCode, (map.get(row.levelCode) ?? 0) + 1);
        return map;
      }, new Map<string, number>());
    }

    const result: LevelProgress[] = [];
    let previousComplete = true; // el primer nivel siempre está desbloqueado
    for (const level of levels) {
      const total = totalByLevel.get(level.code) ?? 0;
      const completed = completedByLevel.get(level.code) ?? 0;
      const isComplete = total > 0 && completed >= total;
      result.push({
        levelCode: level.code,
        order: level.order,
        name: level.name,
        completed,
        total,
        isComplete,
        isUnlocked: previousComplete,
      });
      previousComplete = isComplete;
    }
    return result;
  }

  private async awardBadges(
    progress: UserProgressDocument,
    levelProgress: LevelProgress[],
    streak: number,
    gender: string | undefined,
  ): Promise<EarnedBadge[]> {
    const completeByLevel = new Map(
      levelProgress.map((l) => [l.levelCode, l.isComplete]),
    );

    const candidates = await this.badgeModel
      .find({ 'rule.kind': { $ne: BadgeRuleKind.MANUAL } })
      .exec();

    const earned: EarnedBadge[] = [];
    for (const badge of candidates) {
      if (progress.badgeCodes.includes(badge.code)) continue;

      let unlocked = false;
      switch (badge.rule.kind) {
        case BadgeRuleKind.LEVEL_COMPLETE:
          unlocked = completeByLevel.get(badge.rule.levelCode ?? '') === true;
          break;
        case BadgeRuleKind.LEVEL_COMPLETE_AS_FEMALE:
          unlocked =
            gender === 'female' &&
            completeByLevel.get(badge.rule.levelCode ?? '') === true;
          break;
        case BadgeRuleKind.STREAK_DAYS:
          unlocked = streak >= (badge.rule.streakDays ?? Infinity);
          break;
      }

      if (unlocked) {
        progress.badgeCodes.push(badge.code);
        earned.push(toEarnedBadge(badge));
      }
    }
    return earned;
  }

  private async loadBadges(codes: string[]): Promise<EarnedBadge[]> {
    if (codes.length === 0) return [];
    const badges = await this.badgeModel.find({ code: { $in: codes } }).exec();
    return badges.map(toEarnedBadge);
  }
}

/**
 * XP que otorga completar un ejercicio. Los proyectos se otorgan por su tope
 * (`maxXp`) o por la suma de criterios: el piloto no tiene motor de evaluación
 * parcial.
 */
function xpForExercise(exercise: ExerciseDocument): number {
  if (exercise.xp > 0) return exercise.xp;
  if (exercise.maxXp && exercise.maxXp > 0) return exercise.maxXp;
  if (exercise.evaluationCriteria?.length) {
    return exercise.evaluationCriteria.reduce((sum, c) => sum + c.xp, 0);
  }
  return 0;
}

function toEarnedBadge(badge: BadgeDocument): EarnedBadge {
  return {
    code: badge.code,
    name: badge.name,
    category: badge.category,
    rewardXp: badge.rewardXp,
  };
}
