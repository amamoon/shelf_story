import 'reflect-metadata';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { loadConfig } from './config.js';

async function bootstrap() {
  const config = loadConfig();
  const app = await NestFactory.create(AppModule.register(config));
  app.enableCors({ origin: config.webOrigin });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  await app.listen(config.port);
  new Logger('gateway').log(`GraphQL gateway on http://localhost:${config.port}/graphql`);
}

bootstrap();
