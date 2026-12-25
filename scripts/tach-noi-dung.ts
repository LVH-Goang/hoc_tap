/**
 * Tách nội dung soạn sẵn (mọi môn trừ Toán) cho bản web BÁN GÓI:
 *   - phần công khai: bài miễn phí giữ nguyên, bài cần gói chỉ còn tên và mục tiêu; phần này được đóng vào web.
 *   - phần trả phí: file gốc đầy đủ, ghi ra supabase/functions/noi-dung-tra-phi/goi.json; Edge Function cùng tên chỉ gửi cho nhà còn gói hoặc VIP.
 * vite.config.ts tự gọi khi build bản bán gói. Muốn tạo riêng goi.json: npm run tao-noi-dung-tra-phi
 * Toán không tách: đề Toán do bộ sinh chạy trên máy của bé tạo ra, nên bài Toán chỉ khoá ở giao diện.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SO_BAI_MIEN_PHI } from "../src/luyen-tap/so-bai-mien-phi.ts";

type Bai = { ma: string; lop: number; mon: string; chuDe: string; ten: string; mucTieu: string[]; baiTruoc: string[]; trangThai: string };
type Cau = { id: string; maBai: string; baiDoc?: string };
export type TepGoc = { bai: Bai[]; baiDoc: { id: string }[]; cauHoi: Cau[] };
/** `ten`, `traPhi`, `phienBan` chỉ có ở file đã tách: src/noi-dung/index.ts nhìn vào đó để biết cần ghép gì */
export type TepCongKhai = TepGoc & { ten: string; traPhi: string[]; phienBan: string };
export type GoiTraPhi = { phienBan: string; tep: Record<string, TepGoc> };

const GOC = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const TEP_GOI = join(GOC, "supabase", "functions", "noi-dung-tra-phi", "goi.json");

/** Đọc các file soạn sẵn, "x-lop-1" đứng trước "x-lop-1-them" như thứ tự hiện trên web */
export function docCacTep(thuMuc = join(GOC, "src", "noi-dung")): Map<string, TepGoc> {
  const ten = readdirSync(thuMuc).filter((f) => f.endsWith(".json") && !f.startsWith("toan-")).map((f) => f.slice(0, -5)).sort();
  return new Map(ten.map((t) => [t, JSON.parse(readFileSync(join(thuMuc, `${t}.json`), "utf8")) as TepGoc]));
}

const BUOC_GIU_CHO = [1, 2, 3].map((n) => ({ tieuDe: `Bước ${n}`, chu: "Bài này cần gói học." }));

export function tachNoiDung(tep: Map<string, TepGoc>, soMienPhi = SO_BAI_MIEN_PHI): { congKhai: Map<string, TepCongKhai>; goi: GoiTraPhi } {
  const dem = new Map<string, number>(), traPhi = new Set<string>();
  for (const f of tep.values()) for (const b of f.bai) {
    const nhom = b.ma.split("-")[0], n = (dem.get(nhom) ?? 0) + 1; // "V3": môn và lớp
    dem.set(nhom, n);
    if (n > soMienPhi) traPhi.add(b.ma);
  }
  const canTach = [...tep].filter(([, f]) => f.bai.some((b) => traPhi.has(b.ma)));
  const day = Object.fromEntries(canTach);
  const phienBan = createHash("sha256").update(JSON.stringify(day)).digest("hex").slice(0, 16);
  const congKhai = new Map(canTach.map(([ten, f]): [string, TepCongKhai] => {
    const cauHoi = f.cauHoi.filter((c) => !traPhi.has(c.maBai)), doc = new Set(cauHoi.map((c) => c.baiDoc));
    return [ten, {
      ten, phienBan, traPhi: f.bai.filter((b) => traPhi.has(b.ma)).map((b) => b.ma),
      bai: f.bai.map((b) => (traPhi.has(b.ma)
        ? { ma: b.ma, lop: b.lop, mon: b.mon, chuDe: b.chuDe, ten: b.ten, mucTieu: b.mucTieu, baiTruoc: b.baiTruoc, baiGiang: BUOC_GIU_CHO, trangThai: b.trangThai } : b)),
      baiDoc: f.baiDoc.filter((d) => doc.has(d.id)), cauHoi,
    }];
  }));
  return { congKhai, goi: { phienBan, tep: day } };
}

/** Mã các câu trả phí còn lọt trong một đoạn chữ đã đóng gói */
export function maBiLo(chu: string, goi: GoiTraPhi, congKhai: Map<string, TepCongKhai>): string[] {
  const mo = new Set([...congKhai.values()].flatMap((f) => f.cauHoi.map((c) => c.id)));
  const kin = new Set(Object.values(goi.tep).flatMap((f) => f.cauHoi.map((c) => c.id)).filter((id) => !mo.has(id)));
  return [...new Set(chu.match(/[\w-]{4,}/g) ?? [])].filter((id) => kin.has(id));
}

export function ghiGoi(goi: GoiTraPhi, noi = TEP_GOI) { mkdirSync(dirname(noi), { recursive: true }); writeFileSync(noi, JSON.stringify(goi)); }

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { goi, congKhai } = tachNoiDung(docCacTep());
  ghiGoi(goi);
  console.log(`Đã ghi nội dung trả phí, phiên bản ${goi.phienBan}: ${[...congKhai.values()].flatMap((f) => f.traPhi).length} bài.`);
}
