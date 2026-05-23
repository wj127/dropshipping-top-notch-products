import type { EntityManager } from '@mikro-orm/postgresql';
import type { CollectTikTokInput, CollectMetaInput } from '@prm/types';
import type { CollectorContext } from './shared/dto.js';
import { collectTikTok } from './tiktok/collector.js';
import { collectMeta } from './meta/collector.js';
import {
  createSourceRun,
  updateSourceRunStatus,
  persistObservations,
} from './persist.js';
import { SourceName, SourceRunStatus } from './shared/types.js';

/**
 * End-to-end flow for a TikTok collect run:
 * 1. Create SourceRun (PENDING)
 * 2. Mark RUNNING
 * 3. Run collector
 * 4. Persist observations
 * 5. Mark SUCCEEDED / FAILED
 */
export async function runTikTokCollect(
  entityManager: EntityManager,
  input: CollectTikTokInput,
  context: CollectorContext,
) {
  const sourceRun = await createSourceRun(entityManager, {
    sourceName: SourceName.TIKTOK_CREATIVE_CENTER,
    query: input.query,
    region: input.region,
    category: input.category,
  });

  try {
    await updateSourceRunStatus(entityManager, sourceRun.id, SourceRunStatus.RUNNING);

    const result = await collectTikTok(input, context);
    const observations = await persistObservations(entityManager, sourceRun, result.observations);

    await updateSourceRunStatus(entityManager, sourceRun.id, SourceRunStatus.SUCCEEDED, {
      observationCount: observations.length,
    });

    return {
      sourceRunId: sourceRun.id,
      observationCount: observations.length,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await updateSourceRunStatus(entityManager, sourceRun.id, SourceRunStatus.FAILED, {
      errorMessage: message,
    });

    throw error;
  }
}

/**
 * End-to-end flow for a Meta Ad Library collect run.
 */
export async function runMetaCollect(
  entityManager: EntityManager,
  input: CollectMetaInput,
  context: CollectorContext,
) {
  const sourceRun = await createSourceRun(entityManager, {
    sourceName: SourceName.META_AD_LIBRARY,
    query: input.query,
    region: input.region,
  });

  try {
    await updateSourceRunStatus(entityManager, sourceRun.id, SourceRunStatus.RUNNING);

    const result = await collectMeta(input, context);
    const observations = await persistObservations(entityManager, sourceRun, result.observations);

    await updateSourceRunStatus(entityManager, sourceRun.id, SourceRunStatus.SUCCEEDED, {
      observationCount: observations.length,
    });

    return {
      sourceRunId: sourceRun.id,
      observationCount: observations.length,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await updateSourceRunStatus(entityManager, sourceRun.id, SourceRunStatus.FAILED, {
      errorMessage: message,
    });

    throw error;
  }
}
