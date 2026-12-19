function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}. See .env.example.`);
  }
  return value;
}

export function loadConfig() {
  return {
    port: Number(process.env.GATEWAY_PORT ?? 3000),
    jwtSecret: required('JWT_SECRET'),
    webOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
    authService: {
      host: process.env.AUTH_SERVICE_HOST ?? '127.0.0.1',
      port: Number(process.env.AUTH_SERVICE_PORT ?? 4001),
    },
    booksService: {
      host: process.env.BOOKS_SERVICE_HOST ?? '127.0.0.1',
      port: Number(process.env.BOOKS_SERVICE_PORT ?? 4002),
    },
    loansService: {
      host: process.env.LOANS_SERVICE_HOST ?? '127.0.0.1',
      port: Number(process.env.LOANS_SERVICE_PORT ?? 4003),
    },
  };
}

export type GatewayConfig = ReturnType<typeof loadConfig>;
export const GATEWAY_CONFIG = Symbol('GATEWAY_CONFIG');
