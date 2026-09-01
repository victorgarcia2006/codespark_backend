import { MongooseModule, getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose, { Model, Types } from 'mongoose';
import {
  Gender,
  User,
  UserDocument,
  UserSchema,
} from '../users/schemas/user.schema';
import { UsersService } from '../users/users.service';
import {
  CourseModule,
  CourseModuleSchema,
} from '../courses/schemas/course-module.schema';
import {
  Exercise,
  ExerciseDocument,
  ExerciseSchema,
} from '../courses/schemas/exercise.schema';
import { Level, LevelSchema } from '../courses/schemas/level.schema';
import { runSeed } from '../seed/seed-runner';
import { Badge, BadgeSchema } from './schemas/badge.schema';
import {
  UserProgress,
  UserProgressDocument,
  UserProgressSchema,
} from './schemas/user-progress.schema';
import { ProgressService } from './progress.service';

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const T0 = new Date('2026-05-01T09:00:00.000Z');

describe('ProgressService (mongodb-memory-server)', () => {
  let mongod: MongoMemoryServer;
  let moduleRef: TestingModule;
  let service: ProgressService;
  let users: UsersService;
  let exerciseModel: Model<ExerciseDocument>;
  let userModel: Model<UserDocument>;
  let progressModel: Model<UserProgressDocument>;

  const newUser = (gender?: Gender) =>
    users.create({
      name: 'Ana',
      email: `ana-${new Types.ObjectId()}@example.com`,
      password: 'hash',
      profession: 'Docente',
      ...(gender ? { gender } : {}),
    } as Parameters<UsersService['create']>[0]);

  const exId = async (code: string) =>
    (await exerciseModel.findOne({ code }).exec())!.id as string;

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
      providers: [ProgressService, UsersService],
    }).compile();

    service = moduleRef.get(ProgressService);
    users = moduleRef.get(UsersService);
    exerciseModel = moduleRef.get(getModelToken(Exercise.name));
    userModel = moduleRef.get(getModelToken(User.name));
    progressModel = moduleRef.get(getModelToken(UserProgress.name));

    await runSeed({
      levelModel: moduleRef.get(getModelToken(Level.name)),
      moduleModel: moduleRef.get(getModelToken(CourseModule.name)),
      exerciseModel,
      badgeModel: moduleRef.get(getModelToken(Badge.name)),
    });
  }, 60_000);

  afterAll(async () => {
    await moduleRef.close();
    await mongoose.disconnect();
    await mongod.stop();
  });

  afterEach(async () => {
    await userModel.deleteMany({});
    await progressModel.deleteMany({});
  });

  describe('recordAttempt — XP y completado', () => {
    it('un acierto otorga la XP del ejercicio una sola vez (+ bono de día 1)', async () => {
      const user = await newUser();
      const id = await exId('1.1.1'); // xp 10

      const first = await service.recordAttempt(
        user.id,
        { exerciseId: id, correct: true },
        T0,
      );
      expect(first.exerciseCompleted).toBe(true);
      expect(first.streakBonusXp).toBe(5);
      expect(first.xpEarned).toBe(15); // 10 ejercicio + 5 racha
      expect(first.xpTotal).toBe(15);

      const again = await service.recordAttempt(
        user.id,
        { exerciseId: id, correct: true },
        T0,
      );
      expect(again.alreadyCompleted).toBe(true);
      expect(again.exerciseCompleted).toBe(false);
      expect(again.xpEarned).toBe(0);
      expect(again.xpTotal).toBe(15);

      expect((await userModel.findById(user.id))!.xp).toBe(15);
    });

    it('un fallo descuenta una vida y no completa el ejercicio', async () => {
      const user = await newUser();
      const id = await exId('1.1.1');

      const res = await service.recordAttempt(
        user.id,
        { exerciseId: id, correct: false },
        T0,
      );
      expect(res.exerciseCompleted).toBe(false);
      expect(res.lives).toBe(4);
      expect(res.nextLifeAt).toEqual(new Date(T0.getTime() + 4 * HOUR));
      expect((await userModel.findById(user.id))!.lives).toBe(4);
    });

    it('la vida perdida se regenera tras 4 horas', async () => {
      const user = await newUser();
      const id = await exId('1.1.1');

      await service.recordAttempt(
        user.id,
        { exerciseId: id, correct: false },
        T0,
      );
      const later = await service.recordAttempt(
        user.id,
        { exerciseId: id, correct: false },
        new Date(T0.getTime() + 4 * HOUR),
      );
      // +1 regenerada, -1 por el nuevo fallo
      expect(later.lives).toBe(4);
    });
  });

  describe('recordAttempt — racha', () => {
    it('sube al día siguiente y se reinicia tras un hueco', async () => {
      const user = await newUser();
      const id = await exId('1.1.1');

      const d1 = await service.recordAttempt(
        user.id,
        { exerciseId: id, correct: false },
        T0,
      );
      expect(d1.streak).toBe(1);

      const d2 = await service.recordAttempt(
        user.id,
        { exerciseId: id, correct: false },
        new Date(T0.getTime() + DAY),
      );
      expect(d2.streak).toBe(2);
      expect(d2.streakBonusXp).toBe(0);

      const afterGap = await service.recordAttempt(
        user.id,
        { exerciseId: id, correct: false },
        new Date(T0.getTime() + 5 * DAY),
      );
      expect(afterGap.streak).toBe(1);
    });
  });

  describe('recordAttempt — insignias automáticas', () => {
    it('completar el nivel 1 otorga la insignia "Primera Línea"', async () => {
      const user = await newUser();
      const level1 = await exerciseModel.find({ levelCode: '1' }).exec();

      let last;
      for (const ex of level1) {
        last = await service.recordAttempt(
          user.id,
          { exerciseId: ex.id, correct: true },
          T0,
        );
      }

      expect(last!.newBadges.map((b) => b.code)).toContain(
        'level-1-primera-linea',
      );
      const stats = await service.getStats(user.id, T0);
      expect(stats.badges.map((b) => b.code)).toContain(
        'level-1-primera-linea',
      );
      expect(stats.completion.levels[0].isComplete).toBe(true);
    });

    it('una mujer que completa el nivel 3 gana "Rompiendo Estereotipos" (+200)', async () => {
      const female = await newUser(Gender.FEMALE);
      const male = await newUser(Gender.MALE);
      const level3 = await exerciseModel.find({ levelCode: '3' }).exec();

      const complete = async (userId: string) => {
        let last;
        for (const ex of level3) {
          last = await service.recordAttempt(
            userId,
            { exerciseId: ex.id, correct: true },
            T0,
          );
        }
        return last!;
      };

      const fRes = await complete(female.id);
      const mRes = await complete(male.id);

      expect(fRes.newBadges.map((b) => b.code).sort()).toEqual([
        'level-3-automatizador',
        'rompiendo-estereotipos',
      ]);
      expect(mRes.newBadges.map((b) => b.code)).toEqual([
        'level-3-automatizador',
      ]);
    });

    it('una racha de 30 días otorga "Racha Imparable"', async () => {
      const user = await newUser();
      const id = await exId('1.1.1');

      let last;
      for (let i = 0; i < 30; i++) {
        last = await service.recordAttempt(
          user.id,
          { exerciseId: id, correct: false },
          new Date(T0.getTime() + i * DAY),
        );
      }

      expect(last!.streak).toBe(30);
      expect(last!.newBadges.map((b) => b.code)).toContain('racha-imparable');
      expect(last!.streakBonusXp).toBe(200);
    });
  });

  describe('getStats', () => {
    it('estado inicial de un usuario sin actividad', async () => {
      const user = await newUser();
      const stats = await service.getStats(user.id, T0);

      expect(stats).toMatchObject({
        xp: 0,
        lives: 5,
        livesMax: 5,
        nextLifeAt: null,
        streak: 0,
        attempts: { total: 0, correct: 0 },
      });
      expect(stats.completion.exercisesTotal).toBe(26);
      expect(stats.completion.exercisesCompleted).toBe(0);
      expect(stats.completion.percent).toBe(0);
      expect(stats.completion.levels.map((l) => l.isUnlocked)).toEqual([
        true,
        false,
        false,
        false,
      ]);
      expect(stats.badges).toEqual([]);
    });

    it('refleja XP, intentos y porcentaje tras alguna actividad', async () => {
      const user = await newUser();
      await service.recordAttempt(
        user.id,
        { exerciseId: await exId('1.1.1'), correct: true },
        T0,
      );
      await service.recordAttempt(
        user.id,
        { exerciseId: await exId('1.1.2'), correct: false },
        T0,
      );

      const stats = await service.getStats(user.id, T0);
      expect(stats.attempts).toEqual({ total: 2, correct: 1 });
      expect(stats.completion.exercisesCompleted).toBe(1);
      expect(stats.xp).toBeGreaterThanOrEqual(15);
      expect(stats.lives).toBe(4);
    });
  });
});
