'use client';

import {Localize} from '@/components/i18n/LocaleProvider';

const SUPPORT_EMAIL = 'giangsenpai118@gmail.com';

export function PrivacyPolicyContent() {
  return (
    <Localize>
      <main className="workspace" style={{maxWidth: 980, margin: '0 auto', paddingTop: 24, paddingBottom: 56}}>
        <article className="surface" style={{padding: 'clamp(22px, 4vw, 42px)', lineHeight: 1.75}}>
          <h1>Chính sách quyền riêng tư</h1>
          <p className="content-note">Cập nhật ngày 9 tháng 12 năm 2026</p>

          <p>
            Mầm Hán Ngữ là ứng dụng học tiếng Trung ưu tiên tiếng Việt. Chính sách này giải thích cách ứng dụng sử dụng dữ liệu tài khoản và dữ liệu học tập.
          </p>

          <h2>Đăng nhập Google</h2>
          <p>
            Khi bạn chọn đăng nhập Google, ứng dụng chỉ yêu cầu các quyền OpenID Connect{' '}
            <code>openid</code>, <code>email</code>, <code>profile</code>. Ứng dụng nhận mã định danh Google ổn định, email đã xác minh và tên hiển thị nếu có. Các thông tin này được dùng để tạo hoặc liên kết tài khoản Mầm Hán Ngữ, đăng nhập và hiển thị danh tính tài khoản. Ứng dụng không truy cập Gmail, Google Drive hay danh bạ. Token OAuth chỉ được dùng để hoàn tất đăng nhập và không được lưu làm dữ liệu tài khoản.
          </p>

          <h2>Dữ liệu tài khoản và học tập</h2>
          <p>
            Ứng dụng lưu email và mã định danh Google, tên hiển thị và tùy chọn học, cùng dữ liệu học tập như bài đã làm, thẻ ôn, mục đã lưu, kết quả kiểm tra trình độ và tiến độ. Với tài khoản email, mật khẩu được lưu dưới dạng mã băm. Cookie phiên cần thiết giúp duy trì đăng nhập và bảo vệ luồng xác thực.
          </p>

          <h2>Lưu trữ và nhà cung cấp dịch vụ</h2>
          <p>
            Dữ liệu tài khoản và học tập được lưu trong cơ sở dữ liệu Mầm Hán Ngữ vận hành trên Cloudflare. Google xử lý yêu cầu đăng nhập và trả về các trường danh tính nêu trên; hoạt động học tập không được gửi cho Google. Nếu tính năng gia sư AI hoặc chấm nói được bật, nội dung văn bản hoặc âm thanh bạn gửi có thể được chuyển tới nhà cung cấp đã cấu hình cho tính năng đó. Các tính năng AI và giọng nói bên ngoài hiện bị tắt mặc định trên bản public.
          </p>

          <h2>Lưu giữ và lựa chọn của bạn</h2>
          <p>
            Dữ liệu tài khoản và học tập được giữ khi tài khoản còn hoạt động. Phiên đăng nhập hết hạn sau tối đa một năm. Bạn có thể xuất tiến độ học trong phần Cài đặt. Để yêu cầu truy cập, sửa hoặc xóa tài khoản và dữ liệu học liên kết, hãy liên hệ địa chỉ bên dưới. Chúng tôi có thể yêu cầu xác minh quyền sở hữu tài khoản trước khi xử lý.
          </p>

          <h2>Liên hệ</h2>
          <p>
            Yêu cầu về quyền riêng tư và tài khoản:{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
          </p>
        </article>
      </main>
    </Localize>
  );
}
