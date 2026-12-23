/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** Địa chỉ Supabase. Không có thì build chạy như chặng 1, không nối máy chủ. */
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_THANH_TOAN_GIA_LAP?: string;
  /** Khoá CÔNG KHAI (anon / publishable). Tuyệt đối không đặt khoá bí mật ở đây. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
}
