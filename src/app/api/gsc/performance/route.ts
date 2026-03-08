import { NextRequest, NextResponse } from 'next/server';
import { getPagePerformance, getSitePerformance } from '@/connectors/gsc/client';
import '@/connectors/gsc/index'; // trigger self-registration

// GET /api/gsc/performance?url=https://...&days=90
// Omit ?url for site-wide performance data
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const url = searchParams.get('url');
  const days = parseInt(searchParams.get('days') ?? '90');

  try {
    if (url) {
      const data = await getPagePerformance(url, days);
      return NextResponse.json(data);
    } else {
      const data = await getSitePerformance(days);
      return NextResponse.json(data);
    }
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'GSC query failed — check GOOGLE_REFRESH_TOKEN in .env.local',
      },
      { status: 500 }
    );
  }
}
