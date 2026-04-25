import { Schema, Prop, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

//Documento hidratado
export type UserDocument = HydratedDocument<User>;

@Schema()
export class User {
  @Prop({ required: true, trim: true })
  nombre: string;
  @Prop({ required: true, trim: true })
  email: string;
  @Prop({ required: true, trim: true })
  password: string;
}

//Generar el schema
export const UserSchema = SchemaFactory.createForClass(User);
