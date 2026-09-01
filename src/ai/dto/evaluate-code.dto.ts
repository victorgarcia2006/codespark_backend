import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/** Cuerpo de POST /ai/exercises/:id/evaluate. */
export class EvaluateCodeDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(10_000)
  code: string;
}
