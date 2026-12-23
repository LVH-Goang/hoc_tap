/** Đồ trang trí vườn (C9b): giá cố định, đổi bằng sao đã kiếm. Không ngẫu nhiên, không tiền thật.
 *  `td.sao` không bao giờ bị trừ: sao còn dùng được = sao đã kiếm trừ giá các món đã đổi. */
import type { TienDo } from "../luu-tru/kieu-luu";

export type LoaiDo = "chau" | "rao" | "ban";
export interface MonDo { ma: string; ten: string; loai: LoaiDo; gia: number }

export const TEN_LOAI: Record<LoaiDo, string> = { chau: "Chậu cây", rao: "Hàng rào", ban: "Bạn nhỏ" };
/** Số món cùng loại được bày một lúc: bày thêm thì món cũ nhất được cất vào */
export const TOI_DA_BAY: Record<LoaiDo, number> = { chau: 1, rao: 1, ban: 3 };

export const DO_TRANG_TRI: MonDo[] = [
  { ma: "chau-gom", ten: "Chậu gốm", loai: "chau", gia: 20 },
  { ma: "chau-cham", ten: "Chậu chấm bi", loai: "chau", gia: 30 },
  { ma: "chau-sao", ten: "Chậu ngôi sao", loai: "chau", gia: 45 },
  { ma: "rao-go", ten: "Rào gỗ", loai: "rao", gia: 40 },
  { ma: "rao-trang", ten: "Rào trắng", loai: "rao", gia: 60 },
  { ma: "buom", ten: "Bướm", loai: "ban", gia: 15 },
  { ma: "oc-sen", ten: "Ốc sên", loai: "ban", gia: 25 },
  { ma: "bo-rua", ten: "Bọ rùa", loai: "ban", gia: 35 },
  { ma: "nhim", ten: "Nhím", loai: "ban", gia: 50 },
];

const tim = (ma: string) => DO_TRANG_TRI.find((m) => m.ma === ma);
const daDoi = (td: TienDo) => [...new Set(td.trangTri?.daDoi ?? [])];

/** Sao còn đổi được. Mã lạ (bản web mới hơn) không tính giá; không bao giờ âm. */
export const saoCon = (td: TienDo) => Math.max(0, td.sao - daDoi(td).reduce((t, ma) => t + (tim(ma)?.gia ?? 0), 0));

export const daCo = (td: TienDo, ma: string) => daDoi(td).includes(ma);

/** Các món đang bày: chỉ món đã đổi, mỗi loại không quá số cho phép (giữ món bày sau) */
export function dangBay(td: TienDo): MonDo[] {
  const ds = [...new Set(td.trangTri?.dangBay ?? [])].filter((ma) => daCo(td, ma)).flatMap((ma) => tim(ma) ?? []);
  return ds.filter((m, i) => ds.slice(i + 1).filter((x) => x.loai === m.loai).length < TOI_DA_BAY[m.loai]);
}

/** Bày ra hoặc cất đi một món đã đổi. Không đổi gì thì trả đúng `td` cũ. */
export function bayDo(td: TienDo, ma: string, bay: boolean): TienDo {
  const mon = tim(ma);
  if (!mon || !daCo(td, ma) || dangBay(td).some((m) => m.ma === ma) === bay) return td;
  let ds = (td.trangTri?.dangBay ?? []).filter((x) => x !== ma);
  if (bay) {
    const cungLoai = ds.filter((x) => tim(x)?.loai === mon.loai);
    const bo = cungLoai.slice(0, Math.max(0, cungLoai.length - TOI_DA_BAY[mon.loai] + 1));
    ds = [...ds.filter((x) => !bo.includes(x)), ma];
  }
  return { ...td, trangTri: { daDoi: daDoi(td), dangBay: ds } };
}

/** Đổi sao lấy một món rồi bày ngay. Thiếu sao, đã có hoặc mã lạ thì trả đúng `td` cũ. */
export function doiDo(td: TienDo, ma: string): TienDo {
  const mon = tim(ma);
  if (!mon || daCo(td, ma) || saoCon(td) < mon.gia) return td;
  return bayDo({ ...td, trangTri: { daDoi: [...daDoi(td), ma], dangBay: td.trangTri?.dangBay ?? [] } }, ma, true);
}
