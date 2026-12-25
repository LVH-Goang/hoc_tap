/**
 * Chấm tự luận bằng luật, không AI (quy tắc 7). Máy chỉ kiểm cái kiểm được:
 * - Toán: tính lại từng dòng phép tính bằng số hữu tỉ chính xác, kiểm kết quả các bước cần có và đáp số.
 * - Viết câu: số từ, viết hoa đầu câu, dấu cuối câu, từ khoá theo tiêu chí. Máy không hiểu nghĩa của câu.
 */
import type { CauHoi } from "../kieu";

/** `nhac`: lời nhắc thêm, không tính là sai (ok vẫn true) */
export interface NhanXet { ok: boolean; chu: string; nhac?: boolean }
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
    .replace(/\([^()\d]*\)/g, " ")                   // "(con)", "(km/giờ)" ghi đơn vị
    .replace(/(?<=[\d)%])\s*[xX]\s*(?=[\d(])/g, "*")   // 3 x 4, (1 + 2) x 4
    .replace(/[×·]/g, "*").replace(/[÷:]/g, "/").replace(/[−–]/g, "-")
    .replace(/(?<=\d)[ \u00a0](?=\d{3}\b)/g, "")       // 12 000
    .replace(/(\d+(?:[.,]\d+)?)\s*%/g, "($1/100)")     // 15% là 15/100
    .replace(/[A-Za-zÀ-ỹ]+\/[A-Za-zÀ-ỹ]+/g, " ")        // km/giờ
    .replace(/[A-Za-zÀ-ỹ]+(?:[²³]|[23](?!\d))?/g, " ")  // bỏ chữ, đơn vị, cả m2, cm³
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
  const k = nguon.replace(/[A-Za-zÀ-ỹ]+\/[A-Za-zÀ-ỹ]+/g, "").replace(/[A-Za-zÀ-ỹ]+(?:[²³]|[23](?!\d))/g, "").replace(/[^\d.,/{}\s-]/g, "").replace(/[\s\u00a0]+/g, " ").trim();
  const hon = /^(\d+)?\s?\{(\d+)\/(\d+)\}$/.exec(k);
  if (hon) { const m = BigInt(hon[3]); return m === 0n ? null : gon(BigInt(hon[1] ?? 0) * m + BigInt(hon[2]), m); }
  const ps = /^(\d+)\/(\d+)$/.exec(k);
  if (ps) { const m = BigInt(ps[2]); return m === 0n ? null : gon(BigInt(ps[1]), m); }
  if (/^\d{1,3}(\.\d{3})+$/.test(k)) return tinhBieuThuc(k.replace(/\./g, ""));
  return /^\d/.test(k) ? tinhBieuThuc(k) : null;
};

