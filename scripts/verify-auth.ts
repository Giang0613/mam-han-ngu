import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash, createSign, generateKeyPairSync, randomBytes} from 'node:crypto';
import Database from 'better-sqlite3';
import {profileForSession} from '../src/lib/server/profile-access';
import {createStudyProfile} from '../src/lib/server/legacy-profile';
import {
  changeAccountPassword,
  hashPassword,
  loginAccount,
  loginWithGoogle,
  logoutSession,
  registerAccount,
  verifyPassword,
} from '../src/lib/server/account-auth';
import {
  createGoogleAuthStart,
  verifyGoogleIdToken,
  verifyGoogleOAuthCookie,
  type GoogleJwk,
} from '../src/lib/server/google-auth';
import {reserveAuthAttempt} from '../src/lib/server/study-guards';

const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'mam-han-ngu-auth-'));
const filename = path.join(directory, 'test.db');
const backups = path.join(directory, 'backups');

function denied(operation: () => unknown, status: number) {
  assert.throws(
    operation,
    (error: unknown) => typeof error === 'object' && error !== null && 'status' in error && error.status === status,
  );
}

async function deniedAsync(operation: () => Promise<unknown>, status: number) {
  await assert.rejects(
    operation,
    (error: unknown) => typeof error === 'object' && error !== null && 'status' in error && error.status === status,
  );
}

function signJwt(payload: Record<string, unknown>, privateKeyPem: string, kid: string) {
  const headerB64 = Buffer.from(JSON.stringify({alg: 'RS256', typ: 'JWT', kid}), 'utf8').toString('base64url');
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = createSign('RSA-SHA256').update(`${headerB64}.${payloadB64}`).sign(privateKeyPem, 'base64url');
  return `${headerB64}.${payloadB64}.${sig}`;
}

