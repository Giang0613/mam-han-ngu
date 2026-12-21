import {createHash, randomBytes, scryptSync, timingSafeEqual} from 'node:crypto';
import type Database from 'better-sqlite3';
import {z} from 'zod';
import {StudyError} from './study-error';
import {createStudyProfile} from './legacy-profile';
import {SESSION_SECONDS} from './profile-access';

const SCRYPT_PARAMS = {N: 16384, r: 8, p: 1} as const;
const DUMMY_HASH = 'scrypt$00112233445566778899aabbccddeeff$' + '00'.repeat(64);
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
const emailSchema = z.string().trim().email().max(120);

function assertPasswordPolicy(password: string) {
  const normalized = password.normalize('NFKC');
  if (normalized.length < 8 || normalized.length > 128 || Buffer.byteLength(normalized, 'utf8') > 512) {
    throw new StudyError(400, 'Mật khẩu cần từ 8 đến 128 ký tự.');
  }
  return normalized;
}

export function hashPassword(password: string) {
  const normalized = assertPasswordPolicy(password);
  const salt = randomBytes(16);
  const derived = scryptSync(normalized, salt, 64, SCRYPT_PARAMS);
  return `scrypt$${salt.toString('hex')}$${derived.toString('hex')}`;
}

export function verifyPassword(password: string, stored: string) {
  const normalized = password.normalize('NFKC');
  if (!normalized || Buffer.byteLength(normalized, 'utf8') > 512) return false;
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, saltHex, hashHex] = parts;
  if (!/^[a-f0-9]{32}$/i.test(saltHex) || !/^[a-f0-9]{128}$/i.test(hashHex)) return false;
  const salt = Buffer.from(saltHex, 'hex');
  const expected = Buffer.from(hashHex, 'hex');
  const actual = scryptSync(normalized, salt, 64, SCRYPT_PARAMS);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function issueSession(db: Database.Database, profileId: string, now: Date) {
  const secret = randomBytes(32).toString('hex');
  const nowIso = now.toISOString();
  const expiresIso = new Date(now.getTime() + SESSION_SECONDS * 1000).toISOString();
  db.prepare('DELETE FROM study_sessions WHERE expires_at<=?').run(nowIso);
  db.prepare('INSERT INTO study_sessions(token_hash,profile_id,created_at,expires_at) VALUES(?,?,?,?)').run(hash(secret), profileId, nowIso, expiresIso);
  return secret;
}

function resolveTargetProfileId(
  db: Database.Database,
  currentProfileId: string | null,
  preferredName: string,
  overwriteCustomName: boolean,
  nowIso: string,
) {
  const existingGuest = currentProfileId
    ? (db
        .prepare(
          'SELECT p.id,p.name FROM study_profiles p LEFT JOIN study_accounts a ON a.profile_id=p.id WHERE p.id=? AND a.profile_id IS NULL',
        )
        .get(currentProfileId) as {id: string; name: string} | undefined)
    : undefined;

  if (existingGuest) {
    if (preferredName && (overwriteCustomName || existingGuest.name === 'Học viên')) {
      db.prepare('UPDATE study_profiles SET name=? WHERE id=?').run(preferredName, existingGuest.id);
    }
    return existingGuest.id;
  }

  const profileId = hash(randomBytes(32).toString('hex'));
  createStudyProfile(db, profileId, nowIso);
  if (preferredName) {
    db.prepare('UPDATE study_profiles SET name=? WHERE id=?').run(preferredName, profileId);
  }
  return profileId;
}

export function registerAccount(
  db: Database.Database,
  currentProfileId: string | null,
  input: {name: string; email: string; password: string},
) {
  const name = input.name.trim();
  const parsedEmail = emailSchema.safeParse(input.email);
  if (!parsedEmail.success) {
    throw new StudyError(400, 'Email chưa hợp lệ.');
  }
  const email = parsedEmail.data.toLowerCase();
  if (!name || name.length > 60) {
    throw new StudyError(400, 'Tên hiển thị cần từ 1 đến 60 ký tự.');
  }
  const passwordHash = hashPassword(input.password);
  const now = new Date();
  const nowIso = now.toISOString();

  return db.transaction(() => {
    const taken = db.prepare('SELECT 1 FROM study_accounts WHERE email=?').get(email);
    if (taken) {
      throw new StudyError(409, 'Email này đã được đăng ký. Hãy chuyển sang đăng nhập.');
    }

    const profileId = resolveTargetProfileId(db, currentProfileId, name, true, nowIso);
    db.prepare('INSERT INTO study_accounts(profile_id,email,password_hash,google_sub,created_at,updated_at) VALUES(?,?,?,?,?,?)').run(
      profileId,
      email,
      passwordHash,
      null,
      nowIso,
      nowIso,
    );
    const secret = issueSession(db, profileId, now);
    return {secret, profileId};
  })();
}