// ---------- Giải toán ----------
const GIAY = { "giây": 1, "phút": 60, "giờ": 3600, "ngày": 86400 } as const;
const SO_DO_GIO = /(\d+(?:[.,]\d+)?)\s*(ngày|giờ|phút|giây)(?![A-Za-zÀ-ỹ])/g;
/** "2 phút 15 giây = 135 giây": đổi mọi số đo thời gian của dòng ra đơn vị bé nhất có trong dòng. Dòng không có hai đơn vị thì trả null. */
function doiThoiGian(ve: string[]): string[] | null {
  const donVi = [...ve.join(" ").matchAll(SO_DO_GIO)].map((m) => GIAY[m[2] as keyof typeof GIAY]);
  if (new Set(donVi).size < 2) return null;
  const be = Math.min(...donVi);
  return ve.map((v) => v
    .replace(/(?:\d+\s*(?:ngày|giờ|phút|giây)(?![A-Za-zÀ-ỹ])\s*){2,}/g, (cum) => ` (${[...cum.matchAll(SO_DO_GIO)].map((m) => `${m[1]}*${GIAY[m[2] as keyof typeof GIAY] / be}`).join("+")}) `)
    .replace(SO_DO_GIO, (_m, so: string, dv: keyof typeof GIAY) => `(${so}*${GIAY[dv] / be})`));
}
/** "25%" đứng một mình ở một vế: 12 : 48 × 100 = 25% cũng là cách trò hay viết */
const phanTramRieng = (ve: string) => { const m = /^\s*(\d+(?:[.,]\d+)?)\s*%\s*$/.exec(ve); return m ? tinhBieuThuc(m[1]) : null; };
const cacSo = (s: string) => (s.match(/\d{1,3}(?:[ \u00a0.]\d{3})+(?!\d)|\d+(?:[.,]\d+)?/g) ?? []).map((x) => tinhBieuThuc(x)).filter((x): x is Sht => !!x);
export function chamGiaiToan(cau: Extract<CauHoi, { dang: "giai-toan" }>, tra: string[]): KetQuaTuLuan {
  const nx: NhanXet[] = [];
  const dapSo = (tra[tra.length - 1] ?? "").trim();
  const dong = tra.slice(0, -1).map((d) => d.trim());
  /** Dòng không có chữ số nào ("Số cây có tất cả là:") là câu lời giải, máy bỏ qua */
  const laLoiGiai = (d: string) => !/\d/.test(d);
  const coDong = dong.filter((d) => !laLoiGiai(d));
  /** Mọi giá trị bé tính ra ở mọi vế của mọi dòng */
  const moiGiaTri: Sht[] = [];
  let tot = true, coPhepTinh = false;
  if (!coDong.length) { nx.push({ ok: false, chu: "Con hãy viết phép tính trước khi viết đáp số." }); tot = false; }
  dong.forEach((nguon, i) => {
    if (laLoiGiai(nguon)) return;
    const d = nguon.replace(/[\s.,;]+$/, ""), ten = `Dòng ${i + 1}`;
    const ve = d.split("=");
    const gt = ve.map(tinhBieuThuc);
    if (gt.some((g) => g === null)) { nx.push({ ok: false, chu: `${ten}: máy chưa đọc được. Con viết phép tính như 12 + 5 = 17 nhé.` }); tot = false; return; }
    if (ve.length < 2) { nx.push({ ok: false, chu: `${ten}: con viết cả phép tính và kết quả, như 12 + 5 = 17 nhé.` }); tot = false; return; }
    let ds = gt as Sht[];
    const doi = doiThoiGian(ve)?.map(tinhBieuThuc);
    if (doi?.every((g) => g !== null)) {
      // Dòng chỉ đổi đơn vị, hoặc có số đo ghép "2 phút 15 giây": phải theo phép đổi, không ghép liền thành 215
      const chiDoi = ve.some((v) => /\d\s*(?:ngày|giờ|phút)\s*\d/.test(v)) || !ve.some((v) => /[+\-−–×*xX:÷/·]/.test(v));
      if (chiDoi || (ds.some((g) => !bangSht(g, ds[0])) && doi.every((g) => bangSht(g!, doi[0]!)))) ds = doi as Sht[];
    }
    if (ve.some((v) => /100(?!\d)/.test(v))) ve.forEach((v, k) => { const p = phanTramRieng(v); if (p && !bangSht(ds[k], ds[0])) ds[k] = p; });
    const lech = ds.findIndex((g) => !bangSht(g, ds[0]));
    if (lech > 0) { nx.push({ ok: false, chu: `${ten}: ${ve[0].trim()} không bằng ${ve[lech].trim()}. Con tính lại nhé.` }); tot = false; return; }
    // "17 = 17" không phải phép tính: chép đáp số vào dòng thì chưa phải là giải
    if (ve.some((v) => /[+\-−–×*xX:÷/·%]/.test(v)) && new Set(ve.map((v) => v.replace(/\s/g, ""))).size > 1) coPhepTinh = true;
    moiGiaTri.push(...ds);
    nx.push({ ok: true, chu: `${ten}: tính đúng.` });
  });
  if (coDong.length && tot && !coPhepTinh) { nx.push({ ok: false, chu: "Con hãy viết phép tính trước khi viết đáp số." }); tot = false; }
  // Không dùng số nào của đề (đề cho 12 và 5, bé viết 20 − 3 = 17) thì chưa phải lời giải bài này
  const soDe = cacSo(cau.de), soBe = dong.flatMap(cacSo);
  if (coDong.length && tot && soDe.length && !soBe.some((b) => soDe.some((d) => bangSht(b, d)))) { nx.push({ ok: false, chu: "Phép tính của con chưa dùng số nào trong đề. Con đọc lại đề nhé." }); tot = false; }
  // ketQuaCan chỉ để nhắc: bé gộp bước hay giải cách khác vẫn đúng nếu các dòng đúng và đi tới đáp số
  const thieuBuoc = (cau.ketQuaCan ?? []).some((can) => { const c = docMotSo(can); return !!c && coDong.length > 0 && !moiGiaTri.some((k) => bangSht(k, c)); });
  if (thieuBuoc) nx.push({ ok: true, nhac: true, chu: "Con thử viết rõ từng bước nhỏ để dễ kiểm tra hơn nhé." });
  const bang = docMotSo(dapSo.replace(/[\s.,;]+$/, "")), mau = docMotSo(cau.dapAn);
  const dapDung = !!bang && !!mau && bangSht(bang, mau);
  // Phép tính phải dẫn tới đáp số: có một vế nào đó của các dòng bằng đáp số
  if (dapDung && cau.donVi === "%") moiGiaTri.push(...moiGiaTri.map((k) => gon(k.t * 100n, k.m))); // 12 : 48 = 0,25, đáp số 25%
  if (dapDung && coDong.length && tot && !moiGiaTri.some((k) => bangSht(k, mau!))) { nx.push({ ok: false, chu: "Các phép tính của con chưa dẫn tới đáp số." }); tot = false; }
  nx.push(dapDung ? { ok: true, chu: "Đáp số đúng." } : { ok: false, chu: dapSo ? "Đáp số chưa đúng." : "Con chưa viết đáp số." });
  return { dung: tot && dapDung, nhanXet: nx };
}

