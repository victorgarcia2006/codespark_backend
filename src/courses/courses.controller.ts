import {
  Controller,
  Get,
  UseGuards,
} from '@nestjs/common';

import { CoursesService } from './courses.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/currentUser.decorator';

@Controller('courses')
export class CoursesController {
  constructor(
    private readonly coursesService: CoursesService,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  getCourses(@CurrentUser() user: any) {
    return this.coursesService.getCourses(user.userId);
  }
}