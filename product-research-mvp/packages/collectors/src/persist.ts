import type { EntityManager } from '@mikro-orm/postgresql';
import { SourceRun, RawProductObservation } from '@prm/db';
import { normalizeProductName } from '@prm/core';
import type { RawObservationInput } from '@prm/types';
import type { SourceName, SourceRunStatus } from '@prm/types';
import { SourceRunStatus as SharedSourceRunStatus } from './shared/types.js';

export type PersistCollectRunInput = {
  sourceName: SourceName;
  query?: string;
  region?: string;
  category?: string;
};

/**
 * Creates a new SourceRun in PENDING state and returns it.
 */
export async function createSourceRun(
  entityManager: EntityManager,
  input: PersistCollectRunInput,
) {
  const run = entityManager.create(SourceRun, {
    sourceName: input.sourceName,
    query: input.query,
    region: input.region,
    category: input.category,
    status: SharedSourceRunStatus.PENDING,
    observationCount: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  await entityManager.persist(run).flush();
  return run;
}

/**
 * Updates a SourceRun status.
 */
export async function updateSourceRunStatus(
  entityManager: EntityManager,
  runId: string,
  status: SourceRunStatus,
  details: { observationCount?: number; errorMessage?: string } = {},
) {
  const run = await entityManager.findOneOrFail(SourceRun, { id: runId });

  run.status = status;

  if (status === SharedSourceRunStatus.RUNNING) {
    run.startedAt = new Date();
  }
  if (status === SharedSourceRunStatus.SUCCEEDED || status === SharedSourceRunStatus.FAILED) {
    run.completedAt = new Date();
  }
  if (details.observationCount !== undefined) {
    run.observationCount = details.observationCount;
  }
  if (details.errorMessage !== undefined) {
    run.errorMessage = details.errorMessage;
  }

  await entityManager.persist(run).flush();
}

/**
 * Persists an array of raw observation inputs and links them to a SourceRun.
 */
export async function persistObservations(
  entityManager: EntityManager,
  sourceRun: SourceRun,
  observations: RawObservationInput[],
) {
  const entities = observations.map((observation) => {
    return entityManager.create(RawProductObservation, {
      sourceRun,
      sourceName: observation.sourceName,
      externalId: observation.externalId,
      title: observation.title,
      description: observation.description,
      sourceUrl: observation.sourceUrl,
      imageUrl: observation.imageUrl,
      sellerName: observation.sellerName,
      region: observation.region,
      category: observation.category,
      priceText: observation.priceText,
      currency: observation.currency,
      normalizedTitle: normalizeProductName(observation.title),
      status: SharedSourceRunStatus.PENDING,
      observedAt: observation.observedAt,
      rawPayload: observation.rawPayload,
      createdAt: new Date(),
    });
  });

  await entityManager.persist(entities).flush();
  return entities;
}
