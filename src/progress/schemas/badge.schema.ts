import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { contentToJSON } from '../../common/mongoose/to-json';

export type BadgeDocument = HydratedDocument<Badge>;

export enum BadgeRuleKind {
  /** Se otorga al completar todos los ejercicios del nivel `levelCode`. */
  LEVEL_COMPLETE = 'level_complete',
  /** Se otorga al alcanzar una racha de `streakDays` días. */
  STREAK_DAYS = 'streak_days',
  /** LEVEL_COMPLETE + el usuario declaró gender = female. */
  LEVEL_COMPLETE_AS_FEMALE = 'level_complete_as_female',
  /** Curado a mano / fuera del alcance del MVP (ligas, rankings mensuales). */
  MANUAL = 'manual',
}

export enum BadgeCategory {
  LEVEL = 'level',
  GENERAL = 'general',
  FEMALE_INCLUSION = 'female_inclusion',
}

@Schema({ _id: false })
export class BadgeRule {
  @Prop({ required: true, enum: Object.values(BadgeRuleKind) })
  kind: BadgeRuleKind;

  @Prop()
  levelCode?: string;

  @Prop({ min: 1 })
  streakDays?: number;
}
export const BadgeRuleSchema = SchemaFactory.createForClass(BadgeRule);

/**
 * Catálogo de insignias. El texto (`requirement`, `impact`) se carga verbatim
 * desde el documento de currículum. Solo las de `rule.kind != MANUAL` se
 * otorgan automáticamente.
 */
@Schema({ collection: 'badges', timestamps: true, toJSON: contentToJSON })
export class Badge {
  @Prop({ required: true, unique: true })
  code: string;

  @Prop({ required: true })
  name: string;

  @Prop()
  requirement?: string;

  @Prop()
  impact?: string;

  @Prop({ default: 0, min: 0 })
  rewardXp: number;

  @Prop({
    required: true,
    enum: Object.values(BadgeCategory),
    default: BadgeCategory.GENERAL,
  })
  category: BadgeCategory;

  @Prop({
    type: BadgeRuleSchema,
    default: () => ({ kind: BadgeRuleKind.MANUAL }),
  })
  rule: BadgeRule;

  @Prop()
  note?: string;
}

export const BadgeSchema = SchemaFactory.createForClass(Badge);
