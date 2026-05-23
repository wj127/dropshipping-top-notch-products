import { z } from 'zod';

export const RawObservationInputSchema = z.object({
  sourceName: z.enum(['TIKTOK_CREATIVE_CENTER', 'META_AD_LIBRARY']),
  externalId: z.string().optional(),
  title: z.string().min(1),
  description: z.string().optional(),
  sourceUrl: z.string().optional(),
  imageUrl: z.string().optional(),
  sellerName: z.string().optional(),
  region: z.string().optional(),
  category: z.string().optional(),
  priceText: z.string().optional(),
  currency: z.string().optional(),
  observedAt: z.coerce.date(),
  rawPayload: z.unknown(),
});
export type RawObservationInput = z.infer<typeof RawObservationInputSchema>;

export const CollectTikTokInputSchema = z.object({
  region: z.string().optional(),
  category: z.string().optional(),
  query: z.string().optional(),
  period: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().positive().optional(),
  orderBy: z.string().min(1).optional(),
  pageParams: z.record(z.string()).optional(),
  apiParams: z.record(z.string()).optional(),
});
export type CollectTikTokInput = z.infer<typeof CollectTikTokInputSchema>;

export const CollectMetaInputSchema = z.object({
  region: z.string().optional(),
  query: z.string().min(1),
});
export type CollectMetaInput = z.infer<typeof CollectMetaInputSchema>;

export const CollectResultSchema = z.object({
  sourceRunId: z.string(),
  observationCount: z.number().int().nonnegative(),
});
export type CollectResult = z.infer<typeof CollectResultSchema>;
