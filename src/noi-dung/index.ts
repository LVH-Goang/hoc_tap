import { z } from "zod";
import { xao } from "./xao";
import { sBaiDoc, sBaiHoc, sCauHoi, type BaiHoc, type CauHoi, type Lop } from "../kieu";
import a1 from "./tieng-anh-lop-1.json" with { type: "json" };
import a2 from "./tieng-anh-lop-2.json" with { type: "json" };
import a3 from "./tieng-anh-lop-3.json" with { type: "json" };
import a4 from "./tieng-anh-lop-4.json" with { type: "json" };
import a5 from "./tieng-anh-lop-5.json" with { type: "json" };
import x1 from "./tu-nhien-xa-hoi-lop-1.json" with { type: "json" };
import x2 from "./tu-nhien-xa-hoi-lop-2.json" with { type: "json" };
import x3 from "./tu-nhien-xa-hoi-lop-3.json" with { type: "json" };
import k4 from "./khoa-hoc-lop-4.json" with { type: "json" };
import k5 from "./khoa-hoc-lop-5.json" with { type: "json" };
import c3 from "./tin-hoc-lop-3.json" with { type: "json" };
import c4 from "./tin-hoc-lop-4.json" with { type: "json" };
import c5 from "./tin-hoc-lop-5.json" with { type: "json" };
import v1 from "./tieng-viet-lop-1.json" with { type: "json" };
import v2 from "./tieng-viet-lop-2.json" with { type: "json" };
import v3 from "./tieng-viet-lop-3.json" with { type: "json" };
import v4 from "./tieng-viet-lop-4.json" with { type: "json" };
import v5 from "./tieng-viet-lop-5.json" with { type: "json" };
import l1 from "./toan-lop-1.json" with { type: "json" };
import l2 from "./toan-lop-2.json" with { type: "json" };
import l3 from "./toan-lop-3.json" with { type: "json" };
import l4 from "./toan-lop-4.json" with { type: "json" };
import l5 from "./toan-lop-5.json" with { type: "json" };

export const DS_BAI: BaiHoc[] = [l1, l2, l3, l4, l5].flatMap((f) => sBaiHoc.array().parse(f));

/** Một file Tiếng Việt: bài giảng, bài đọc dùng chung và câu hỏi soạn sẵn (câu đọc hiểu ghi mã bài đọc ở "baiDoc") */
const sTepSoanSan = z.object({
  bai: sBaiHoc.array(),
  baiDoc: sBaiDoc.extend({ id: z.string().min(1) }).array(),
  cauHoi: z.looseObject({ baiDoc: z.string().optional() }).array(),
});
const docSoanSan = (ds: unknown[]) => {
  const tep = ds.map((f) => sTepSoanSan.parse(f));
  const cau: CauHoi[] = tep.flatMap((f) => {
  const doc = new Map(f.baiDoc.map((d) => [d.id, { tieuDe: d.tieuDe, chu: d.chu }]));
  return f.cauHoi.map((c) => {
    if (c.baiDoc !== undefined && !doc.has(c.baiDoc)) throw new Error(`Không có bài đọc ${c.baiDoc}`);
    return xao(sCauHoi.parse({ ...c, baiDoc: c.baiDoc === undefined ? undefined : doc.get(c.baiDoc) }));
  });
  });
  return { bai: tep.flatMap((f) => f.bai), cau };
};
export const { bai: DS_BAI_TV, cau: CAU_TV } = docSoanSan([v1, v2, v3, v4, v5]);
/** Bài mẫu các môn khác (chặng 3). Để riêng với Tiếng Việt: máy kiểm tra duyệt đọc hai nhóm theo hai cách */
export const { bai: DS_BAI_KHAC, cau: CAU_KHAC } = docSoanSan([a1, a2, a3, a4, a5, x1, x2, x3, k4, k5, c3, c4, c5]);

/** Mọi môn, để tra theo mã bài. DS_BAI và BAI_THEO_LOP chỉ gồm Toán. */
export const BAI: Record<string, BaiHoc> = Object.fromEntries([...DS_BAI, ...DS_BAI_TV, ...DS_BAI_KHAC].map((b) => [b.ma, b]));

export type Mon = "toan" | "tieng-viet" | "tieng-anh" | "tu-nhien-xa-hoi" | "khoa-hoc" | "tin-hoc";
export const CAC_MON: Mon[] = ["toan", "tieng-viet", "tieng-anh", "tu-nhien-xa-hoi", "khoa-hoc", "tin-hoc"];
const MON_THEO_CHU: Record<string, Mon> = { T: "toan", V: "tieng-viet", A: "tieng-anh", X: "tu-nhien-xa-hoi", K: "khoa-hoc", C: "tin-hoc" };
export const monCuaBai = (ma: string): Mon => MON_THEO_CHU[ma[0]] ?? "toan";

const theoLop = (ds: BaiHoc[]) => Object.fromEntries(([1, 2, 3, 4, 5] as Lop[]).map((l) => [l, ds.filter((b) => b.lop === l)])) as Record<Lop, BaiHoc[]>;
export const BAI_THEO_LOP = theoLop(DS_BAI);
export const BAI_TV_THEO_LOP = theoLop(DS_BAI_TV);
const THEO_MON = Object.fromEntries(CAC_MON.map((m) => [m, theoLop(Object.values(BAI).filter((b) => monCuaBai(b.ma) === m))])) as Record<Mon, Record<Lop, BaiHoc[]>>;
export const baiCuaLop = (lop: Lop, mon: Mon = "toan"): BaiHoc[] => THEO_MON[mon][lop];
/** Các môn lớp này có bài, theo thứ tự hiện trên màn hình */
export const monCuaLop = (lop: Lop): Mon[] => CAC_MON.filter((m) => baiCuaLop(lop, m).length > 0);

export function chuDeCuaLop(lop: Lop, mon: Mon = "toan"): { ten: string; bai: BaiHoc[] }[] {
  const nhom = new Map<string, BaiHoc[]>();
  for (const b of baiCuaLop(lop, mon)) nhom.set(b.chuDe, [...(nhom.get(b.chuDe) ?? []), b]);
  return [...nhom].map(([ten, bai]) => ({ ten, bai }));
}
