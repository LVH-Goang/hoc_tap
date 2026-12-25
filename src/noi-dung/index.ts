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
// Đợt mở rộng 24/12/2026 (B2b): mỗi lớp thêm 6 bài, để file riêng cho dễ soạn và dễ duyệt
import w1 from "./tieng-viet-lop-1-them.json" with { type: "json" };
import w2 from "./tieng-viet-lop-2-them.json" with { type: "json" };
import w3 from "./tieng-viet-lop-3-them.json" with { type: "json" };
import w4 from "./tieng-viet-lop-4-them.json" with { type: "json" };
import w5 from "./tieng-viet-lop-5-them.json" with { type: "json" };
// Đợt mở rộng 24/12/2026 (B3b) của ba môn còn lại
import y1 from "./tu-nhien-xa-hoi-lop-1-them.json" with { type: "json" };
import y2 from "./tu-nhien-xa-hoi-lop-2-them.json" with { type: "json" };
import y3 from "./tu-nhien-xa-hoi-lop-3-them.json" with { type: "json" };
import h4 from "./khoa-hoc-lop-4-them.json" with { type: "json" };
import h5 from "./khoa-hoc-lop-5-them.json" with { type: "json" };
import t3 from "./tin-hoc-lop-3-them.json" with { type: "json" };
import t4 from "./tin-hoc-lop-4-them.json" with { type: "json" };
import t5 from "./tin-hoc-lop-5-them.json" with { type: "json" };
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
/** Bản bán gói: file đã bị tách phần trả phí (scripts/tach-noi-dung.ts). Có gói đã tải về máy thì thay bằng file đầy đủ. */
const sTepDaTach = z.object({ ten: z.string(), traPhi: z.string().array(), phienBan: z.string() });
const THIEU = new Set<string>();
/** Bài cần gói mà máy này chưa có bài giảng và câu hỏi */
export const thieuNoiDung = (ma: string): boolean => THIEU.has(ma);
export const conThieuNoiDung = (): boolean => THIEU.size > 0;
/** Phiên bản nội dung trả phí đúng với bản web này; undefined là web đã có đủ */
export let phienBanTraPhi: string | undefined;
export const PHIEN_BAN_DANG_DUNG = globalThis.__goiNoiDung?.phienBan;
function ghepTraPhi(f: unknown): z.infer<typeof sTepSoanSan> {
  const tach = sTepDaTach.safeParse(f);
  if (!tach.success) return sTepSoanSan.parse(f);
  const { ten, traPhi, phienBan } = tach.data, nen = sTepSoanSan.parse(f);
  phienBanTraPhi = phienBan;
  // Ghép theo từng bài: gói đã cất cũ hơn web thì bài nào có vẫn học được, chỉ bài mới thêm là thiếu
  const kin = new Set(traPhi), day = sTepSoanSan.safeParse(globalThis.__goiNoiDung?.tep[ten]);
  const baiCo = new Map((day.data?.bai ?? []).filter((b) => kin.has(b.ma)).map((b) => [b.ma, b]));
  const doc = new Set([...nen.baiDoc, ...(day.data?.baiDoc ?? [])].map((d) => d.id));
  const cauCo = (day.data?.cauHoi ?? []).filter((c) => kin.has(String(c.maBai)));
  // Một câu không đọc được thì coi như thiếu cả bài đó, không để hỏng cả web
  for (const c of cauCo) if ((c.baiDoc !== undefined && !doc.has(c.baiDoc)) || !sCauHoi.safeParse({ ...c, baiDoc: undefined }).success) baiCo.delete(String(c.maBai));
  for (const m of traPhi) if (!baiCo.has(m)) THIEU.add(m);
  const cau = [...nen.cauHoi, ...cauCo.filter((c) => baiCo.has(String(c.maBai)))];
  const docNen = new Set(nen.baiDoc.map((d) => d.id));
  return {
    bai: nen.bai.map((b) => baiCo.get(b.ma) ?? b),
    baiDoc: [...nen.baiDoc, ...(day.data?.baiDoc ?? []).filter((d) => !docNen.has(d.id))],
    cauHoi: nen.bai.flatMap((b) => cau.filter((c) => c.maBai === b.ma)),
  };
}
const docSoanSan = (ds: unknown[]) => {
  const tep = ds.map(ghepTraPhi);
  const cau: CauHoi[] = tep.flatMap((f) => {
  const doc = new Map(f.baiDoc.map((d) => [d.id, { tieuDe: d.tieuDe, chu: d.chu }]));
  return f.cauHoi.map((c) => {
    if (c.baiDoc !== undefined && !doc.has(c.baiDoc)) throw new Error(`Không có bài đọc ${c.baiDoc}`);
    return xao(sCauHoi.parse({ ...c, baiDoc: c.baiDoc === undefined ? undefined : doc.get(c.baiDoc) }));
  });
  });
  return { bai: tep.flatMap((f) => f.bai), cau };
};
export const { bai: DS_BAI_TV, cau: CAU_TV } = docSoanSan([v1, w1, v2, w2, v3, w3, v4, w4, v5, w5]);
/** Bài mẫu các môn khác (chặng 3). Để riêng với Tiếng Việt: máy kiểm tra duyệt đọc hai nhóm theo hai cách */
export const { bai: DS_BAI_KHAC, cau: CAU_KHAC } = docSoanSan([a1, a2, a3, a4, a5, x1, y1, x2, y2, x3, y3, k4, h4, k5, h5, c3, t3, c4, t4, c5, t5]);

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
