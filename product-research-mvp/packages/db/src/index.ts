export { initORM, getEntityManager, closeORM, runInTransaction } from './client.js';

export {
  SourceRun,
  RawProductObservation,
  CanonicalProduct,
  ProductAlias,
  ProductSignal,
  ProductScore,
  ProductReview,
} from './entities/index.js';

export { default as mikroOrmConfig } from './mikro-orm.config.js';
