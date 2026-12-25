/**
 * CÔNG TẮC BÁN GÓI HỌC. Một biến duy nhất trong file .env ở thư mục gốc: VITE_BAT_THANH_TOAN
 *   = 1            hiện giá, mua gói, đơn hàng ở góc phụ huynh và khoá các bài cần gói
 *   bỏ trống, khác  web miễn phí: mọi bài mở, không có chữ nào về gói hay tiền (mặc định)
 * Đổi xong phải build lại. Bản giả lập để test luôn bật phần mua, nhưng chỉ khoá bài khi được yêu cầu.
 */
const BAT = (import.meta.env.VITE_BAT_THANH_TOAN as string | undefined)?.trim() === "1";
const GIA_LAP = (import.meta.env.VITE_THANH_TOAN_GIA_LAP as string | undefined) === "1";
export const BAT_THANH_TOAN = BAT || GIA_LAP;

/** Bản đóng gói này có để nội dung trả phí ở máy chủ không. Điều kiện phải giống hệt `canTach` trong vite.config.ts. */
export const TACH_NOI_DUNG = import.meta.env.PROD && BAT && !GIA_LAP && Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

/** Có khoá bài theo gói không. Bản giả lập: đặt localStorage["gia-lap-khoa-goi"]="1" để thử. */
export function batKhoaBai(): boolean {
  if (GIA_LAP) { try { return localStorage.getItem("gia-lap-khoa-goi") === "1"; } catch { return false; } }
  return BAT;
}
