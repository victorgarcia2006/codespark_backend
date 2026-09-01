import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProgressModule } from '../progress/progress.module';
import {
  CourseModule,
  CourseModuleSchema,
} from './schemas/course-module.schema';
import { Exercise, ExerciseSchema } from './schemas/exercise.schema';
import { Level, LevelSchema } from './schemas/level.schema';
import { CoursesController } from './courses.controller';
import { CoursesService } from './courses.service';

@Module({
  imports: [
    ProgressModule,
    MongooseModule.forFeature([
      { name: Level.name, schema: LevelSchema },
      { name: CourseModule.name, schema: CourseModuleSchema },
      { name: Exercise.name, schema: ExerciseSchema },
    ]),
  ],
  controllers: [CoursesController],
  providers: [CoursesService],
  exports: [CoursesService],
})
export class CoursesModule {}
