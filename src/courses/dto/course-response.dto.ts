export type CourseStatus =
  | 'locked'
  | 'in_progress'
  | 'completed';

export class CourseResponseDto {
  id: number;

  name: string;

  description: string;

  totalXP: number;

  badge: string;

  status: CourseStatus;
}