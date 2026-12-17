/** Máy tính riêng của bộ kiểm tra. Cố ý không dùng gì trong src/toan để lỗi ở đó không lặp lại ở đây. */

/** Máy không đọc hiểu được đề. Khác với "đề sai", nhưng vẫn luôn bị tính là lỗi. */
export class KhongDoc extends Error {}
/** Đọc được nhưng phép tính không làm được ở tiểu học: kết quả âm, chia cho 0 */
export class PhepHong extends Error {}

/** Số hữu tỉ t/m, luôn tối giản và m > 0 */
export interface Q { t: bigint; m: bigint }
const g = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : g(b, a % b));
export function q(t: number | bigint, m: number | bigint = 1): Q {
  let a = BigInt(t), b = BigInt(m);
  if (b === 0n) throw new PhepHong("Chia cho 0");
  if (b < 0n) { a = -a; b = -b; }
  const u = g(a, b) || 1n;
  return { t: a / u, m: b / u };
}
export const cong = (a: Q, b: Q) => q(a.t * b.m + b.t * a.m, a.m * b.m);
export const tru = (a: Q, b: Q) => q(a.t * b.m - b.t * a.m, a.m * b.m);
export const nhan = (a: Q, b: Q) => q(a.t * b.t, a.m * b.m);
export const chia = (a: Q, b: Q) => q(a.t * b.m, a.m * b.t);
export const soSanh = (a: Q, b: Q) => { const d = a.t * b.m - b.t * a.m; return d > 0n ? 1 : d < 0n ? -1 : 0; };
export const bang = (a: Q, b: Q) => soSanh(a, b) === 0;
export const laQ = (x: unknown): x is Q => typeof x === "object" && x !== null && "t" in x && "m" in x;
export const nguyen = (a: Q) => a.m === 1n;
/** Viết lại để tinh() đọc được */
export const viet = (a: Q) => (a.m === 1n ? `${a.t}` : `{${a.t}/${a.m}}`);

type DonVi = [chieu: string, heSo: Q];
const D = (c: string, o: Record<string, number>): [string, DonVi][] => Object.entries(o).map(([k, v]) => [k, [c, q(v)]]);
const DON_VI = new Map<string, DonVi>([
  ...D("dài", { mm: 1, cm: 10, dm: 100, m: 1000, km: 1e6 }),
  ...D("nặng", { g: 1, kg: 1000, "yến": 1e4, "tạ": 1e5, "tấn": 1e6 }),
  ...D("thể tích", { ml: 1, "cm³": 1, "lít": 1000, "dm³": 1000, "m³": 1e6 }),
  ...D("diện tích", { "mm²": 1, "cm²": 100, "dm²": 1e4, "m²": 1e6, ha: 1e10, "km²": 1e12 }),
  ...D("giây", { "giây": 1, "phút": 60, "giờ": 3600, "ngày": 86400, "tuần": 604800 }),
  ...D("tháng", { "tháng": 1, "năm": 12, "thế kỉ": 1200 }),
  ...D("tiền", { "đồng": 1 }),
  ...D("phần trăm", { "%": 1 }),
  ...D("nhiệt độ", { "°C": 1 }),
  ...D("góc", { "°": 1, "độ": 1 }),
  ...D("km/giờ", { "km/giờ": 1 }),
  ...D("m/giây", { "m/giây": 1 }),
]);
const TEN_DV = [...DON_VI.keys()].sort((a, b) => b.length - a.length);
export const laDonViDo = (s: string) => DON_VI.has(s);
/** Các đơn vị đo đứng ngay sau số hoặc dấu "?" trong một đoạn chữ */
export function donViTrong(s: string): string[] {
  const ra: string[] = [];
  for (const k of s.matchAll(/[\d}?][  ]?([\p{L}%°][\p{L}²³/°]*)/gu)) {
    const t = TEN_DV.find((x) => k[1] === x);
    if (t) ra.push(t);
  }
  return ra;
}

