import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { contentToJSON } from '../../common/mongoose/to-json';

export type CourseModuleDocument = HydratedDocument<CourseModule>;

/**
 * Un módulo dentro de un nivel ("1.1", "1.2", ...). Se llama `CourseModule`
 * para no chocar con el `@Module` de NestJS; la colección es `modules`.
 */
@Schema({ collection: 'modules', timestamps: true, toJSON: contentToJSON })
export class CourseModule {
  @Prop({ required: true, unique: true })
  code: string;

  @Prop({ required: true })
  levelCode: string;

  @Prop({ required: true, min: 1 })
  order: number;

  @Prop({ required: true })
  name: string;

  @Prop()
  keyConcept: string;
}

export const CourseModuleSchema = SchemaFactory.createForClass(CourseModule);
