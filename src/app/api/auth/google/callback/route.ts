import {cookies} from 'next/headers';
import {NextRequest, NextResponse} from 'next/server';
import {sqlite} from '@/db';
import {COOKIE_NAME, sessionCookieOptions} from '@/lib/study-server';
import {SESSION_SECONDS, profileForSession} from '@/lib/server/profile-access';
import {StudyError} from '@/lib/server/study-error';
import {expectedOrigin, reserveAuthAttempt} from '@/lib/server/study-guards';
import {loginWithGoogle} from '@/lib/server/account-auth';
import {
  GOOGLE_OAUTH_COOKIE,
  exchangeGoogleCode,
  googleCredentials,
  googleLoginErrorUrl,
  verifyGoogleOAuthCookie,
} from '@/lib/server/google-auth';

export const runtime = 'nodejs';

function mapGoogleErrorCode(error: unknown) {
  if (error instanceof StudyError) {
    if (error.status === 403) return 'google_unverified';
    if (error.status === 409) return 'google_conflict';
    if (error.status === 429) return 'google_rate_limit';
  }
  return 'google_failed';
}

function redirectAndClearOAuthCookie(target: URL, secureOptions: ReturnType<typeof sessionCookieOptions>) {
  const response = NextResponse.redirect(target, 302);
  response.headers.set('Cache-Control', 'private, no-store');
  response.cookies.set(GOOGLE_OAUTH_COOKIE, '', {
    ...secureOptions,
    maxAge: 0,
    path: '/api/auth/google',
  });
  return response;
}

export async function GET(req: NextRequest) {
  const clearOptions = sessionCookieOptions(0);

  try {
    const credentials = googleCredentials();
    if (!credentials) {
      return redirectAndClearOAuthCookie(googleLoginErrorUrl(req, 'google_unconfigured'), clearOptions);
    }

    if (req.nextUrl.searchParams.get('error')) {
      return redirectAndClearOAuthCookie(googleLoginErrorUrl(req, 'google_cancelled'), clearOptions);
    }

    const jar = await cookies();
    const code = req.nextUrl.searchParams.get('code');
    const state = req.nextUrl.searchParams.get('state');
    const oauthCookie = jar.get(GOOGLE_OAUTH_COOKIE)?.value;
    const verified = code ? verifyGoogleOAuthCookie(oauthCookie, state, credentials.clientSecret) : null;

    if (!code || !verified) {
      return redirectAndClearOAuthCookie(googleLoginErrorUrl(req, 'google_state'), clearOptions);
    }

    reserveAuthAttempt(sqlite, req);
    const identity = await exchangeGoogleCode(req, code, verified.codeVerifier, verified.nonce);
    const currentProfileId = profileForSession(sqlite, jar.get(COOKIE_NAME)?.value);
    const {secret} = loginWithGoogle(sqlite, currentProfileId, identity);

    const target = new URL(verified.next, expectedOrigin(req));
    const response = redirectAndClearOAuthCookie(target, clearOptions);
    response.cookies.set(COOKIE_NAME, secret, sessionCookieOptions(SESSION_SECONDS));
    return response;
  } catch (error) {
    if (error instanceof StudyError) {
      console.error('Google OAuth callback rejected', {
        status: error.status,
        message: error.message,
      });
    } else {
      console.error('Google OAuth callback failed', error);
    }
    try {
      return redirectAndClearOAuthCookie(googleLoginErrorUrl(req, mapGoogleErrorCode(error)), clearOptions);
    } catch {
      return redirectAndClearOAuthCookie(new URL('/login?error=google_failed', req.url), clearOptions);
    }
  }
}
