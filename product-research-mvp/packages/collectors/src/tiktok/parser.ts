import type { Page, Cookie } from 'playwright';
import type { RawObservationInput } from '@prm/types';
import { ParseError } from '../shared/errors.js';
import { SourceName } from '../shared/types.js';

const DEFAULT_PERIOD_DAYS = 30;
const DEFAULT_LIMIT = 20;
const DEFAULT_ORDER_BY = 'for_you';
const TIKTOK_TOP_ADS_API_PATH = '/creative_radar_api/v1/top_ads/v2/list';
const TIKTOK_TOP_ADS_DETAIL_BASE = 'https://ads.tiktok.com/business/creativecenter/topads';

export type TikTokRawCard = {
  title: string;
  description?: string;
  sourceUrl?: string;
  imageUrl?: string;
  videoUrl?: string;
  sellerName?: string;
  category?: string;
  externalId?: string;
  materialId?: string;
  videoId?: string;
  objective?: string;
  region?: string;
  countryCode?: string;
  durationSeconds?: number;
  metrics?: Record<string, number>;
  rawPayload?: unknown;
};

export type TikTokExtractOptions = {
  region?: string;
  category?: string;
  query?: string;
  period?: number;
  limit?: number;
  page?: number;
  orderBy?: string;
  apiParams?: Record<string, string>;
};

export type TikTokAuthProbeResult = {
  authorized: boolean;
  code?: number | string;
  message?: string;
  status: number;
};

export type TikTokRequestProfile = {
  capturedAt: string;
  cookies: Cookie[];
  cookiesByName: Record<string, string>;
  cookieHeader?: string;
  pageUrl: string;
  request: {
    headers: Record<string, string>;
    method: string;
    url: string;
  };
  response: {
    code?: number | string;
    message?: string;
    ok: boolean;
    status: number;
  };
  replay?: {
    headers?: Record<string, string>;
    url?: string;
    response?: {
      code?: number | string;
      message?: string;
      ok: boolean;
      status: number;
    };
  };
};

export async function extractTikTokCards(
  page: Page,
  options: TikTokExtractOptions = {},
): Promise<TikTokRawCard[]> {
  try {
    const url = buildTikTokTopAdsApiUrl(page.url(), options);
    const result = await browserFetch(page, url);
    if (!result.ok || !isTikTokSuccessPayload(result.body)) return [];
    return extractTikTokCardsFromResponse(result.body);
  } catch (error) {
    throw new ParseError('tiktok', 'Failed to extract TikTok cards', error);
  }
}

export async function probeTikTokAuth(
  page: Page,
  options: TikTokExtractOptions = {},
): Promise<TikTokAuthProbeResult> {
  const url = buildTikTokTopAdsApiUrl(page.url(), { ...options, limit: 1, page: 1 });
  const result = await browserFetch(page, url);
  const payload = asObject(result.body);

  return {
    authorized: result.ok && isTikTokSuccessPayload(result.body),
    code: payload ? firstString(payload.code) ?? firstNumber(payload.code) : undefined,
    message: payload ? firstString(payload.msg, payload.message) : undefined,
    status: result.status,
  };
}

export async function captureTikTokRequestProfile(
  page: Page,
  options: TikTokExtractOptions = {},
): Promise<TikTokRequestProfile> {
  const url = buildTikTokTopAdsApiUrl(page.url(), options);
  const requestPromise = page.waitForRequest((request) => request.url() === url);
  const responsePromise = page.waitForResponse((response) => response.url() === url);
  const result = await browserFetch(page, url);
  const request = await requestPromise;
  const response = await responsePromise.catch(() => undefined);

  const [headers, cookies] = await Promise.all([
    request.allHeaders(),
    page.context().cookies([url]),
  ]);

  let responseBody: unknown;
  try {
    responseBody = await response?.json();
  } catch {
    responseBody = undefined;
  }

  const payload = asObject(responseBody) ?? asObject(result.body);

  return {
    capturedAt: new Date().toISOString(),
    cookies,
    cookiesByName: Object.fromEntries(cookies.map((cookie) => [cookie.name, cookie.value])),
    cookieHeader: headers.cookie,
    pageUrl: page.url(),
    request: {
      headers,
      method: request.method(),
      url,
    },
    response: {
      code: payload ? firstString(payload.code) ?? firstNumber(payload.code) : undefined,
      message: payload ? firstString(payload.msg, payload.message) : undefined,
      ok: response?.ok() ?? result.ok,
      status: response?.status() ?? result.status,
    },
  };
}

