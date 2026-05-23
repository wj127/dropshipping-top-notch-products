/**
 * Normalizes a product title/name for deduplication matching.
 * Strips special characters, lowercases, collapses whitespace,
 * and removes common filler words.
 */
const FILLER_WORDS = new Set([
  'the',
  'a',
  'an',
  'and',
  'or',
  'for',
  'with',
  'in',
  'on',
  'of',
  'to',
  'new',
  'hot',
  'best',
  'top',
  'sale',
  'free',
  'shipping',
]);

export function normalizeProductName(rawName: string): string {
  const lower = rawName.toLowerCase().trim();

  const alphanumericOnly = lower.replace(/[^a-z0-9\s]/g, ' ');

  const words = alphanumericOnly
    .split(/\s+/)
    .filter((word) => word.length > 0 && !FILLER_WORDS.has(word));

  return words.join(' ');
}

/**
 * Generates a slug-style key from a normalized name
 * for stable comparison and unique constraint usage.
 */
export function toNormalizedKey(rawName: string): string {
  return normalizeProductName(rawName).replace(/\s+/g, '-');
}
