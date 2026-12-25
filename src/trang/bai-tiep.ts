import type { BaiHoc, Lop } from "../kieu";
import type { TienDo } from "../luu-tru/kieu-luu";
import { KHONG_KHOA, type XetKhoa } from "../luyen-tap/khoa-goi";
import { trangThaiBai } from "../luyen-tap/luot";
import { baiCuaLop, type Mon } from "../noi-dung";

/** Bài nên học: bài đầu tiên chưa vững mà các bài nên học trước đã được luyện. Chỉ gợi ý. Không bao giờ gợi ý bài đang khoá vì chưa có gói. */
export function baiNenHoc(lop: Lop, td: TienDo, mon: Mon, tru?: string, khoa: XetKhoa = KHONG_KHOA): BaiHoc {
  const ds = baiCuaLop(lop, mon).filter((b) => !khoa(b.ma)); // vài bài đầu luôn mở nên không bao giờ rỗng
  const chuaLam = ds.filter((b) => b.ma !== tru && trangThaiBai(td, b.ma) !== "vung");
  const san = (b: BaiHoc) => b.baiTruoc.every((m) => !ds.some((x) => x.ma === m) || (td.bai[m]?.soLuot ?? 0) > 0);
  // Bài đã đạt một lần thì để ngày khác làm lại, ưu tiên bài chưa đạt
  return chuaLam.find((b) => san(b) && !td.bai[b.ma]?.ngayDat.length) ?? chuaLam.find(san) ?? chuaLam[0] ?? ds.find((b) => b.ma !== tru) ?? ds[0];
}