/** Số kiểu Việt Nam: ngăn hàng nghìn bằng U+00A0, dấu phẩy thập phân, phân số {a/b}, hỗn số 1{a/b} */
const SO = /^(?:(\d{1,3}(?: \d{3})+(?!\d)|\d+)(?:,(\d+))?(?:\{(\d+)\/(\d+)\})?|\{(\d+)\/(\d+)\})/;
function docDau(s: string): { v: Q; dai: number } | null {
  const k = SO.exec(s);
  if (!k) return null;
  if (k[5]) return { v: q(BigInt(k[5]), BigInt(k[6])), dai: k[0].length };
  const ng = k[1].replace(/ /g, "");
  let v = k[2] ? q(BigInt(ng + k[2]), 10n ** BigInt(k[2].length)) : q(BigInt(ng));
  if (k[3]) v = cong(v, q(BigInt(k[3]), BigInt(k[4])));
  return { v, dai: k[0].length };
}
/** Số đứng đầu một lựa chọn như "12 cm", "3,5", "{3/4}", "5 nhãn vở". Không phải số thì trả null. */
export function docGiaTri(s: string): Q | null {
  const c = s.trim(), k = docDau(c);
  if (!k) return null;
  const con = c.slice(k.dai).trim();
  return con === "" || /^[\p{L}²³%°/]+( [\p{L}²³]+)?$/u.test(con) ? k.v : null;
}
/** Mọi số có trong chữ, theo thứ tự đọc. Phân số, hỗn số là một số. Bỏ chữ trong “…” và tên như 4A, T1. */
export function cacSo(chu: string): Q[] {
  const s = chu.replace(/“[^”]*”/g, " “” ");
  const ra: Q[] = [];
  for (let i = 0; i < s.length;) {
    const k = /[\d{]/.test(s[i]) ? docDau(s.slice(i)) : null;
    if (!k) { i++; continue; }
    if (!/\p{L}/u.test(s[i - 1] ?? "") && !/\p{L}/u.test(s[i + k.dai] ?? "")) ra.push(k.v);
    i += k.dai;
  }
  return ra;
}

export interface Phep { p: "+" | "−" | "×" | ":"; a: Q; b: Q; kq: Q }
/** he: đơn vị bé nhất đã gặp, để ghi lại phép tính đúng như bé viết (9 cm + 1 cm là 9 + 1, không phải 90 + 10) */
export interface GiaTri { v: Q; chieu: string; he?: Q }
/** Tính biểu thức có + − × : ( ), phân số, hỗn số, số thập phân và đơn vị đo. Ghi từng phép vào `ghi`. */
export function tinh(bieuThuc: string, ghi?: Phep[]): GiaTri {
  let s = bieuThuc.trim();
  const bo = () => { s = s.replace(/^[  ]+/, ""); };
  const khac = () => new KhongDoc(`không đọc được “${s}” trong “${bieuThuc}”`);
  const donVi = (): DonVi | null => {
    bo();
    for (const t of TEN_DV) if (s.startsWith(t) && !/^[\p{L}²³/]/u.test(s.slice(t.length))) { s = s.slice(t.length); return DON_VI.get(t)!; }
    return null;
  };
  const so = (): GiaTri => {
    const k = docDau(s);
    if (!k) throw khac();
    s = s.slice(k.dai);
    const dv = donVi();
    return dv ? { v: nhan(k.v, dv[1]), chieu: dv[0], he: dv[1] } : { v: k.v, chieu: "" };
  };
  const nguyenTu = (): GiaTri => {
    bo();
    if (s[0] === "(") { s = s.slice(1); const x = tong(); bo(); if (s[0] !== ")") throw khac(); s = s.slice(1); return x; }
    let x = so();
    // số đo ghép: 3 m 25 cm
    for (bo(); x.chieu && /^[\d{]/.test(s); bo()) {
      const y = so();
      if (y.chieu !== x.chieu) throw new KhongDoc(`lẫn đơn vị trong “${bieuThuc}”`);
      x = { v: cong(x.v, y.v), chieu: x.chieu, he: heBe(x, y) };
    }
    return x;
  };
  const heBe = (a: GiaTri, b: GiaTri): Q => { const x = a.he ?? q(1), y = b.he ?? q(1); return soSanh(x, y) < 0 ? x : y; };
  const lam = (p: Phep["p"], a: Q, b: Q, ha = q(1), hb = q(1)): Q => {
    const kq = p === "+" ? cong(a, b) : p === "−" ? tru(a, b) : p === "×" ? nhan(a, b) : chia(a, b);
    if (kq.t < 0n) throw new PhepHong(`kết quả âm: ${viet(a)} ${p} ${viet(b)}`);
    ghi?.push({ p, a: chia(a, ha), b: chia(b, hb), kq: chia(kq, ha) });
    return kq;
  };
  const tich = (): GiaTri => {
    let a = nguyenTu();
    for (bo(); s[0] === "×" || s[0] === ":"; bo()) {
      const p = s[0] as "×" | ":"; s = s.slice(1);
      const b = nguyenTu();
      if (b.chieu) throw new KhongDoc(`nhân, chia với số đo trong “${bieuThuc}”`);
      a = { v: lam(p, a.v, b.v, a.he), chieu: a.chieu, he: a.he };
    }
    return a;
  };
  function tong(): GiaTri {
    let a = tich();
    for (bo(); s[0] === "+" || s[0] === "−"; bo()) {
      const p = s[0] as "+" | "−"; s = s.slice(1);
      const b = tich();
      if (a.chieu !== b.chieu) throw new KhongDoc(`cộng trừ khác đơn vị trong “${bieuThuc}”`);
      const h = heBe(a, b);
      a = { v: lam(p, a.v, b.v, h, h), chieu: a.chieu, he: h };
    }
    return a;
  }
  const kq = tong(); bo();
  if (s) throw khac();
  return kq;
}
/** Một dòng "a = b", "a < b" hay "a > b" có đúng không */
export function menhDe(dong: string, ghi?: Phep[]): boolean {
  const k = /^([^=<>]+)([=<>])([^=<>]+)$/.exec(dong.trim());
  if (!k) throw new KhongDoc(`“${dong}” không phải đẳng thức hay so sánh`);
  const a = tinh(k[1], ghi), b = tinh(k[3], ghi);
  if (a.chieu !== b.chieu) throw new KhongDoc(`hai vế khác đơn vị: “${dong}”`);
  const d = soSanh(a.v, b.v);
  return k[2] === "=" ? d === 0 : k[2] === "<" ? d < 0 : d > 0;
}
/** Giá trị để so hai lựa chọn với nhau: hiểu cả đơn vị và phép tính. Không có giá trị số thì null. */
export function giaTri(s: string): GiaTri | null {
  try { return tinh(s); } catch { /* thử cách khác */ }
  const v = docGiaTri(s);
  return v && { v, chieu: s.trim().replace(SO, "").trim() };
}

/** Số lượt nhớ khi cộng hoặc trừ hai số tự nhiên, và có nhớ ở hai hàng liền nhau không */
export function demNho(p: Phep): { luot: number; lienTiep: boolean } {
  // a − b = kq có số lượt mượn đúng bằng số lượt nhớ của kq + b
  let a = p.p === "−" ? p.kq.t : p.a.t, b = p.b.t, nho = 0n, luot = 0, truoc = false, lienTiep = false;
  while (a > 0n || b > 0n) {
    nho = (a % 10n) + (b % 10n) + nho >= 10n ? 1n : 0n;
    if (nho) { luot++; lienTiep ||= truoc; }
    truoc = !!nho; a /= 10n; b /= 10n;
  }
  return { luot, lienTiep };
}

/** Lượt nhớ khi đặt tính nhân với số có một chữ số. Hàng cao nhất viết luôn nên không tính là nhớ. */
export function demNhoNhan(a: bigint, b: bigint): { luot: number; lienTiep: boolean } {
  let nho = 0n, luot = 0, truoc = false, lienTiep = false;
  while (a >= 10n) {
    nho = ((a % 10n) * b + nho) / 10n;
    if (nho) { luot++; lienTiep ||= truoc; }
    truoc = !!nho; a /= 10n;
  }
  return { luot, lienTiep };
}

const CS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
const TRI: Record<string, number> = { ...Object.fromEntries(CS.map((c, i) => [c, i])), "mốt": 1, "tư": 4, "lăm": 5 };
/** Đọc chữ thành số: "ba trăm linh năm" → 305, "ba phẩy không năm" → 3,05 */
export function chuThanhSo(chu: string): Q {
  const [ng, le, thua] = chu.trim().toLowerCase().split(/\s+phẩy\s+/);
  if (thua !== undefined) throw new KhongDoc(`có hai chữ “phẩy”: “${chu}”`);
  const nguyenSo = (x: string): bigint => {
    let tong = 0n, nhom = 0, cho: number | null = null;
    const don = () => { if (cho !== null) { nhom += cho; cho = null; } };
    for (const t of x.split(/\s+/)) {
      if (t in TRI) { if (cho !== null) throw new KhongDoc(`đọc sai: “${chu}”`); cho = TRI[t]; }
      else if (t === "trăm" || t === "mươi") { if (cho === null) throw new KhongDoc(`đọc sai: “${chu}”`); nhom += cho * (t === "trăm" ? 100 : 10); cho = null; }
      else if (t === "mười") { don(); nhom += 10; }
      else if (t === "linh") { don(); }
      else if (t === "nghìn" || t === "triệu" || t === "tỉ") { don(); tong += BigInt(nhom) * { "nghìn": 1000n, "triệu": 1000000n, "tỉ": 1000000000n }[t]; nhom = 0; }
      else throw new KhongDoc(`không hiểu chữ “${t}” trong “${chu}”`);
    }
    don();
    return tong + BigInt(nhom);
  };
  if (le === undefined) return q(nguyenSo(ng));
  const tu = le.split(/\s+/);
  let k = 0; while (tu[k] === "không") k++;
  const duoi = "0".repeat(k) + (k < tu.length ? nguyenSo(tu.slice(k).join(" ")).toString() : "");
  return cong(q(nguyenSo(ng)), q(BigInt(duoi), 10n ** BigInt(duoi.length)));
}
/** Cách đọc chuẩn của số tự nhiên, để bắt lỗi như "hai mươi một", "ba trăm năm" (305) */
export function docChuan(so: bigint): string {
  if (so === 0n) return "không";
  const s = so.toString().padStart(Math.ceil(so.toString().length / 3) * 3, "0"), nhom = s.match(/\d{3}/g)!, ra: string[] = [];
  nhom.forEach((x, i) => {
    const [a, b, c] = [...x].map(Number), co = ra.length > 0;
    if (!a && !b && !c) return;
    if (a || co) ra.push(CS[a], "trăm");
    if (b === 1) ra.push("mười"); else if (b) ra.push(CS[b], "mươi"); else if (c && (a || co)) ra.push("linh");
    if (c) ra.push(b > 1 && c === 1 ? "mốt" : b > 1 && c === 4 ? "tư" : b && c === 5 ? "lăm" : CS[c]);
    const ten = ["", "nghìn", "triệu", "tỉ"][nhom.length - 1 - i];
    if (ten) ra.push(ten);
  });
  return ra.join(" ");
}

const LM: [string, number][] = [["X", 10], ["IX", 9], ["V", 5], ["IV", 4], ["I", 1]];
export function vietLaMa(n: number): string {
  let ra = "";
  for (const [c, v] of LM) while (n >= v) { ra += c; n -= v; }
  return ra;
}
/** Đọc số La Mã viết đúng quy tắc, sai quy tắc (IIII) thì trả null */
export function docLaMa(s: string): number | null {
  for (let i = 1; i <= 39; i++) if (vietLaMa(i) === s) return i;
  return null;
}
/** Làm tròn số không âm đến bội của h, đúng nửa thì làm tròn lên */
export function lamTron(a: Q, h: Q): Q {
  const x = cong(chia(a, h), q(1, 2));
  return nhan(q(x.t / x.m), h);
}
