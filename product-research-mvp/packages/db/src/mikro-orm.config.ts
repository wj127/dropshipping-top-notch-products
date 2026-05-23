import { defineConfig } from '@mikro-orm/postgresql';
import { Migrator } from '@mikro-orm/migrations';
import { loadEnv } from '@prm/config';
import { SourceRun } from './entities/SourceRun.js';
import { RawProductObservation } from './entities/RawProductObservation.js';
import { CanonicalProduct } from './entities/CanonicalProduct.js';
import { ProductAlias } from './entities/ProductAlias.js';
import { ProductSignal } from './entities/ProductSignal.js';
import { ProductScore } from './entities/ProductScore.js';
import { ProductReview } from './entities/ProductReview.js';

const env = loadEnv();

const config = defineConfig({
  clientUrl: env.DATABASE_URL,
  dbName: 'postgres',
  schema: 'public',
  entities: [
    SourceRun,
    RawProductObservation,
    CanonicalProduct,
    ProductAlias,
    ProductSignal,
    ProductScore,
    ProductReview,
  ],
  extensions: [Migrator],
  migrations: {
    path: './dist/migrations',
    pathTs: './src/migrations',
    transactional: true,
    allOrNothing: true,
  },
  schemaGenerator: {
    ignoreSchema: ['auth', 'storage', 'realtime', 'vault', 'supabase_migrations', 'extensions'],
  },
  debug: env.NODE_ENV === 'development',
});

export default config;
