'use client';

import {Localize} from '@/components/i18n/LocaleProvider';
import Link from 'next/link';
import {useState,type FormEvent} from 'react';
import {KeyRound,LogIn,LogOut,User,UserCheck,UserPlus} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {useStudyStore} from '@/store/useStudyStore';
import type {Snapshot} from '@/lib/study-types';
import {GoogleSignInButton} from './GoogleSignInButton';

export function AccountPanel() {
  const {data, ready, setSnapshot, reloadSession, announce} = useStudyStore();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [passwordOpen, setPasswordOpen] = useState(false);
  const hasPassword = !!data.account?.hasPassword;

  async function handlePasswordChange(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(
          hasPassword
            ? {action: 'password', currentPassword, newPassword}
            : {action: 'password', newPassword},
        ),
      });
      const result = (await response.json()) as {error?: string; snapshot?: Snapshot};
      if (!response.ok || !result.snapshot) {
        throw Error(result.error || 'Chưa đổi được mật khẩu.');
      }
      setSnapshot(result.snapshot);
      setCurrentPassword('');
      setNewPassword('');
      setPasswordOpen(false);
      announce('Đã cập nhật mật khẩu mới.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chưa đổi được mật khẩu.');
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

  if (!ready) return null;

  return (
    <Localize>
      <section className="surface account-panel">
        {data.account ? (
          <>
            <div className="account-panel-head">
              <UserCheck size={20} aria-hidden="true" />
              <h3>Tài khoản đã đăng nhập</h3>
            </div>
            <p className="account-email">
              <strong translate="no">{data.account.email}</strong>
            </p>
            {data.account.googleLinked && (
              <span className="account-provider-pill">Đã liên kết Google</span>
            )}
            <p className="content-note">
              Tiến độ học tập của bạn đang gắn với tài khoản này và có thể mở lại trên trình duyệt khác.
            </p>
            <details
              className="account-password-box"
              open={passwordOpen}
              onToggle={(event) => setPasswordOpen((event.currentTarget as HTMLDetailsElement).open)}
            >
              <summary>
                <KeyRound size={15} aria-hidden="true" />
                <span>{hasPassword ? 'Đổi mật khẩu' : 'Đặt mật khẩu đăng nhập'}</span>
              </summary>
              <form onSubmit={(event) => void handlePasswordChange(event)}>
                {!hasPassword && (
                  <p className="content-note">
                    Tạo mật khẩu riêng để có thể đăng nhập thêm bằng email.
                  </p>
                )}
                {hasPassword && (
                  <label className="field">
                    <span>Mật khẩu hiện tại</span>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(event) => setCurrentPassword(event.target.value)}
                      autoComplete="current-password"
                      required
                    />
                  </label>
                )}
                <label className="field">
                  <span>Mật khẩu mới</span>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    placeholder="Tối thiểu 8 ký tự"
                    required
                  />
                </label>
                <Button
                  type="submit"
                  disabled={busy || (hasPassword && !currentPassword) || newPassword.length < 8}
                >
                  {busy ? 'Đang cập nhật…' : hasPassword ? 'Cập nhật mật khẩu' : 'Đặt mật khẩu'}
                </Button>
              </form>
            </details>
            <div className="account-panel-actions">
              <Button variant="outline" disabled={busy} onClick={() => void handleLogout()}>
                <LogOut size={16} />
                {busy ? 'Đang xử lý…' : 'Đăng xuất'}
              </Button>
            </div>
            {error && (
              <p className="feedback incorrect" role="alert">
                {error}
              </p>
            )}
          </>
        ) : (
          <>
            <div className="account-panel-head">
              <User size={20} aria-hidden="true" />
              <h3>Tài khoản học tập</h3>
            </div>
            <p className="content-note">
              Hiện tại tiến độ đang lưu tạm theo trình duyệt này. Tạo tài khoản để giữ bài học, thẻ ghi nhớ và học tiếp trên máy khác.
            </p>
            <div className="account-panel-actions">
              <GoogleSignInButton
                configured={!!data.services.google}
                nextPath="/settings"
                className="compact"
                onUnconfigured={() =>
                  setError(
                    'Đăng nhập Google chưa được cấu hình trên máy chủ (cần thêm GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET vào cấu hình máy chủ).',
                  )
                }
              />
              <Link href="/login?mode=register" className="button-link">
                <UserPlus size={16} />
                <span>Tạo tài khoản</span>
              </Link>
              <Link href="/login" className="button-link secondary">
                <LogIn size={16} />
                <span>Đăng nhập</span>
              </Link>
            </div>
            {error && (
              <p className="feedback incorrect" role="alert">
                {error}
              </p>
            )}
          </>
        )}
      </section>
    </Localize>
  );
}
