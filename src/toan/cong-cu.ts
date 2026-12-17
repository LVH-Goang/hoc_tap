import type { CauHoi, DuLieuHinh, MucDo } from "../kieu";

/** Khoảng trắng không ngắt dòng, dùng ngăn hàng nghìn: 12 345 */
export const KT = "\u00a0";

/** Viết số nguyên kiểu Việt Nam, tách hàng nghìn bằng khoảng trắng */
export function vs(n: number): string {
  if (!Number.isInteger(n)) throw new Error(`vs() chỉ nhận số nguyên, gặp ${n}`);
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, KT);
}
/** Số thập phân lưu bằng số nguyên đã nhân: tp(35, 1) = "3,5" */
export function tp(n: number, soChuSo: number): string {
  if (!Number.isInteger(n) || n < 0) throw new Error(`tp() cần số nguyên không âm, gặp ${n}`);
  const s = String(n).padStart(soChuSo + 1, "0");
  const nguyen = vs(Number(s.slice(0, s.length - soChuSo)));
  const le = soChuSo ? s.slice(-soChuSo).replace(/0+$/, "") : "";
  return le ? `${nguyen},${le}` : nguyen;
}
export const ps = (t: number, m: number) => `{${t}/${m}}`;
export const ucln = (a: number, b: number): number => (b ? ucln(b, a % b) : a);
/** Phân số đã rút gọn, mẫu 1 thì viết thành số tự nhiên */
export function gon(t: number, m: number): string {
  const u = ucln(t, m);
  return m / u === 1 ? vs(t / u) : ps(t / u, m / u);
}

