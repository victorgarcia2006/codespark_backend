import { NotFoundException } from '@nestjs/common';
import { MongooseModule, getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose, { Model } from 'mongoose';
import { PublicUserDto } from './dto/public-user.dto';
import { Gender, User, UserDocument, UserSchema } from './schemas/user.schema';
import { UsersService } from './users.service';

describe('UsersService (mongodb-memory-server)', () => {
  let mongod: MongoMemoryServer;
  let moduleRef: TestingModule;
  let service: UsersService;
  let userModel: Model<UserDocument>;

  const base = {
    name: 'Ana López',
    email: 'ana@example.com',
    password: 'hashed-password-not-a-real-hash',
    profession: 'Enfermería pediátrica',
  };

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    moduleRef = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(mongod.getUri()),
        MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
      ],
      providers: [UsersService],
    }).compile();

    service = moduleRef.get(UsersService);
    userModel = moduleRef.get<Model<UserDocument>>(getModelToken(User.name));
  }, 60_000);

  afterEach(async () => {
    await userModel.deleteMany({});
  });

  afterAll(async () => {
    await moduleRef.close();
    await mongoose.disconnect();
    await mongod.stop();
  });

  describe('create()', () => {
    it('persiste con los defaults de gamificación', async () => {
      const user = await service.create(base);

      expect(user.xp).toBe(0);
      expect(user.lives).toBe(5);
      expect(user.streak).toBe(0);
      expect(user.avatar).toBe('🐍');
      expect(user.lastActivityDate).toBeUndefined();
      expect(user.gender).toBeUndefined();
    });

    it('normaliza el email a minúsculas', async () => {
      const user = await service.create({ ...base, email: 'ANA@Example.com' });
      expect(user.email).toBe('ana@example.com');
    });
  });

  describe('schema del usuario', () => {
    it('acota lives al rango [0, 5]', async () => {
      await expect(
        new userModel({ ...base, lives: 6 }).validate(),
      ).rejects.toThrow();
      await expect(
        new userModel({ ...base, lives: -1 }).validate(),
      ).rejects.toThrow();
    });

    it('rechaza una profesión demasiado corta', async () => {
      await expect(
        new userModel({ ...base, profession: 'x' }).validate(),
      ).rejects.toThrow();
    });

    it('rechaza un gender fuera del enum', async () => {
      await expect(
        new userModel({ ...base, gender: 'invalido' }).validate(),
      ).rejects.toThrow();
    });

    it('toJSON() nunca expone el hash de password ni _id', async () => {
      const user = await service.create(base);
      const json = user.toJSON() as unknown as Record<string, unknown>;

      expect(json.password).toBeUndefined();
      expect(json._id).toBeUndefined();
      expect(json.id).toEqual(expect.any(String));
      expect(JSON.stringify(user)).not.toContain(base.password);
    });
  });

  describe('updateProfile()', () => {
    it('actualiza solo los campos permitidos', async () => {
      const user = await service.create(base);

      const updated = await service.updateProfile(user.id, {
        name: 'Ana M. López',
        avatar: '🧑‍⚕️',
        gender: Gender.FEMALE,
      });

      expect(updated.name).toBe('Ana M. López');
      expect(updated.avatar).toBe('🧑‍⚕️');
      expect(updated.gender).toBe('female');
      // Campos de gamificación intactos.
      expect(updated.xp).toBe(0);
      expect(updated.lives).toBe(5);
    });

    it('lanza NotFoundException si el id no existe', async () => {
      const missingId = new mongoose.Types.ObjectId().toString();
      await expect(
        service.updateProfile(missingId, { name: 'Nadie' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('lanza NotFoundException si el id no es un ObjectId válido', async () => {
      await expect(
        service.updateProfile('no-es-un-id', { name: 'Nadie' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('getPublicProfile()', () => {
    it('devuelve solo campos públicos, sin email ni gender', async () => {
      const user = await service.create(base);
      await service.updateProfile(user.id, { gender: Gender.FEMALE });

      const pub: PublicUserDto = await service.getPublicProfile(user.id);

      expect(pub).toEqual({
        id: user.id,
        name: 'Ana López',
        avatar: '🐍',
        profession: 'Enfermería pediátrica',
        xp: 0,
        streak: 0,
        memberSince: expect.any(Date),
      });
      const leaked = pub as unknown as Record<string, unknown>;
      expect(leaked.email).toBeUndefined();
      expect(leaked.gender).toBeUndefined();
      expect(leaked.password).toBeUndefined();
      expect(leaked.lives).toBeUndefined();
    });

    it('lanza NotFoundException si el usuario no existe', async () => {
      const missingId = new mongoose.Types.ObjectId().toString();
      await expect(service.getPublicProfile(missingId)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });
});
