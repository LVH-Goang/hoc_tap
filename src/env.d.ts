/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** Địa chỉ Supabase. Không có thì build chạy như chặng 1, không nối máy chủ. */
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_THANH_TOAN_GIA_LAP?: string;
  /** "1": bán gói học. Xem src/luu-tru/bat-thanh-toan.ts */
  readonly VITE_BAT_THANH_TOAN?: string;
  readonly VITE_EMAIL_HO_TRO?: string;
  /** Chỗ phụ huynh nhắn khi quên mật khẩu, ví dụ "Zalo 0912 345 678" */
  readonly VITE_LIEN_HE?: string;
  /** "1": cho đăng ký và lấy lại mật khẩu bằng email. Chỉ bật khi đã nối dịch vụ gửi thư. */
  readonly VITE_DANG_KY_EMAIL?: string;
  /** Khoá CÔNG KHAI (anon / publishable). Tuyệt đối không đặt khoá bí mật ở đây. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
}
