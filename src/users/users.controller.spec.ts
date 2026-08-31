import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController', () => {
  let controller: UsersController;
  let service: jest.Mocked<
    Pick<UsersService, 'findById' | 'updateProfile' | 'getPublicProfile'>
  >;

  const authUser = {
    userId: '507f1f77bcf86cd799439011',
    email: 'ana@example.com',
  };

  beforeEach(async () => {
    service = {
      findById: jest.fn(),
      updateProfile: jest.fn(),
      getPublicProfile: jest.fn(),
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: service }],
    }).compile();

    controller = moduleRef.get(UsersController);
  });

  describe('GET /users/me', () => {
    it('devuelve el usuario del token', async () => {
      const doc = { id: authUser.userId, name: 'Ana' };
      service.findById.mockResolvedValue(doc as never);

      await expect(controller.getMe(authUser)).resolves.toBe(doc);
      expect(service.findById).toHaveBeenCalledWith(authUser.userId);
    });

    it('lanza 404 si el usuario del token ya no existe', async () => {
      service.findById.mockResolvedValue(null);
      await expect(controller.getMe(authUser)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('PATCH /users/me', () => {
    it('delega en updateProfile con el id del token', async () => {
      const dto = { name: 'Ana M.' };
      const updated = { id: authUser.userId, name: 'Ana M.' };
      service.updateProfile.mockResolvedValue(updated as never);

      await expect(controller.updateMe(authUser, dto)).resolves.toBe(updated);
      expect(service.updateProfile).toHaveBeenCalledWith(authUser.userId, dto);
    });
  });

  describe('GET /users/:id', () => {
    it('delega en getPublicProfile', async () => {
      const pub = { id: 'abc', name: 'Otro' };
      service.getPublicProfile.mockResolvedValue(pub as never);

      await expect(controller.getPublicProfile({ id: 'abc' })).resolves.toBe(
        pub,
      );
      expect(service.getPublicProfile).toHaveBeenCalledWith('abc');
    });
  });
});
