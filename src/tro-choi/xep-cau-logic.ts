/** Ván "Xếp câu": câu tự viết trong xep-cau.json, mỗi tiếng (kèm dấu câu) là một thẻ. */
import { z } from "zod";
import type { Lop } from "../kieu";
import { CAU_TV } from "../noi-dung";
import { bam } from "../noi-dung/xao";
import type { NguonTroChoi } from "./ghi-on-logic";
import du from "./xep-cau.json" with { type: "json" };

export const sCauXep = z.object({
  lop: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  cau: z.string().min(1),
  /** các trật tự khác cũng đúng, dùng đúng bộ tiếng của "cau" */
  khac: z.array(z.string().min(1)).optional(),
  trangThai: z.enum(["cho-duyet", "da-duyet"]),
});
export const CAU_XEP = sCauXep.array().parse(du.cau);

/** Câu dài hơn thì ít câu hơn, để một ván vẫn gọn trong 2–4 phút */
export const SO_CAU_XEP: Record<Lop, number> = { 1: 8, 2: 8, 3: 7, 4: 6, 5: 6 };

/** Câu được ôn lại ở bài Tiếng Việt gần nhất với việc đặt câu của lớp: [mã bài, mẫu câu có sẵn trong bài] */
const BAI_ON: Record<Lop, [string, string]> = {
  1: ["V1-02", "xếp tiếng thành câu"],
  2: ["V2-06", "xếp từ thành câu"],
  3: ["V3-03", "xepCau"],
  4: ["V4-02", "xepCau"],
  5: ["V5-03", "cách nối vế câu"],
};
const nguonLop = (lop: Lop): Omit<NguonTroChoi, "hat"> => {
  const [maBai, mau] = BAI_ON[lop];
  return { maBai, mau, mucDo: CAU_TV.find((c) => c.maBai === maBai && c.mau === mau)?.mucDo ?? 2 };
};

export interface CauXep {
  nguon: NguonTroChoi;
  cau: string;
  /** các thẻ đã xáo */
  the: string[];
  /** mọi trật tự được chấp nhận */
  dapAn: string[][];
}

export const tachTieng = (s: string) => s.split(" ");
const tron = <T,>(ds: T[], khoa: (x: T, i: number) => string) =>
  ds.map((x, i) => [bam(khoa(x, i)), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

export const xepDung = (c: CauXep, chon: string[]) => c.dapAn.some((d) => d.length === chon.length && d.every((t, i) => t === chon[i]));

/** Số tiếng đầu câu đã đúng chỗ, tính theo trật tự khớp nhiều nhất */
export const soDungDau = (c: CauXep, chon: string[]) => Math.max(...c.dapAn.map((d) => {
  let n = 0;
  while (n < chon.length && d[n] === chon[n]) n++;
  return n;
}));

export function taoVanXep(lop: Lop, hat: number): CauXep[] {
  return tron(CAU_XEP.filter((c) => c.lop === lop), (c) => `${hat}|${c.cau}`).slice(0, SO_CAU_XEP[lop]).map((c) => {
    const dapAn = [c.cau, ...(c.khac ?? [])].map(tachTieng);
    const cau: CauXep = { nguon: { ...nguonLop(lop), hat: bam(`xep-cau|${c.cau}`) }, cau: c.cau, the: [], dapAn };
    cau.the = tron(dapAn[0], (t, i) => `${hat}|${c.cau}|${t}|${i}`);
    // Xáo xong mà đã đúng sẵn thì đảo ngược
    if (xepDung(cau, cau.the)) cau.the.reverse();
    return cau;
  });
}