function bam(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Máy ngẫu nhiên có hạt giống: cùng hạt ra cùng dãy số */
export class May {
  private t: number;
  readonly toiDa: number;
  constructor(hat: string, toiDa: number) { this.t = bam(hat); this.toiDa = toiDa; }
  thuc(): number {
    this.t = (this.t + 0x6d2b79f5) | 0;
    let x = Math.imul(this.t ^ (this.t >>> 15), 1 | this.t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  }
  /** số nguyên trong đoạn [a, b] */
  so(a: number, b: number): number {
    if (b < a) throw new Error(`Khoảng rỗng ${a}..${b}`);
    return a + Math.floor(this.thuc() * (b - a + 1));
  }
  chon<T>(ds: readonly T[]): T { return ds[this.so(0, ds.length - 1)]; }
  xao<T>(ds: readonly T[]): T[] {
    const k = [...ds];
    for (let i = k.length - 1; i > 0; i--) { const j = this.so(0, i); [k[i], k[j]] = [k[j], k[i]]; }
    return k;
  }
  lay<T>(ds: readonly T[], n: number): T[] { return this.xao(ds).slice(0, n); }
  co(xacSuat = 0.5): boolean { return this.thuc() < xacSuat; }
  /** thử lại tới khi đạt điều kiện */
  lap<T>(tao: () => T, dat: (x: T) => boolean): T {
    for (let i = 0; i < 5000; i++) { const x = tao(); if (dat(x)) return x; }
    throw new Error("Không tìm được số liệu đúng phạm vi");
  }
  /** n số nguyên khác nhau trong [a, b] */
  khac(n: number, a: number, b: number): number[] {
    const s = new Set<number>();
    while (s.size < n) s.add(this.so(a, b));
    return [...s];
  }
}

type BoTruong<T> = T extends unknown ? Omit<T, "id" | "maBai" | "mau" | "mucDo" | "trangThai"> : never;
export type CauTho = BoTruong<CauHoi>;
export type Mau = (r: May) => CauTho;
/** [giá trị sai, câu gợi ý đúng với lỗi đó] */
export type Sai = readonly [giaTri: number | string, lyDo?: string];
export interface TuyChon { hinh?: DuLieuHinh; donVi?: string; toiGian?: boolean }

const chuoi = (x: number | string) => (typeof x === "number" ? vs(x) : x);

/** Đọc "3,5" hay "{3/4}" thành cặp tử, mẫu nguyên để so mà không dùng số thực */
function doc(s: string): [bigint, bigint] | null {
  const k = s.replace(/[\s\u00a0]/g, "");
  const p = /^(\d*)\{(\d+)\/(\d+)\}/.exec(k);
  if (p) { const mau = BigInt(p[3]); return [BigInt(p[1] || 0) * mau + BigInt(p[2]), mau]; }
  const m = /^(\d+)(?:,(\d+))?/.exec(k);
  if (!m) return null;
  const le = m[2] ?? "";
  return [BigInt(m[1] + le), 10n ** BigInt(le.length)];
}
const bang = (a: string, b: string) => {
  const x = doc(a), y = doc(b);
  return x && y ? x[0] * y[1] === y[0] * x[1] : a === b;
};

/** Số gần đáp án, dùng khi lỗi hay gặp chưa đủ 3 lựa chọn sai */
function soGan(r: May, dung: string): string[] {
  const p = /^\{(\d+)\/(\d+)\}$/.exec(dung);
  if (p) {
    const t = Number(p[1]), m = Number(p[2]);
    return r.xao([[t + 1, m], [t, m + 1], [t + 1, m + 1], [t + 2, m], [m, t], [t, m + 2]]).filter(([a, b]) => a > 0 && b > 1).map(([a, b]) => ps(a, b));
  }
  if (!/^[\d\u00a0]+(,\d+)?$/.test(dung)) return [];
  const le = /,(\d+)$/.exec(dung)?.[1].length ?? 0;
  const n = Number(dung.replace(/[^\d]/g, ""));
  const tron = le === 0 && n >= 2000 && n % 1000 === 0; // số tròn nghìn thì lựa chọn sai cũng tròn nghìn, không lộ
  const lech = tron ? [1000, -1000, 10000, -10000, 2000, -2000] : n >= 100 ? [10, -10, 100, -100, 1, -1, 20, -20] : n >= 20 ? [1, -1, 10, -10, 2, -2] : [1, -1, 2, -2, 3, -3];
  return lech.map((d) => n + d).filter((x) => x > 0 && (le > 0 || x <= r.toiDa)).map((x) => tp(x, le));
}

/** Câu chọn một đáp án. Tự bỏ lựa chọn trùng, có tối đa 4 lựa chọn. */
export function chon(r: May, de: string, dung: number | string, sai: readonly Sai[], giaiThich: string[], t: TuyChon & { themGan?: boolean } = {}): CauTho {
  const d = chuoi(dung);
  const duoi = t.donVi ? `${t.donVi === "%" ? "" : KT}${t.donVi}` : "";
  const lay: string[] = [];
  const loi: Record<string, string> = {};
  const laSo = typeof dung === "number" || /^[\d\u00a0]*(,\d+|\{\d+\/\d+\})?$/.test(d);
  const them = (x: string, lyDo?: string) => {
    if (lay.length >= 3 || x === d || lay.includes(x)) return;
    if (laSo && [d, ...lay].some((y) => bang(x, y))) return;
    lay.push(x);
    if (lyDo) loi[x + duoi] = lyDo;
  };
  for (const [gt, lyDo] of sai) {
    if (typeof gt === "number" && (gt < 0 || !Number.isInteger(gt) || gt > r.toiDa)) continue;
    them(chuoi(gt), lyDo);
  }
  if (laSo && t.themGan !== false) for (const x of soGan(r, d)) them(x);
  if (!lay.length) throw new Error(`Không có lựa chọn sai cho: ${de}`);
  return {
    dang: "chon", de, hinh: t.hinh, giaiThich,
    luaChon: r.xao([d, ...lay]).map((x) => x + duoi), dapAn: d + duoi,
    loiHayGap: Object.keys(loi).length ? loi : undefined,
  };
}

export function dien(de: string, dapAn: number | string, giaiThich: string[], t: TuyChon & { sai?: readonly Sai[] } = {}): CauTho {
  const d = chuoi(dapAn);
  const loi = Object.fromEntries(
    (t.sai ?? []).filter(([x, l]) => l && !(typeof x === "number" && (x < 0 || !Number.isInteger(x))) && !bang(chuoi(x), d)).map(([x, l]) => [chuoi(x), l!]),
  );
  return {
    dang: "dien-so", de, hinh: t.hinh, dapAn: d, donVi: t.donVi, toiGian: t.toiGian, giaiThich,
    kieuSo: d.includes("{") ? "phan-so" : d.includes(",") ? "thap-phan" : "nguyen",
    loiHayGap: Object.keys(loi).length ? loi : undefined,
  };
}

/** Câu ra số: lúc chọn, lúc tự điền, để bé không quen đoán. */
export function raSo(r: May, de: string, dapAn: number | string, sai: readonly Sai[], giaiThich: string[], t: TuyChon = {}): CauTho {
  return r.co(0.45) ? chon(r, de, dapAn, sai, giaiThich, t) : dien(de, dapAn, giaiThich, { ...t, sai });
}

export const dungSai = (de: string, dapAn: boolean, giaiThich: string[], hinh?: DuLieuHinh): CauTho => ({ dang: "dung-sai", de, dapAn, giaiThich, hinh });

export function noi(r: May, de: string, cap: readonly (readonly [string, string])[], giaiThich: string[], hinh?: DuLieuHinh): CauTho {
  const phai = cap.map((c) => c[1]);
  if (new Set(phai).size !== phai.length) throw new Error(`Vế phải trùng: ${phai}`);
  let luaChon = r.xao(phai);
  if (luaChon.every((x, i) => x === phai[i])) luaChon = [...phai.slice(1), phai[0]];
  return { dang: "noi", de, hinh, veTrai: cap.map((c) => c[0]), luaChon, dapAn: phai, giaiThich };
}

export function sapXep(r: May, de: string, dung: readonly string[], giaiThich: string[], hinh?: DuLieuHinh): CauTho {
  let luaChon = r.xao(dung);
  if (luaChon.every((x, i) => x === dung[i])) luaChon = [...dung].reverse();
  return { dang: "sap-xep", de, hinh, luaChon, dapAn: [...dung], giaiThich };
}

/** Chọn dấu > < = : dòng cuối của đề có dạng "a ? b" */
export function dienDau(trai: string, phai: string, soSanh: number, giaiThich: string[], hinh?: DuLieuHinh): CauTho {
  const dapAn = soSanh > 0 ? ">" : soSanh < 0 ? "<" : "=";
  return { dang: "chon", de: `Chọn dấu thích hợp:\n${trai} ? ${phai}`, hinh, luaChon: [">", "<", "="], dapAn, giaiThich };
}

export interface BoSinh {
  ma: string;
  mau: Record<MucDo, Record<string, Mau>>;
  sinhDe: (hatGiong: number, mucDo: MucDo, mau?: string) => CauHoi;
}

/** Mã bài có bộ sinh đề đã được giáo viên duyệt, ví dụ ["T1-04", "T1-05"]. Chỉ người duyệt được thêm. */
const DA_DUYET: readonly string[] = [];

/** Gom các mẫu câu của một bài thành sinhDe(hatGiong, mucDo). toiDa: số lớn nhất được xuất hiện trong lựa chọn. */
export function boSinh(ma: string, toiDa: number, mau: Record<MucDo, Record<string, Mau>>): BoSinh {
  return {
    ma, mau,
    sinhDe(hatGiong, mucDo, tenMau) {
      const ds = mau[mucDo];
      const r = new May(`${ma}|${mucDo}|${hatGiong}`, toiDa);
      const ngauNhien = r.chon(Object.keys(ds));
      const ten = tenMau && ds[tenMau] ? tenMau : ngauNhien;
      const tho = JSON.parse(JSON.stringify(ds[ten](r))) as CauTho;
      return { ...tho, id: `${ma}.${mucDo}.${ten}.${hatGiong}`, maBai: ma, mau: ten, mucDo, trangThai: DA_DUYET.includes(ma) ? "da-duyet" : "cho-duyet" } as CauHoi;
    },
  };
}

/** Số lượt nhớ khi cộng, trừ và việc có nhớ ở hai hàng liền nhau hay không */
export function demNho(a: number, b: number, phep: "+" | "−"): { luot: number; lienTiep: boolean } {
  let nho = 0, luot = 0, lienTiep = false, truoc = false;
  while (a > 0 || b > 0) {
    const x = a % 10, y = b % 10;
    const co = phep === "+" ? x + y + nho >= 10 : x - y - nho < 0;
    nho = co ? 1 : 0;
    if (co) { luot++; if (truoc) lienTiep = true; }
    truoc = co; a = Math.floor(a / 10); b = Math.floor(b / 10);
  }
  return { luot, lienTiep };
}
function tungHang(a: number, b: number, f: (x: number, y: number) => number): number {
  let kq = 0, h = 1;
  while (a > 0 || b > 0) { kq += f(a % 10, b % 10) * h; h *= 10; a = Math.floor(a / 10); b = Math.floor(b / 10); }
  return kq;
}
/** Lỗi quên nhớ khi cộng */
export const quenNho = (a: number, b: number) => tungHang(a, b, (x, y) => (x + y) % 10);
/** Lỗi lấy chữ số lớn trừ chữ số bé ở từng hàng */
export const truNguoc = (a: number, b: number) => tungHang(a, b, (x, y) => Math.abs(x - y));

export const TEN = ["An", "Bình", "Chi", "Dũng", "Hà", "Hoa", "Khôi", "Lan", "Minh", "Mai", "Nam", "Ngân", "Phúc", "Sơn", "Thảo", "Tú", "Vy", "Páo", "Mỷ", "H'Lan"] as const;
export const ten = (r: May): string => r.chon(TEN);
export const haiTen = (r: May): [string, string] => r.lay(TEN, 2) as [string, string];
