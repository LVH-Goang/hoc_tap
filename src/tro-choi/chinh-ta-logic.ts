/** Ván "Săn chính tả": 10 câu chọn cách viết đúng, lấy từ câu Tiếng Việt đã soạn và từ chinh-ta.json. */
import { z } from "zod";
import type { CauHoi, Lop } from "../kieu";
import { CAU_TV } from "../noi-dung";
import { bam, xao } from "../noi-dung/xao";
import du from "./chinh-ta.json" with { type: "json" };
import type { NguonTroChoi } from "./ghi-on-logic";

export const sTuChinhTa = z.object({
  lop: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  nghia: z.string().min(1), dung: z.string().min(1), sai: z.array(z.string().min(1)).min(1).max(2),
  trangThai: z.enum(["cho-duyet", "da-duyet"]),
});
export const TU_CHINH_TA = sTuChinhTa.array().parse(du.tu);
export const SO_CAU_SAN = 10;

export interface CauSan {
  nguon: NguonTroChoi;
  de: string;
  /** câu đọc to cho bé chưa đọc thạo */
  doc: string;
  luaChon: string[];
  dapAn: string;
  giaiThich: string;
  /** hiện sau lần chọn sai, không được lộ đáp án */
  goiY: string;
}

const BAI_CHINH_TA = ["V1-03", "V1-04", "V2-04"];
const MAU_CHINH_TA = new Set(["chọn từ viết đúng", "chọn câu viết đúng", "sửa từ viết sai", "viết hoa đầu câu", "viết hoa tên người", "câu đúng cả hoa và dấu"]);
const laCauSan = (c: CauHoi): c is Extract<CauHoi, { dang: "chon" }> => c.dang === "chon" && BAI_CHINH_TA.includes(c.maBai) && MAU_CHINH_TA.has(c.mau);

/** Từ tự viết được ôn lại ở bài chính tả gần nhất: lớp 1 là V1-03, từ lớp 2 là V2-04 */
export const nguonCuaTu = (lop: Lop, dung: string): NguonTroChoi =>
  ({ maBai: lop === 1 ? "V1-03" : "V2-04", mucDo: 2, mau: "chọn từ viết đúng", hat: bam(`chinh-ta|${dung}`) });

const tron = <T,>(ds: T[], hat: number, khoa: (x: T) => string) => [...ds].sort((a, b) => bam(`${hat}|${khoa(a)}`) - bam(`${hat}|${khoa(b)}`));

/** Gợi ý cho từ tự viết, chọn theo chỗ hai cách viết khác nhau */
export function goiYTu(dung: string, sai: string): string {
  const giong = (doi: (s: string) => string) => doi(dung) === doi(sai);
  if (giong((s) => s.replace(/k/g, "c"))) return "Âm “cờ”: viết k trước i, e, ê; viết c trước a, ă, â, o, ô, ơ, u, ư.";
  if (giong((s) => s.replace(/gh/g, "g"))) {
    const ngh = /ngh/.test(dung + sai);
    return `Viết ${ngh ? "ngh" : "gh"} trước i, e, ê; viết ${ngh ? "ng" : "g"} trước a, ă, â, o, ô, ơ, u, ư.`;
  }
  // bỏ dấu hỏi (U+0309) và dấu ngã (U+0303) để so hai cách viết
  if (giong((s) => s.normalize("NFD").replace(/[\u0303\u0309]/g, ""))) return "Chú ý dấu hỏi và dấu ngã. Con đọc chậm tiếng có dấu ấy.";
  if (giong((s) => s.replace(/tr/g, "ch"))) return "Chú ý âm đầu ch hay tr. Con nhớ lại nghĩa của từ.";
  if (giong((s) => s.replace(/x/g, "s"))) return "Chú ý âm đầu s hay x. Con nhớ lại nghĩa của từ.";
  if (giong((s) => s.replace(/gi|r/g, "d"))) return "Chú ý âm đầu d, gi hay r. Con nhớ lại nghĩa của từ.";
  return "Chú ý vần và âm cuối của từng tiếng.";
}

export function taoVanSan(lop: Lop, hat: number): CauSan[] {
  const soan: CauSan[] = tron(CAU_TV.filter(laCauSan).filter((c) => +c.maBai[1] === lop), hat, (c) => c.id).slice(0, SO_CAU_SAN / 2)
    .map((c) => ({ nguon: { maBai: c.maBai, mucDo: c.mucDo, mau: c.mau, hat: bam(c.id) }, de: c.de, doc: c.de, luaChon: c.luaChon, dapAn: c.dapAn, giaiThich: c.giaiThich[c.giaiThich.length - 1], goiY: c.giaiThich[0] }));
  const tu = tron(TU_CHINH_TA.filter((t) => t.lop === lop), hat, (t) => t.dung).slice(0, SO_CAU_SAN - soan.length).map((t): CauSan => {
    const c = xao({ id: `${hat}|${t.dung}`, dang: "chon", luaChon: [t.dung, ...t.sai], dapAn: t.dung } as CauHoi) as Extract<CauHoi, { dang: "chon" }>;
    return { nguon: nguonCuaTu(lop, t.dung), de: t.nghia, doc: `${t.nghia} Con tìm chữ: ${t.dung}.`, luaChon: c.luaChon, dapAn: t.dung, giaiThich: `Viết đúng là “${t.dung}”.`, goiY: goiYTu(t.dung, t.sai[0]) };
  });
  return tron([...soan, ...tu], hat + 1, (c) => c.dapAn + c.de);
}
