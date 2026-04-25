import { Controller, Get, Post, Body, Put, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { UsuariosService } from './usuarios.service';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';

@Controller('usuarios') //decorador
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createUsuarioDto: CreateUsuarioDto) {
    return this.usuariosService.create(createUsuarioDto);
  }

  @Get()
  findAll() {
    return this.usuariosService.findAll();
  }

  @Get(':email')
  findOne(@Param('email') email: string) {
    return this.usuariosService.findOne(email);
  }

  @Put(':email')
  update(@Param('email') email: string, @Body() updateUsuarioDto: UpdateUsuarioDto) {
    return this.usuariosService.update(email, updateUsuarioDto);
  }

  @Delete(':email')
  @HttpCode(HttpStatus.OK)
  remove(@Param('email') email: string) {
    return this.usuariosService.remove(email);
  }
}
