import { loadEnv } from './env.js';

export type RedisConfig = {
  url: string;
};

export function getRedisConfig(): RedisConfig {
  const env = loadEnv();
  return {
    url: env.REDIS_URL,
  };
}
