import { loadEnv } from './env.js';

export type DatabaseConfig = {
  clientUrl: string;
  debug: boolean;
};

export function getDatabaseConfig(): DatabaseConfig {
  const env = loadEnv();
  return {
    clientUrl: env.DATABASE_URL,
    debug: env.NODE_ENV === 'development',
  };
}
