import type { CauHoi } from "../../src/kieu";
import { type Phep, type Q, KhongDoc, bang, cacSo, chuThanhSo, cong, docChuan, docGiaTri, laQ, menhDe, nhan, nguyen, q, soSanh, tinh, tru, viet } from "./dai-so";

/** Những gì học sinh nhìn thấy: chữ trong đề, hình, các lựa chọn. Cố ý không có đáp án. */
export interface De {
  de: string;
  /** dòng cuối của đề, nơi đặt phép tính */
  cuoi: string;
  /** các số trong đề theo thứ tự đọc, bỏ chữ trong “…” */
  s: Q[];
  hinh: CauHoi["hinh"];
  luaChon: string[];
  veTrai: string[];
  dang: CauHoi["dang"];
}
/** Với câu nối: giá trị phải khớp của từng vế trái. Với câu sắp xếp: các lựa chọn theo đúng thứ tự. */
export type KetQua = number | Q | string | boolean | (string | number | Q)[] | { gio: number; phut: number };
/**
 * Máy tính của lời giải: t`${a} × ${b}` vừa tính vừa ghi lại từng phép để kiểm tra phạm vi.
 * Mỗi lần gọi là MỘT bước tính (một câu lời giải khi trình bày bài toán có lời văn).
 */
export interface May { (mau: TemplateStringsArray, ...gt: (Q | number | bigint | string)[]): Q; phep: Phep[]; buoc: number }
export type Giai = (d: De, t: May) => KetQua;
/** tên mẫu câu → cách giải. Mẫu không có ở đây được kiểm bằng cách thế đáp án vào dòng cuối của đề. */
export type LoiGiai = Record<string, Giai>;

export function taoMay(): May {
  const t = ((mau: TemplateStringsArray, ...gt: (Q | number | bigint | string)[]) => {
    t.buoc++;
    return tinh(mau.reduce((x, y, i) => x + (laQ(gt[i - 1]) ? viet(gt[i - 1] as Q) : String(gt[i - 1])) + y), t.phep).v;
  }) as May;
  t.phep = []; t.buoc = 0;
  return t;
}
export function taoDe(c: CauHoi): De {
  return {
    de: c.de, cuoi: c.de.split("\n").at(-1)!, s: cacSo(c.de), hinh: c.hinh, dang: c.dang,
    luaChon: "luaChon" in c ? c.luaChon : [], veTrai: "veTrai" in c ? c.veTrai : [],
  };
}

/** Đúng k số trong đề, không thì coi như không đọc được */
export function so(d: De, k: number): Q[] {
  if (d.s.length !== k) throw new KhongDoc(`đề có ${d.s.length} số, lời giải cần ${k} số`);
  return d.s;
}
/** Đề phải có chữ này, nếu không thì lời giải không còn đúng với đề */
export function can(d: De, ...ds: RegExp[]): void {
  for (const r of ds) if (!r.test(d.de)) throw new KhongDoc(`đề không có ý ${r}`);
}
/** Chọn giữa hai cách hiểu, phải có đúng một cách khớp đề */
export function mot(d: De, a: RegExp, b: RegExp): boolean {
  const x = a.test(d.de), y = b.test(d.de);
  if (x === y) throw new KhongDoc(`đề phải có đúng một trong hai ý ${a} và ${b}`);
  return x;
}
export function tach(s: string, r: RegExp): string[] {
  const k = r.exec(s);
  if (!k) throw new KhongDoc(`“${s}” không có dạng ${r}`);
  return k.slice(1);
}
/** Xét từng lựa chọn, phải có đúng một lựa chọn thoả mãn */
export function chonMot(d: De, dung: (x: string) => boolean): string {
  const ds = d.luaChon.filter(dung);
  if (ds.length !== 1) throw new Error(`có ${ds.length} lựa chọn thoả mãn đề${ds.length ? `: ${ds.join(" | ")}` : ""}`);
  return ds[0];
}
type Loai<L> = Extract<NonNullable<CauHoi["hinh"]>, { loai: L }>;
export function hinh<L extends NonNullable<CauHoi["hinh"]>["loai"]>(d: De, loai: L): Loai<L> {
  if (d.hinh?.loai !== loai) throw new KhongDoc(`cần hình “${loai}” mà câu có “${d.hinh?.loai ?? "không hình"}”`);
  return d.hinh as Loai<L>;
}
export const gt = (s: string): Q => {
  const v = docGiaTri(s);
  if (!v) throw new KhongDoc(`“${s}” không phải số`);
  return v;
};
export const tongQ = (ds: readonly (Q | number)[]): Q => ds.map((x) => (laQ(x) ? x : q(x))).reduce(cong, q(0));

// ---------- các kiểu câu gặp ở nhiều lớp ----------