// ---------- Viết câu ----------
const chuanVan = (s: string) => ` ${s.normalize("NFC").toLowerCase().replace(/[.,!?;:"“”'‘’()…\-]/g, " ").replace(/\s+/g, " ").trim()} `;
const TEN_DAU = { ".": "dấu chấm", "?": "dấu chấm hỏi", "!": "dấu chấm than" } as const;
/** Tách câu. Sau dấu ba chấm thì câu có thể còn tiếp ("Ôi... bông hoa đẹp quá!") nên không tách. */
const tachCau = (v: string) => v.split(/(?<=(?<!\.)\.|[!?])\s+/).filter(Boolean);
export function chamVietCau(cau: Extract<CauHoi, { dang: "viet-cau" }>, van: string): KetQuaTuLuan {
  const nx: NhanXet[] = [];
  const v = van.normalize("NFC").trim();
  const so = v ? v.split(/\s+/).length : 0;
  const duDai = so >= cau.toiThieuTu && (!cau.toiDaTu || so <= cau.toiDaTu);
  nx.push({ ok: duDai, chu: duDai ? "Độ dài vừa đủ." : so < cau.toiThieuTu ? `Con viết thêm nhé, cần ít nhất ${cau.toiThieuTu} từ.` : `Con viết gọn lại nhé, nhiều nhất ${cau.toiDaTu} từ.` });
  if (cau.vietHoaDauCau !== false) {
    const dau = tachCau(v);
    const ok = dau.length > 0 && dau.every((c) => { const ch = c.replace(/^["“'‘(]+/, "")[0]; return !!ch && (ch !== ch.toLowerCase() || /\d/.test(ch)); });
    nx.push({ ok, chu: ok ? "Chữ cái đầu câu đã viết hoa." : "Con nhớ viết hoa chữ cái đầu câu nhé." });
  }
  if (cau.dauCuoiCau !== false) {
    const ok = /[.!?…]["”']?$/.test(v);
    nx.push({ ok, chu: ok ? "Cuối câu có dấu câu." : "Cuối câu con nhớ đặt dấu câu nhé." });
    if (ok && cau.dauCuoi) {
      const dungDau = v.replace(/["”'’)]+$/, "").endsWith(cau.dauCuoi);
      nx.push({ ok: dungDau, chu: dungDau ? `Đã dùng ${TEN_DAU[cau.dauCuoi]}.` : `Câu này cần ${TEN_DAU[cau.dauCuoi]} ở cuối.` });
    }
  }
  if (cau.soCau) {
    const ok = tachCau(v).length >= cau.soCau;
    nx.push({ ok, chu: ok ? "Đủ số câu." : `Con viết ít nhất ${cau.soCau} câu nhé.` });
  }
  const chuan = chuanVan(v);
  for (const tc of cau.tieuChi) {
    const ok = tc.nhom.every((nhom) => nhom.some((t) => chuan.includes(chuanVan(t))));
    if (!ok && tc.chiNhac) { nx.push({ ok: true, nhac: true, chu: `Máy chưa tìm thấy: ${tc.ten}. Con đọc lại xem đã có chưa nhé.` }); continue; }
    nx.push({ ok, chu: ok ? `Có ${tc.ten}.` : `Câu của con chưa có: ${tc.ten}.` });
  }
  return { dung: nx.every((x) => x.ok), nhanXet: nx };
}
