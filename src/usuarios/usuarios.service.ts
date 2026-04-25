import { ConflictException, Injectable } from '@nestjs/common';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { InjectModel } from '@nestjs/mongoose';
import { User } from './schemas/user.schema';
import { Model } from 'mongoose';

@Injectable()
export class UsuariosService {
  constructor(@InjectModel(User.name) private userModel: Model<User>){}
  
  async create(createUsuarioDto: CreateUsuarioDto): Promise<User> {
    // Verificar si el email ya existe antes de intentar crear
    const existente = await this.userModel.findOne({ email: createUsuarioDto.email });
    if(existente) {
      throw new ConflictException(`El email ${createUsuarioDto.email} ya está registrado`);
    }

    // Crear el usuario
    const nuevoUsuario = new this.userModel(createUsuarioDto);
    return nuevoUsuario.save();
  }

  async findAll(): Promise<User[]> {
    return this.userModel.find().select('-password').exec();
  }

  async findOne(email: string): Promise<User> {
    return this.userModel.findOne({ email }).exec();
  }

  async update(email: string, updateUsuarioDto: UpdateUsuarioDto) {
    return this.userModel.findOneAndUpdate({ email }, updateUsuarioDto, { new: true }).exec();
  }

  async remove(email: string) {
    return this.userModel.findOneAndDelete({ email }).exec();
  }
}