/** Chữ trong “…” đổi ra số, và cách đọc phải đúng chuẩn */
export function docChu(chu: string): Q {
  const v = chuThanhSo(chu);
  const [ng, le] = chu.trim().toLowerCase().split(" phẩy ");
  if (nguyen(chuThanhSo(ng)) && docChuan(chuThanhSo(ng).t) !== ng) throw new Error(`đọc chưa chuẩn: “${ng}”`);
  if (le) {
    const k = /^(không )*/.exec(le)![0].length, con = le.slice(k);
    if (con && con !== "không" && docChuan(chuThanhSo(con).t) !== con) throw new Error(`đọc chưa chuẩn: “${le}”`);
  }
  return v;
}
export const trongNgoac = (d: De) => tach(d.de, /“([^”]+)”/)[0];
export const vietSo: Giai = (d) => docChu(trongNgoac(d));
export const docSo: Giai = (d) => { can(d, /đọc là gì/); const [n] = so(d, 1); return chonMot(d, (x) => bang(docChu(x), n)); };
export const lienKe: Giai = (d) => { const [n] = so(d, 1); return mot(d, /liền sau/, /liền trước/) ? cong(n, q(1)) : tru(n, q(1)); };

const HANG: Record<string, bigint> = { "đơn vị": 1n, "chục": 10n, "trăm": 100n, "nghìn": 1000n, "chục nghìn": 10000n, "trăm nghìn": 100000n, "triệu": 1000000n, "chục triệu": 10000000n, "trăm triệu": 100000000n };
const TEN_HANG = Object.keys(HANG).sort((a, b) => b.length - a.length).join("|");
export const hangCua = (ten: string): Q => {
  const h = HANG[ten.toLowerCase().replace(/^hàng /, "")];
  if (!h) throw new KhongDoc(`không biết hàng “${ten}”`);
  return q(h);
};
export const tenHang = (s: string) => tach(s, new RegExp(`hàng (${TEN_HANG})(?!\\p{L})`, "u"))[0];
/** "3 trăm, 4 chục, 5 đơn vị" → 345; mỗi hàng là một chữ số */
export function docHang(s: string): Q {
  const ds = [...s.matchAll(new RegExp(`(\\d+) (${TEN_HANG})(?!\\p{L})`, "gu"))];
  if (!ds.length || new Set(ds.map((k) => k[2])).size !== ds.length) throw new KhongDoc(`không đọc được các hàng trong “${s}”`);
  if (ds.some((k) => Number(k[1]) > 9)) throw new Error(`một hàng có nhiều hơn một chữ số: “${s}”`);
  return tongQ(ds.map((k) => q(BigInt(k[1]) * HANG[k[2]])));
}
export const ghepHang: Giai = (d) => { can(d, /số nào/); return docHang(d.de); };
/** Dãy số cách đều có một dấu "?" */
export const dayCachDeu: Giai = (d) => {
  const ds = d.cuoi.split(", "), i = ds.indexOf("?"), v = ds.map((x) => (x === "?" ? null : gt(x)));
  if (i < 0 || ds.filter((x) => x === "?").length !== 1 || ds.length < 4) throw new KhongDoc(`“${d.cuoi}” không phải dãy số thiếu một số`);
  const k = v.findIndex((x, j) => x && v[j + 1]), b = tru(v[k + 1]!, v[k]!);
  const o = (j: number) => cong(v[k]!, nhan(b, q(j - k)));
  if (!v.every((x, j) => !x || bang(x, o(j)))) throw new Error("dãy số không cách đều");
  return o(i);
};
/** Chọn số lớn nhất hoặc bé nhất trong các lựa chọn */
export const cucTri: Giai = (d) => {
  const lon = mot(d, /lớn nhất/, /bé nhất/) ? 1 : -1;
  return chonMot(d, (x) => d.luaChon.every((y) => y === x || soSanh(gt(x), gt(y)) === lon));
};
/** Các lựa chọn xếp theo khoá, chiều lấy từ chữ trong đề */
export function xepTheo(d: De, khoa: (x: string) => Q, tang = chieuXep(d)): string[] {
  return [...d.luaChon].sort((a, b) => soSanh(khoa(a), khoa(b)) * (tang ? 1 : -1));
}
export function chieuXep(d: De): boolean {
  return mot(d, /từ (bé|ngắn|nhẹ|ít|thấp) đến/, /từ (lớn|dài|nặng|nhiều|cao) đến|từ phần lớn nhất đến/);
}
/** Câu hỏi nhắc tới bên nào trong hai bên đang so sánh? Dựa vào những chữ chỉ có ở một bên. */
export function hoiBen(ben1: string, ben2: string, hoi: string): 1 | 2 {
  const tu = (s: string) => new Set(s.toLowerCase().match(/[\p{L}']+/gu) ?? []);
  const a = tu(ben1), b = tu(ben2), c = tu(hoi);
  const du = (x: Set<string>, y: Set<string>) => { const r = [...x].filter((k) => !y.has(k)); return r.length > 0 && r.every((k) => c.has(k)); };
  const h1 = du(a, b), h2 = du(b, a);
  if (h1 === h2) throw new KhongDoc(`không rõ hỏi “${ben1}” hay “${ben2}”: “${hoi}”`);
  return h1 ? 1 : 2;
}
/** Câu cuối cùng của đề, thường là câu hỏi */
export const cauHoi = (d: De) => d.de.replace(/\s*\([^)]*\)\s*$/, "").split(/(?<=[.?])\s+/).at(-1)!;

/** Mẫu mặc định cho câu đúng sai có phép tính ở dòng cuối */
export const dungSaiPhepTinh: Giai = (d, t) => menhDe(d.cuoi, t.phep);
