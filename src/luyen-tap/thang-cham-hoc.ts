import type { TienDo } from "../luu-tru/kieu-luu";

/** Tháng chăm học: ngày làm từ 10 câu là một ngày học, đủ 12 ngày trong tháng thì có giấy khen. Cùng luật với so_ngay_hoc ở máy chủ, nhưng bé học hai máy trong một ngày thì máy chủ cộng câu của cả hai, còn đây chỉ lấy máy nhiều câu hơn, nên giấy khen có thể ít hơn vài ngày. thang dạng "2026-12". */
export const DU_NGAY_THANG = 12, CAU_MOI_NGAY = 10;
export const LA_THANG = (x: string | undefined): x is string => /^20\d\d-(0[1-9]|1[0-2])$/.test(x ?? "");
export const tenThang = (t: string) => `Tháng ${Number(t.slice(5))} năm ${t.slice(0, 4)}`;
export function cachThang(d: Date, n: number): string { const x = new Date(d.getFullYear(), d.getMonth() - n, 1); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`; }
export const soNgayHoc = (td: TienDo, thang: string): number => Object.entries(td.ngay).filter(([n, v]) => n.startsWith(`${thang}-`) && v.soCau >= CAU_MOI_NGAY).length;
/** Các tháng đã đủ ngày, mới nhất trước */
export function thangDaDat(td: TienDo): { thang: string; soNgay: number }[] {
  return [...new Set(Object.keys(td.ngay).map((n) => n.slice(0, 7)))].filter(LA_THANG).map((thang) => ({ thang, soNgay: soNgayHoc(td, thang) })).filter((t) => t.soNgay >= DU_NGAY_THANG).sort((a, b) => b.thang.localeCompare(a.thang));
}
/** Ngày ghi trên giấy: ngày cuối tháng, hoặc hôm nay nếu tháng chưa hết */
export function ngayGiayThang(thang: string, homNay: string): string {
  const cuoi = `${thang}-${String(new Date(Number(thang.slice(0, 4)), Number(thang.slice(5)), 0).getDate()).padStart(2, "0")}`;
  return homNay < cuoi ? homNay : cuoi;
}
