import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { PublicUserDto } from './dto/public-user.dto';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private userModel: Model<UserDocument>) {}

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email: email.toLowerCase() }).exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    if (!isValidObjectId(id)) return null;
    return this.userModel.findById(id).exec();
  }

  async create(data: {
    name: string;
    email: string;
    password: string;
    profession: string;
  }): Promise<UserDocument> {
    const user = new this.userModel(data);
    return user.save();
  }

  /** Actualiza el propio perfil. Solo los campos de UpdateProfileDto. */
  async updateProfile(
    id: string,
    dto: UpdateProfileDto,
  ): Promise<UserDocument> {
    const user = isValidObjectId(id)
      ? await this.userModel
          .findByIdAndUpdate(id, dto, {
            returnDocument: 'after',
            runValidators: true,
          })
          .exec()
      : null;

    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  /**
   * Escribe los contadores de gamificación en el documento User. Lo usa
   * ProgressModule (el "motor"), no el usuario: PATCH /users/me no los toca.
   */
  async updateGameState(
    id: string,
    state: Partial<Pick<User, 'xp' | 'lives' | 'streak' | 'lastActivityDate'>>,
  ): Promise<UserDocument> {
    const user = isValidObjectId(id)
      ? await this.userModel
          .findByIdAndUpdate(id, state, {
            returnDocument: 'after',
            runValidators: true,
          })
          .exec()
      : null;

    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  /** Perfil público de otro usuario, sin campos sensibles. */
  async getPublicProfile(id: string): Promise<PublicUserDto> {
    const user = await this.findById(id);
    if (!user) throw new NotFoundException('Usuario no encontrado');

    return {
      id: user.id,
      name: user.name,
      avatar: user.avatar,
      profession: user.profession,
      xp: user.xp,
      streak: user.streak,
      memberSince: user.get('createdAt') as Date,
    };
  }
}
