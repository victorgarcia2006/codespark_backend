import { IsMongoId } from 'class-validator';

/** Valida el :id de rutas como GET /users/:id antes de tocar la base. */
export class UserIdParamDto {
  @IsMongoId()
  id: string;
}
