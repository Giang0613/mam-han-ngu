'use client';

import {Localize} from '@/components/i18n/LocaleProvider';
import Link from 'next/link';
import {useRouter,useSearchParams} from 'next/navigation';
import {useState,type FormEvent} from 'react';
import {ArrowRight,CheckCircle2,Eye,EyeOff,KeyRound,LogIn,LogOut,UserCheck,UserPlus} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {useStudyStore} from '@/store/useStudyStore';
import type {Snapshot} from '@/lib/study-types';
import {GoogleSignInButton} from './GoogleSignInButton';

const GOOGLE_UNCONFIGURED_MESSAGE =
  'Đăng nhập Google chưa được cấu hình trên máy chủ (cần thêm GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET vào cấu hình máy chủ).';

const GOOGLE_ERROR_MESSAGES: Record<string, string> = {
  google_unconfigured: GOOGLE_UNCONFIGURED_MESSAGE,
  google_cancelled: 'Bạn đã hủy đăng nhập bằng Google.',
  google_state: 'Phiên xác thực Google đã hết hạn hoặc không hợp lệ. Hãy bấm thử lại.',
  google_unverified: 'Tài khoản Google này chưa xác minh địa chỉ email.',
  google_conflict: 'Email này đã gắn với một tài khoản Google khác.',
  google_rate_limit: 'Có quá nhiều lượt đăng nhập. Hãy đợi ít phút rồi thử lại.',
  google_failed: 'Chưa đăng nhập được bằng Google. Hãy thử lại.',
};

