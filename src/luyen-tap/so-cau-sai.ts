/** Sổ câu sai (C9d): những câu bé từng trả lời sai, dựng lại đúng câu đó kèm lời giải. */
import type { CauHoi, TraLoi } from "../kieu";
import type { TraLoiLuu } from "../luu-tru/kieu-luu";
import { thieuNoiDung } from "../noi-dung";
import { luotHopLe, dungCau } from "./luot";
import type { Luot } from "../luu-tru/kieu-luu";

export interface CauSai {
  khoa: string; maBai: string; mucDo: 1 | 2 | 3; mau: string; hat: number;
  /** câu trả lời sai gần nhất, dạng đã lưu */
  dapAnBe: string;
  soLan: number;
  /** giờ UTC và ngày trên máy bé của lần sai gần nhất */
  lanCuoi: string; ngay: string;
  /** sau lần sai cuối, bé đã làm đúng ngay lần đầu một câu cùng kiểu */
  daSua: boolean;
}

/** Số câu nhiều nhất trong sổ: cũ hơn thì bỏ, để máy yếu vẫn mở nhanh */
export const SO_CAU_SO = 200;

/** Câu của bản cũ đã bị bỏ hay đổi thì không dựng lại được: không đưa vào sổ, tránh hiện nhầm sang câu khác */
const dungLaiDuoc = (c: { maBai: string; mucDo: 1 | 2 | 3; mau: string; hat: number }) =>
  luotHopLe({ viTri: 0, cau: [{ ...c, vai: "on" }] } as unknown as Luot);

/** Gom theo câu, mới nhất trước. Lần đầu sai mới tính là một lần sai, trả lời lại trong cùng câu không cộng thêm. */
export function lapSoCauSai(beId: string, tl: TraLoiLuu[]): CauSai[] {
  const ds = tl.filter((x) => x.beId === beId && x.lanThu === 1 && !x.tuongTu).sort((a, b) => a.luc.localeCompare(b.luc));
  const so = new Map<string, CauSai>(), dungCuoi = new Map<string, string>();
  for (const x of ds) {
    const kieu = JSON.stringify([x.maBai, x.mucDo, x.mau]);
    if (x.dung) { dungCuoi.set(kieu, x.luc); continue; }
    const khoa = JSON.stringify([x.maBai, x.mucDo, x.mau, x.hatGiong]);
    so.set(khoa, { khoa, maBai: x.maBai, mucDo: x.mucDo, mau: x.mau, hat: x.hatGiong, dapAnBe: x.dapAnBe, soLan: (so.get(khoa)?.soLan ?? 0) + 1, lanCuoi: x.luc, ngay: x.ngay, daSua: false });
  }
  return [...so.values()].sort((a, b) => b.lanCuoi.localeCompare(a.lanCuoi)).filter(dungLaiDuoc).slice(0, SO_CAU_SO)
    .map((c) => ({ ...c, daSua: (dungCuoi.get(JSON.stringify([c.maBai, c.mucDo, c.mau])) ?? "") > c.lanCuoi }));
}

/** Số câu sai thuộc bài cần gói mà máy này chưa có nội dung, nên không dựng lại được để đưa vào sổ */
export const demSaiThieu = (beId: string, tl: TraLoiLuu[]): number =>
  new Set(tl.filter((x) => x.beId === beId && x.lanThu === 1 && !x.tuongTu && !x.dung && thieuNoiDung(x.maBai)).map((x) => JSON.stringify([x.maBai, x.mucDo, x.mau, x.hatGiong]))).size;

export const cauCuaSo = (c: CauSai): CauHoi => dungCau(c);

/** Đổi câu trả lời đã lưu về đúng kiểu của câu. Không khớp (câu trong trò chơi lưu kiểu khác) thì trả null, màn hình không hiện. */
export function docTraLoi(cau: CauHoi, s: string): TraLoi | null {
  if (cau.dang === "viet-cau") return null; // bài viết chỉ lưu số từ
  if (cau.dang === "chon" || cau.dang === "dien-so" || cau.dang === "dien-tu") return s.trim() ? s : null;
  let v: unknown;
  try { v = JSON.parse(s); } catch { return null; }
  if (cau.dang === "dung-sai") return typeof v === "boolean" ? v : null;
  if (cau.dang === "noi" || cau.dang === "sap-xep" || cau.dang === "giai-toan")
    return Array.isArray(v) && v.every((x) => typeof x === "string") && (cau.dang === "giai-toan" || v.length === cau.dapAn.length) ? (v as string[]) : null;
  if (v && typeof v === "object" && "gio" in v && "phut" in v && typeof v.gio === "number" && typeof v.phut === "number") return { gio: v.gio, phut: v.phut };
  return null;
}