export function buildTikTokTopAdsApiUrl(
  baseUrlOrCurrentPageUrl: string,
  options: TikTokExtractOptions = {},
): string {
  const origin = baseUrlOrCurrentPageUrl.startsWith('http')
    ? new URL(baseUrlOrCurrentPageUrl).origin
    : 'https://ads.tiktok.com';
  const url = new URL(TIKTOK_TOP_ADS_API_PATH, origin);

  for (const [key, value] of Object.entries(buildTikTokTopAdsApiParams(options))) {
    url.searchParams.set(key, value);
  }

  return url.toString();
}

export function buildTikTokTopAdsApiParams(
  options: TikTokExtractOptions = {},
): Record<string, string> {
  const params: Record<string, string> = {
    period: String(options.period ?? DEFAULT_PERIOD_DAYS),
    page: String(options.page ?? 1),
    limit: String(options.limit ?? DEFAULT_LIMIT),
    order_by: options.orderBy ?? DEFAULT_ORDER_BY,
    country_code: options.region ?? '',
  };

  if (options.query) params.keyword = options.query;
  if (options.category) params.category = options.category;

  for (const [key, value] of Object.entries(options.apiParams ?? {})) {
    params[key] = value;
  }

  return params;
}

export function extractTikTokCardsFromResponse(payload: unknown): TikTokRawCard[] {
  return dedupeCards(extractMaterials(payload).map(normalizeTikTokMaterial));
}

export function isTikTokSuccessPayload(value: unknown): boolean {
  if (!isObject(value)) return false;

  const code = value.code ?? value.statusCode;
  return code === 0 || code === '0';
}

export function parseTikTokCards(cards: TikTokRawCard[], region: string): RawObservationInput[] {
  try {
    return cards
      .filter((card) => card.title.trim().length > 0)
      .map((card) => ({
        sourceName: SourceName.TIKTOK_CREATIVE_CENTER,
        externalId: card.externalId,
        title: card.title,
        description: card.description,
        sourceUrl: card.sourceUrl,
        imageUrl: card.imageUrl,
        sellerName: card.sellerName,
        category: card.category,
        region: card.region ?? card.countryCode ?? region,
        observedAt: new Date(),
        rawPayload: card.rawPayload ?? card,
      }));
  } catch (error) {
    throw new ParseError('tiktok', 'Failed to parse TikTok cards', error);
  }
}

async function browserFetch(page: Page, url: string) {
  return page.evaluate(async (fetchUrl) => {
    const response = await fetch(fetchUrl, { credentials: 'include' });
    let body: unknown;

    try {
      body = await response.json();
    } catch {
      body = undefined;
    }

    return { ok: response.ok, status: response.status, body };
  }, url);
}

function extractMaterials(value: unknown): Record<string, unknown>[] {
  const materials: Record<string, unknown>[] = [];
  const seen = new Set<string>();

  walkJson(value, (candidate) => {
    if (!Array.isArray(candidate) || !candidate.some(looksLikeTikTokMaterial)) return;

    candidate
      .filter(looksLikeTikTokMaterial)
      .forEach((material) => {
        const id = firstString(
          material.id,
          material.materialId,
          material.material_id,
          material.vid,
          material.video_id,
        );

        if (id && seen.has(id)) return;
        if (id) seen.add(id);
        materials.push(material);
      });
  });

  return materials;
}

function walkJson(
  value: unknown,
  visit: (candidate: unknown) => void,
  depth = 0,
): void {
  if (depth > 8 || value === null || value === undefined) return;

  visit(value);

  if (Array.isArray(value)) {
    value.forEach((item) => walkJson(item, visit, depth + 1));
    return;
  }

  if (!isObject(value)) return;
  Object.values(value).forEach((item) => walkJson(item, visit, depth + 1));
}

function looksLikeTikTokMaterial(value: unknown): value is Record<string, unknown> {
  if (!isObject(value)) return false;

  return Boolean(
    value.id ??
      value.materialId ??
      value.material_id ??
      value.vid ??
      value.video_id ??
      value.bestTitle ??
      value.adTitle ??
      value.ad_title ??
      value.videoInfo ??
      value.video_info,
  );
}

