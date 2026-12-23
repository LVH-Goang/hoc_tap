/**
 * Chấm tự luận bằng luật, không AI (quy tắc 7). Máy chỉ kiểm cái kiểm được:
 * - Toán: tính lại từng dòng phép tính bằng số hữu tỉ chính xác, kiểm kết quả các bước cần có và đáp số.
 * - Viết câu: số từ, viết hoa đầu câu, dấu cuối câu, từ khoá theo tiêu chí. Máy không hiểu nghĩa của câu.
 */
import type { CauHoi } from "../kieu";

export interface NhanXet { ok: boolean; chu: string }
export interface KetQuaTuLuan { dung: boolean; nhanXet: NhanXet[] }

// ---------- Số hữu tỉ chính xác ----------
interface Sht { t: bigint; m: bigint }
const ucln = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; return b ? ucln(b, a % b) : a; };
const gon = (t: bigint, m: bigint): Sht => { if (m < 0n) { t = -t; m = -m; } const g = ucln(t, m) || 1n; return { t: t / g, m: m / g }; };
const bangSht = (a: Sht, b: Sht) => a.t === b.t && a.m === b.m;

/** Đọc biểu thức: số (có , hoặc . thập phân), + - × * : / và ngoặc. Trả null nếu không đọc được hoặc chia cho 0. */
export function tinhBieuThuc(nguon: string): Sht | null {
  const k = nguon
    .replace(/(?<![\d.,])([1-9]\d{0,2})((?:\.\d{3})+)(?![\d.,])/g, (_m, d, nhom: string) => d + nhom.replace(/\./g, "")) // 12.000 là mười hai nghìn (dấu chấm ngăn nghìn)
    .replace(/\([^()0-9+\-×*:/]*\)/g, " ")           // "(con)" ghi chú
    .replace(/(?<=\d)\s*[xX]\s*(?=[\d(])/g, "*")      // 3 x 4
    .replace(/[×·]/g, "*").replace(/[÷:]/g, "/").replace(/[−–]/g, "-")
    .replace(/(?<=\d)[ \u00a0](?=\d{3}\b)/g, "")       // 12 000
    .replace(/[A-Za-zÀ-ỹ%]+/g, " ")                     // bỏ đơn vị, chữ
    .replace(/\s+/g, "");
  if (!k) return null;
  let i = 0, loi = false;
  const so = (): Sht | null => {
    const m = /^(\d+)(?:[.,](\d+))?/.exec(k.slice(i));
    if (!m) { loi = true; return null; }
    i += m[0].length;
    const le = m[2] ?? "";
    return gon(BigInt(m[1] + le), 10n ** BigInt(le.length));
  };
  const nhan = (): Sht | null => {
    let x = dau(); if (!x) return null;
    while (k[i] === "*" || k[i] === "/") {
      const op = k[i++]; const y = dau(); if (!y) return null;
      if (op === "*") x = gon(x.t * y.t, x.m * y.m);
      else { if (y.t === 0n) { loi = true; return null; } x = gon(x.t * y.m, x.m * y.t); }
    }
    return x;
  };
  const dau = (): Sht | null => {
    if (k[i] === "(") { i++; const v = cong(); if (!v || k[i] !== ")") { loi = true; return null; } i++; return v; }
    return so();
  };
  const cong = (): Sht | null => {
    let x = nhan(); if (!x) return null;
    while (k[i] === "+" || k[i] === "-") {
      const op = k[i++]; const y = nhan(); if (!y) return null;
      x = op === "+" ? gon(x.t * y.m + y.t * x.m, x.m * y.m) : gon(x.t * y.m - y.t * x.m, x.m * y.m);
    }
    return x;
  };
  const v = cong();
  return loi || !v || i !== k.length ? null : v;
}

/** Đọc đáp số: "17", "3,5", "12 000", "12.000" (ngăn nghìn), "3/4", "{3/4}", "2{1/2}". Không đọc được thì null. */
const docMotSo = (nguon: string): Sht | null => {
  const k = nguon.replace(/[^\d.,/{}\s-]/g, "").replace(/[\s\u00a0]+/g, " ").trim();
  const hon = /^(\d+)?\s?\{(\d+)\/(\d+)\}$/.exec(k);
  if (hon) { const m = BigInt(hon[3]); return m === 0n ? null : gon(BigInt(hon[1] ?? 0) * m + BigInt(hon[2]), m); }
  const ps = /^(\d+)\/(\d+)$/.exec(k);
  if (ps) { const m = BigInt(ps[2]); return m === 0n ? null : gon(BigInt(ps[1]), m); }
  if (/^\d{1,3}(\.\d{3})+$/.test(k)) return tinhBieuThuc(k.replace(/\./g, ""));
  return /^\d/.test(k) ? tinhBieuThuc(k) : null;
};

// ---------- Giải toán ----------
export function chamGiaiToan(cau: Extract<CauHoi, { dang: "giai-toan" }>, tra: string[]): KetQuaTuLuan {
  const nx: NhanXet[] = [];
  const dapSo = (tra[tra.length - 1] ?? "").trim();
  const dong = tra.slice(0, -1).map((d) => d.trim());
  const coDong = dong.filter((d) => d !== "");
  const ketQua: Sht[] = [];
  /** Mọi giá trị bé tính ra ở mọi vế của mọi dòng */
  const moiGiaTri: Sht[] = [];
  let tot = true;
  if (!coDong.length) { nx.push({ ok: false, chu: "Con hãy viết phép tính trước khi viết đáp số." }); tot = false; }
  dong.forEach((d, i) => {
    if (!d) return;
    const ten = `Dòng ${i + 1}`;
    const ve = d.split("=");
    const gt = ve.map(tinhBieuThuc);
    if (gt.some((g) => g === null)) { nx.push({ ok: false, chu: `${ten}: máy chưa đọc được. Con viết phép tính như 12 + 5 = 17 nhé.` }); tot = false; return; }
    const ds = gt as Sht[];
    const lech = ds.findIndex((g) => !bangSht(g, ds[0]));
    if (lech > 0) { nx.push({ ok: false, chu: `${ten}: ${ve[0].trim()} không bằng ${ve[lech].trim()}. Con tính lại nhé.` }); tot = false; return; }
    ketQua.push(ds[ds.length - 1]); moiGiaTri.push(...ds);
    nx.push({ ok: true, chu: `${ten}: phép tính đúng.` });
  });
  // ketQuaCan chỉ để nhắc: bé gộp bước hay giải cách khác vẫn đúng nếu các dòng đúng và đi tới đáp số
  const thieuBuoc = (cau.ketQuaCan ?? []).some((can) => { const c = docMotSo(can); return !!c && coDong.length > 0 && !moiGiaTri.some((k) => bangSht(k, c)); });
  if (thieuBuoc) nx.push({ ok: true, chu: "Con thử viết rõ từng bước nhỏ để dễ kiểm tra hơn nhé." });
  const bang = docMotSo(dapSo), mau = docMotSo(cau.dapAn);
  const dapDung = !!bang && !!mau && bangSht(bang, mau);
  // Phép tính phải dẫn tới đáp số: có một vế nào đó của các dòng bằng đáp số
  if (dapDung && coDong.length && tot && !moiGiaTri.some((k) => bangSht(k, mau!))) { nx.push({ ok: false, chu: "Các phép tính của con chưa dẫn tới đáp số." }); tot = false; }
  nx.push(dapDung ? { ok: true, chu: "Đáp số đúng." } : { ok: false, chu: dapSo ? "Đáp số chưa đúng." : "Con chưa viết đáp số." });
  return { dung: tot && dapDung, nhanXet: nx };
}

// ---------- Viết câu ----------
const chuanVan = (s: string) => ` ${s.normalize("NFC").toLowerCase().replace(/[.,!?;:"“”'‘’()…\-]/g, " ").replace(/\s+/g, " ").trim()} `;
export function chamVietCau(cau: Extract<CauHoi, { dang: "viet-cau" }>, van: string): KetQuaTuLuan {
  const nx: NhanXet[] = [];
  const v = van.normalize("NFC").trim();
  const so = v ? v.split(/\s+/).length : 0;
  const duDai = so >= cau.toiThieuTu && (!cau.toiDaTu || so <= cau.toiDaTu);
  nx.push({ ok: duDai, chu: duDai ? "Độ dài vừa đủ." : so < cau.toiThieuTu ? `Con viết thêm nhé, cần ít nhất ${cau.toiThieuTu} từ.` : `Con viết gọn lại nhé, nhiều nhất ${cau.toiDaTu} từ.` });
  if (cau.vietHoaDauCau !== false) {
    const dau = v.split(/(?<=[.!?…])\s+/).filter(Boolean);
    const ok = dau.length > 0 && dau.every((c) => { const ch = c.replace(/^["“'‘(]+/, "")[0]; return !!ch && ch !== ch.toLowerCase(); });
    nx.push({ ok, chu: ok ? "Chữ cái đầu câu đã viết hoa." : "Con nhớ viết hoa chữ cái đầu câu nhé." });
  }
  if (cau.dauCuoiCau !== false) {
    const ok = /[.!?…]["”']?$/.test(v);
    nx.push({ ok, chu: ok ? "Cuối câu có dấu câu." : "Cuối câu con nhớ đặt dấu câu nhé." });
  }
  const chuan = chuanVan(v);
  for (const tc of cau.tieuChi) {
    const ok = tc.nhom.every((nhom) => nhom.some((t) => chuan.includes(chuanVan(t))));
    nx.push({ ok, chu: ok ? `Có ${tc.ten}.` : `Câu của con chưa có: ${tc.ten}.` });
  }
  return { dung: nx.every((x) => x.ok), nhanXet: nx };
}
