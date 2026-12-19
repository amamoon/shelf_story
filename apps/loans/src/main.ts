import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { Transport, type MicroserviceOptions } from '@nestjs/microservices';
import { LoansModule } from './loans.module.js';
import { loadConfig } from './config.js';
import { createDatabase, runMigrations } from './db/database.js';

async function bootstrap() {
  const config = loadConfig();
  const { db } = createDatabase(config.databaseUrl);
  await runMigrations(db);

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(LoansModule.register(config, db), {
    transport: Transport.TCP,
    options: { host: config.host, port: config.port },
  });
  await app.listen();
  new Logger('loans').log(`Loans service listening on tcp://${config.host}:${config.port}`);
}

bootstrap();
