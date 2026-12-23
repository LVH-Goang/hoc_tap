/** Đua bảng nhân (C9b): sinh câu từ bộ sinh đề Toán, suy thành tích cũ từ các lần trả lời đã lưu. */
import type { Lop, MucDo } from "../kieu";
import type { TraLoiLuu } from "../luu-tru/kieu-luu";
import { BO_SINH } from "../toan";

export const SO_CAU_DUA = 20;
/** Ván có tính giờ mang mã bắt đầu bằng tiền tố này. Vẫn là UUID hợp lệ, nên đồng bộ như mọi dòng khác. */
export const TIEN_TO_DUA = "dbdbdbdb";
export const maVanDua = (ma: string) => TIEN_TO_DUA + ma.slice(TIEN_TO_DUA.length);

/** Lớp 2 chỉ có bảng 2 và 5 (T2-05), lớp 3 trở lên đủ bảng 2 đến 9 (T3-04) */
const NHOM: Record<"nho" | "lon", [maBai: string, mucDo: MucDo, mau: string][]> = {
  nho: [["T2-05", 2, "nhan"]],
  lon: [["T3-04", 1, "nhan"], ["T3-04", 2, "nhanLon"]],
};
export const nhomCua = (lop: Lop) => NHOM[lop <= 2 ? "nho" : "lon"];

export interface CauDua { maBai: string; mucDo: MucDo; mau: string; hat: number; phep: string; dapAn: string }

export function taoVanDua(lop: Lop, hat: number): CauDua[] {
  const nhom = nhomCua(lop), ds: CauDua[] = [], daCo = new Set<string>();
  for (let i = 0; ds.length < SO_CAU_DUA; i++) {
    const [maBai, mucDo, mau] = nhom[ds.length % nhom.length];
    const c = BO_SINH[maBai].sinhDe(hat + i, mucDo, mau);
    const phep = c.de.split("\n").pop()!;
    if (daCo.has(phep) && i < 3000) continue;
    daCo.add(phep);
    ds.push({ maBai, mucDo, mau, hat: hat + i, phep, dapAn: String(c.dapAn) });
  }
  return ds;
}

export interface ThanhTich { dung: number; giay: number; /** giây tính từ lúc xuất phát tới khi xong câu thứ i */ moc: number[] }

export const hon = (a: ThanhTich, b: ThanhTich) => a.dung > b.dung || (a.dung === b.dung && a.giay < b.giay);

/** Ván hay nhất đã đua đủ số câu với cùng bộ bảng: nhiều câu đúng hơn, bằng nhau thì nhanh hơn */
export function thanhTichCu(traLoi: Pick<TraLoiLuu, "luotId" | "maBai" | "dung" | "luc" | "giay">[], lop: Lop): ThanhTich | null {
  const bai = nhomCua(lop)[0][0];
  const van = new Map<string, typeof traLoi>();
  for (const t of traLoi) {
    if (!t.luotId.startsWith(TIEN_TO_DUA) || t.maBai !== bai) continue;
    van.set(t.luotId, [...(van.get(t.luotId) ?? []), t]);
  }
  let tot: ThanhTich | null = null;
  for (const ds of van.values()) {
    if (ds.length !== SO_CAU_DUA) continue;
    const xep = [...ds].sort((a, b) => a.luc.localeCompare(b.luc));
    const dau = Date.parse(xep[0].luc) - xep[0].giay * 1000;
    const moc = xep.map((t) => Math.max(0, (Date.parse(t.luc) - dau) / 1000));
    const tt = { dung: xep.filter((t) => t.dung).length, giay: moc[moc.length - 1], moc };
    if (!tot || hon(tt, tot)) tot = tt;
  }
  return tot;
}

export const vietGiay = (s: number) => {
  const n = Math.round(s);
  return n < 60 ? `${n} giây` : `${Math.floor(n / 60)} phút ${n % 60} giây`;
};
