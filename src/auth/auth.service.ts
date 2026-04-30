// src/auth/auth.service.ts
import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    // Verificar si el email ya existe → 409
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('El email ya está registrado');
    }

    // Hashear contraseña con bcrypt, mínimo 10 rondas
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = await this.usersService.create({
      name: dto.name,
      email: dto.email,
      password: hashedPassword,
      profession: dto.profession,
    });

    // Generar JWT de 7 días
    const payload = { sub: user._id.toString(), email: user.email };
    const token = this.jwtService.sign(payload);

    return {
      access_token: token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        profession: user.profession,
      },
    };
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);

    // Mensaje genérico — no revela si el email existe o no
    const invalidCredentials = new UnauthorizedException(
      'Credenciales inválidas',
    );

    if (!user) throw invalidCredentials;

    const passwordMatch = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatch) throw invalidCredentials;

    // JWT con user_id y email en el payload
    const payload = { sub: user._id.toString(), email: user.email };
    const token = this.jwtService.sign(payload);

    return {
      access_token: token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        profession: user.profession,
      },
    };
  }
}
