import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/currentUser.decorator';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UserIdParamDto } from './dto/user-id-param.dto';

/** Payload que el JwtStrategy deja en request.user. */
interface AuthUser {
  userId: string;
  email: string;
}

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  async getMe(@CurrentUser() user: AuthUser) {
    const profile = await this.usersService.findById(user.userId);
    if (!profile) throw new NotFoundException('Usuario no encontrado');
    return profile;
  }

  @Patch('me')
  updateMe(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(user.userId, dto);
  }

  // Declarado después de 'me' para que /users/me no caiga aquí.
  @Get(':id')
  getPublicProfile(@Param() { id }: UserIdParamDto) {
    return this.usersService.getPublicProfile(id);
  }
}
