import { Controller, Get, NotFoundException } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/currentUser.decorator';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  async getProfile(@CurrentUser() user: { userId: string; email: string }) {
    const profile = await this.usersService.findByEmail(user.email);

    if (!profile) throw new NotFoundException('Usuario no encontrado');

    return profile;
  }
}
