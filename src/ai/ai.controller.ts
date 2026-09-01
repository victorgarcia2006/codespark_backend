import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/currentUser.decorator';
import { MongoIdParamDto } from '../common/dto/mongo-id-param.dto';
import { UsersService } from '../users/users.service';
import { AiService } from './ai.service';
import { EvaluateCodeDto } from './dto/evaluate-code.dto';
import { HintQueryDto } from './dto/hint-query.dto';
import { NextDifficultyQueryDto } from './dto/next-difficulty-query.dto';

interface AuthUser {
  userId: string;
  email: string;
}

@Controller('ai')
export class AiController {
  constructor(
    private readonly aiService: AiService,
    private readonly usersService: UsersService,
  ) {}

  /**
   * Evalúa el código de un ejercicio guided_code (Gemini como juez tolerante).
   * Independiente de POST /progress/attempts: Flutter llama aquí primero y
   * luego pasa el `correct` a ProgressModule tal cual está.
   */
  @Post('exercises/:id/evaluate')
  async evaluate(
    @CurrentUser() user: AuthUser,
    @Param() { id }: MongoIdParamDto,
    @Body() dto: EvaluateCodeDto,
  ) {
    // La profesión (del perfil, no del token) permite evaluar contra la
    // versión personalizada del enunciado si el usuario la vio.
    const profile = await this.usersService.findById(user.userId);
    if (!profile) throw new NotFoundException('Usuario no encontrado');
    return this.aiService.evaluateGuidedCode(
      user.userId,
      id,
      dto.code,
      profile.profession,
    );
  }

  /** Enunciado del ejercicio adaptado a la profesión declarada del usuario. */
  @Get('exercises/:id/personalized-statement')
  async personalizedStatement(
    @CurrentUser() user: AuthUser,
    @Param() { id }: MongoIdParamDto,
  ) {
    const profile = await this.usersService.findById(user.userId);
    if (!profile) throw new NotFoundException('Usuario no encontrado');
    return this.aiService.personalizeStatement(
      user.userId,
      id,
      profile.profession,
    );
  }

  /** Pista progresiva (level 1..3) para cuando el usuario falla repetido. */
  @Get('exercises/:id/hint')
  hint(
    @CurrentUser() user: AuthUser,
    @Param() { id }: MongoIdParamDto,
    @Query() { level }: HintQueryDto,
  ) {
    return this.aiService.progressiveHint(user.userId, id, level);
  }

  /** Sugerencia de dificultad para el siguiente ejercicio. */
  @Get('next-difficulty')
  nextDifficulty(
    @CurrentUser() user: AuthUser,
    @Query() { accuracy }: NextDifficultyQueryDto,
  ) {
    return this.aiService.suggestNextDifficulty(user.userId, accuracy);
  }
}
