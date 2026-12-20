import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ClientProxyFactory, Transport } from '@nestjs/microservices';
import { PassportModule } from '@nestjs/passport';
import { AuthResolver } from './auth/auth.resolver.js';
import { JwtStrategy } from './auth/jwt.strategy.js';
import { BooksResolver } from './books/books.resolver.js';
import { AUTH_SERVICE, BOOKS_SERVICE, LOANS_SERVICE } from './common/services.js';
import { LoansResolver } from './loans/loans.resolver.js';
import { GATEWAY_CONFIG, type GatewayConfig } from './config.js';

const here = path.dirname(fileURLToPath(import.meta.url));

export class AppModule {
  static register(config: GatewayConfig) {
    @Module({
      imports: [
        PassportModule,
        GraphQLModule.forRoot<ApolloDriverConfig>({
          driver: ApolloDriver,
          // The schema is generated from the resolvers. In development it is also written to
          // apps/gateway/schema.graphql so you can read it in the repo; in production it stays in memory.
          autoSchemaFile: process.env.NODE_ENV === 'production' ? true : path.resolve(here, '../schema.graphql'),
          sortSchema: true,
          context: ({ req }: { req: unknown }) => ({ req }),
          includeStacktraceInErrorResponses: process.env.NODE_ENV !== 'production',
        }),
      ],
      providers: [
        { provide: GATEWAY_CONFIG, useValue: config },
        {
          provide: AUTH_SERVICE,
          useFactory: () =>
            ClientProxyFactory.create({ transport: Transport.TCP, options: config.authService }),
        },
        {
          provide: BOOKS_SERVICE,
          useFactory: () =>
            ClientProxyFactory.create({ transport: Transport.TCP, options: config.booksService }),
        },
        {
          provide: LOANS_SERVICE,
          useFactory: () =>
            ClientProxyFactory.create({ transport: Transport.TCP, options: config.loansService }),
        },
        JwtStrategy,
        AuthResolver,
        BooksResolver,
        LoansResolver,
      ],
    })
    class ConfiguredAppModule {}
    return ConfiguredAppModule;
  }
}