function normalizeTikTokMaterial(material: Record<string, unknown>): TikTokRawCard {
  const videoInfo = asObject(material.videoInfo) ?? asObject(material.video_info);
  const materialId =
    firstString(material.id, material.materialId, material.material_id) ??
    firstString(material.vid, material.video_id);
  const videoId = firstString(material.vid, material.video_id, videoInfo?.vid, videoInfo?.video_id);
  const titleList = toStringArray(material.title);
  const title =
    firstString(
      material.bestTitle,
      material.adTitle,
      material.ad_title,
      material.name,
      material.title,
      firstNonEmpty(titleList),
      material.text,
    ) ?? `TikTok Top Ad ${materialId ?? videoId ?? 'unknown'}`;
  const description = firstString(
    material.description,
    material.desc,
    material.ad_description,
    titleList.filter((item) => item !== title).join(' | '),
  );
  const sourceUrl = materialId ? `${TIKTOK_TOP_ADS_DETAIL_BASE}/${materialId}/pc/en` : undefined;
  const imageUrl = firstString(
    material.coverUri,
    material.cover,
    videoInfo?.cover,
    readNestedString(material, ['image', 'url']),
    readNestedString(material, ['coverInfo', 'url']),
  );

  return {
    title,
    description,
    sourceUrl,
    imageUrl,
    videoUrl: pickVideoUrl(videoInfo?.videoUrl ?? videoInfo?.video_url),
    sellerName: firstString(
      material.advertiserName,
      material.advertiser_name,
      material.brandName,
      material.brand_name,
      material.sellerName,
      material.seller_name,
      material.accountName,
      material.account_name,
      material.author,
      readNestedString(material, ['advertiser', 'name']),
    ),
    category: firstString(
      readNestedString(material, ['industryInfo', 'label']),
      readNestedString(material, ['industry', 'label']),
      material.industryKey,
      material.industry_key,
      material.category,
    ),
    externalId: materialId ?? videoId,
    materialId,
    videoId,
    objective: firstString(
      readNestedString(material, ['objective', 'label']),
      material.objective,
      material.objectiveKey,
      material.objective_key,
    ),
    region: firstString(material.region, material.countryCode, material.country_code),
    countryCode: firstString(material.countryCode, material.country_code, material.region),
    durationSeconds: firstNumber(videoInfo?.duration, material.duration),
    metrics: normalizeMetrics(asObject(material.metrics) ?? extractTopLevelMetrics(material)),
    rawPayload: material,
  };
}

function dedupeCards(cards: TikTokRawCard[]): TikTokRawCard[] {
  const seen = new Set<string>();

  return cards.filter((card) => {
    const key =
      card.externalId ??
      card.materialId ??
      card.videoId ??
      card.sourceUrl ??
      card.title;

    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function extractTopLevelMetrics(material: Record<string, unknown>): Record<string, unknown> | undefined {
  const metricKeys = ['cost', 'ctr', 'impression', 'click', 'like', 'share', 'comment'];
  const entries = metricKeys
    .map((key) => [key, material[key]] as const)
    .filter((entry) => firstNumber(entry[1]) !== undefined);

  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

function normalizeMetrics(value: Record<string, unknown> | undefined): Record<string, number> | undefined {
  if (!value) return undefined;

  const metrics = Object.fromEntries(
    Object.entries(value)
      .map(([key, metric]) => [key, firstNumber(metric)] as const)
      .filter((entry): entry is [string, number] => typeof entry[1] === 'number'),
  );

  return Object.keys(metrics).length > 0 ? metrics : undefined;
}

function pickVideoUrl(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (!isObject(value)) return undefined;

  const preferredKeys = ['1080p', '1080P', '720p', '720P', '540p', '540P', '480p', '480P', '360p', '360P'];
  const preferred = preferredKeys
    .map((key) => firstString(value[key]))
    .find((url) => url !== undefined);

  return preferred ?? firstString(...Object.values(value));
}

function readNestedString(value: unknown, path: string[]): string | undefined {
  let current: unknown = value;

  for (const key of path) {
    if (!isObject(current)) return undefined;
    current = current[key];
  }

  return firstString(current);
}

function asObject(value: unknown): Record<string, unknown> | undefined {
  return isObject(value) ? value : undefined;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => firstString(item))
      .filter((item): item is string => item !== undefined);
  }

  const stringValue = firstString(value);
  return stringValue ? [stringValue] : [];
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

function firstNonEmpty(values: string[]): string | undefined {
  return values.find((value) => value.trim().length > 0);
}
