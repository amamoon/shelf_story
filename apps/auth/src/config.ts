function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}. See .env.example.`);
  }
  return value;
}

export function loadConfig() {
  return {
    databaseUrl: required('DATABASE_URL'),
    jwtSecret: required('JWT_SECRET'),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
    host: process.env.AUTH_SERVICE_HOST ?? '127.0.0.1',
    port: Number(process.env.AUTH_SERVICE_PORT ?? 4001),
  };
}

export type AuthConfig = ReturnType<typeof loadConfig>;
