import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ProgressDocument = HydratedDocument<Progress>;

@Schema({ timestamps: true })
export class Progress {
  @Prop({ required: true })
  userId: string;

  // Guardamos el ID del curso como un ObjectId para mantener la integridad con la colección de cursos
  @Prop({ type: Types.ObjectId, ref: 'Course', required: true })
  courseId: Types.ObjectId;

  @Prop({ required: true, default: false })
  completed: boolean;
}

export const ProgressSchema = SchemaFactory.createForClass(Progress);

// Añadimos un índice compuesto para asegurar que un usuario solo tenga un registro de progreso por curso
ProgressSchema.index({ userId: 1, courseId: 1 }, { unique: true });