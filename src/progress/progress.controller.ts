import { Body, Controller, Get, Post } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/currentUser.decorator';
import { RecordAttemptDto } from './dto/record-attempt.dto';
import { ProgressService } from './progress.service';

interface AuthUser {
  userId: string;
  email: string;
}

@Controller('progress')
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  /** Registra un intento (correcto/incorrecto) y devuelve el nuevo estado. */
  @Post('attempts')
  recordAttempt(@CurrentUser() user: AuthUser, @Body() dto: RecordAttemptDto) {
    return this.progressService.recordAttempt(user.userId, dto);
  }

  /** Estadísticas agregadas para la pantalla de perfil. */
  @Get('me')
  getStats(@CurrentUser() user: AuthUser) {
    return this.progressService.getStats(user.userId);
  }
}
