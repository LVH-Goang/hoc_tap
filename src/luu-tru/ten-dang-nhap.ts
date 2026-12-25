/**
 * Tài khoản do quản trị cấp sẵn: phụ huynh đăng nhập bằng TÊN, không cần email.
 * Máy chủ đăng nhập bắt buộc có email nên tên được ghép với tên miền .invalid (không bao giờ có thật, thư không tới ai).
 * Phải khớp supabase/functions/_shared/tai-khoan-cap.ts.
 */
export const MIEN_TEN = "phu-huynh.invalid";
export const DANG_TEN = /^[a-z0-9][a-z0-9._-]{2,29}$/;

/** Chữ gõ ở ô đăng nhập thành email gửi máy chủ: có @ thì giữ nguyên, không thì coi là tên đăng nhập */
export const emailTuChuGo = (chu: string): string => { const s = chu.trim().toLowerCase(); return s && !s.includes("@") ? `${s}@${MIEN_TEN}` : s; };
/** Tên đăng nhập của tài khoản cấp sẵn, null nếu là tài khoản email thường */
export const tenTuEmail = (email: string): string | null => (email.endsWith(`@${MIEN_TEN}`) ? email.slice(0, -MIEN_TEN.length - 1) : null);

/** Mặc định tắt: phụ huynh đăng ký bằng tên, không cần email. Bật khi máy chủ đã gửi được thư. */
export const DANG_KY_EMAIL = (import.meta.env?.VITE_DANG_KY_EMAIL as string | undefined)?.trim() === "1";
export const LIEN_HE = (import.meta.env?.VITE_LIEN_HE as string | undefined)?.trim() ?? "";

/** Gợi ý tên từ chữ quản trị gõ: "Mẹ Bống 3A" thành "mebong3a" */
export const suaTen = (chu: string): string => chu.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 30);
