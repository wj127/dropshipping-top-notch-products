import { z } from 'zod';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadDotenv } from 'dotenv';

const envFilePath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../.env',
);

loadDotenv({ path: envFilePath });

const EnvSchema = z.object({
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  NEXT_PUBLIC_API_URL: z.string().default('http://localhost:3001'),
  API_PORT: z.coerce.number().default(3001),
  WEB_PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PLAYWRIGHT_HEADLESS: z
    .string()
    .default('true')
    .transform((value) => value === 'true'),
  PLAYWRIGHT_EXECUTABLE_PATH: z.string().optional(),
  TIKTOK_CREATIVE_CENTER_BASE_URL: z
    .string()
    .default('https://ads.tiktok.com/business/creativecenter'),
  TIKTOK_AUTH_MODE: z.enum(['public', 'authenticated']).optional(),
  TIKTOK_USER_DATA_DIR: z.string().optional(),
  TIKTOK_STORAGE_STATE_PATH: z.string().optional(),
  TIKTOK_LOGIN_TIMEOUT_MS: z.coerce.number().int().nonnegative().default(0),
  TIKTOK_MAX_CARDS: z.coerce.number().int().positive().default(60),
  META_AD_LIBRARY_BASE_URL: z.string().default('https://www.facebook.com/ads/library'),
  GOOGLE_TRENDS_GEO: z.string().default('US'),
  DEFAULT_REGION: z.string().default('US'),
  DEFAULT_SCORE_VERSION: z.string().default('v1'),
});

export type Env = z.infer<typeof EnvSchema>;

let cachedEnv: Env | undefined;

export function loadEnv(): Env {
  if (cachedEnv) return cachedEnv;
  cachedEnv = EnvSchema.parse(process.env);
  return cachedEnv;
}

export function resetEnvCache(): void {
  cachedEnv = undefined;
}
