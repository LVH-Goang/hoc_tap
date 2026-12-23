/** Hái quả (C9b): câu lấy từ bộ sinh đề Toán nên dựng lại được để ôn; mỗi câu có 6 quả mang số. */
import type { Lop, MucDo } from "../kieu";
import { BO_SINH } from "../toan";
import { May } from "../toan/cong-cu";

export const SO_CAU_HAI = 10;
export const SO_QUA = 6;

export type LopHaiQua = 1 | 2 | 3;
export const lopHaiQua = (lop: Lop): LopHaiQua => (lop >= 3 ? 3 : (lop as LopHaiQua));

type Mau = readonly [maBai: string, mucDo: MucDo, mau: string];
/** Lớp 1: cộng, trừ đến 10. Lớp 2: cộng, trừ đến 100. Lớp 3: thêm bảng nhân chia và số tròn nghìn. */
export const NHOM: Record<LopHaiQua, readonly Mau[]> = {
  1: [["T1-04", 2, "cong"], ["T1-04", 2, "tru"]],
  2: [["T2-03", 1, "cong20"], ["T2-03", 1, "tru20"], ["T2-03", 2, "cong"], ["T2-03", 2, "tru"]],
  3: [["T3-04", 1, "nhan"], ["T3-04", 1, "chia"], ["T3-03", 1, "tronNghin"], ["T3-04", 2, "nhanLon"], ["T3-04", 2, "chiaLon"]],
};

export interface CauQua {
  maBai: string; mucDo: MucDo; mau: string; hat: number;
  /** ví dụ "3 + 4", không kèm "= ?" */
  phep: string;
  dapAn: number;
  /** số ghi trên các quả, có đúng một quả mang đáp án */
  qua: number[];
  /** câu gợi ý theo số bé hái nhầm */
  loi: Record<number, string>;
  goiY: string;
  /** các bước tính và kết quả, hiện sau hai lần nhầm */
  giai: string;
}

export const soCua = (s: string) => Number(s.replace(/\D/g, ""));

function quaNhieu(r: May, dapAn: number, lop: LopHaiQua, san: number[]): number[] {
  const tron = dapAn >= 1000;
  const toiDa = lop === 1 ? 10 : lop === 2 ? 100 : tron ? 100000 : 100;
  const hopLe = (x: number) => Number.isInteger(x) && x >= 0 && x <= toiDa && x !== dapAn;
  const lech = tron ? [1000, -1000, 2000, -2000, 10000, -10000, 3000, -3000] : lop === 1 ? [1, -1, 2, -2, 3, -3, 4, -4, 5, -5] : [1, -1, 2, -2, 10, -10, 3, -3, 5, -5];
  // Ưu tiên lỗi hay gặp (tối đa hai), còn lại lấy số gần đáp án
  const chon = new Set(r.xao([...new Set(san.filter(hopLe))]).slice(0, 2));
  for (const x of [...r.xao(lech.slice(0, 6)), ...lech.slice(6)].map((d) => dapAn + d).filter(hopLe)) {
    if (chon.size >= SO_QUA - 1) break;
    chon.add(x);
  }
  return r.xao([dapAn, ...chon]);
}

export function taoCauQua(lop: LopHaiQua, hat: number, [maBai, mucDo, mau]: Mau): CauQua {
  const c = BO_SINH[maBai].sinhDe(hat, mucDo, mau);
  const phep = c.de.split("\n").pop()!.replace(/\s*=\s*\?$/, "");
  const dapAn = soCua(String(c.dapAn));
  const loiHayGap = (c as { loiHayGap?: Record<string, string> }).loiHayGap ?? {};
  const loi = Object.fromEntries(Object.entries(loiHayGap).map(([k, v]) => [soCua(k), v]));
  const r = new May(`hai-qua|${maBai}|${mau}|${hat}`, 100000);
  const gt = c.giaiThich;
  return { maBai, mucDo, mau, hat, phep, dapAn, qua: quaNhieu(r, dapAn, lop, Object.keys(loi).map(Number)), loi, goiY: gt[0], giai: gt.slice(1).join(" ") || gt[0] };
}

/** Một ván: đủ các kiểu phép tính, xen kẽ, không lặp đề */
export function taoVanQua(lop: LopHaiQua, hat: number): CauQua[] {
  const nhom = NHOM[lop], ds: CauQua[] = [], daCo = new Set<string>();
  for (let i = 0; ds.length < SO_CAU_HAI; i++) {
    const c = taoCauQua(lop, hat + i, nhom[ds.length % nhom.length]);
    if (daCo.has(c.phep) && i < 500) continue;
    daCo.add(c.phep);
    ds.push(c);
  }
  return ds;
}