export function AuthCard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawMode = searchParams.get('mode');
  const rawNext = searchParams.get('next') || '/';
  const rawQueryError = searchParams.get('error') || '';
  const safeNext = /^\/(?!\/)/.test(rawNext) ? rawNext : '/';

  const {data, ready, setSnapshot, reloadSession, announce} = useStudyStore();
  const mode: 'login' | 'register' = rawMode === 'register' ? 'register' : 'login';
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const name =
    nameDraft !== null
      ? nameDraft
      : ready && data.profile.name && data.profile.name !== 'Học viên'
        ? data.profile.name
        : '';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dismissedQueryError, setDismissedQueryError] = useState('');

  const queryError =
    rawQueryError && rawQueryError !== dismissedQueryError
      ? GOOGLE_ERROR_MESSAGES[rawQueryError] || GOOGLE_ERROR_MESSAGES.google_failed
      : '';
  const visibleError = error || queryError;

  function clearErrors() {
    setError('');
    if (rawQueryError) setDismissedQueryError(rawQueryError);
  }

  function switchMode(nextMode: 'login' | 'register') {
    clearErrors();
    const params = new URLSearchParams(searchParams.toString());
    params.delete('error');
    if (nextMode === 'register') params.set('mode', 'register');
    else params.delete('mode');
    const qs = params.toString();
    router.replace(qs ? `/login?${qs}` : '/login', {scroll: false});
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    clearErrors();
    try {
      const payload =
        mode === 'register'
          ? {action: 'register', name: name.trim(), email: email.trim(), password}
          : {action: 'login', email: email.trim(), password};
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as {error?: string; snapshot?: Snapshot};
      if (!response.ok || !result.snapshot) {
        throw Error(result.error || 'Chưa thực hiện được. Hãy thử lại.');
      }
      setSnapshot(result.snapshot);
      announce(
        mode === 'register'
          ? 'Đã tạo tài khoản và lưu tiến độ hiện tại.'
          : 'Đã đăng nhập thành công.',
      );
      router.push(safeNext);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chưa thực hiện được. Hãy thử lại.');
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({action: 'logout'}),
      });
      const result = (await response.json()) as {error?: string};
      if (!response.ok) throw Error(result.error || 'Chưa đăng xuất được.');
      await reloadSession();
      announce('Đã đăng xuất khỏi tài khoản.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chưa đăng xuất được.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Localize>
      <div className="auth-layout">
        <section className="auth-intro">
          <div className="auth-badge">
            <span>Mầm Hán Ngữ</span>
          </div>
          <h1>Giữ trọn hành trình học tiếng Trung của bạn.</h1>
          <p className="auth-lead">
            Đăng nhập để lưu bài tập HSK, thẻ ghi nhớ và điểm XP vào tài khoản riêng, đồng thời mở lại tiến độ trên bất kỳ trình duyệt nào.
          </p>
          <ul className="auth-benefits">
            <li>
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>Tạo tài khoản sẽ giữ nguyên toàn bộ bài đã học trên trình duyệt này.</span>
            </li>
            <li>
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>Học tiếp thẻ ôn SM-2 và mục tiêu mỗi ngày khi đổi thiết bị.</span>
            </li>
            <li>
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>Vẫn có thể học thử dạng khách trước khi gắn email và mật khẩu.</span>
            </li>
          </ul>
        </section>

        <section className="surface auth-card">
          {ready && data.account ? (
            <div className="auth-signed-in">
              <div className="auth-signed-in-head">
                <UserCheck size={22} aria-hidden="true" />
                <div>
                  <h2>Bạn đang đăng nhập</h2>
                  <p>Hồ sơ học tập đã được gắn với tài khoản của bạn.</p>
                </div>
              </div>
              <div className="auth-identity-box">
                <span className="auth-identity-label">Email tài khoản</span>
                <strong translate="no">{data.account.email}</strong>
                {data.account.googleLinked && (
                  <span className="account-provider-pill">Đã liên kết Google</span>
                )}
                <span className="auth-identity-name">
                  <span>Tên hiển thị: </span>
                  <span translate="no">{data.profile.name}</span>
                </span>
              </div>
              <div className="auth-signed-in-actions">
                <Link href="/" className="button-link">
                  <span>Về trang học hôm nay</span>
                  <ArrowRight size={17} />
                </Link>
                <Link href="/settings" className="button-link secondary">
                  Cài đặt tài khoản
                </Link>
                <Button variant="outline" disabled={busy} onClick={() => void handleLogout()}>
                  <LogOut size={16} />
                  {busy ? 'Đang xử lý…' : 'Đăng xuất'}
                </Button>
              </div>
              {visibleError && (
                <p className="feedback incorrect" role="alert">
                  {visibleError}
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="auth-tabs" role="tablist" aria-label="Chọn hình thức tài khoản">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
                  onClick={() => switchMode('login')}
                >
                  <LogIn size={16} aria-hidden="true" />
                  <span>Đăng nhập</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
                  onClick={() => switchMode('register')}
                >
                  <UserPlus size={16} aria-hidden="true" />
                  <span>Tạo tài khoản</span>
                </button>
              </div>

              <GoogleSignInButton
                configured={!!data.services.google}
                nextPath={safeNext}
                onUnconfigured={() => {
                  clearErrors();
                  setError(GOOGLE_UNCONFIGURED_MESSAGE);
                }}
              />

              <div className="auth-divider" aria-hidden="true">
                <span>hoặc dùng email</span>
              </div>

              <form className="auth-form" onSubmit={(event) => void submit(event)}>
                {mode === 'register' && (
                  <label className="field">
                    <span>Tên hiển thị</span>
                    <input
                      type="text"
                      value={name}
                      onChange={(event) => {
                        clearErrors();
                        setNameDraft(event.target.value);
                      }}
                      maxLength={60}
                      autoComplete="name"
                      placeholder="Nhập tên của bạn"
                      required
                    />
                  </label>
                )}

                <label className="field">
                  <span>Email</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => {
                      clearErrors();
                      setEmail(event.target.value);
                    }}
                    maxLength={120}
                    autoComplete="email"
                    placeholder="ban@example.com"
                    required
                  />
                </label>

                <label className="field">
                  <span>Mật khẩu</span>
                  <div className="password-field">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(event) => {
                        clearErrors();
                        setPassword(event.target.value);
                      }}
                      minLength={mode === 'register' ? 8 : 1}
                      maxLength={128}
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      placeholder={mode === 'register' ? 'Tối thiểu 8 ký tự' : 'Nhập mật khẩu'}
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      onClick={() => setShowPassword((prev) => !prev)}
                    >
                      {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                    </button>
                  </div>
                  {mode === 'register' && (
                    <small>Tối thiểu 8 ký tự. Tiến độ đang có trên trình duyệt này sẽ được lưu vào tài khoản.</small>
                  )}
                </label>

                {visibleError && (
                  <p className="feedback incorrect" role="alert">
                    {visibleError}
                  </p>
                )}

                <Button
                  type="submit"
                  size="lg"
                  className="auth-submit"
                  disabled={busy || !email.trim() || !password || (mode === 'register' && !name.trim())}
                >
                  {mode === 'register' ? (
                    <>
                      <UserPlus size={17} />
                      <span>{busy ? 'Đang tạo tài khoản…' : 'Tạo tài khoản'}</span>
                    </>
                  ) : (
                    <>
                      <LogIn size={17} />
                      <span>{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</span>
                    </>
                  )}
                </Button>
              </form>

              <div className="auth-card-footer">
                <Link href="/settings" className="text-link">
                  <KeyRound size={15} aria-hidden="true" />
                  <span>Có mã khôi phục MHS? Khôi phục hồ sơ trong Cài đặt →</span>
                </Link>
              </div>
            </>
          )}
        </section>
      </div>
    </Localize>
  );
}
