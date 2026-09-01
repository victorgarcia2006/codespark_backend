import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { contentToJSON } from '../../common/mongoose/to-json';

export type LevelDocument = HydratedDocument<Level>;

/**
 * Un nivel del currículum (1..4). Contenido fijo, cargado por el seed.
 * La relación con módulos/ejercicios se hace por `code` ("1", "1.1", "1.1.1").
 */
@Schema({ collection: 'levels', timestamps: true, toJSON: contentToJSON })
export class Level {
  @Prop({ required: true, unique: true })
  code: string;

  @Prop({ required: true, unique: true, min: 1 })
  order: number;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  focus: string;

  @Prop()
  duration: string;

  @Prop({ required: true, min: 0 })
  totalXp: number;

  @Prop({ required: true })
  badge: string;

  @Prop()
  intro: string;
}

export const LevelSchema = SchemaFactory.createForClass(Level);
