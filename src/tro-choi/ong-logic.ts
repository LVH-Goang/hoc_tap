/** Ong tìm hoa: mỗi lượt là một câu "chọn dấu" lấy từ bộ sinh đề Toán, nên ôn lại được. */
import type { Lop, MucDo } from "../kieu";
import { NGUON } from "../luyen-tap/nguon";
import { May } from "../toan/cong-cu";
import type { NguonTroChoi } from "./ghi-on-logic";

export const SO_LUOT = 8;
export const DAU = [">", "<", "="] as const;
export type Dau = (typeof DAU)[number];
export const TEN_DAU: Record<Dau, string> = { ">": "lớn hơn", "<": "bé hơn", "=": "bằng" };

type Mau = readonly [maBai: string, mucDo: MucDo, mau: string];
/** Mẫu câu so sánh của từng lớp: so hai số trước, rồi đến hai phép tính hay hai số đo */
export const MAU_ONG: Record<Lop, readonly Mau[]> = {
  1: [["T1-03", 1, "dau"], ["T1-03", 2, "dau2"], ["T1-04", 3, "soSanh"], ["T1-05", 3, "soSanh"]],
  2: [["T2-02", 1, "dau"], ["T2-02", 2, "dauGan"], ["T2-02", 3, "dauTong"], ["T2-03", 3, "soSanh"], ["T2-04", 3, "soSanh"], ["T2-06", 3, "soSanh"]],
  3: [["T3-01", 2, "dau"], ["T3-04", 3, "soSanh"], ["T3-03", 3, "soSanh"], ["T3-05", 3, "soSanh"], ["T3-07", 3, "soSanh"]],
  4: [["T4-01", 2, "dau"], ["T4-07", 1, "cungMau"], ["T4-07", 2, "khacMau"], ["T4-07", 3, "quyDong"], ["T4-12", 3, "soSanh"]],
  5: [["T5-02", 2, "soSanh"], ["T5-01", 2, "soSanh"], ["T5-11", 3, "soSanh"]],
};

export interface Luot { nguon: NguonTroChoi; trai: string; phai: string; dapAn: Dau; giaiThich: string[] }

export function dungLuot(nguon: NguonTroChoi): Luot {
  const c = NGUON[nguon.maBai].sinhDe(nguon.hat, nguon.mucDo, nguon.mau);
  const ve = c.de.split("\n")[1]?.split(" ? ");
  if (c.dang !== "chon" || ve?.length !== 2 || !(DAU as readonly string[]).includes(c.dapAn)) throw new Error(`Mẫu ${nguon.maBai} ${nguon.mau} không phải câu chọn dấu`);
  return { nguon, trai: ve[0], phai: ve[1], dapAn: c.dapAn as Dau, giaiThich: c.giaiThich };
}

export function taoVanOng(lop: Lop, hat: number): Luot[] {
  const r = new May(`ong-tim-hoa-${lop}-${hat}`, 100), ds = MAU_ONG[lop], daCo = new Set<string>();
  // Lớp có nhiều mẫu hơn hoặc ít hơn số lượt đều được trải đều, giữ thứ tự dễ đến khó
  return Array.from({ length: SO_LUOT }, (_, i) => {
    const [maBai, mucDo, mau] = ds[Math.floor((i * ds.length) / SO_LUOT)];
    return r.lap(() => dungLuot({ maBai, mucDo, mau, hat: r.so(1, 999999) }), (c) => {
      const khoa = `${c.trai}?${c.phai}`;
      if (daCo.has(khoa)) return false;
      daCo.add(khoa);
      return true;
    });
  });
}

