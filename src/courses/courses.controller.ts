import { Controller, Get, Param } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/currentUser.decorator';
import { MongoIdParamDto } from '../common/dto/mongo-id-param.dto';
import { CoursesService } from './courses.service';

interface AuthUser {
  userId: string;
  email: string;
}

@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  /** Niveles con estado de bloqueo/desbloqueo según el progreso del usuario. */
  @Get('levels')
  listLevels(@CurrentUser() user: AuthUser) {
    return this.coursesService.listLevels(user.userId);
  }

  @Get('modules/:id')
  getModule(@Param() { id }: MongoIdParamDto) {
    return this.coursesService.getModule(id);
  }

  @Get('exercises/:id')
  getExercise(@Param() { id }: MongoIdParamDto) {
    return this.coursesService.getExercise(id);
  }
}
