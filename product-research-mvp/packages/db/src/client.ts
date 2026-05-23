import { MikroORM, type EntityManager } from '@mikro-orm/postgresql';
import config from './mikro-orm.config.js';

let orm: MikroORM | undefined;

export async function initORM() {
  if (orm) return orm;
  orm = await MikroORM.init(config);
  return orm;
}

export async function getEntityManager() {
  const instance = await initORM();
  return instance.em.fork();
}

export async function closeORM() {
  if (orm) {
    await orm.close(true);
    orm = undefined;
  }
}

export async function runInTransaction<T>(
  callback: (entityManager: EntityManager) => Promise<T>,
) {
  const entityManager = await getEntityManager();
  return entityManager.transactional(callback);
}
