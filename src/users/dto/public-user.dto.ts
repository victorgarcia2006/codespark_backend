/**
 * Forma pública del perfil (GET /users/:id): lo que un usuario puede ver de
 * otro. Nunca incluye email, gender, lives, lastActivityDate ni password.
 */
export class PublicUserDto {
  id: string;
  name: string;
  avatar: string;
  profession: string;
  xp: number;
  streak: number;
  memberSince: Date;
}
