export { collectTikTok } from './tiktok/index.js';
export {
  extractTikTokCards,
  parseTikTokCards,
  probeTikTokAuth,
  captureTikTokRequestProfile,
} from './tiktok/index.js';
export type { TikTokRawCard, TikTokAuthProbeResult, TikTokRequestProfile } from './tiktok/index.js';

export { collectMeta } from './meta/index.js';
export { extractMetaAds, parseMetaAds } from './meta/index.js';
export type { MetaRawAdResult } from './meta/index.js';

export { enrichWithGoogleTrends } from './google-trends/index.js';
export type { GoogleTrendsResult } from './google-trends/index.js';

export { runTikTokCollect, runMetaCollect } from './run-collector.js';
export { createSourceRun, updateSourceRunStatus, persistObservations } from './persist.js';

export {
  launchBrowser,
  createContext,
  createPage,
  safeClose,
  randomDelay,
  withRetry,
  CollectorError,
  BrowserLaunchError,
  PageNavigationError,
  ParseError,
} from './shared/index.js';
export type { BrowserOptions, CollectorContext, CollectorResult } from './shared/index.js';
