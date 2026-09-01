import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

/**
 * Query de GET /ai/next-difficulty?accuracy=0..100
 *
 * `accuracy` es opcional: si Flutter ya calculó el % de aciertos reciente lo
 * pasa aquí; si no, el servicio lo deriva de ProgressModule.
 */
export class NextDifficultyQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  accuracy?: number;
}
