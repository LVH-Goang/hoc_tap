/**
 * Hạn gói máy chủ báo lần gần nhất, cất trên máy để bé mất mạng hay phiên đăng nhập hết hạn vẫn học được phần đã mua.
 * Đây chỉ là khoá ở giao diện: máy chủ mới là nơi quyết hạn gói, và mỗi lần có mạng thì hỏi lại để sửa chỗ này.
 * Máy chưa từng tải nội dung thì sửa tay chỗ này cũng không có bài trả phí (trừ Toán): máy chủ tự kiểm tra gói rồi mới gửi.
 */
const KHOA = "goi-da-mua";

export function docHanGoi(bayGio = Date.now()): number | null {
  try {
    const het = Date.parse(localStorage.getItem(KHOA) ?? "");
    return het > bayGio ? het : null;
  } catch { return null; }
}
/** VIP không có ngày hết hạn: máy nhớ 30 ngày, mỗi lần có mạng lại hỏi. Quản trị bỏ tích thì lần hỏi sau khoá lại. */
const NHO_VIP_MS = 30 * 86_400_000;
export const hanCuaQuyen = (q: { conGoi: boolean; vip?: boolean; hetHanLuc?: string }, bayGio = Date.now()): string | undefined =>
  q.vip ? new Date(bayGio + NHO_VIP_MS).toISOString() : q.conGoi ? q.hetHanLuc : undefined;

/** undefined: máy chủ báo không còn gói */
export function ghiHanGoi(hetHanLuc: string | undefined): void {
  try { if (hetHanLuc) localStorage.setItem(KHOA, hetHanLuc); else localStorage.removeItem(KHOA); } catch { /* không ghi được thì lần sau hỏi lại */ }
}
