// src/users/schemas/user.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

/**
 * Género declarado por el usuario. Campo OPCIONAL y SENSIBLE: solo se usa para
 * las insignias de inclusión femenina. Nunca es obligatorio y nunca se expone
 * en el perfil público de otros usuarios (GET /users/:id).
 */
export enum Gender {
  FEMALE = 'female',
  MALE = 'male',
  OTHER = 'other',
  PREFER_NOT_TO_SAY = 'prefer_not_to_say',
}

/** Tope de vidas. Se pierde 1 por respuesta incorrecta y se regenera con el tiempo. */
export const MAX_LIVES = 5;

/** Emoji por defecto para usuarios nuevos. */
export const DEFAULT_AVATAR = '🐍';

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (_doc, ret: Record<string, unknown>) => {
      // Nunca exponer el hash de la contraseña en las respuestas.
      // Añadir aquí cualquier campo sensible futuro.
      delete ret.password;
      delete ret._id;
      return ret;
    },
  },
})
export class User {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true })
  password: string;

  // Profesión declarada, TEXTO LIBRE. La personalización por IA necesita el
  // detalle real del área del usuario ("enfermería pediátrica"), no una
  // categoría cerrada, así que no se usa un enum.
  @Prop({ required: true, trim: true, minlength: 2, maxlength: 100 })
  profession: string;

  // Avatar/emoji corto.
  @Prop({ trim: true, maxlength: 16, default: DEFAULT_AVATAR })
  avatar: string;

  // XP total acumulado.
  @Prop({ default: 0, min: 0 })
  xp: number;

  // Racha actual en días consecutivos de actividad.
  @Prop({ default: 0, min: 0 })
  streak: number;

  // Fecha de la última actividad registrada (para el cálculo de racha/vidas).
  @Prop({ type: Date })
  lastActivityDate?: Date;

  // Vidas actuales, acotadas a [0, MAX_LIVES] también a nivel de schema.
  @Prop({ default: MAX_LIVES, min: 0, max: MAX_LIVES })
  lives: number;

  // Opcional y sensible: ver enum Gender.
  @Prop({ enum: Object.values(Gender), required: false })
  gender?: Gender;
}

export const UserSchema = SchemaFactory.createForClass(User);
