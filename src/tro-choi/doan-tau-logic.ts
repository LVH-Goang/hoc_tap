/** Đoàn tàu số: mỗi chuyến là một câu "sap-xep" lấy từ bộ sinh đề Toán, nên ôn lại được. */
import type { Lop, MucDo } from "../kieu";
import { NGUON } from "../luyen-tap/nguon";
import { May } from "../toan/cong-cu";
import type { NguonTroChoi } from "./ghi-on-logic";

export const SO_CHUYEN = 5;

type Mau = readonly [maBai: string, mucDo: MucDo, mau: string];
/** Mẫu câu xếp thứ tự của từng lớp, từ dễ đến khó. Không quá bốn toa. */
export const MAU_TAU: Record<Lop, readonly Mau[]> = {
  1: [["T1-03", 2, "xep3"], ["T1-03", 3, "xep4"]],
  2: [["T2-02", 2, "xep3"], ["T2-02", 3, "xep4"]],
  3: [["T3-02", 3, "xepLM"], ["T3-01", 3, "xep"]],
  4: [["T4-07", 3, "xep"], ["T4-01", 3, "xep"]],
  5: [["T5-02", 3, "xep"]],
};

export interface Chuyen {
  nguon: NguonTroChoi;
  /** true: bé đến lớn */
  tang: boolean;
  /** các toa theo thứ tự đang đỗ ở sân ga */
  toa: string[];
  dapAn: string[];
  giaiThich: string[];
}

export function dungChuyen(nguon: NguonTroChoi): Chuyen {
  const c = NGUON[nguon.maBai].sinhDe(nguon.hat, nguon.mucDo, nguon.mau);
  if (c.dang !== "sap-xep") throw new Error(`Mẫu ${nguon.maBai} ${nguon.mau} không phải câu xếp thứ tự`);
  return { nguon, tang: !c.de.includes("lớn đến bé"), toa: c.luaChon, dapAn: c.dapAn, giaiThich: c.giaiThich };
}

export function taoVanTau(lop: Lop, hat: number): Chuyen[] {
  const r = new May(`doan-tau-${lop}-${hat}`, 100), ds = MAU_TAU[lop], daCo = new Set<string>();
  return Array.from({ length: SO_CHUYEN }, (_, i) => {
    // chuyến đầu lấy mẫu dễ, càng về sau càng khó
    const [maBai, mucDo, mau] = ds[Math.floor((i * ds.length) / SO_CHUYEN)];
    return r.lap(() => dungChuyen({ maBai, mucDo, mau, hat: r.so(1, 999999) }), (c) => {
      const khoa = [...c.dapAn].sort().join("|");
      if (daCo.has(khoa)) return false;
      daCo.add(khoa);
      return true;
    });
  });
}
