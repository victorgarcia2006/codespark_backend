import { IsMongoId } from 'class-validator';

/** Valida el :id (ObjectId) de rutas de detalle. */
export class MongoIdParamDto {
  @IsMongoId()
  id: string;
}
