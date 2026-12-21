import {NextRequest, NextResponse} from 'next/server';
import {sqlite} from '@/db';
import {sessionCookieOptions} from '@/lib/study-server';
import {StudyError} from '@/lib/server/study-error';
import {reserveAuthAttempt} from '@/lib/server/study-guards';
import {
  GOOGLE_OAUTH_COOKIE,
  createGoogleAuthStart,
  googleCredentials,
  googleLoginErrorUrl,
} from '@/lib/server/google-auth';

export const runtime = 'nodejs';

function redirectWithNoStore(url: URL) {
  const response = NextResponse.redirect(url, 302);
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export async function GET(req: NextRequest) {
  try {
    if (req.headers.get('sec-fetch-site') === 'cross-site') {
      return redirectWithNoStore(googleLoginErrorUrl(req, 'google_state'));
    }
    const credentials = googleCredentials();
    if (!credentials) {
      return redirectWithNoStore(googleLoginErrorUrl(req, 'google_unconfigured'));
    }

    try {
      reserveAuthAttempt(sqlite, req);
    } catch (error) {
      if (error instanceof StudyError && error.status === 429) {
        return redirectWithNoStore(googleLoginErrorUrl(req, 'google_rate_limit'));
      }
      throw error;
    }

    const start = createGoogleAuthStart(
      req,
      credentials.clientId,
      credentials.clientSecret,
      req.nextUrl.searchParams.get('next'),
    );

    const response = NextResponse.redirect(start.authorizationUrl, 302);
    response.headers.set('Cache-Control', 'private, no-store');
    response.cookies.set(GOOGLE_OAUTH_COOKIE, start.cookieValue, {
      ...sessionCookieOptions(600),
      path: '/api/auth/google',
    });
    return response;
  } catch (error) {
    console.error('Google OAuth start failed', error);
    return NextResponse.redirect(new URL('/login?error=google_failed', req.url), 302);
  }
}
