import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from '../users/users.module';
import { Exercise, ExerciseSchema } from '../courses/schemas/exercise.schema';
import { Level, LevelSchema } from '../courses/schemas/level.schema';
import { Badge, BadgeSchema } from './schemas/badge.schema';
import {
  UserProgress,
  UserProgressSchema,
} from './schemas/user-progress.schema';
import { ProgressController } from './progress.controller';
import { ProgressService } from './progress.service';

@Module({
  imports: [
    UsersModule,
    MongooseModule.forFeature([
      { name: UserProgress.name, schema: UserProgressSchema },
      { name: Badge.name, schema: BadgeSchema },
      // Solo lectura: metadatos de currículum que necesita la gamificación.
      { name: Exercise.name, schema: ExerciseSchema },
      { name: Level.name, schema: LevelSchema },
    ]),
  ],
  controllers: [ProgressController],
  providers: [ProgressService],
  exports: [ProgressService],
})
export class ProgressModule {}
