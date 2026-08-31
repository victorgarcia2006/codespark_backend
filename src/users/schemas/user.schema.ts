// src/users/schemas/user.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

export enum Profession {
  RECURSOS_HUMANOS = 'recursos_humanos',
  ADMINISTRACION = 'administracion',
  CONTABILIDAD = 'contabilidad',
  SALUD = 'salud',
  DERECHO = 'derecho',
  ARQUITECTURA = 'arquitectura',
  EDUCACION = 'educacion',
  ARTES = 'artes',
  OTRO = 'otro',
}

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (_doc, ret: Record<string, unknown>) => {
      // Nunca exponer el hash de la contraseña en las respuestas.
      // Añadir aquí cualquier campo sensible futuro (p. ej. gender).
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

  @Prop({ required: true })
  profession: string; // enum o texto libre

  @Prop({ default: 0 })
  xp: number;

  @Prop({ default: 5 })
  lives: number;

  @Prop({ default: 0 })
  streak: number;
}

export const UserSchema = SchemaFactory.createForClass(User);
