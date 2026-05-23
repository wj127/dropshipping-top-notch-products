import type { Page } from 'playwright';
import type { RawObservationInput } from '@prm/types';
import { ParseError } from '../shared/errors.js';

/**
 * Raw shape of a Meta Ad Library result as extracted from the page.
 */
export type MetaRawAdResult = {
  title: string;
  description?: string;
  sourceUrl?: string;
  imageUrl?: string;
  sellerName?: string;
  externalId?: string;
};

/**
 * Extracts ad results from a Meta Ad Library search page.
 * STUB: Will be implemented once page structure is inspected.
 */
export async function extractMetaAds(_page: Page): Promise<MetaRawAdResult[]> {
  // TODO: implement actual DOM extraction
  // Example approach:
  // const results = await page.$$('[data-testid="ad_library_result"]');
  // return Promise.all(results.map(extractAdData));
  return [];
}

/**
 * Transforms raw Meta ad results into internal observation DTOs.
 */
export function parseMetaAds(
  ads: MetaRawAdResult[],
  region: string,
): RawObservationInput[] {
  try {
    return ads.map((ad) => ({
      sourceName: 'META_AD_LIBRARY' as const,
      externalId: ad.externalId,
      title: ad.title,
      description: ad.description,
      sourceUrl: ad.sourceUrl,
      imageUrl: ad.imageUrl,
      sellerName: ad.sellerName,
      region,
      observedAt: new Date(),
      rawPayload: ad,
    }));
  } catch (error) {
    throw new ParseError('meta', 'Failed to parse Meta ad results', error);
  }
}