export function loginAccount(db: Database.Database, input: {email: string; password: string}) {
  const parsedEmail = emailSchema.safeParse(input.email);
  if (!parsedEmail.success) {
    throw new StudyError(400, 'Email chưa hợp lệ.');
  }
  const email = parsedEmail.data.toLowerCase();
  const row = db
    .prepare('SELECT a.profile_id,a.password_hash FROM study_accounts a JOIN study_profiles p ON p.id=a.profile_id WHERE a.email=?')
    .get(email) as {profile_id: string; password_hash: string} | undefined;
  const ok = verifyPassword(input.password, row?.password_hash || DUMMY_HASH);
  if (!row || !row.password_hash || !ok) {
    throw new StudyError(401, 'Email hoặc mật khẩu chưa đúng.');
  }
  const now = new Date();
  const secret = db.transaction(() => issueSession(db, row.profile_id, now))();
  return {secret, profileId: row.profile_id};
}

export function loginWithGoogle(
  db: Database.Database,
  currentProfileId: string | null,
  input: {sub: string; email: string; emailVerified: boolean; name?: string},
) {
  const sub = input.sub.trim();
  if (!sub || sub.length > 128) {
    throw new StudyError(400, 'Mã định danh Google chưa hợp lệ.');
  }
  if (input.emailVerified !== true) {
    throw new StudyError(403, 'Tài khoản Google này chưa xác minh địa chỉ email.');
  }
  const parsedEmail = emailSchema.safeParse(input.email);
  if (!parsedEmail.success) {
    throw new StudyError(400, 'Email từ Google chưa hợp lệ.');
  }
  const email = parsedEmail.data.toLowerCase();
  const preferredName = (input.name || '').trim().slice(0, 60);
  const now = new Date();
  const nowIso = now.toISOString();

  return db.transaction(() => {
    const bySub = db
      .prepare('SELECT a.profile_id FROM study_accounts a JOIN study_profiles p ON p.id=a.profile_id WHERE a.google_sub=?')
      .get(sub) as {profile_id: string} | undefined;
    if (bySub) {
      const secret = issueSession(db, bySub.profile_id, now);
      return {secret, profileId: bySub.profile_id};
    }

    const byEmail = db
      .prepare('SELECT a.profile_id,a.google_sub FROM study_accounts a JOIN study_profiles p ON p.id=a.profile_id WHERE a.email=?')
      .get(email) as {profile_id: string; google_sub: string | null} | undefined;
    if (byEmail) {
      if (byEmail.google_sub && byEmail.google_sub !== sub) {
        throw new StudyError(409, 'Email này đã gắn với một tài khoản Google khác.');
      }
      db.prepare('UPDATE study_accounts SET google_sub=?,updated_at=? WHERE profile_id=?').run(
        sub,
        nowIso,
        byEmail.profile_id,
      );
      const secret = issueSession(db, byEmail.profile_id, now);
      return {secret, profileId: byEmail.profile_id};
    }

    const profileId = resolveTargetProfileId(db, currentProfileId, preferredName, false, nowIso);
    db.prepare('INSERT INTO study_accounts(profile_id,email,password_hash,google_sub,created_at,updated_at) VALUES(?,?,?,?,?,?)').run(
      profileId,
      email,
      '',
      sub,
      nowIso,
      nowIso,
    );
    const secret = issueSession(db, profileId, now);
    return {secret, profileId};
  })();
}

export function changeAccountPassword(
  db: Database.Database,
  profileId: string,
  input: {currentPassword?: string; newPassword: string},
) {
  const row = db.prepare('SELECT password_hash FROM study_accounts WHERE profile_id=?').get(profileId) as
    | {password_hash: string}
    | undefined;
  if (!row) {
    throw new StudyError(404, 'Hồ sơ này chưa gắn tài khoản đăng nhập.');
  }
  if (row.password_hash !== '' && !verifyPassword(input.currentPassword || '', row.password_hash)) {
    throw new StudyError(401, 'Mật khẩu hiện tại chưa đúng.');
  }
  const nextHash = hashPassword(input.newPassword);
  const now = new Date();
  const secret = db.transaction(() => {
    db.prepare('UPDATE study_accounts SET password_hash=?,updated_at=? WHERE profile_id=?').run(
      nextHash,
      now.toISOString(),
      profileId,
    );
    db.prepare('DELETE FROM study_sessions WHERE profile_id=?').run(profileId);
    return issueSession(db, profileId, now);
  })();
  return {secret};
}

export function logoutSession(db: Database.Database, token?: string) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return;
  db.prepare('DELETE FROM study_sessions WHERE token_hash=?').run(hash(token));
}
