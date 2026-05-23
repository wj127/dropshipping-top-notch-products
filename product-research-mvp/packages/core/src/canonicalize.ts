import { normalizeProductName, toNormalizedKey } from './normalize.js';

export type CanonicalMatch = {
  normalizedKey: string;
  canonicalName: string;
  confidence: number;
};

/**
 * Attempts to match a raw observation title to a canonical product key.
 * For MVP, this uses exact normalized-key matching. Future versions
 * could use fuzzy matching, embeddings, or LLM-assisted resolution.
 */
export function resolveCanonicalKey(rawTitle: string): CanonicalMatch {
  const normalizedKey = toNormalizedKey(rawTitle);
  const canonicalName = normalizeProductName(rawTitle);

  return {
    normalizedKey,
    canonicalName,
    confidence: 1.0,
  };
}

/**
 * Computes a similarity score between two normalized product names.
 * Uses Jaccard coefficient on word sets.
 */
export function computeNameSimilarity(nameA: string, nameB: string): number {
  const wordsA = new Set(normalizeProductName(nameA).split(' '));
  const wordsB = new Set(normalizeProductName(nameB).split(' '));

  if (wordsA.size === 0 && wordsB.size === 0) return 1.0;
  if (wordsA.size === 0 || wordsB.size === 0) return 0.0;

  let intersectionSize = 0;
  for (const word of wordsA) {
    if (wordsB.has(word)) intersectionSize++;
  }

  const unionSize = wordsA.size + wordsB.size - intersectionSize;
  return unionSize === 0 ? 0 : intersectionSize / unionSize;
}
