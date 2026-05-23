/**
 * Google Trends enrichment result for a given keyword.
 */
export type GoogleTrendsResult = {
  keyword: string;
  geo: string;
  trendScore: number | null;
  trendSlope30d: number | null;
  trendSlope90d: number | null;
  relatedQueries: string[];
};

/**
 * Fetches Google Trends data for a given keyword.
 * STUB: Will use Playwright or a lightweight API wrapper.
 * For MVP, returns null values to allow pipeline testing.
 */
export async function enrichWithGoogleTrends(
  keyword: string,
  geo: string = 'US',
): Promise<GoogleTrendsResult> {
  // TODO: implement actual Google Trends scraping or API call
  // Options:
  //   1. Playwright-based scraping of trends.google.com
  //   2. Unofficial google-trends-api npm package
  //   3. SerpAPI or similar third-party wrapper
  return {
    keyword,
    geo,
    trendScore: null,
    trendSlope30d: null,
    trendSlope90d: null,
    relatedQueries: [],
  };
}
