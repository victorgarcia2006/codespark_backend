import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type CourseDocument = HydratedDocument<Course>;

@Schema({ timestamps: true })
export class Course {
  @Prop({ required: true, unique: true })
  level_number: string; // Ej: "1", "2" o "Nivel 1"

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  description: string;

  @Prop({ required: true, min: 0 })
  xp_reward: number;

  @Prop({ required: true })
  badge: string;
}

export const CourseSchema = SchemaFactory.createForClass(Course);