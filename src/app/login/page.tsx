'use client';

import {Suspense} from 'react';
import Link from 'next/link';
import {Localize} from '@/components/i18n/LocaleProvider';
import {AuthCard} from '@/components/auth/AuthCard';

export default function LoginPage() {
  return (
    <Localize>
      <main className="workspace">
        <Suspense fallback={<Localize><p className="route-loading">Đang tải trang đăng nhập…</p></Localize>}>
          <AuthCard />
        </Suspense>
        <p className="content-note" style={{maxWidth: 760, margin: '0 auto 28px', textAlign: 'center'}}>
          Đăng nhập Google chỉ dùng thông tin danh tính cơ bản của tài khoản.{' '}
          <Link className="text-link" href="/chinh-sach-bao-mat">
            Xem chính sách quyền riêng tư.
          </Link>
        </p>
      </main>
    </Localize>
  );
}
