import { NotFoundException } from '@nestjs/common';
import { MongooseModule, getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose, { Model, Types } from 'mongoose';
import { User, UserDocument, UserSchema } from '../users/schemas/user.schema';
import { UsersService } from '../users/users.service';
import { ProgressService } from '../progress/progress.service';
import { Badge, BadgeSchema } from '../progress/schemas/badge.schema';
import {
  UserProgress,
  UserProgressSchema,
} from '../progress/schemas/user-progress.schema';
import { runSeed } from '../seed/seed-runner';
import {
  CourseModule,
  CourseModuleDocument,
  CourseModuleSchema,
} from './schemas/course-module.schema';
import {
  Exercise,
  ExerciseDocument,
  ExerciseSchema,
} from './schemas/exercise.schema';
import { Level, LevelSchema } from './schemas/level.schema';
import { CoursesService } from './courses.service';

describe('CoursesService (mongodb-memory-server)', () => {
  let mongod: MongoMemoryServer;
  let moduleRef: TestingModule;
  let courses: CoursesService;
  let progress: ProgressService;
  let users: UsersService;
  let exerciseModel: Model<ExerciseDocument>;
  let moduleModel: Model<CourseModuleDocument>;
  let userId: string;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    moduleRef = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(mongod.getUri()),
        MongooseModule.forFeature([
          { name: User.name, schema: UserSchema },
          { name: UserProgress.name, schema: UserProgressSchema },
          { name: Badge.name, schema: BadgeSchema },
          { name: Level.name, schema: LevelSchema },
          { name: CourseModule.name, schema: CourseModuleSchema },
          { name: Exercise.name, schema: ExerciseSchema },
        ]),
      ],
      providers: [CoursesService, ProgressService, UsersService],
    }).compile();

    courses = moduleRef.get(CoursesService);
    progress = moduleRef.get(ProgressService);
    users = moduleRef.get(UsersService);
    exerciseModel = moduleRef.get(getModelToken(Exercise.name));
    moduleModel = moduleRef.get(getModelToken(CourseModule.name));

    await runSeed({
      levelModel: moduleRef.get(getModelToken(Level.name)),
      moduleModel,
      exerciseModel,
      badgeModel: moduleRef.get(getModelToken(Badge.name)),
    });
  }, 60_000);

  afterAll(async () => {
    await moduleRef.close();
    await mongoose.disconnect();
    await mongod.stop();
  });

  beforeEach(async () => {
    const user = await users.create({
      name: 'Ana',
      email: `ana-${new Types.ObjectId()}@example.com`,
      password: 'hash',
      profession: 'Docente',
    });
    userId = user.id;
  });

  afterEach(async () => {
    await moduleRef
      .get<Model<UserDocument>>(getModelToken(User.name))
      .deleteMany({});
    await moduleRef
      .get<Model<unknown>>(getModelToken(UserProgress.name))
      .deleteMany({});
  });

  it('listLevels: 4 niveles, solo el primero desbloqueado para un usuario nuevo', async () => {
    const levels = await courses.listLevels(userId);

    expect(levels.map((l) => l.code)).toEqual(['1', '2', '3', '4']);
    expect(levels.map((l) => l.isUnlocked)).toEqual([
      true,
      false,
      false,
      false,
    ]);
    expect(levels[0].modules.map((m) => m.code)).toEqual([
      '1.1',
      '1.2',
      '1.3',
      '1.4',
    ]);
    expect(levels[0].modules[0].exerciseCount).toBe(3);
    expect(levels[0].progress).toEqual({ completed: 0, total: 10 });
  });

  it('listLevels: completar el nivel 1 desbloquea el nivel 2', async () => {
    const level1 = await exerciseModel.find({ levelCode: '1' }).exec();
    for (const ex of level1) {
      await progress.recordAttempt(userId, {
        exerciseId: ex.id,
        correct: true,
      });
    }

    const levels = await courses.listLevels(userId);
    expect(levels[0].isCompleted).toBe(true);
    expect(levels.map((l) => l.isUnlocked)).toEqual([true, true, false, false]);
    expect(levels[0].progress).toEqual({ completed: 10, total: 10 });
  });

  it('getModule: devuelve el módulo con sus ejercicios ordenados', async () => {
    const mod = await moduleModel.findOne({ code: '1.1' }).exec();
    const detail = await courses.getModule(mod!.id);

    expect(detail.name).toBe('Haciendo que Python Hable');
    expect(detail.exercises.map((e) => e.code)).toEqual([
      '1.1.1',
      '1.1.2',
      '1.1.3',
    ]);
  });

  it('getModule / getExercise: 404 cuando el id no existe', async () => {
    const ghost = new Types.ObjectId().toString();
    await expect(courses.getModule(ghost)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(courses.getExercise(ghost)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('getExercise: devuelve el contenido completo del ejercicio', async () => {
    const ex = await exerciseModel.findOne({ code: '1.1.1' }).exec();
    const detail = await courses.getExercise(ex!.id);

    expect(detail).toMatchObject({
      code: '1.1.1',
      title: 'Tu primera línea',
      solutionCode: 'print("Hola, soy programador")',
      xp: 10,
    });
    expect(detail).not.toHaveProperty('_id');
  });
});
