import type {Metadata} from 'next';
import {getLocale} from '@/lib/i18n/server';
import {translate} from '@/lib/i18n/translate';
import {PrivacyPolicyContent} from '@/components/legal/PrivacyPolicyContent';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: translate('Chính sách quyền riêng tư · Mầm Hán Ngữ', locale),
    description: translate('Cách Mầm Hán Ngữ sử dụng dữ liệu tài khoản, tiến độ học và đăng nhập Google.', locale),
  };
}

export default function PrivacyPolicyPage() {
  return <PrivacyPolicyContent />;
}
