/** Ports and database used only by the end-to-end tests, so they never touch your dev data. */
export const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL ?? 'postgres://shelf:shelf@localhost:5432/shelf_story_e2e';

export const PORTS = { gateway: 5100, auth: 5101, books: 5102, loans: 5103 };
export const GATEWAY_URL = `http://127.0.0.1:${PORTS.gateway}/graphql`;

export const ADMIN = { email: 'admin@e2e.test', password: 'admin-password', name: 'Ada', group: 'E2E Family' };
export const OTHER_ADMIN = { email: 'other@e2e.test', password: 'other-password', name: 'Otto', group: 'Other Family' };

export function serviceEnv(): NodeJS.ProcessEnv {
  return {
    ...process.env,
    NODE_ENV: 'test',
    DATABASE_URL: E2E_DATABASE_URL,
    JWT_SECRET: 'e2e-secret',
    JWT_EXPIRES_IN: '1h',
    APP_TIME_ZONE: 'UTC',
    WEB_ORIGIN: 'http://localhost:5173',
    GATEWAY_PORT: String(PORTS.gateway),
    AUTH_SERVICE_HOST: '127.0.0.1',
    AUTH_SERVICE_PORT: String(PORTS.auth),
    BOOKS_SERVICE_HOST: '127.0.0.1',
    BOOKS_SERVICE_PORT: String(PORTS.books),
    LOANS_SERVICE_HOST: '127.0.0.1',
    LOANS_SERVICE_PORT: String(PORTS.loans),
  };
}
