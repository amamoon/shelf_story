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
    host: process.env.BOOKS_SERVICE_HOST ?? '127.0.0.1',
    port: Number(process.env.BOOKS_SERVICE_PORT ?? 4002),
  };
}

export type BooksConfig = ReturnType<typeof loadConfig>;
