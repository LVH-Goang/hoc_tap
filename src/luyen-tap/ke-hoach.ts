/** Kế hoạch hôm nay (C9d): ôn câu cũ, học một bài, chơi một trò. Chỉ gợi ý, không khoá phần nào. */
import type { Lop } from "../kieu";
import type { DauVaoLuu, KeHoachLuu } from "../luu-tru/ke-hoach-ngay";
import type { TienDo } from "../luu-tru/kieu-luu";
import { BAI, monCuaBai, monCuaLop, type Mon } from "../noi-dung";
import { bam } from "../noi-dung/xao";
import { baiNenHoc } from "../trang/bai-tiep";
import { KHONG_KHOA, type XetKhoa } from "./khoa-goi";
import { SO_CAU_ON, demOnTheoMon, trangThaiBai } from "./luot";
import { NGUON } from "./nguon";

/** Bài hổng đầu tiên theo bài đầu vào mà bé chưa đạt lần nào. Bé đã đổi lớp thì kết quả cũ không còn dùng. */
export function baiHong(lop: Lop, td: TienDo, mon: Mon, dv: DauVaoLuu | null, khoa: XetKhoa = KHONG_KHOA): string | undefined {
  if (dv?.lop !== lop) return undefined;
  return dv.hong[mon]?.find((m) => BAI[m] && NGUON[m] && !khoa(m) && !td.bai[m]?.ngayDat.length && trangThaiBai(td, m) !== "vung");
}
/** Bài nên học của một môn: phần hổng trước, rồi mới theo thứ tự chương trình */
export const baiGoiY = (lop: Lop, td: TienDo, mon: Mon, dv: DauVaoLuu | null, khoa: XetKhoa = KHONG_KHOA) => {
  const hong = baiHong(lop, td, mon, dv, khoa);
  return hong ? BAI[hong] : baiNenHoc(lop, td, mon, undefined, khoa);
};

/** Toán và Tiếng Việt luân phiên theo ngày. Ngày thứ năm của mỗi vòng dành cho một môn khác của lớp. */
export function monHomNay(lop: Lop, homNay: string): Mon {
  const n = Math.floor(Date.parse(`${homNay}T00:00:00Z`) / 86_400_000);
  const khac = monCuaLop(lop).filter((m) => m !== "toan" && m !== "tieng-viet");
  if (n % 5 === 4 && khac.length) return khac[Math.floor(n / 5) % khac.length];
  return (n % 5) % 2 ? "tieng-viet" : "toan";
}

/**
 * Kế hoạch của hôm nay. Đã lập trong ngày thì giữ nguyên, để bé làm xong một việc mà hai việc kia không đổi.
 * `soOn` là số câu ôn lúc lập kế hoạch, tối đa một lượt.
 */
export function lapKeHoach(cu: KeHoachLuu | null, beId: string, lop: Lop, td: TienDo, homNay: string, tro: string[], dv: DauVaoLuu | null, boNghe = false, khoa: XetKhoa = KHONG_KHOA): KeHoachLuu {
  if (cu && cu.ngay === homNay && cu.lop === lop && BAI[cu.maBai] && tro.includes(cu.tro)) {
    // Gói vừa hết trong ngày: chỉ đổi bài đang khoá, giữ dấu đã ôn và đã chơi
    return khoa(cu.maBai) && !cu.xong.includes("bai") ? { ...cu, maBai: baiGoiY(lop, td, monHomNay(lop, homNay), dv, khoa).ma } : cu;
  }
  return {
    ngay: homNay, lop, xong: [],
    maBai: baiGoiY(lop, td, monHomNay(lop, homNay), dv, khoa).ma,
    tro: tro[bam(`${beId}|${homNay}`) % tro.length],
    soOn: Math.min(SO_CAU_ON, demOnTheoMon(td, lop, homNay, boNghe).tong),
  };
}

export interface ViecHien { ma: "on" | "bai" | "choi"; xong: boolean }
/** Ba việc để hiện. Không có câu nào đến hạn thì bỏ việc ôn, không bắt bé ôn cho đủ. */
export const cacViec = (k: KeHoachLuu, onCon: number): ViecHien[] => [
  ...(k.soOn > 0 || onCon > 0 ? [{ ma: "on" as const, xong: onCon === 0 || k.xong.includes("on") }] : []),
  { ma: "bai", xong: k.xong.includes("bai") },
  { ma: "choi", xong: k.xong.includes("choi") },
];
export const monCuaKeHoach = (k: KeHoachLuu): Mon => monCuaBai(k.maBai);
