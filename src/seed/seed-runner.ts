import { Model } from 'mongoose';
import { CourseModuleDocument } from '../courses/schemas/course-module.schema';
import { ExerciseDocument } from '../courses/schemas/exercise.schema';
import { LevelDocument } from '../courses/schemas/level.schema';
import { BadgeDocument, BadgeRuleKind } from '../progress/schemas/badge.schema';
import { CURRICULUM } from './curriculum.data';
import { BADGES } from './badges.data';

export interface SeedModels {
  levelModel: Model<LevelDocument>;
  moduleModel: Model<CourseModuleDocument>;
  exerciseModel: Model<ExerciseDocument>;
  badgeModel: Model<BadgeDocument>;
}

export interface SeedReport {
  levels: number;
  modules: number;
  exercises: number;
  badges: number;
}

/**
 * Carga el currículum y el catálogo de insignias. Idempotente: hace upsert por
 * `code`, así que correrlo varias veces no duplica nada.
 */
export async function runSeed(models: SeedModels): Promise<SeedReport> {
  const report: SeedReport = { levels: 0, modules: 0, exercises: 0, badges: 0 };

  for (const level of CURRICULUM) {
    await models.levelModel.updateOne(
      { code: level.code },
      {
        $set: {
          code: level.code,
          order: level.order,
          name: level.name,
          focus: level.focus,
          duration: level.duration,
          totalXp: level.totalXp,
          badge: level.badge,
          intro: level.intro,
        },
      },
      { upsert: true },
    );
    report.levels += 1;

    for (const mod of level.modules) {
      await models.moduleModel.updateOne(
        { code: mod.code },
        {
          $set: {
            code: mod.code,
            levelCode: level.code,
            order: mod.order,
            name: mod.name,
            keyConcept: mod.keyConcept,
          },
        },
        { upsert: true },
      );
      report.modules += 1;

      for (const ex of mod.exercises) {
        await models.exerciseModel.updateOne(
          { code: ex.code },
          {
            $set: {
              code: ex.code,
              moduleCode: mod.code,
              levelCode: level.code,
              order: ex.order,
              title: ex.title,
              type: ex.type,
              prompt: ex.prompt,
              demoCode: ex.demoCode,
              starterCode: ex.starterCode,
              solutionCode: ex.solutionCode,
              expectedOutput: ex.expectedOutput,
              feedback: ex.feedback,
              requirements: ex.requirements,
              concepts: ex.concepts,
              xp: ex.xp ?? 0,
              maxXp: ex.maxXp,
              evaluationCriteria: ex.evaluationCriteria,
            },
          },
          { upsert: true },
        );
        report.exercises += 1;
      }
    }
  }

  for (const badge of BADGES) {
    await models.badgeModel.updateOne(
      { code: badge.code },
      {
        $set: {
          code: badge.code,
          name: badge.name,
          requirement: badge.requirement,
          impact: badge.impact,
          rewardXp: badge.rewardXp ?? 0,
          category: badge.category,
          rule: badge.rule ?? { kind: BadgeRuleKind.MANUAL },
          note: badge.note,
        },
      },
      { upsert: true },
    );
    report.badges += 1;
  }

  return report;
}
