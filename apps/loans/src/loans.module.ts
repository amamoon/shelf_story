import { Module } from '@nestjs/common';
import type { LoansConfig } from './config.js';
import { DATABASE, type LoansDatabase } from './db/database.js';
import { LoansController } from './loans.controller.js';
import { DrizzleLoansRepository, LOANS_REPOSITORY } from './loans.repository.js';
import { CLOCK, LoansService, type Clock } from './loans.service.js';

export class LoansModule {
  static register(config: LoansConfig, db: LoansDatabase) {
    const clock: Clock = { now: () => new Date(), timeZone: config.timeZone };
    @Module({
      controllers: [LoansController],
      providers: [
        LoansService,
        { provide: DATABASE, useValue: db },
        { provide: LOANS_REPOSITORY, useClass: DrizzleLoansRepository },
        { provide: CLOCK, useValue: clock },
      ],
    })
    class ConfiguredLoansModule {}
    return ConfiguredLoansModule;
  }
}
