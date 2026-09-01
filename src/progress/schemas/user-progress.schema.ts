import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { contentToJSON } from '../../common/mongoose/to-json';

export type UserProgressDocument = HydratedDocument<UserProgress>;

/**
 * Estado de gamificación por usuario que NO vive en el documento User.
 *
 * Los contadores "de pantalla" (xp, lives, streak, lastActivityDate) siguen en
 * `User` (Fase 1); aquí guardamos el detalle que mueve el motor: qué ejercicios
 * se completaron, qué insignias se ganaron y los anclajes de tiempo para la
 * regeneración de vidas y el cálculo de racha.
 */
@Schema({
  collection: 'user_progress',
  timestamps: true,
  toJSON: contentToJSON,
})
export class UserProgress {
  @Prop({ required: true, unique: true, index: true, ref: 'User' })
  user: Types.ObjectId;

  @Prop({ type: [String], default: [] })
  completedExerciseCodes: string[];

  @Prop({ type: [String], default: [] })
  badgeCodes: string[];

  /** Anclaje para la regeneración de 1 vida cada 4 horas. */
  @Prop({ type: Date })
  livesRefreshedAt?: Date;

  /** Fecha (día) que cuenta para la racha actual. */
  @Prop({ type: Date })
  lastStreakDate?: Date;

  @Prop({ default: 0, min: 0 })
  attemptCount: number;

  @Prop({ default: 0, min: 0 })
  correctCount: number;
}

export const UserProgressSchema = SchemaFactory.createForClass(UserProgress);
