import type { Lop } from "../kieu";
import type { LuotHoc, TienDo } from "../luu-tru/kieu-luu";
import { baiCuaLop, monCuaLop, thieuNoiDung, type Mon } from "../noi-dung";
import { ngayCua } from "./lich-on";
import { trangThaiBai, type TrangThaiBai } from "./luot";
import { NGUON } from "./nguon";

/**
 * Giấy khen tự học: tặng khi học xong mọi bài của một môn trong lớp, hoặc của cả lớp. Chỉ để động viên, không phải giấy của trường (C15: kết quả do máy của bé chấm).
 * Tính từ tiến độ đang có, không lưu thêm. Xong một bài là làm hết ít nhất một lượt; điểm thấp vẫn tính, vì khen sự chăm chỉ.
 */
export type LoaiGiay = Mon | "ca-lop";
export const LA_LOP = (x: string | undefined): x is "1" | "2" | "3" | "4" | "5" => /^[1-5]$/.test(x ?? "");

export const baiCuaGiay = (lop: Lop, loai: LoaiGiay): string[] => (loai === "ca-lop" ? monCuaLop(lop) : [loai]).flatMap((m) => baiCuaLop(lop, m).map((b) => b.ma));
/** Bài cần gói mà máy chưa tải nội dung thì vẫn là bài có câu hỏi, không được coi là chỉ cần đọc */
const coCau = (ma: string) => !!NGUON[ma] || thieuNoiDung(ma);
const daXong = (td: TienDo, ma: string) => { const b = td.bai[ma]; return !!b && (coCau(ma) ? b.soLuot > 0 : b.daHocGiang); };

export interface TienGiay { loai: LoaiGiay; lop: Lop; xong: number; tong: number; dat: boolean; cay: TrangThaiBai[] }
export function xetGiay(td: TienDo, lop: Lop, loai: LoaiGiay): TienGiay {
  const ds = baiCuaGiay(lop, loai), xong = ds.filter((ma) => daXong(td, ma)).length;
  return { loai, lop, xong, tong: ds.length, dat: ds.length > 0 && xong === ds.length, cay: ds.map((ma) => trangThaiBai(td, ma)) };
}
/** Giấy của lớp đang học (đã đạt hay chưa), rồi giấy đã đạt ở lớp khác */
export function dsGiay(td: TienDo, lop: Lop): TienGiay[] {
  const cua = (l: Lop) => ([...monCuaLop(l), "ca-lop"] as LoaiGiay[]).map((m) => xetGiay(td, l, m));
  return [...cua(lop), ...([1, 2, 3, 4, 5] as Lop[]).filter((l) => l !== lop).flatMap((l) => cua(l).filter((g) => g.dat))];
}
/** Giấy vừa đạt nhờ lượt đầu tiên của bài này; làm lại bài cũ thì không báo nữa. Xong cả lớp thì báo giấy cả lớp. */
export function giayVuaDat(td: TienDo, lop: Lop, mon: Mon, maBai: string): TienGiay | null {
  if (td.bai[maBai]?.soLuot !== 1) return null;
  return [xetGiay(td, lop, "ca-lop"), xetGiay(td, lop, mon)].find((g) => g.dat && baiCuaGiay(lop, g.loai).includes(maBai)) ?? null;
}
/** Ngày học xong: lượt đầu của bài xong sau cùng. Thiếu lịch sử của bài nào (học ở máy khác) thì không đoán được, lấy hôm nay. */
export function ngayDatGiay(luot: Pick<LuotHoc, "maBai" | "ketThuc">[], ds: string[], homNay: Date): string {
  const dau = new Map<string, string>();
  for (const l of luot) if (!dau.has(l.maBai) || l.ketThuc < dau.get(l.maBai)!) dau.set(l.maBai, l.ketThuc);
  const lamDuoc = ds.filter(coCau);
  if (!lamDuoc.length || lamDuoc.some((ma) => !dau.has(ma))) return ngayCua(homNay);
  return ngayCua(new Date(lamDuoc.map((ma) => dau.get(ma)!).sort().at(-1)!));
}
