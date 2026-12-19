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
    host: process.env.LOANS_SERVICE_HOST ?? '127.0.0.1',
    port: Number(process.env.LOANS_SERVICE_PORT ?? 4003),
    /** Used to decide what "today" is for due dates and overdue badges. */
    timeZone: process.env.APP_TIME_ZONE ?? 'UTC',
  };
}

export type LoansConfig = ReturnType<typeof loadConfig>;
