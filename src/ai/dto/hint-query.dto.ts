import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

/** Query de GET /ai/exercises/:id/hint?level=1..3 */
export class HintQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(3)
  level: number;
}
