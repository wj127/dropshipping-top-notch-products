export const SourceName = {
  TIKTOK_CREATIVE_CENTER: 'TIKTOK_CREATIVE_CENTER',
  META_AD_LIBRARY: 'META_AD_LIBRARY',
  GOOGLE_TRENDS: 'GOOGLE_TRENDS',
} as const;
export type SourceName = (typeof SourceName)[keyof typeof SourceName];

export const SourceRunStatus = {
  PENDING: 'PENDING',
  RUNNING: 'RUNNING',
  SUCCEEDED: 'SUCCEEDED',
  FAILED: 'FAILED',
} as const;
export type SourceRunStatus = (typeof SourceRunStatus)[keyof typeof SourceRunStatus];

export const CanonicalProductStatus = {
  ACTIVE: 'ACTIVE',
  REJECTED: 'REJECTED',
  ARCHIVED: 'ARCHIVED',
} as const;
export type CanonicalProductStatus =
  (typeof CanonicalProductStatus)[keyof typeof CanonicalProductStatus];

export const ReviewDecision = {
  WATCHLIST: 'WATCHLIST',
  TEST: 'TEST',
  REJECT: 'REJECT',
} as const;
export type ReviewDecision = (typeof ReviewDecision)[keyof typeof ReviewDecision];

export const ObservationStatus = {
  PENDING: 'PENDING',
  RESOLVED: 'RESOLVED',
  SKIPPED: 'SKIPPED',
} as const;
export type ObservationStatus = (typeof ObservationStatus)[keyof typeof ObservationStatus];
