/**
 * Kế hoạch hôm nay và kết quả bài kiểm tra đầu vào. Chỉ nhớ trên máy này, không đồng bộ:
 * mất thì web lập lại kế hoạch mới, không mất tiến độ học.
 */
import { z } from "zod";

const VIEC = ["on", "bai", "choi"] as const;
export type ViecNgay = (typeof VIEC)[number];
const lop = z.number().int().min(1).max(5);
const sKeHoach = z.object({ ngay: z.string(), lop, maBai: z.string(), tro: z.string(), soOn: z.number().int().min(0), xong: z.array(z.enum(VIEC)) });
export type KeHoachLuu = z.infer<typeof sKeHoach>;
/** Bài còn hổng theo môn, xếp từ bài nên học trước. Chỉ dùng khi bé còn ở đúng lớp đã làm bài đầu vào. */
const sDauVao = z.object({ lop, ngay: z.string(), hong: z.record(z.string(), z.array(z.string())) });
export type DauVaoLuu = z.infer<typeof sDauVao>;

const DAU = ["ke-hoach-ngay:", "dau-vao:"] as const;
function doc<T>(khoa: string, kieu: z.ZodType<T>): T | null {
  try { return kieu.parse(JSON.parse(localStorage.getItem(khoa) ?? "")); } catch { return null; }
}
function ghi(khoa: string, x: unknown) {
  try { localStorage.setItem(khoa, JSON.stringify(x)); } catch { /* không nhớ được thì lần sau lập lại */ }
}
export const docKeHoach = (beId: string) => doc(DAU[0] + beId, sKeHoach);
export const ghiKeHoach = (beId: string, k: KeHoachLuu) => ghi(DAU[0] + beId, k);
export const docDauVao = (beId: string) => doc(DAU[1] + beId, sDauVao);
export const ghiDauVao = (beId: string, d: DauVaoLuu) => ghi(DAU[1] + beId, d);

/** Bé vừa làm xong một việc. Kế hoạch của ngày khác thì bỏ qua. */
export function danhDauViec(beId: string, viec: ViecNgay, homNay: string, maBai?: string) {
  const k = docKeHoach(beId);
  if (!k || k.ngay !== homNay || k.xong.includes(viec)) return;
  // Học bài khác bài được gợi ý vẫn tính, và thẻ ghi đúng bài bé đã học
  ghiKeHoach(beId, { ...k, xong: [...k.xong, viec], ...(viec === "bai" && maBai ? { maBai } : {}) });
}
/** Xoá bé hay đặt lại tiến độ thì xoá luôn phần này */
export function quenBe(beId: string) {
  try { for (const d of DAU) localStorage.removeItem(d + beId); } catch { /* không có gì để xoá */ }
}
