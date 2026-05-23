import { getEntityManager, closeORM } from '@prm/db';
import { runMetaCollect } from '@prm/collectors';
import { loadEnv } from '@prm/config';

type MetaCommandOptions = {
  query: string;
  region?: string;
};

export async function runMetaCommand(options: MetaCommandOptions): Promise<void> {
  console.log('Starting Meta Ad Library collector...');
  console.log(`  Query: ${options.query}`);
  console.log(`  Region: ${options.region ?? 'US'}`);

  const env = loadEnv();
  const entityManager = await getEntityManager();

  try {
    const result = await runMetaCollect(
      entityManager,
      {
        query: options.query,
        region: options.region,
      },
      {
        headless: env.PLAYWRIGHT_HEADLESS,
        defaultRegion: env.DEFAULT_REGION,
      },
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
