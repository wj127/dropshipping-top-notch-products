export class CollectorError extends Error {
  constructor(
    public readonly collectorName: string,
    message: string,
    public readonly cause?: unknown,
  ) {
    super(`[${collectorName}] ${message}`);
    this.name = 'CollectorError';
  }
}

export class BrowserLaunchError extends CollectorError {
  constructor(collectorName: string, cause?: unknown) {
    super(collectorName, 'Failed to launch browser', cause);
    this.name = 'BrowserLaunchError';
  }
}

export class PageNavigationError extends CollectorError {
  constructor(collectorName: string, url: string, cause?: unknown) {
    super(collectorName, `Failed to navigate to ${url}`, cause);
    this.name = 'PageNavigationError';
  }
}

export class ParseError extends CollectorError {
  constructor(collectorName: string, detail: string, cause?: unknown) {
    super(collectorName, `Parse error: ${detail}`, cause);
    this.name = 'ParseError';
  }
}
