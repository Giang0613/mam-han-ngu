import {createHash, createHmac, randomBytes, timingSafeEqual} from 'node:crypto';
import {z} from 'zod';
import {StudyError} from './study-error';
import {expectedOrigin} from './study-guards';

export const GOOGLE_OAUTH_COOKIE = 'superweb_google_oauth';

export type GoogleJwk = {
  kty?: string;
  kid?: string;
  alg?: string;
  use?: string;
  n?: string;
  e?: string;
  ext?: boolean;
  key_ops?: string[];
};

export type GoogleIdentity = {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
};

type JwksCache = {keys: GoogleJwk[]; fetchedAt: number};
const globalJwks = globalThis as typeof globalThis & {googleJwksCacheV1?: JwksCache};
const JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const JWKS_TTL_MS = 60 * 60 * 1000;

const cookiePayloadSchema = z.object({
  state: z.string().min(16).max(128),
  codeVerifier: z.string().min(32).max(128),
  nonce: z.string().min(16).max(128),
  next: z.string().max(200),
  exp: z.number().finite(),
});

const googleHeaderSchema = z.object({
  alg: z.string(),
  kid: z.string().min(1),
});

const googleClaimsSchema = z.object({
  iss: z.string(),
  aud: z.union([z.string(), z.array(z.string())]),
  azp: z.string().optional(),
  exp: z.number().finite(),
  iat: z.number().finite(),
  nonce: z.string().min(1),
  sub: z.string().trim().min(1).max(128),
  email: z.string().trim().email().max(120),
  email_verified: z.boolean().optional(),
  name: z.string().max(120).optional(),
});

function sha256Base64Url(value: string) {
  return createHash('sha256').update(value, 'utf8').digest('base64url');
}

function constantTimeEqual(left: string, right: string) {
  const a = createHash('sha256').update(left, 'utf8').digest();
  const b = createHash('sha256').update(right, 'utf8').digest();
  return timingSafeEqual(a, b);
}

function hmacSign(payloadB64: string, secret: string) {
  return createHmac('sha256', secret).update(payloadB64, 'utf8').digest('base64url');
}

function decodeBase64UrlBytes(segment: string) {
  const buf = Buffer.from(segment, 'base64url');
  const out = new Uint8Array(buf.length);
  out.set(buf);
  return out;
}

function decodeJwtJson(segment: string) {
  return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8')) as unknown;
}

export function googleCredentials() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() || '';
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || '';
  if (!clientId || !clientSecret) return null;
  return {clientId, clientSecret};
}

export function sanitizeNextPath(raw?: string | null) {
  if (!raw || raw.length > 200) return '/';
  if (!/^\/(?!\/)/.test(raw) || raw.includes('\\')) return '/';
  return raw;
}

export function googleRedirectUri(req: Request) {
  return `${expectedOrigin(req)}/api/auth/google/callback`;
}

export function googleLoginErrorUrl(req: Request, errorCode: string) {
  const url = new URL('/login', expectedOrigin(req));
  url.searchParams.set('error', errorCode);
  return url;
}

