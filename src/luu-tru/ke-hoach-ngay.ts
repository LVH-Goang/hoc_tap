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

const DAU = ["ke-hoach-ngay:", "dau-vao:", "giao-bai:", "muc-tieu-tuan:"] as const;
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

/** Bài phụ huynh giao. `luotLucGiao` là số lượt bé đã làm bài đó lúc được giao: làm thêm một lượt là xong. */
const sGiao = z.array(z.object({ maBai: z.string(), ngay: z.string(), luotLucGiao: z.number().int().min(0) }));
export type BaiGiao = z.infer<typeof sGiao>[number];
export const TOI_DA_GIAO = 5;
export const docGiaoBai = (beId: string): BaiGiao[] => doc(DAU[2] + beId, sGiao) ?? [];
export const ghiGiaoBai = (beId: string, ds: BaiGiao[]) => ghi(DAU[2] + beId, ds.slice(0, TOI_DA_GIAO));
export const daXongBaiGiao = (g: BaiGiao, soLuot: number) => soLuot > g.luotLucGiao;
/** Số ngày muốn học mỗi tuần (1–7) do phụ huynh đặt; null là chưa đặt */
export const docMucTieuTuan = (beId: string) => doc(DAU[3] + beId, z.number().int().min(1).max(7));
export function ghiMucTieuTuan(beId: string, soNgay: number | null) {
  if (soNgay !== null) return ghi(DAU[3] + beId, soNgay);
  try { localStorage.removeItem(DAU[3] + beId); } catch { /* không có gì để xoá */ }
}
