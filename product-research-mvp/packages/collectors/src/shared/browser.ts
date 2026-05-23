import { chromium, type Browser, type BrowserContext } from 'playwright';
import { BrowserLaunchError } from './errors.js';

export type BrowserOptions = {
  headless: boolean;
  userAgent?: string;
  executablePath?: string;
  storageStatePath?: string;
};

export const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';

export async function launchBrowser(options: BrowserOptions) {
  try {
    return chromium.launch({
      headless: options.headless,
      executablePath: options.executablePath,
    });
  } catch (error) {
    throw new BrowserLaunchError('shared', error);
  }
}

export async function createContext(
  browser: Browser,
  options: BrowserOptions,
) {
  return browser.newContext({
    userAgent: options.userAgent ?? DEFAULT_USER_AGENT,
    viewport: { width: 1920, height: 1080 },
    locale: 'en-US',
    storageState: options.storageStatePath,
  });
}

export async function createPage(context: BrowserContext) {
  return context.newPage();
}

export async function safeClose(browser: Browser | undefined) {
  if (browser) {
    try {
      await browser.close();
    } catch {
      // best-effort close
    }
  }
}
