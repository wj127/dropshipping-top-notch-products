import { loadEnv } from '@prm/config';
import { createPage, CollectorError } from '@prm/collectors';
import { chromium } from 'playwright';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { resolveTikTokSession, ensureTikTokSessionPaths } from './tiktok-session.js';

type TikTokAuthOptions = {
  region?: string;
};

const TIKTOK_TOP_ADS_URL = 'https://ads.tiktok.com/business/creativecenter/inspiration/topads/pc/en';

export async function runTikTokAuthCommand(options: TikTokAuthOptions) {
  const env = loadEnv();
  const region = options.region ?? env.DEFAULT_REGION;
  const session = resolveTikTokSession(env);
  ensureTikTokSessionPaths(session);

  const context = {
    headless: false,
    defaultRegion: env.DEFAULT_REGION,
    playwrightExecutablePath: env.PLAYWRIGHT_EXECUTABLE_PATH,
    tiktokCreativeCenterBaseUrl: env.TIKTOK_CREATIVE_CENTER_BASE_URL,
    tiktokAuthMode: 'authenticated',
    tiktokRequestProfilePath: session.requestProfilePath,
    tiktokUserDataDir: session.userDataDir,
    tiktokStorageStatePath: session.storageStatePath,
    tiktokLoginTimeoutMs: env.TIKTOK_LOGIN_TIMEOUT_MS,
    tiktokMaxCards: env.TIKTOK_MAX_CARDS,
  };

  let browserContext: Awaited<ReturnType<typeof chromium.launchPersistentContext>> | undefined;

  try {
    console.log('Starting TikTok auth bootstrap...');
    console.log(`  Region: ${region}`);
    console.log(`  User data dir: ${session.userDataDir}`);
    console.log(`  Storage state path: ${session.storageStatePath}`);

    browserContext = await chromium.launchPersistentContext(session.userDataDir, {
      headless: false,
      executablePath: context.playwrightExecutablePath,
      viewport: { width: 1440, height: 960 },
      locale: 'en-US',
    });

    const page = await createPage(browserContext);
    const url = new URL(TIKTOK_TOP_ADS_URL);
    url.searchParams.set('region', region);
    url.searchParams.set('period', '30');

    await page.goto(url.toString(), { waitUntil: 'networkidle', timeout: 30000 });

    await waitForEnter(
      [
        '',
        'Complete TikTok login manually in the opened browser:',
        '  1. Sign in with your Proton email account',
        '  2. Solve any CAPTCHA yourself',
        '  3. Enter the email verification code yourself',
        '',
        'Press Enter here once TikTok Creative Center is fully signed in.',
      ].join('\n'),
    );

    const probe = await probeTikTokAuth(page, region);
    if (!probe.authorized) {
      throw new CollectorError(
        'tiktok',
        `TikTok session verification failed (${probe.code ?? probe.status}). ` +
          `${probe.message ?? 'Creative Center API access is still not authorized.'}`,
      );
    }

    await browserContext.storageState({ path: session.storageStatePath });

    console.log('');
    console.log('TikTok session saved.');
    console.log(`  User data dir: ${session.userDataDir}`);
    console.log(`  Storage state path: ${session.storageStatePath}`);
    console.log('You can now run `prm run tiktok ...` and the collector will reuse this session.');
  } finally {
    await browserContext?.close();
  }
}

async function waitForEnter(message: string) {
  const rl = createInterface({ input, output });
  try {
    await rl.question(`${message}\n`);
  } finally {
    rl.close();
  }
}

async function probeTikTokAuth(
  page: Awaited<ReturnType<typeof createPage>>,
  region: string,
) {
  const url = new URL('https://ads.tiktok.com/creative_radar_api/v1/top_ads/v2/list');
  url.searchParams.set('page', '1');
  url.searchParams.set('limit', '1');
  url.searchParams.set('periodType', '30');
  url.searchParams.set('countryCode', region);
  url.searchParams.set('orderBy', '');
  url.searchParams.set('aggrCategoryList', '');
  url.searchParams.set('objective', '');
  url.searchParams.set('others', '');
  url.searchParams.set('searchType', '1');
  url.searchParams.set('searchValue', '');

  const result = await page.evaluate(async (fetchUrl: string) => {
    const response = await fetch(fetchUrl, { credentials: 'include' });
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      body = undefined;
    }
    return { ok: response.ok, status: response.status, body };
  }, url.toString());

  const payloadObject =
    result.body && typeof result.body === 'object' && !Array.isArray(result.body)
      ? (result.body as Record<string, unknown>)
      : undefined;
  const code = payloadObject?.code;
  const message =
    typeof payloadObject?.msg === 'string'
      ? payloadObject.msg
      : typeof payloadObject?.message === 'string'
        ? payloadObject.message
        : undefined;

  return {
    authorized: result.ok && (code === 0 || code === '0'),
    code: typeof code === 'string' || typeof code === 'number' ? code : undefined,
    message,
    status: result.status,
  };
}