async function runTests() {

const migration = spawnSync(process.execPath, ['scripts/migrate-study.mjs'], {
  encoding: 'utf8',
  env: {...process.env, STUDY_DATABASE_PATH: filename, STUDY_BACKUP_DIR: backups},
});
assert.equal(migration.status, 0, migration.stderr);

const db = new Database(filename);
try {
  // Password hashing and verification policy
  denied(() => hashPassword('short'), 400);
  const stored = hashPassword('Mandarin2026!');
  assert.match(stored, /^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/);
  assert.ok(!stored.includes('Mandarin2026!'));
  assert.equal(verifyPassword('Mandarin2026!', stored), true);
  assert.equal(verifyPassword('wrong-password', stored), false);

  // Guest profile with saved progress upgrades in place on register
  const guestToken = randomBytes(32).toString('hex');
  const guestId = createHash('sha256').update(guestToken).digest('hex');
  const now = new Date().toISOString();
  createStudyProfile(db, guestId, now);
  db.prepare(
    'INSERT INTO study_cards(profile_id,id,hanzi,pinyin,meaning,language,source,due,created_at) VALUES(?,?,?,?,?,?,?,?,?)',
  ).run(guestId, 'w001', '你好', 'nǐ hǎo', 'xin chào', 'vi', 'QA', now, now);

  const reg = registerAccount(db, guestId, {
    name: 'Linh',
    email: 'Linh@Example.com',
    password: 'SecretPassword123',
  });
  assert.equal(reg.profileId, guestId);
  assert.equal(profileForSession(db, reg.secret), guestId);
  assert.equal(
    (db.prepare('SELECT name FROM study_profiles WHERE id=?').get(guestId) as {name: string}).name,
    'Linh',
  );
  assert.equal(
    (db.prepare('SELECT COUNT(*) as c FROM study_cards WHERE profile_id=?').get(guestId) as {c: number}).c,
    1,
  );

  // Duplicate email (case-insensitive) is rejected with 409
  denied(
    () =>
      registerAccount(db, null, {
        name: 'Other',
        email: '  linh@example.com ',
        password: 'AnotherPassword123',
      }),
    409,
  );

  // Registering while already signed in creates a new profile without hijacking the existing account
  const secondReg = registerAccount(db, guestId, {
    name: 'Minh',
    email: 'minh@example.com',
    password: 'MinhPassword123',
  });
  assert.notEqual(secondReg.profileId, guestId);
  assert.equal(profileForSession(db, secondReg.secret), secondReg.profileId);

  // Login checks and email normalization
  denied(() => loginAccount(db, {email: 'linh@example.com', password: 'wrong'}), 401);
  denied(() => loginAccount(db, {email: 'missing@example.com', password: 'SecretPassword123'}), 401);
  const logged = loginAccount(db, {email: ' LINH@EXAMPLE.COM ', password: 'SecretPassword123'});
  assert.equal(logged.profileId, guestId);
  assert.equal(profileForSession(db, logged.secret), guestId);

  // Change password rotates prior sessions
  denied(
    () =>
      changeAccountPassword(db, guestId, {
        currentPassword: 'wrong',
        newPassword: 'UpdatedPassword123',
      }),
    401,
  );
  const rotated = changeAccountPassword(db, guestId, {
    currentPassword: 'SecretPassword123',
    newPassword: 'UpdatedPassword123',
  });
  assert.equal(profileForSession(db, reg.secret), null);
  assert.equal(profileForSession(db, logged.secret), null);
  assert.equal(profileForSession(db, rotated.secret), guestId);
  denied(() => loginAccount(db, {email: 'linh@example.com', password: 'SecretPassword123'}), 401);
  const relog = loginAccount(db, {email: 'linh@example.com', password: 'UpdatedPassword123'});
  assert.equal(relog.profileId, guestId);

  // Logout revokes only the active session while keeping account data intact
  logoutSession(db, relog.secret);
  assert.equal(profileForSession(db, relog.secret), null);
  assert.equal(
    (db.prepare('SELECT COUNT(*) as c FROM study_cards WHERE profile_id=?').get(guestId) as {c: number}).c,
    1,
  );

  // Rate limiting on auth attempts
  const req = new Request('http://localhost/api/auth');
  for (let i = 0; i < 10; i++) {
    reserveAuthAttempt(db, req, 'throttle@example.com');
  }
  denied(() => reserveAuthAttempt(db, req, 'throttle@example.com'), 429);

  // Google OAuth PKCE state cookie & open-redirect protection
  const baseMs = 1_764_000_000_000;
  const blockedNext = createGoogleAuthStart(
    new Request('http://localhost:3000/api/auth/google'),
    'client-id-qa',
    'secret-qa',
    '//evil.example/steal',
    baseMs,
  );
  const authUrl = new URL(blockedNext.authorizationUrl);
  assert.equal(authUrl.origin, 'https://accounts.google.com');
  assert.equal(authUrl.searchParams.get('client_id'), 'client-id-qa');
  assert.equal(authUrl.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(authUrl.searchParams.get('redirect_uri'), 'http://localhost:3000/api/auth/google/callback');
  assert.equal(
    verifyGoogleOAuthCookie(blockedNext.cookieValue, blockedNext.state, 'secret-qa', baseMs + 1000)?.next,
    '/',
  );

  const safeStart = createGoogleAuthStart(
    new Request('http://localhost:3000/api/auth/google'),
    'client-id-qa',
    'secret-qa',
    '/hsk/2/course?lesson=3',
    baseMs,
  );
  const verifiedCookie = verifyGoogleOAuthCookie(safeStart.cookieValue, safeStart.state, 'secret-qa', baseMs + 1000);
  assert.ok(verifiedCookie);
  assert.equal(verifiedCookie.next, '/hsk/2/course?lesson=3');
  assert.equal(verifiedCookie.codeVerifier, safeStart.codeVerifier);
  assert.equal(verifiedCookie.nonce, safeStart.nonce);
  assert.equal(verifyGoogleOAuthCookie(safeStart.cookieValue + 'x', safeStart.state, 'secret-qa', baseMs), null);
  assert.equal(verifyGoogleOAuthCookie(safeStart.cookieValue, 'wrong-state', 'secret-qa', baseMs), null);
  assert.equal(verifyGoogleOAuthCookie(safeStart.cookieValue, safeStart.state, 'wrong-secret', baseMs), null);
  assert.equal(verifyGoogleOAuthCookie(safeStart.cookieValue, safeStart.state, 'secret-qa', baseMs + 11 * 60 * 1000), null);

  // Google RS256 ID Token signature & claim verification
  const {privateKey, publicKey} = generateKeyPairSync('rsa', {modulusLength: 2048});
  const privatePem = privateKey.export({format: 'pem', type: 'pkcs8'}) as string;
  const publicJwk = {
    ...(publicKey.export({format: 'jwk'}) as GoogleJwk),
    kid: 'qa-key-1',
    alg: 'RS256',
    use: 'sig',
  };
  const nowSec = Math.floor(baseMs / 1000);
  const baseClaims = {
    iss: 'https://accounts.google.com',
    aud: 'client-id-qa',
    exp: nowSec + 3600,
    iat: nowSec,
    nonce: safeStart.nonceChallenge,
    sub: 'google-sub-123',
    email: 'An@Gmail.com',
    email_verified: true,
    name: 'Nguyễn An',
  };
  const validJwt = signJwt(baseClaims, privatePem, 'qa-key-1');
  const identity = await verifyGoogleIdToken(validJwt, {
    clientId: 'client-id-qa',
    expectedNonceChallenge: safeStart.nonceChallenge,
    jwks: [publicJwk],
    nowMs: baseMs,
  });
  assert.equal(identity.sub, 'google-sub-123');
  assert.equal(identity.email, 'an@gmail.com');
  assert.equal(identity.name, 'Nguyễn An');

  const tamperedJwt = validJwt.slice(0, -1) + (validJwt.endsWith('a') ? 'b' : 'a');
  await deniedAsync(
    () => verifyGoogleIdToken(tamperedJwt, {clientId: 'client-id-qa', expectedNonceChallenge: safeStart.nonceChallenge, jwks: [publicJwk], nowMs: baseMs}),
    401,
  );
  await deniedAsync(
    () => verifyGoogleIdToken(signJwt({...baseClaims, exp: nowSec - 120}, privatePem, 'qa-key-1'), {clientId: 'client-id-qa', expectedNonceChallenge: safeStart.nonceChallenge, jwks: [publicJwk], nowMs: baseMs}),
    401,
  );
  await deniedAsync(
    () => verifyGoogleIdToken(signJwt({...baseClaims, aud: 'other-client'}, privatePem, 'qa-key-1'), {clientId: 'client-id-qa', expectedNonceChallenge: safeStart.nonceChallenge, jwks: [publicJwk], nowMs: baseMs}),
    401,
  );
  await deniedAsync(
    () => verifyGoogleIdToken(signJwt({...baseClaims, nonce: 'wrong-nonce'}, privatePem, 'qa-key-1'), {clientId: 'client-id-qa', expectedNonceChallenge: safeStart.nonceChallenge, jwks: [publicJwk], nowMs: baseMs}),
    401,
  );
  await deniedAsync(
    () => verifyGoogleIdToken(signJwt({...baseClaims, email_verified: false}, privatePem, 'qa-key-1'), {clientId: 'client-id-qa', expectedNonceChallenge: safeStart.nonceChallenge, jwks: [publicJwk], nowMs: baseMs}),
    403,
  );

  // Google account login: upgrade guest progress, set optional password, auto-link verified email, reject sub mismatch
  const googleGuestToken = randomBytes(32).toString('hex');
  const googleGuestId = createHash('sha256').update(googleGuestToken).digest('hex');
  createStudyProfile(db, googleGuestId, now);
  db.prepare(
    'INSERT INTO study_cards(profile_id,id,hanzi,pinyin,meaning,language,source,due,created_at) VALUES(?,?,?,?,?,?,?,?,?)',
  ).run(googleGuestId, 'w002', '谢谢', 'xièxie', 'cảm ơn', 'vi', 'QA', now, now);

  const googleFirst = loginWithGoogle(db, googleGuestId, identity);
  assert.equal(googleFirst.profileId, googleGuestId);
  assert.equal(profileForSession(db, googleFirst.secret), googleGuestId);
  assert.equal(
    (db.prepare('SELECT name FROM study_profiles WHERE id=?').get(googleGuestId) as {name: string}).name,
    'Nguyễn An',
  );
  assert.equal(
    (db.prepare('SELECT COUNT(*) as c FROM study_cards WHERE profile_id=?').get(googleGuestId) as {c: number}).c,
    1,
  );

  denied(() => loginAccount(db, {email: 'an@gmail.com', password: 'any-password'}), 401);
  const googleAgain = loginWithGoogle(db, null, identity);
  assert.equal(googleAgain.profileId, googleGuestId);

  const setPwd = changeAccountPassword(db, googleGuestId, {newPassword: 'GoogleAddedPassword123'});
  assert.equal(profileForSession(db, googleAgain.secret), null);
  assert.equal(profileForSession(db, setPwd.secret), googleGuestId);
  assert.equal(loginAccount(db, {email: 'an@gmail.com', password: 'GoogleAddedPassword123'}).profileId, googleGuestId);
  denied(() => changeAccountPassword(db, googleGuestId, {newPassword: 'CannotSkipCurrentPassword123'}), 401);

  const linkedMinh = loginWithGoogle(db, null, {
    sub: 'google-sub-minh',
    email: 'MINH@example.com',
    emailVerified: true,
    name: 'Minh Google',
  });
  assert.equal(linkedMinh.profileId, secondReg.profileId);

  denied(
    () =>
      loginWithGoogle(db, null, {
        sub: 'google-sub-other',
        email: 'minh@example.com',
        emailVerified: true,
        name: 'Conflict',
      }),
    409,
  );

  console.log(
    'PASS: scrypt password hashing, guest upgrade preserving progress, duplicate email 409, login verification, password rotation, session logout, rate limiting, and Google OIDC PKCE/RS256 account linking.',
  );
} finally {
  db.close();
  const resolved = path.resolve(directory);
  assert.ok(resolved.startsWith(path.resolve(os.tmpdir()) + path.sep) && path.basename(resolved).startsWith('mam-han-ngu-auth-'));
  fs.rmSync(resolved, {recursive: true, force: true});
}
}

void runTests().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
