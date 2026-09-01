import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { contentToJSON } from '../../common/mongoose/to-json';

export type ExerciseDocument = HydratedDocument<Exercise>;

export enum ExerciseType {
  /** El usuario escribe/ejecuta código guiado (la mayoría del currículum). */
  GUIDED_CODE = 'guided_code',
  /** Pregunta de opción múltiple. El currículum actual no tiene ninguna. */
  MULTIPLE_CHOICE = 'multiple_choice',
  /** Proyecto final de nivel, evaluado por criterios. */
  LEVEL_PROJECT = 'level_project',
}

@Schema({ _id: false })
export class EvaluationCriterion {
  @Prop({ required: true })
  criterion: string;

  @Prop({ required: true, min: 0 })
  xp: number;
}
export const EvaluationCriterionSchema =
  SchemaFactory.createForClass(EvaluationCriterion);

@Schema({ _id: false })
export class Choice {
  @Prop({ required: true })
  text: string;

  @Prop({ default: false })
  correct: boolean;
}
export const ChoiceSchema = SchemaFactory.createForClass(Choice);

/**
 * Un ejercicio dentro de un módulo ("1.1.1"). Los campos de código/salida son
 * opcionales porque no todos los ejercicios del currículum los traen.
 */
@Schema({ collection: 'exercises', timestamps: true, toJSON: contentToJSON })
export class Exercise {
  @Prop({ required: true, unique: true })
  code: string;

  @Prop({ required: true })
  moduleCode: string;

  @Prop({ required: true })
  levelCode: string;

  @Prop({ required: true, min: 1 })
  order: number;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true, enum: Object.values(ExerciseType) })
  type: ExerciseType;

  /** Enunciado / consigna. */
  @Prop({ required: true })
  prompt: string;

  /** Código de demostración (se ejecuta para observar). */
  @Prop()
  demoCode?: string;

  /** Código base con huecos que el usuario completa. */
  @Prop()
  starterCode?: string;

  /** Solución esperada o ejemplo de solución. */
  @Prop()
  solutionCode?: string;

  /** Salida esperada en pantalla. */
  @Prop()
  expectedOutput?: string;

  /** Retroalimentación mostrada al resolver. */
  @Prop()
  feedback?: string;

  /** Requisitos/funcionalidades (proyectos). */
  @Prop({ type: [String], default: undefined })
  requirements?: string[];

  /** Conceptos que integra (proyectos). */
  @Prop({ type: [String], default: undefined })
  concepts?: string[];

  /** XP fija del ejercicio cuando el currículum la indica; 0 si no. */
  @Prop({ default: 0, min: 0 })
  xp: number;

  /** Tope de XP para proyectos evaluados ("hasta N XP"). */
  @Prop({ min: 0 })
  maxXp?: number;

  /** Desglose de evaluación para proyectos. */
  @Prop({ type: [EvaluationCriterionSchema], default: undefined })
  evaluationCriteria?: EvaluationCriterion[];

  /** Opciones para type = multiple_choice. */
  @Prop({ type: [ChoiceSchema], default: undefined })
  choices?: Choice[];
}

export const ExerciseSchema = SchemaFactory.createForClass(Exercise);
