import { MongooseModule, getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose, { Model } from 'mongoose';
import {
  CourseModule,
  CourseModuleDocument,
  CourseModuleSchema,
} from '../courses/schemas/course-module.schema';
import {
  Exercise,
  ExerciseDocument,
  ExerciseSchema,
  ExerciseType,
} from '../courses/schemas/exercise.schema';
import {
  Level,
  LevelDocument,
  LevelSchema,
} from '../courses/schemas/level.schema';
import {
  Badge,
  BadgeDocument,
  BadgeRuleKind,
  BadgeSchema,
} from '../progress/schemas/badge.schema';
import { runSeed, SeedModels } from './seed-runner';

describe('runSeed (mongodb-memory-server)', () => {
  let mongod: MongoMemoryServer;
  let moduleRef: TestingModule;
  let models: SeedModels;
  let exerciseModel: Model<ExerciseDocument>;
  let badgeModel: Model<BadgeDocument>;
  let levelModel: Model<LevelDocument>;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    moduleRef = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(mongod.getUri()),
        MongooseModule.forFeature([
          { name: Level.name, schema: LevelSchema },
          { name: CourseModule.name, schema: CourseModuleSchema },
          { name: Exercise.name, schema: ExerciseSchema },
          { name: Badge.name, schema: BadgeSchema },
        ]),
      ],
    }).compile();

    levelModel = moduleRef.get(getModelToken(Level.name));
    exerciseModel = moduleRef.get(getModelToken(Exercise.name));
    badgeModel = moduleRef.get(getModelToken(Badge.name));
    models = {
      levelModel,
      moduleModel: moduleRef.get<Model<CourseModuleDocument>>(
        getModelToken(CourseModule.name),
      ),
      exerciseModel,
      badgeModel,
    };
  }, 60_000);

  afterAll(async () => {
    await moduleRef.close();
    await mongoose.disconnect();
    await mongod.stop();
  });

  it('carga los 4 niveles, 12 módulos y 26 ejercicios', async () => {
    const report = await runSeed(models);
    expect(report).toEqual({
      levels: 4,
      modules: 12,
      exercises: 26,
      badges: 17,
    });
    expect(await levelModel.countDocuments()).toBe(4);
    expect(await models.moduleModel.countDocuments()).toBe(12);
    expect(await exerciseModel.countDocuments()).toBe(26);
  });

  it('es idempotente: correrlo otra vez no duplica', async () => {
    await runSeed(models);
    await runSeed(models);
    expect(await exerciseModel.countDocuments()).toBe(26);
    expect(await badgeModel.countDocuments()).toBe(17);
  });

  it('transcribe el contenido tal cual (ejercicio 1.1.1)', async () => {
    await runSeed(models);
    const ex = await exerciseModel.findOne({ code: '1.1.1' }).exec();
    expect(ex).toBeTruthy();
    expect(ex!.type).toBe(ExerciseType.GUIDED_CODE);
    expect(ex!.solutionCode).toBe('print("Hola, soy programador")');
    expect(ex!.expectedOutput).toBe('Hola, soy programador');
    expect(ex!.xp).toBe(10);
  });

  it('conserva los `\\n` literales del código Python (ejercicio 3.3.2)', async () => {
    await runSeed(models);
    const ex = await exerciseModel.findOne({ code: '3.3.2' }).exec();
    expect(ex!.solutionCode).toContain(
      'print(f"Monto: ${monto} | Acumulado: ${total}")',
    );
    expect(ex!.solutionCode).toContain('print(f"\\nTOTAL FINAL: ${total}")');
  });

  it('marca los proyectos de nivel con su tope de XP', async () => {
    await runSeed(models);
    const projects = await exerciseModel
      .find({ type: ExerciseType.LEVEL_PROJECT })
      .sort({ code: 1 })
      .exec();
    expect(projects.map((p) => p.code)).toEqual([
      '1.4.1',
      '2.3.3',
      '3.4.1',
      '4.1.1',
    ]);
    expect(
      await exerciseModel.findOne({ code: '4.1.1' }).then((e) => e!.maxXp),
    ).toBe(2000);
  });

  it('otorga automáticamente solo las insignias con regla != MANUAL', async () => {
    await runSeed(models);
    const auto = await badgeModel
      .find({ 'rule.kind': { $ne: BadgeRuleKind.MANUAL } })
      .sort({ code: 1 })
      .exec();
    expect(auto.map((b) => b.code)).toEqual([
      'level-1-primera-linea',
      'level-2-pensador-logico',
      'level-3-automatizador',
      'level-4-programador-profesional',
      'racha-imparable',
      'rompiendo-estereotipos',
    ]);
  });
});
