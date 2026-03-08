import { NextRequest, NextResponse } from 'next/server';
import { exchangeCodeForTokens, getAuthUrl } from '@/connectors/gsc/client';
import { writeFileSync, readFileSync, existsSync } from 'fs';
import { join } from 'path';

// GET /api/gsc/auth
// - Without ?code: redirects to Google OAuth2 consent page
// - With ?code: exchanges code for tokens and stores refresh token in .env.local
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  if (error) {
    return NextResponse.json({ error: `OAuth error: ${error}` }, { status: 400 });
  }

  if (!code) {
    // No code — redirect to Google consent page
    const authUrl = getAuthUrl();
    return NextResponse.redirect(authUrl);
  }

  // Exchange code for tokens
  try {
    const tokens = await exchangeCodeForTokens(code);
    const refreshToken = tokens.refresh_token;

    if (refreshToken) {
      const envPath = join(process.cwd(), '.env.local');
      let envContent = existsSync(envPath) ? readFileSync(envPath, 'utf-8') : '';

      if (envContent.includes('GOOGLE_REFRESH_TOKEN=')) {
        envContent = envContent.replace(
          /GOOGLE_REFRESH_TOKEN=.*/,
          `GOOGLE_REFRESH_TOKEN=${refreshToken}`
        );
      } else {
        envContent += `\nGOOGLE_REFRESH_TOKEN=${refreshToken}`;
      }

      writeFileSync(envPath, envContent);
    }

    return new NextResponse(
      '<html><body><h1>GSC Connected!</h1><p>Google Search Console connected successfully. You can close this tab and restart the dev server to apply the refresh token.</p></body></html>',
      { headers: { 'Content-Type': 'text/html' } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'OAuth exchange failed' },
      { status: 500 }
    );
  }
}
