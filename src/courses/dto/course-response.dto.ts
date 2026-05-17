import { IsEnum, IsNumber, IsString, IsNotEmpty, Min } from 'class-validator';

export class CourseResponseDto {
  @IsString()
  @IsNotEmpty()
  id: string;

  @IsString()
  @IsNotEmpty()
  level_number: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsNumber()
  @Min(0)
  xp_reward: number;

  @IsString()
  @IsNotEmpty()
  badge: string;

  @IsEnum(['locked', 'in_progress', 'completed'])
  status: 'locked' | 'in_progress' | 'completed';
}