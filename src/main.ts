import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Aplica los decoradores de class-validator de todos los DTOs.
  // whitelist: descarta propiedades no declaradas en el DTO.
  // forbidNonWhitelisted: además responde 400 si llegan.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Piloto: se permite cualquier origen (app móvil / previews de FlutterFlow).
  // Restringir por variable de entorno cuando haya dominios fijos.
  app.enableCors();

  const config = app.get(ConfigService);
  const port = config.get<number>('PORT');
  await app.listen(port);
}
bootstrap();
