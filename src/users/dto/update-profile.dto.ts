import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Gender } from '../schemas/user.schema';

/**
 * Campos editables del propio perfil (PATCH /users/me).
 *
 * No incluye email/password (flujos aparte) ni xp/lives/streak/lastActivityDate
 * (los gestiona el motor de gamificación, no el usuario).
 */
export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  profession?: string;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  avatar?: string;

  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;
}
