import { writeFile } from 'node:fs/promises';
import { chromium, type Route } from 'playwright';
import type { CollectTikTokInput } from '@prm/types';
import type { CollectorContext, CollectorResult } from '../shared/dto.js';
import { DEFAULT_USER_AGENT, createPage } from '../shared/browser.js';
import { BrowserLaunchError, CollectorError, PageNavigationError } from '../shared/errors.js';
import {
  buildTikTokTopAdsApiParams,
  extractTikTokCardsFromResponse,
  isTikTokSuccessPayload,
  parseTikTokCards,
  type TikTokRequestProfile,
} from './parser.js';

const DEFAULT_LIMIT = 20;
const DEFAULT_PAGE = 1;
const DEFAULT_ORDER_BY = 'for_you';
const TIKTOK_CREATIVE_CENTER_BASE_URL = 'https://ads.tiktok.com/business/creativecenter';
const TIKTOK_TOP_ADS_PATH = 'inspiration/topads/pc/en';
const TIKTOK_TOP_ADS_ROUTE_PATTERN = '**/creative_radar_api/v1/top_ads/v2/list**';
const CAPTURE_TIMEOUT_MS = 30000;

type TikTokBrowserSession = {
  browserContext: Awaited<ReturnType<typeof chromium.launchPersistentContext>>;
};

type MinimalFetchResponse = {
  ok: boolean;
  status: number;
  text(): Promise<string>;
};

type MinimalFetch = (
  input: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
  },
) => Promise<MinimalFetchResponse>;

export async function collectTikTok(
  input: CollectTikTokInput,
  context: CollectorContext,
): Promise<CollectorResult> {
  const region = input.region ?? context.defaultRegion;
  const errors: string[] = [];
  let browserSession: TikTokBrowserSession | undefined;

  try {
    if (context.tiktokAuthMode !== 'authenticated' || !context.tiktokUserDataDir) {
      throw new CollectorError(
        'tiktok',
        'TikTok collector requires a saved authenticated session. Run `prm tiktok-auth` first.',
      );
    }

    browserSession = await createTikTokBrowserSession(context);
    const page = await createPage(browserSession.browserContext);
    const capturedProfile = await captureTikTokRequestFromPage(page, input, region, context);
    const replayUrl = buildReplayUrl(capturedProfile.request.url, input, region);
    const replayHeaders = buildReplayHeaders(capturedProfile);
    const replayResult = await replayTikTokRequest(replayUrl, replayHeaders);
    const replayPayload = asObject(replayResult.body);

    if (!replayResult.ok || !isTikTokSuccessPayload(replayResult.body)) {
      throw new CollectorError(
        'tiktok',
        `TikTok Top Ads replay failed (${firstString(replayPayload?.code) ?? firstNumber(replayPayload?.code) ?? replayResult.status}). ` +
          `${firstString(replayPayload?.msg, replayPayload?.message) ?? 'Unexpected API response.'}`,
      );
    }

    const requestProfile: TikTokRequestProfile = {
      ...capturedProfile,
      replay: {
        headers: replayHeaders,
        url: replayUrl,
        response: {
          code: firstString(replayPayload?.code) ?? firstNumber(replayPayload?.code),
          message: firstString(replayPayload?.msg, replayPayload?.message),
          ok: replayResult.ok,
          status: replayResult.status,
        },
      },
    };

    if (context.tiktokRequestProfilePath) {
      await writeFile(
        context.tiktokRequestProfilePath,
        `${JSON.stringify(requestProfile, null, 2)}\n`,
        'utf-8',
      );
    }

    const rawCards = extractTikTokCardsFromResponse(replayResult.body);
    const observations = parseTikTokCards(rawCards, region);

    return { observations, errors };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    errors.push(message);

    if (error instanceof CollectorError) throw error;
    throw new CollectorError('tiktok', message, error);
  } finally {
    await browserSession?.browserContext.close();
  }
}

async function createTikTokBrowserSession(
  context: CollectorContext,
): Promise<TikTokBrowserSession> {
  try {
    const browserContext = await chromium.launchPersistentContext(context.tiktokUserDataDir!, {
      headless: context.headless,
      executablePath: context.playwrightExecutablePath,
      userAgent: DEFAULT_USER_AGENT,
      viewport: { width: 1440, height: 960 },
      locale: 'en-US',
    });

    return { browserContext };
  } catch (error) {
    throw new BrowserLaunchError('tiktok', error);
  }
}

