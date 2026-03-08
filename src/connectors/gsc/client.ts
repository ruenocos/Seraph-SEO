import { google } from 'googleapis';

export interface GscPerformanceRow {
  query: string;
  page: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscSummary {
  clicks: number;
  impressions: number;
  ctr: number;
  avgPosition: number;
  topQueries: Array<{
    query: string;
    clicks: number;
    impressions: number;
    position: number;
  }>;
}

export function getOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error(
      'Missing Google OAuth2 credentials — set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local'
    );
  }

  // GOOGLE_REDIRECT_URI is only required during the initial authorization code
  // flow. When authenticating with a refresh token it can be omitted.
  const redirectUri = process.env.GOOGLE_REDIRECT_URI ?? '';
  const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);

  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
  if (refreshToken) {
    oauth2Client.setCredentials({ refresh_token: refreshToken });
  }

  return oauth2Client;
}

export function getAuthUrl(): string {
  const oauth2Client = getOAuth2Client();
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: ['https://www.googleapis.com/auth/webmasters.readonly'],
  });
}

export async function exchangeCodeForTokens(code: string) {
  const oauth2Client = getOAuth2Client();
  const { tokens } = await oauth2Client.getToken(code);
  return tokens;
}

function formatDate(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 86400000).toISOString().split('T')[0]!;
}

export async function queryPerformance(
  siteUrl: string,
  startDate: string,
  endDate: string,
  dimensions: string[]
): Promise<GscPerformanceRow[]> {
  const auth = getOAuth2Client();
  const searchconsole = google.searchconsole({ version: 'v1', auth });

  const response = await searchconsole.searchanalytics.query({
    siteUrl,
    requestBody: {
      startDate,
      endDate,
      dimensions,
      rowLimit: 1000,
    },
  });

  const rows = response.data.rows ?? [];

  return rows.map((row) => {
    const keys = row.keys ?? [];
    const queryIndex = dimensions.indexOf('query');
    const pageIndex = dimensions.indexOf('page');

    return {
      query: queryIndex >= 0 ? (keys[queryIndex] ?? '') : '',
      page: pageIndex >= 0 ? (keys[pageIndex] ?? '') : '',
      clicks: row.clicks ?? 0,
      impressions: row.impressions ?? 0,
      ctr: row.ctr ?? 0,
      position: row.position ?? 0,
    };
  });
}

export async function getPagePerformance(
  pageUrl: string,
  days = 90
): Promise<GscSummary> {
  const siteUrl = process.env.GSC_SITE_URL;
  if (!siteUrl) {
    throw new Error('Missing GSC_SITE_URL — add it to .env.local');
  }

  const startDate = formatDate(days);
  const endDate = formatDate(0);

  const rows = await queryPerformance(siteUrl, startDate, endDate, ['query', 'page']);
  const pageRows = rows.filter((r) => r.page === pageUrl);

  const totals = pageRows.reduce(
    (acc, r) => ({
      clicks: acc.clicks + r.clicks,
      impressions: acc.impressions + r.impressions,
      ctr: 0,
      avgPosition: acc.avgPosition + r.position * r.impressions,
      totalImpressions: acc.totalImpressions + r.impressions,
    }),
    { clicks: 0, impressions: 0, ctr: 0, avgPosition: 0, totalImpressions: 0 }
  );

  const totalImpressions = totals.totalImpressions;
  const avgPosition = totalImpressions > 0 ? totals.avgPosition / totalImpressions : 0;
  const ctr = totals.impressions > 0 ? totals.clicks / totals.impressions : 0;

  const topQueries = pageRows
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, 10)
    .map((r) => ({
      query: r.query,
      clicks: r.clicks,
      impressions: r.impressions,
      position: r.position,
    }));

  return {
    clicks: totals.clicks,
    impressions: totals.impressions,
    ctr,
    avgPosition,
    topQueries,
  };
}

export async function getSitePerformance(days = 90): Promise<GscSummary> {
  const siteUrl = process.env.GSC_SITE_URL;
  if (!siteUrl) {
    throw new Error('Missing GSC_SITE_URL — add it to .env.local');
  }

  const startDate = formatDate(days);
  const endDate = formatDate(0);

  const rows = await queryPerformance(siteUrl, startDate, endDate, ['query']);

  const totals = rows.reduce(
    (acc, r) => ({
      clicks: acc.clicks + r.clicks,
      impressions: acc.impressions + r.impressions,
      weightedPosition: acc.weightedPosition + r.position * r.impressions,
      totalImpressions: acc.totalImpressions + r.impressions,
    }),
    { clicks: 0, impressions: 0, weightedPosition: 0, totalImpressions: 0 }
  );

  const avgPosition =
    totals.totalImpressions > 0 ? totals.weightedPosition / totals.totalImpressions : 0;
  const ctr = totals.impressions > 0 ? totals.clicks / totals.impressions : 0;

  const topQueries = rows
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, 10)
    .map((r) => ({
      query: r.query,
      clicks: r.clicks,
      impressions: r.impressions,
      position: r.position,
    }));

  return {
    clicks: totals.clicks,
    impressions: totals.impressions,
    ctr,
    avgPosition,
    topQueries,
  };
}

export async function testConnection(): Promise<boolean> {
  try {
    const auth = getOAuth2Client();
    const searchconsole = google.searchconsole({ version: 'v1', auth });
    await searchconsole.sites.list();
    return true;
  } catch {
    return false;
  }
}
