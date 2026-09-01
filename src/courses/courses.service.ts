import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ProgressService } from '../progress/progress.service';
import {
  CourseModule,
  CourseModuleDocument,
} from './schemas/course-module.schema';
import { Exercise, ExerciseDocument } from './schemas/exercise.schema';
import { Level, LevelDocument } from './schemas/level.schema';

@Injectable()
export class CoursesService {
  constructor(
    @InjectModel(Level.name) private readonly levelModel: Model<LevelDocument>,
    @InjectModel(CourseModule.name)
    private readonly moduleModel: Model<CourseModuleDocument>,
    @InjectModel(Exercise.name)
    private readonly exerciseModel: Model<ExerciseDocument>,
    private readonly progressService: ProgressService,
  ) {}

  /** Lista de niveles con módulos y estado de bloqueo/avance del usuario. */
  async listLevels(userId: string) {
    const [levels, modules, levelProgress] = await Promise.all([
      this.levelModel.find().sort({ order: 1 }).exec(),
      this.moduleModel.find().sort({ order: 1 }).exec(),
      this.progressService.getLevelProgress(userId),
    ]);

    const counts = await this.exerciseModel.aggregate<{
      _id: string;
      count: number;
    }>([{ $group: { _id: '$moduleCode', count: { $sum: 1 } } }]);
    const exerciseCountByModule = new Map(counts.map((c) => [c._id, c.count]));
    const progressByLevel = new Map(levelProgress.map((p) => [p.levelCode, p]));

    return levels.map((level) => {
      const p = progressByLevel.get(level.code);
      return {
        ...level.toJSON(),
        isUnlocked: p?.isUnlocked ?? level.order === 1,
        isCompleted: p?.isComplete ?? false,
        progress: { completed: p?.completed ?? 0, total: p?.total ?? 0 },
        modules: modules
          .filter((m) => m.levelCode === level.code)
          .map((m) => ({
            id: m.id,
            code: m.code,
            order: m.order,
            name: m.name,
            keyConcept: m.keyConcept,
            exerciseCount: exerciseCountByModule.get(m.code) ?? 0,
          })),
      };
    });
  }

  /** Detalle de un módulo con la lista (resumida) de sus ejercicios. */
  async getModule(id: string) {
    const mod = await this.moduleModel.findById(id).exec();
    if (!mod) throw new NotFoundException('Módulo no encontrado');

    const exercises = await this.exerciseModel
      .find({ moduleCode: mod.code })
      .sort({ order: 1 })
      .exec();

    return {
      ...mod.toJSON(),
      exercises: exercises.map((e) => ({
        id: e.id,
        code: e.code,
        order: e.order,
        title: e.title,
        type: e.type,
        xp: e.xp,
      })),
    };
  }

  /** Detalle completo de un ejercicio. */
  async getExercise(id: string) {
    const exercise = await this.exerciseModel.findById(id).exec();
    if (!exercise) throw new NotFoundException('Ejercicio no encontrado');
    return exercise.toJSON();
  }
}
