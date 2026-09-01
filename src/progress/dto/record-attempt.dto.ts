import { IsBoolean, IsMongoId } from 'class-validator';

/** Cuerpo de POST /progress/attempts. */
export class RecordAttemptDto {
  @IsMongoId()
  exerciseId: string;

  @IsBoolean()
  correct: boolean;
}
