/** Lịch học trong tuần, tính từ tiến độ đang có. Không đếm chuỗi ngày liền: nghỉ một hôm không mất gì. */
import type { TienDo } from "../luu-tru/kieu-luu";
import { congNgay } from "./lich-on";

export interface NgayTuan { ngay: string; thu: "T2" | "T3" | "T4" | "T5" | "T6" | "T7" | "CN"; soCau: number; homNay: boolean }
const THU = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;

/** Bảy ngày của tuần chứa `homNay` (dạng "2026-12-26"), bắt đầu từ thứ hai */
export function tuanHoc(td: TienDo, homNay: string): NgayTuan[] {
  const thu = (new Date(homNay + "T00:00:00Z").getUTCDay() + 6) % 7;
  return THU.map((t, i) => {
    const ngay = congNgay(homNay, i - thu);
    return { ngay, thu: t, soCau: td.ngay[ngay]?.soCau ?? 0, homNay: ngay === homNay };
  });
}
export const soNgayHocTuan = (td: TienDo, homNay: string) => tuanHoc(td, homNay).filter((n) => n.soCau > 0).length;
