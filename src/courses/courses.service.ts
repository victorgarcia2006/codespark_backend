import { Injectable, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Course, CourseDocument } from './schemas/course.schema';
import { Progress, ProgressDocument } from './schemas/progress.schema'; 
import { CourseResponseDto } from './dto/course-response.dto';

@Injectable()
export class CoursesService {
  constructor(
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    @InjectModel(Progress.name) private readonly progressModel: Model<ProgressDocument>,
  ) {}

  // Línea 9 corregida: Ahora es async y devuelve una Promise de tipo CourseResponseDto[]
  async getCourses(userId: string): Promise<CourseResponseDto[]> {
    try {
      // 1. Obtener y verificar la respuesta de los cursos desde la BD
      const courses: CourseDocument[] = await this.courseModel
        .find()
        .sort({ level_number: 1 }) // Mantiene el orden correcto de la secuencia
        .exec();

      if (!courses || courses.length === 0) {
        throw new NotFoundException('No se encontraron cursos en la base de datos.');
      }

      // 2. Obtener el progreso del usuario
      const userProgress = await this.progressModel
        .find({ userId })
        .exec();

      // Set optimizado para comprobar cursos completados en O(1)
      const completedCourseIds = new Set(
        userProgress.filter((p) => p.completed).map((p) => p.courseId.toString())
      );

      let foundFirstIncomplete = false;

      // 3. Mapear los documentos de Mongoose al formato CourseResponseDto
      return courses.map((course) => {
        const courseIdStr = course._id.toString();
        const isCompleted = completedCourseIds.has(courseIdStr);
        let status: 'locked' | 'in_progress' | 'completed' = 'locked';

        if (isCompleted) {
          status = 'completed';
        } else if (!foundFirstIncomplete) {
          status = 'in_progress';
          foundFirstIncomplete = true;
        } else {
          status = 'locked';
        }

        // Construcción explícita del objeto respetando el DTO final
        return {
          id: courseIdStr,
          level_number: course.level_number,
          name: course.name,
          description: course.description,
          xp_reward: course.xp_reward,
          badge: course.badge,
          status,
        };
      });

    } catch (error) {
      // Si es una excepción de NestJS (como el 404), la relanzamos intacta
      if (error instanceof NotFoundException) {
        throw error;
      }
      // Manejo seguro de errores de conexión o sintaxis de la base de datos (500)
      throw new InternalServerErrorException(
        'Error interno al procesar los cursos en la base de datos.'
      );
    }
  }
}