export function createGoogleAuthStart(
  req: Request,
  clientId: string,
  clientSecret: string,
  nextPath?: string | null,
  nowMs = Date.now(),
) {
  const state = randomBytes(24).toString('base64url');
  const codeVerifier = randomBytes(32).toString('base64url');
  const codeChallenge = sha256Base64Url(codeVerifier);
  const nonce = randomBytes(24).toString('base64url');
  const nonceChallenge = sha256Base64Url(nonce);
  const next = sanitizeNextPath(nextPath);
  const exp = nowMs + 10 * 60 * 1000;

  const payloadB64 = Buffer.from(JSON.stringify({state, codeVerifier, nonce, next, exp}), 'utf8').toString('base64url');
  const cookieValue = `${payloadB64}.${hmacSign(payloadB64, clientSecret)}`;

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', googleRedirectUri(req));
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('code_challenge', codeChallenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');
  authUrl.searchParams.set('nonce', nonceChallenge);
  authUrl.searchParams.set('prompt', 'select_account');

  return {
    authorizationUrl: authUrl.toString(),
    cookieValue,
    state,
    codeVerifier,
    nonce,
    nonceChallenge,
    next,
  };
}

export function verifyGoogleOAuthCookie(
  cookieValue: string | undefined,
  queryState: string | null,
  clientSecret: string,
  nowMs = Date.now(),
) {
  if (!cookieValue || !queryState) return null;
  const parts = cookieValue.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;
  const expectedSig = hmacSign(payloadB64, clientSecret);
  if (!constantTimeEqual(sigB64, expectedSig)) return null;

  try {
    const parsed = cookiePayloadSchema.safeParse(decodeJwtJson(payloadB64));
    if (!parsed.success) return null;
    if (parsed.data.exp <= nowMs) return null;
    if (!constantTimeEqual(parsed.data.state, queryState)) return null;
    return {
      codeVerifier: parsed.data.codeVerifier,
      nonce: parsed.data.nonce,
      next: sanitizeNextPath(parsed.data.next),
    };
  } catch {
    return null;
  }
}

async function fetchGoogleJwks(forceRefresh = false): Promise<GoogleJwk[]> {
  const now = Date.now();
  const cached = globalJwks.googleJwksCacheV1;
  if (!forceRefresh && cached && now - cached.fetchedAt < JWKS_TTL_MS) {
    return cached.keys;
  }
  const response = await fetch(JWKS_URL, {
    headers: {Accept: 'application/json'},
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    if (cached) return cached.keys;
    throw new StudyError(502, 'Chưa tải được khóa xác thực Google. Hãy thử lại.');
  }
  const body = (await response.json()) as {keys?: GoogleJwk[]};
  const keys = Array.isArray(body.keys) ? body.keys : [];
  if (!keys.length) {
    throw new StudyError(502, 'Chưa tải được khóa xác thực Google. Hãy thử lại.');
  }
  globalJwks.googleJwksCacheV1 = {keys, fetchedAt: now};
  return keys;
}

export async function verifyGoogleIdToken(
  idToken: string,
  options: {
    clientId: string;
    expectedNonceChallenge: string;
    jwks?: GoogleJwk[];
    nowMs?: number;
  },
): Promise<GoogleIdentity> {
  const parts = idToken.split('.');
  if (parts.length !== 3) {
    throw new StudyError(401, 'Phiên xác thực Google không hợp lệ.');
  }
  const [headerB64, payloadB64, signatureB64] = parts;

  let headerRaw: unknown;
  let claimsRaw: unknown;
  try {
    headerRaw = decodeJwtJson(headerB64);
    claimsRaw = decodeJwtJson(payloadB64);
  } catch {
    throw new StudyError(401, 'Phiên xác thực Google không hợp lệ.');
  }

  const header = googleHeaderSchema.safeParse(headerRaw);
  if (!header.success || header.data.alg !== 'RS256') {
    throw new StudyError(401, 'Phiên xác thực Google không hợp lệ.');
  }

  const pickKey = (keys: GoogleJwk[]) =>
    keys.find(
      (key) =>
        key.kty === 'RSA' &&
        key.kid === header.data.kid &&
        (!key.use || key.use === 'sig') &&
        typeof key.n === 'string' &&
        typeof key.e === 'string',
    );

  let jwk = options.jwks ? pickKey(options.jwks) : pickKey(await fetchGoogleJwks(false));
  if (!jwk && !options.jwks) {
    jwk = pickKey(await fetchGoogleJwks(true));
  }
  if (!jwk) {
    throw new StudyError(401, 'Không tìm thấy khóa ký phù hợp từ Google.');
  }

  let verifiedSignature = false;
  try {
    const key = await crypto.subtle.importKey(
      'jwk',
      jwk as JsonWebKey,
      {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'},
      false,
      ['verify'],
    );
    const dataBytes = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const signatureBytes = decodeBase64UrlBytes(signatureB64);
    verifiedSignature = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, signatureBytes, dataBytes);
  } catch {
    verifiedSignature = false;
  }
  if (!verifiedSignature) {
    throw new StudyError(401, 'Chữ ký xác thực Google không hợp lệ.');
  }

  const parsedClaims = googleClaimsSchema.safeParse(claimsRaw);
  if (!parsedClaims.success) {
    throw new StudyError(401, 'Thông tin tài khoản Google chưa đầy đủ.');
  }
  const claims = parsedClaims.data;

  if (claims.iss !== 'https://accounts.google.com' && claims.iss !== 'accounts.google.com') {
    throw new StudyError(401, 'Nguồn xác thực Google không hợp lệ.');
  }
  const validAudience =
    typeof claims.aud === 'string'
      ? claims.aud === options.clientId
      : claims.aud.includes(options.clientId) && claims.azp === options.clientId;
  if (!validAudience) {
    throw new StudyError(401, 'Mã ứng dụng Google không khớp.');
  }

  const nowSeconds = Math.floor((options.nowMs ?? Date.now()) / 1000);
  if (claims.exp <= nowSeconds - 30 || claims.iat > nowSeconds + 120) {
    throw new StudyError(401, 'Phiên xác thực Google đã hết hạn.');
  }
  if (!constantTimeEqual(claims.nonce, options.expectedNonceChallenge)) {
    throw new StudyError(401, 'Mã đối chiếu phiên Google không khớp.');
  }
  if (claims.email_verified !== true) {
    throw new StudyError(403, 'Tài khoản Google này chưa xác minh địa chỉ email.');
  }

  return {
    sub: claims.sub,
    email: claims.email.toLowerCase(),
    emailVerified: true,
    name: (claims.name || '').trim().slice(0, 60),
  };
}

export async function exchangeGoogleCode(
  req: Request,
  code: string,
  codeVerifier: string,
  nonceRaw: string,
): Promise<GoogleIdentity> {
  const credentials = googleCredentials();
  if (!credentials) {
    throw new StudyError(503, 'Đăng nhập Google chưa được cấu hình trên máy chủ.');
  }

  const body = new URLSearchParams({
    code,
    client_id: credentials.clientId,
    client_secret: credentials.clientSecret,
    redirect_uri: googleRedirectUri(req),
    grant_type: 'authorization_code',
    code_verifier: codeVerifier,
  });

  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: body.toString(),
    signal: AbortSignal.timeout(15000),
  });

  if (!tokenResponse.ok) {
    const errorBody = (await tokenResponse.json().catch(() => null)) as {error?: unknown} | null;
    console.error('Google token exchange rejected', {
      status: tokenResponse.status,
      error: typeof errorBody?.error === 'string' ? errorBody.error : 'unknown',
    });
    throw new StudyError(502, 'Chưa xác thực được với Google. Hãy thử lại.');
  }

  const tokenData = (await tokenResponse.json()) as {id_token?: unknown};
  if (typeof tokenData.id_token !== 'string' || !tokenData.id_token) {
    throw new StudyError(502, 'Google không trả về phiên đăng nhập hợp lệ.');
  }

  return verifyGoogleIdToken(tokenData.id_token, {
    clientId: credentials.clientId,
    expectedNonceChallenge: sha256Base64Url(nonceRaw),
  });
}