async function captureTikTokRequestFromPage(
  page: Awaited<ReturnType<typeof createPage>>,
  input: CollectTikTokInput,
  region: string,
  context: CollectorContext,
): Promise<TikTokRequestProfile> {
  let resolveCapture: ((profile: TikTokRequestProfile) => void) | undefined;
  let rejectCapture: ((error: unknown) => void) | undefined;
  let captured = false;

  const capturePromise = new Promise<TikTokRequestProfile>((resolve, reject) => {
    resolveCapture = resolve;
    rejectCapture = reject;
  });

  const captureHandler = async (route: Route) => {
    const request = route.request();

    if (captured) {
      await route.continue();
      return;
    }

    captured = true;
    const responsePromise = page
      .waitForResponse((response) => response.url() === request.url())
      .catch(() => undefined);

    try {
      await route.continue();

      const [headers, cookies, response] = await Promise.all([
        request.allHeaders(),
        page.context().cookies([request.url()]),
        responsePromise,
      ]);

      let responseBody: unknown;
      try {
        responseBody = await response?.json();
      } catch {
        responseBody = undefined;
      }

      const payload = asObject(responseBody);

      resolveCapture?.({
        capturedAt: new Date().toISOString(),
        cookies,
        cookiesByName: Object.fromEntries(cookies.map((cookie) => [cookie.name, cookie.value])),
        cookieHeader: headers.cookie,
        pageUrl: page.url(),
        request: {
          headers,
          method: request.method(),
          url: request.url(),
        },
        response: {
          code: firstString(payload?.code) ?? firstNumber(payload?.code),
          message: firstString(payload?.msg, payload?.message),
          ok: response?.ok() ?? true,
          status: response?.status() ?? 200,
        },
      });
    } catch (error) {
      rejectCapture?.(error);
    }
  };

  await page.route(TIKTOK_TOP_ADS_ROUTE_PATTERN, captureHandler);

  try {
    const url = buildPageUrl(input, region, context.tiktokCreativeCenterBaseUrl);

    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: CAPTURE_TIMEOUT_MS });
    } catch (error) {
      throw new PageNavigationError('tiktok', url, error);
    }

    return await withTimeout(
      capturePromise,
      CAPTURE_TIMEOUT_MS,
      'Timed out waiting for TikTok Top Ads request capture.',
    );
  } finally {
    await page.unroute(TIKTOK_TOP_ADS_ROUTE_PATTERN, captureHandler);
  }
}

function buildPageUrl(
  input: CollectTikTokInput,
  region: string,
  baseUrl = TIKTOK_CREATIVE_CENTER_BASE_URL,
): string {
  const url = new URL(baseUrl);

  if (!url.pathname.includes('/inspiration/topads/')) {
    url.pathname = `${url.pathname.replace(/\/$/, '')}/${TIKTOK_TOP_ADS_PATH}`;
  }

  url.searchParams.set('s_new_connect', '0');
  url.searchParams.set('is_new_user', '0');
  url.searchParams.set('period', String(input.period ?? 30));
  url.searchParams.set('region', region);

  if (input.category) url.searchParams.set('category', input.category);
  if (input.query) url.searchParams.set('keyword', input.query);

  for (const [key, value] of Object.entries(input.pageParams ?? {})) {
    url.searchParams.set(key, value);
  }

  return url.toString();
}

function buildReplayUrl(
  capturedRequestUrl: string,
  input: CollectTikTokInput,
  region: string,
): string {
  const url = new URL(capturedRequestUrl);
  const params = buildTikTokTopAdsApiParams({
    region,
    category: input.category,
    query: input.query,
    period: input.period,
    limit: input.limit ?? DEFAULT_LIMIT,
    page: input.page ?? DEFAULT_PAGE,
    orderBy: input.orderBy ?? DEFAULT_ORDER_BY,
    apiParams: input.apiParams,
  });

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  return url.toString();
}

function buildReplayHeaders(profile: TikTokRequestProfile): Record<string, string> {
  const headers: Record<string, string> = {};
  const excludedHeaders = new Set([
    'connection',
    'content-length',
    'host',
    'if-none-match',
    'x-playwright-browser',
  ]);

  for (const [key, value] of Object.entries(profile.request.headers)) {
    if (!value || excludedHeaders.has(key.toLowerCase())) continue;
    headers[key] = value;
  }

  const cookieHeader = buildCookieHeader(profile);
  if (cookieHeader) headers.cookie = cookieHeader;
  headers.referer = profile.pageUrl;

  return headers;
}

function buildCookieHeader(profile: TikTokRequestProfile): string | undefined {
  const cookieEntries = profile.cookies
    .map((cookie) => `${cookie.name}=${cookie.value}`)
    .filter((entry) => entry.length > 1);

  if (cookieEntries.length > 0) return cookieEntries.join('; ');
  return profile.cookieHeader;
}

async function replayTikTokRequest(url: string, headers: Record<string, string>) {
  const fetchFn = (globalThis as typeof globalThis & { fetch?: MinimalFetch }).fetch;
  if (!fetchFn) {
    throw new CollectorError('tiktok', 'Global fetch is not available in this runtime.');
  }

  const response = await fetchFn(url, {
    method: 'GET',
    headers,
  });

  const text = await response.text();
  let body: unknown;

  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }

  return {
    ok: response.ok,
    status: response.status,
    body,
  };
}

async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  message: string,
): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<T>((_, reject) => {
    timeoutId = setTimeout(() => reject(new CollectorError('tiktok', message)), timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

function asObject(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function firstString(...values: unknown[]): string | undefined {
  return values
    .map((value) => {
      if (typeof value === 'string') return value.trim();
      if (typeof value === 'number' && Number.isFinite(value)) return String(value);
      return undefined;
    })
    .find((value) => value !== undefined && value.length > 0);
}

function firstNumber(...values: unknown[]): number | undefined {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim().length > 0) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) return parsed;
    }
  }

  return undefined;
}
