import {cookies} from 'next/headers';
import {z} from 'zod';
import {sqlite} from '@/db';
import {
  COOKIE_NAME,
  StudyError,
  clearLearnerSession,
  getProfile,
  handleError,
  readBody,
  respond,
  setLearnerSession,
  snapshot,
} from '@/lib/study-server';
import {profileForSession} from '@/lib/server/profile-access';
import {reserveAuthAttempt} from '@/lib/server/study-guards';
import {changeAccountPassword, loginAccount, logoutSession, registerAccount} from '@/lib/server/account-auth';

export const runtime = 'nodejs';

const schema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('register'),
      name: z.string().trim().min(1).max(60),
      email: z.string().trim().email().max(120),
      password: z.string().min(8).max(128),
    })
    .strict(),
  z
    .object({
      action: z.literal('login'),
      email: z.string().trim().email().max(120),
      password: z.string().min(1).max(128),
    })
    .strict(),
  z.object({action: z.literal('logout')}).strict(),
  z
    .object({
      action: z.literal('password'),
      currentPassword: z.string().max(128).optional(),
      newPassword: z.string().min(8).max(128),
    })
    .strict(),
]);

export async function POST(req: Request) {
  try {
    const parsed = schema.safeParse(await readBody(req, 4000));
    if (!parsed.success) {
      throw new StudyError(400, 'Thông tin tài khoản chưa hợp lệ. Hãy kiểm tra email và mật khẩu (tối thiểu 8 ký tự).');
    }
    const data = parsed.data;
    const jar = await cookies();
    const token = jar.get(COOKIE_NAME)?.value;

    if (data.action === 'register') {
      const normalizedEmail = data.email.trim().toLowerCase();
      reserveAuthAttempt(sqlite, req, normalizedEmail);
      const currentProfileId = profileForSession(sqlite, token);
      const {secret, profileId} = registerAccount(sqlite, currentProfileId, data);
      await setLearnerSession(secret);
      return respond({authenticated: true, snapshot: snapshot(profileId)});
    }

    if (data.action === 'login') {
      const normalizedEmail = data.email.trim().toLowerCase();
      reserveAuthAttempt(sqlite, req, normalizedEmail);
      const {secret, profileId} = loginAccount(sqlite, data);
      await setLearnerSession(secret);
      return respond({authenticated: true, snapshot: snapshot(profileId)});
    }

    if (data.action === 'logout') {
      logoutSession(sqlite, token);
      await clearLearnerSession();
      return respond({authenticated: false});
    }

    const profileId = await getProfile();
    reserveAuthAttempt(sqlite, req);
    const {secret} = changeAccountPassword(sqlite, profileId, data);
    await setLearnerSession(secret);
    return respond({updated: true, snapshot: snapshot(profileId)});
  } catch (error) {
    return handleError(error);
  }
}
