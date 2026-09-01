import { Module } from '@nestjs/common';
import { CoursesModule } from '../courses/courses.module';
import { ProgressModule } from '../progress/progress.module';
import { UsersModule } from '../users/users.module';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { GeminiClient } from './gemini.client';

/**
 * Motor adaptativo. Depende de Courses (contenido del ejercicio) y Progress
 * (% de aciertos). Nadie importa AiModule, así que no hay ciclo.
 */
@Module({
  imports: [CoursesModule, ProgressModule, UsersModule],
  controllers: [AiController],
  providers: [GeminiClient, AiService],
  exports: [AiService],
})
export class AiModule {}
