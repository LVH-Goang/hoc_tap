/** Lật thẻ (C9b): cặp "phép tính ↔ kết quả" lấy từ bộ sinh đề Toán, và luật lật thẻ. */
import type { Lop, MucDo } from "../kieu";
import { BO_SINH } from "../toan";
import { May } from "../toan/cong-cu";

type Mau = readonly [maBai: string, mucDo: MucDo, mau: string];
export const NHOM: Record<Lop, readonly Mau[]> = {
  1: [["T1-04", 2, "cong"], ["T1-04", 2, "tru"]],
  2: [["T2-03", 1, "cong20"], ["T2-05", 2, "nhan"], ["T2-03", 1, "tru20"], ["T2-03", 2, "cong"], ["T2-05", 1, "nhan"], ["T2-03", 2, "tru"]],
  3: [["T3-04", 1, "nhan"], ["T3-04", 1, "chia"], ["T3-04", 2, "nhanLon"], ["T3-04", 2, "chiaLon"]],
  4: [["T4-03", 1, "nhan10"], ["T4-09", 1, "nhan"], ["T4-03", 1, "nhan10"], ["T4-09", 1, "chia"]],
  5: [["T5-04", 1, "nhan10"], ["T5-03", 1, "cong1"], ["T5-04", 1, "chia10"], ["T5-03", 1, "tru1"]],
};
export const SO_CAP: Record<Lop, number> = { 1: 4, 2: 6, 3: 8, 4: 6, 5: 6 };

export interface Cap { maBai: string; mucDo: MucDo; mau: string; hat: number; phep: string; ketQua: string }
export interface The { cap: number; loai: "phep" | "so"; chu: string }

export function taoBan(lop: Lop, hat: number): { cap: Cap[]; the: The[] } {
  const nhom = NHOM[lop], cap: Cap[] = [], daCo = new Set<string>();
  for (let i = 0; cap.length < SO_CAP[lop] && i < 2000; i++) {
    const [maBai, mucDo, mau] = nhom[(cap.length + (i > 200 ? i : 0)) % nhom.length];
    const c = BO_SINH[maBai].sinhDe(hat + i, mucDo, mau);
    const phep = c.de.split("\n").pop()!.replace(/\s*=\s*\?$/, ""), ketQua = String(c.dapAn);
    // Kết quả trong một bàn phải khác nhau, để mỗi phép chỉ có một thẻ đúng
    if (daCo.has(ketQua)) continue;
    daCo.add(ketQua);
    cap.push({ maBai, mucDo, mau, hat: hat + i, phep, ketQua });
  }
  const the = cap.flatMap((c, k): The[] => [{ cap: k, loai: "phep", chu: c.phep }, { cap: k, loai: "so", chu: c.ketQua }]);
  return { cap, the: new May(`lat-the|${lop}|${hat}`, 100000).xao(the) };
}

export interface TrangThai {
  /** thẻ đang ngửa nhưng chưa thành cặp, tối đa 2 */
  mo: number[];
  /** các cặp đã tìm được */
  xong: number[];
  /** thẻ đã từng được lật */
  daThay: number[];
  /** số lần nhầm dù thẻ kết quả đúng đã từng thấy, theo cặp */
  nham: Record<number, number>;
  soLuot: number;
}
export const DAU: TrangThai = { mo: [], xong: [], daThay: [], nham: {}, soLuot: 0 };

/**
 * Cái gì đưa vào ôn tập khi vừa tìm được một cặp:
 * true = đúng ngay; false = nhầm từ hai lần dù đã thấy thẻ đúng; null = không ghi
 * (nhầm một lần có thể chỉ do quên chỗ, cặp cuối cùng thì không cần tính).
 */
export interface Ghi { cap: number; dung: boolean | null }

export function lat(t: TrangThai, the: The[], i: number): { tt: TrangThai; ghi?: Ghi } {
  // Hai thẻ chưa khớp còn ngửa thì úp lại trước
  const mo = t.mo.length >= 2 ? [] : t.mo;
  if (t.xong.includes(the[i].cap) || mo.includes(i)) return { tt: t };
  const daThay = t.daThay.includes(i) ? t.daThay : [...t.daThay, i];
  if (!mo.length) return { tt: { ...t, mo: [i], daThay } };
  const a = the[mo[0]], b = the[i], soLuot = t.soLuot + 1;
  if (a.cap === b.cap && a.loai !== b.loai) {
    const xong = [...t.xong, a.cap], nham = t.nham[a.cap] ?? 0;
    const cuoi = xong.length * 2 === the.length;
    return { tt: { ...t, mo: [], xong, daThay, soLuot }, ghi: { cap: a.cap, dung: cuoi || nham === 1 ? null : nham === 0 } };
  }
  let nham = t.nham;
  if (a.loai !== b.loai) {
    const p = a.loai === "phep" ? a : b;
    const dungThe = the.findIndex((x) => x.cap === p.cap && x.loai === "so");
    if (t.daThay.includes(dungThe)) nham = { ...nham, [p.cap]: (nham[p.cap] ?? 0) + 1 };
  }
  return { tt: { ...t, mo: [mo[0], i], daThay, soLuot, nham } };
}
