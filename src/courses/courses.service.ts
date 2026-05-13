import { Injectable } from '@nestjs/common';
import { CourseResponseDto } from './dto/course-response.dto';
import { courses } from './data/courses.data';
import { progress } from './data/progress.data';

@Injectable()
export class CoursesService {
  getCourses(userId: string): CourseResponseDto[] {
    return courses.map((course, index) => {
      const userProgress = progress.find(
        (p) =>
          p.userId === userId &&
          p.courseId === course.id,
      );

      let status:
        | 'locked'
        | 'in_progress'
        | 'completed' = 'locked';

      // Nivel 1 siempre disponible
      if (course.id === 1) {
        status = userProgress?.completed
          ? 'completed'
          : 'in_progress';
      } else {
        const previousCourse = courses[index - 1];

        const previousProgress = progress.find(
          (p) =>
            p.userId === userId &&
            p.courseId === previousCourse.id,
        );

        const previousCompleted =
          previousProgress?.completed === true;

        if (previousCompleted) {
          status = userProgress?.completed
            ? 'completed'
            : 'in_progress';
        }
      }

      return {
        ...course,
        status,
      };
    });
  }
}