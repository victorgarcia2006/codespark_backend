/**
 * Carga el currículum completo y el catálogo de insignias en la base.
 *
 *   npm run seed
 *
 * Idempotente (upsert por `code`): se puede correr varias veces sin duplicar.
 * Requiere MONGO_URL (y JWT_SECRET) en el entorno, igual que la app.
 */
import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { Logger } from '@nestjs/common';
import { AppModule } from '../app.module';
import { CourseModule } from '../courses/schemas/course-module.schema';
import { Exercise } from '../courses/schemas/exercise.schema';
import { Level } from '../courses/schemas/level.schema';
import { Badge } from '../progress/schemas/badge.schema';
import { runSeed } from './seed-runner';

async function bootstrap() {
  const logger = new Logger('seed');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  try {
    const report = await runSeed({
      levelModel: app.get(getModelToken(Level.name)),
      moduleModel: app.get(getModelToken(CourseModule.name)),
      exerciseModel: app.get(getModelToken(Exercise.name)),
      badgeModel: app.get(getModelToken(Badge.name)),
    });
    logger.log(
      `Seed OK — niveles: ${report.levels}, módulos: ${report.modules}, ` +
        `ejercicios: ${report.exercises}, insignias: ${report.badges}`,
    );
  } catch (err) {
    logger.error('Seed falló', err as Error);
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

bootstrap();
