/** Ngày lưu dạng "2026-12-16" theo lịch trên máy của bé: qua nửa đêm là sang ngày mới, đổi múi giờ không làm lệch lịch. */
export function ngayCua(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function congNgay(ngay: string, n: number): string {
  const [nam, thang, ng] = ngay.split("-").map(Number);
  return new Date(Date.UTC(nam, thang - 1, ng + n)).toISOString().slice(0, 10);
}

/** Quay lại sau 1 ngày, rồi 3 ngày, rồi 7 ngày. Đúng cả ba lần thì bỏ khỏi danh sách ôn; sai thì về mốc 1 ngày. */
export const KHOANG_ON = [1, 3, 7] as const;
export interface MucOn { maBai: string; mucDo: 1 | 2 | 3; mau: string; bac: number; ngayOn: string }

/** Đúng thì giãn dần 1, 3, 7 ngày. Sai thì về 1 ngày. Trả null khi đã qua hết các mốc. */
export function capNhatOn(muc: MucOn, dung: boolean, homNay: string): MucOn | null {
  if (!dung) return { ...muc, bac: 0, ngayOn: congNgay(homNay, KHOANG_ON[0]) };
  if (!denHan(muc, homNay)) return muc; // chưa tới hẹn thì không được nhảy cóc
  const bac = muc.bac + 1;
  return bac >= KHOANG_ON.length ? null : { ...muc, bac, ngayOn: congNgay(homNay, KHOANG_ON[bac]) };
}
export const denHan = (muc: Pick<MucOn, "ngayOn">, homNay: string) => muc.ngayOn <= homNay;
export const khoaOn = (m: Pick<MucOn, "maBai" | "mucDo" | "mau">) => `${m.maBai}|${m.mucDo}|${m.mau}`;
