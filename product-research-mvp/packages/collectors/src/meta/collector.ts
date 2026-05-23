import type { CollectMetaInput } from '@prm/types';
import type { CollectorContext, CollectorResult } from '../shared/dto.js';
import { launchBrowser, createContext, createPage, safeClose } from '../shared/browser.js';
import { randomDelay } from '../shared/throttle.js';
import { CollectorError } from '../shared/errors.js';
import { extractMetaAds, parseMetaAds } from './parser.js';

const META_AD_LIBRARY_URL = 'https://www.facebook.com/ads/library/';

export async function collectMeta(
  input: CollectMetaInput,
  context: CollectorContext,
): Promise<CollectorResult> {
  const region = input.region ?? context.defaultRegion;
  const errors: string[] = [];
  let browser;

  try {
    browser = await launchBrowser({ headless: context.headless });
    const browserContext = await createContext(browser, { headless: context.headless });
    const page = await createPage(browserContext);

    const url = buildUrl(input);
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    await randomDelay(2000, 4000);

    const rawAds = await extractMetaAds(page);
    const observations = parseMetaAds(rawAds, region);

    return { observations, errors };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    errors.push(message);

    if (error instanceof CollectorError) throw error;
    throw new CollectorError('meta', message, error);
  } finally {
    await safeClose(browser);
  }
}

function buildUrl(input: CollectMetaInput): string {
  const url = new URL(META_AD_LIBRARY_URL);

  url.searchParams.set('active_status', 'active');
  url.searchParams.set('ad_type', 'all');
  url.searchParams.set('country', input.region ?? 'US');
  url.searchParams.set('q', input.query);
  url.searchParams.set('media_type', 'all');

  return url.toString();
}
