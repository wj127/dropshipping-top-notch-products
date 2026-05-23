import { getEntityManager, closeORM } from '@prm/db';
import { runTikTokCollect } from '@prm/collectors';
import { loadEnv } from '@prm/config';
import { ensureTikTokSessionPaths, resolveTikTokSession } from './tiktok-session.js';

type TikTokCommandOptions = {
  region?: string;
  category?: string;
  query?: string;
  period?: string;
  limit?: string;
  page?: string;
  orderBy?: string;
  pageParam?: string[];
  apiParam?: string[];
};

export async function runTikTokCommand(options: TikTokCommandOptions) {
  console.log('Starting TikTok Creative Center collector...');
  console.log(`  Region: ${options.region ?? 'US'}`);
  if (options.category) console.log(`  Category: ${options.category}`);
  if (options.query) console.log(`  Query: ${options.query}`);
  if (options.period) console.log(`  Period: ${options.period} days`);
  if (options.limit) console.log(`  Limit: ${options.limit}`);
  if (options.page) console.log(`  Page: ${options.page}`);
  if (options.orderBy) console.log(`  Order by: ${options.orderBy}`);

  const env = loadEnv();
  const session = resolveTikTokSession(env);
  ensureTikTokSessionPaths(session);
  const entityManager = await getEntityManager();
  const collectorContext = {
    headless: env.PLAYWRIGHT_HEADLESS,
    defaultRegion: env.DEFAULT_REGION,
    playwrightExecutablePath: env.PLAYWRIGHT_EXECUTABLE_PATH,
    tiktokCreativeCenterBaseUrl: env.TIKTOK_CREATIVE_CENTER_BASE_URL,
    tiktokAuthMode: session.authMode,
    tiktokRequestProfilePath: session.requestProfilePath,
    tiktokUserDataDir: session.userDataDir,
    tiktokStorageStatePath: session.storageStatePath,
    tiktokLoginTimeoutMs: env.TIKTOK_LOGIN_TIMEOUT_MS,
    tiktokMaxCards: env.TIKTOK_MAX_CARDS,
  };

  try {
    const result = await runTikTokCollect(
      entityManager,
      {
        region: options.region,
        category: options.category,
        query: options.query,
        period: options.period ? Number(options.period) : undefined,
        limit: options.limit ? Number(options.limit) : undefined,
        page: options.page ? Number(options.page) : undefined,
        orderBy: options.orderBy,
        pageParams: parseKeyValueParams(options.pageParam),
        apiParams: parseKeyValueParams(options.apiParam),
      },
      collectorContext,
    );

    console.log(`\nCollection complete.`);
    console.log(`  Source Run ID: ${result.sourceRunId}`);
    console.log(`  Observations stored: ${result.observationCount}`);
  } catch (error) {
    console.error('Collection failed:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  } finally {
    await closeORM();
  }
}

function parseKeyValueParams(values: string[] | undefined): Record<string, string> | undefined {
  if (!values || values.length === 0) return undefined;

  return Object.fromEntries(
    values.map((entry) => {
      const separatorIndex = entry.indexOf('=');
      if (separatorIndex <= 0) {
        throw new Error(`Expected key=value format, received "${entry}".`);
      }

      const key = entry.slice(0, separatorIndex).trim();
      const value = entry.slice(separatorIndex + 1).trim();

      if (!key) {
        throw new Error(`Expected non-empty key in "${entry}".`);
      }

      return [key, value];
    }),
  );
}
