import { KhongDoc, bang, giaTri, tinh } from "./dai-so";
import { DO_VAT, MENH_DE_TRU, TEN_DUNG } from "./kien-thuc";
import { type De, type Giai, can, chonMot, hinh, mot, tach, so } from "./loi-giai";

/** Khối hộp, khối lập phương dựng từ 8 điểm (0 hoặc 1 theo dài, rộng, cao) rồi đếm, không nhớ sẵn 6, 8, 12. Dùng cho T3-14, T5-15. */
const DINH = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => [n & 1, (n >> 1) & 1, (n >> 2) & 1]);
/** cạnh nối hai đỉnh khác nhau ở đúng một chiều; ghi lại chiều đó: 0 dài, 1 rộng, 2 cao */
const CANH = DINH.flatMap((a, i) => DINH.slice(i + 1).flatMap((b) => { const k = [0, 1, 2].filter((c) => a[c] !== b[c]); return k.length === 1 ? [k[0]] : []; }));
/** mỗi mặt giữ yên một chiều; ghi lại hai chiều còn lại */
const MAT = [0, 1, 2].flatMap((c) => [0, 1].map(() => [0, 1, 2].filter((x) => x !== c)));
const SO: Record<string, number> = { "đỉnh": DINH.length, "cạnh": CANH.length, "mặt": MAT.length };
const soPhan = (p: string) => { const n = SO[p.toLowerCase()]; if (!n) throw new KhongDoc(`không biết phần “${p}”`); return n; };
const KHOI = "[Kk]hối (?:lập phương|hộp chữ nhật)";
const laKhoi = (d: De) => { const h = hinh(d, "cac-hinh").hinh; if (h.length !== 1 || !["lap-phuong", "hop"].includes(h[0])) throw new KhongDoc("cần đúng một khối lập phương hoặc khối hộp"); };
/** "mỗi mặt một tờ", "ở mỗi đỉnh", "dọc theo mỗi cạnh" */
const moiPhan = (d: De) => { const ds = [...new Set([...d.de.matchAll(/mỗi (mặt|đỉnh|cạnh)(?!\p{L})/giu)].map((k) => k[1]))]; if (ds.length !== 1) throw new KhongDoc(`đề nhắc ${ds.length} loại phần của khối`); can(d, new RegExp(KHOI)); return soPhan(ds[0]); };

/** "9 cm và 4 cm" là hai cạnh của mặt nào đó; tên mặt cho biết hai chiều */
const CHIEU_MAT: [RegExp, number, number][] = [[/^[Mm]ặt (dưới|đáy|trên)$/, 0, 1], [/^[Mm]ặt (trước|sau)$/, 0, 2], [/^[Mm]ặt bên (phải|trái)$/, 1, 2]];
const haiCanh = (d: De, mat: string) => {
  const k = CHIEU_MAT.find((x) => x[0].test(mat));
  if (!k) throw new KhongDoc(`không biết “${mat}”`);
  const [a, b, c] = tach(d.de, /có chiều dài (\d+) cm, chiều rộng (\d+) cm, chiều cao (\d+) cm\./).map(Number), o = [a, b, c];
  const can2 = [o[k[1]], o[k[2]]].sort((x, y) => x - y).join();
  return chonMot(d, (x) => tach(x, /^(\d+) cm và (\d+) cm$/).map(Number).sort((p, r) => p - r).join() === can2);
};

/** Mệnh đề về số đỉnh, cạnh, mặt. Câu chữ lạ thì không đọc được. */
function menhDeKhoi(cau: string): boolean {
  const P = "(đỉnh|cạnh|mặt)", thu = (r: string) => new RegExp(`^${r}$`).exec(cau)?.slice(1);
  let k: string[] | undefined;
  if ((k = thu(`${KHOI} và ${KHOI} có số ${P} bằng nhau`))) return true; // hai khối cùng dựng từ một bộ đỉnh, cạnh, mặt
  if ((k = thu(`${KHOI} có nhiều ${P} hơn ${KHOI}`))) return false;
  if ((k = thu(`${KHOI} có số ${P} nhiều hơn số ${P}`))) return soPhan(k[0]) > soPhan(k[1]);
  if ((k = thu(`Số ${P} của ${KHOI} ít hơn số ${P} của nó`))) return soPhan(k[0]) < soPhan(k[1]);
  if ((k = thu(`${KHOI} có (\\d+) ${P}`))) return soPhan(k[1]) === Number(k[0]);
  if ((k = thu(`Mỗi đỉnh của ${KHOI} là chỗ gặp nhau của (\\d+) cạnh`))) return (CANH.length * 2) / DINH.length === Number(k[0]);
  if ((k = thu(`Mỗi mặt của ${KHOI} có (\\d+) (?:đỉnh|cạnh)`))) return DINH.filter((x) => x[2] === 0).length === Number(k[0]);
  if ((k = thu("[Kk]hối (lập phương|hộp chữ nhật) có tất cả các cạnh dài bằng nhau"))) return k[0] === "lập phương";
  throw new KhongDoc(`chưa biết mệnh đề “${cau}”`);
}

export const T3_14: Record<string, Giai> = {
  demPhan: (d) => { laKhoi(d); return soPhan(tach(d.de, new RegExp(`^${KHOI} có mấy (mặt|đỉnh|cạnh)\\?$`))[0]); },
  noiPhan: (d) => { laKhoi(d); return d.veTrai.map((v) => soPhan(tach(v, /^Số (mặt|đỉnh|cạnh)$/)[0])); },
  // khối lập phương: mặt là hình vuông (gọi là hình chữ nhật cũng đúng); khối hộp: mặt là hình chữ nhật
  matHinhGi: (d) => { laKhoi(d); const ma = mot(d, /^Các mặt của khối lập phương đều là hình gì/, /dạng khối hộp chữ nhật\. Các mặt của nó là hình gì/) ? "vuong" : "chu-nhat"; return chonMot(d, (x) => TEN_DUNG[ma].includes(x.toLowerCase())); },
  canhBang: (d) => {
    const [n] = tach(d.de, /^Khối hộp chữ nhật trong hình có mấy cạnh dài (\d+ cm)\?$/), h = hinh(d, "hop"), o = [h.dai, h.rong, h.cao].map((x) => tinh(x).v);
    return CANH.filter((c) => bang(o[c], tinh(n).v)).length;
  },
  // Hình vẽ khối nhìn từ góc: mỗi cặp mặt đối diện chỉ thấy được một mặt
  khuat: (d, t) => { laKhoi(d); const thay = MAT.length / 2; return mot(d, /con thấy được mấy mặt/, /mấy mặt bị khuất/) ? thay : t`${MAT.length} − ${thay}`; },
  nhieuKhoi: (d, t) => { can(d, /như thế cần bao nhiêu/); return t`${moiPhan(d)} × ${so(d, 1)[0]}`; },
  demKhoi: (d) => { can(d, /mấy khối mà tất cả các mặt đều là hình vuông/); return hinh(d, "cac-hinh").hinh.filter((x) => x === "lap-phuong").length; },
  dungSaiPhan: (d) => menhDeKhoi(tach(d.de, /^(.+)\. Đúng hay sai\?$/)[0]),
  khungDay: (d, t) => { const [a] = tach(d.de, /khối lập phương cạnh (\d+) cm\. Tổng độ dài các cạnh là bao nhiêu\?$/); return t`${a} × ${CANH.length}`; },
  timSoKhoi: (d, t) => { can(d, /Có .+ thì .+ được mấy|Có .+ thì .+ cho mấy/); return t`${so(d, 1)[0]} : ${moiPhan(d)}`; },
  matCuaHop: (d) => haiCanh(d, tach(d.de, /cm\. (Mặt [\p{L} ]+?) là hình chữ nhật có chiều dài và chiều rộng là bao nhiêu\?$/u)[0]),
};

type V3 = [number, number, number];
const doi = (v: V3): V3 => [-v[0] || 0, -v[1] || 0, -v[2] || 0];
/**
 * Gấp hình khai triển trong không gian: mỗi ô giữ hướng nhìn ra ngoài (n), hướng sang phải (p), hướng xuống (x).
 * Bước sang ô bên cạnh là gấp 90 độ theo cạnh chung. Trả về hướng nhìn ra ngoài của từng ô.
 */
export function gapO(o: readonly (readonly [number, number])[]): string[] {
  const huong = new Map<string, V3>(), viTri = new Set(o.map(String));
  const di = (c: number, h: number, n: V3, p: V3, x: V3): void => {
    const k = `${c},${h}`;
    if (!viTri.has(k) || huong.has(k)) return;
    huong.set(k, n);
    di(c + 1, h, p, doi(n), x);
    di(c - 1, h, doi(p), n, x);
    di(c, h + 1, x, p, doi(n));
    di(c, h - 1, doi(x), p, n);
  };
  di(o[0][0], o[0][1], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
  if (huong.size !== o.length) throw new Error("hình khai triển có ô rời hoặc ô trùng");
  return o.map((x) => String(huong.get(String(x))));
}
/** Sáu ô che đủ sáu mặt, không ô nào chồng lên nhau */
export const thanhLapPhuong = (o: readonly (readonly [number, number])[]) => o.length === 6 && new Set(gapO(o)).size === 6;

/** hình → các mảnh trong hình khai triển */
const MANH: Record<string, Record<string, number>> = { "hình lập phương": { "hình vuông": 6 }, "hình trụ": { "hình tròn": 2, "hình chữ nhật": 1 }, "hình hộp chữ nhật": { "hình chữ nhật": 6 } };
/** "3 cặp hình chữ nhật", "1 hình chữ nhật và 2 hình tròn" → những hình gấp được. Hình lập phương cũng là hình hộp chữ nhật. */
function gapTuManh(s: string): string[] {
  const m: Record<string, number> = {};
  for (const [, n, cap, h] of s.matchAll(/(\d+) (cặp )?(hình (?:vuông|tròn|chữ nhật))/g)) m[h] = (m[h] ?? 0) + Number(n) * (cap ? 2 : 1);
  const ds = Object.entries(MANH).filter(([, x]) => Object.keys(x).length === Object.keys(m).length && Object.entries(x).every(([h, n]) => m[h] === n)).map(([t]) => t);
  if (ds.length !== 1 || !/bằng nhau|các cặp có kích thước khác nhau/.test(s)) throw new KhongDoc(`không biết “${s}” gấp được hình gì`);
  return ds[0] === "hình lập phương" ? [...ds, "hình hộp chữ nhật"] : ds;
}
const gap: Giai = (d) => { can(d, /^Gấp hình này theo các nét đứt thì được một hình lập phương\. Đúng hay sai\?$/); return thanhLapPhuong(hinh(d, "khai-trien").o); };

export const T5_15: Record<string, Giai> = {
  tenHinh: (d) => {
    const [s] = tach(d.de, /^Hình khai triển (?:này )?gồm (.+)\. Gấp lại thì được hình nào\?$/), ten = gapTuManh(s);
    const h = d.hinh, ve = h?.loai === "khai-trien" ? (thanhLapPhuong(h.o) ? "hình lập phương" : "") : h?.loai === "khai-trien-tru" ? "hình trụ" : h?.loai === "khai-trien-hop" ? "hình hộp chữ nhật" : "";
    if (ve !== ten[0]) throw new Error("hình vẽ không gấp được thành hình mà đề tả");
    return chonMot(d, (x) => ten.includes(x.toLowerCase()));
  },
  demManh: (d) => { const [h, m] = tach(d.de, /^Hình khai triển của (hình .+?) có (?:tất cả )?mấy (hình .+)\?$/), n = MANH[h]?.[m]; if (!n) throw new KhongDoc(`không biết số ${m} của ${h}`); return n; },
  demTru: (d) => { can(d, /^Có mấy hình trụ trong các hình này\?$/); return hinh(d, "cac-hinh").hinh.filter((x) => x === "tru").length; },
  gapDe: gap, gapKho: gap,
  noiKhaiTrien: (d) => {
    const nguoc = mot(d, /^Nối các mảnh .+ với hình gấp được/, /^Nối mỗi hình với các mảnh/);
    return d.veTrai.map((v) => { const k = d.luaChon.filter((x) => gapTuManh(nguoc ? v : x)[0] === (nguoc ? x : v).toLowerCase()); if (k.length !== 1) throw new Error(`“${v}” khớp ${k.length} vế phải`); return k[0]; });
  },
  dungSaiTru: (d) => {
    const [c] = tach(d.de, /^(.+)\. Đúng hay sai\?$/), so = /^Hình khai triển của hình trụ có (một|hai|ba|bốn) (hình tròn|hình chữ nhật)$/.exec(c);
    if (so) return MANH["hình trụ"][so[2]] === ["một", "hai", "ba", "bốn"].indexOf(so[1]) + 1;
    const k = MENH_DE_TRU.find((x) => x[0].test(c));
    if (!k) throw new KhongDoc(`chưa biết mệnh đề “${c}”, thêm vào kien-thuc.ts`);
    return k[1];
  },
  // Ở lớp 5, hình lập phương là hình hộp chữ nhật đặc biệt nên đồ vật hình lập phương cũng có dạng hình hộp chữ nhật
  doVat: (d) => {
    const [h] = tach(d.de, /^Đồ vật nào có dạng hình (.+)\?$/);
    return chonMot(d, (x) => { const k = DO_VAT[x.toLowerCase()]; if (!k) throw new KhongDoc(`chưa biết “${x}” giống hình nào, thêm vào kien-thuc.ts`); return k === `khối ${h}` || (h === "hộp chữ nhật" && k === "khối lập phương"); });
  },
  matDoiDien: (d) => {
    const [a] = tach(d.de, /^Gấp hình này thành hình lập phương\. Mặt đối diện với ô (\d+) là ô nào\?$/).map(Number), o = hinh(d, "khai-trien").o;
    if (!thanhLapPhuong(o)) throw new Error("hình này không gấp được thành hình lập phương");
    const g = gapO(o).map((x) => x.split(",").map(Number));
    return chonMot(d, (x) => { const b = Number(tach(x, /^Ô (\d+)$/)[0]); if (!g[a - 1] || !g[b - 1]) throw new Error(`hình không có ô ${a} hoặc ô ${b}`); return g[a - 1].every((v, i) => v + g[b - 1][i] === 0); });
  },
  matHop: (d) => { can(d, /^Hình hộp chữ nhật .+ Trong hình khai triển của nó/); return haiCanh(d, tach(d.de, /mảnh là (mặt [\p{L} ]+?) có chiều dài và chiều rộng là bao nhiêu\?$/u)[0]); },
};

/** Hình “khai-trien”: ô nằm trên lưới, không trùng, dính liền nhau, và đề phải nói tới việc gấp */
export function loiKhaiTrien(o: readonly (readonly [number, number])[], de: string): string[] {
  const loi: string[] = [];
  if (o.some((x) => x.some((y) => !Number.isInteger(y) || y < 0))) loi.push("vị trí ô phải là số tự nhiên");
  if (Math.min(...o.map((x) => x[0])) !== 0 || Math.min(...o.map((x) => x[1])) !== 0) loi.push("hình không bắt đầu từ góc trên bên trái");
  try { if (new Set(o.map(String)).size !== o.length) loi.push("có hai ô trùng nhau"); else gapO(o); } catch (e) { loi.push((e as Error).message); }
  if (!/[Hh]ình khai triển|Gấp hình này/.test(de)) loi.push("đề không nhắc tới hình khai triển");
  const n = /gồm (\d+) hình vuông/.exec(de)?.[1];
  if (n && Number(n) !== o.length) loi.push(`đề nói ${n} hình vuông, hình vẽ ${o.length} ô`);
  for (const k of de.matchAll(/(?<!\p{L})ô (\d+)/gu)) if (Number(k[1]) < 1 || Number(k[1]) > o.length) loi.push(`đề nhắc ô ${k[1]} mà hình có ${o.length} ô`);
  return loi;
}
/** Hình khai triển của hình trụ, hình hộp chữ nhật: số đo hợp lệ, và khớp với các mảnh đề kể */
export function loiKhaiTrienKhoi(do3: number[], de: string, manh: RegExp): string[] {
  const loi: string[] = [];
  if (do3.some((x) => !Number.isInteger(x) || x <= 0)) loi.push(`số đo phải là số nguyên dương, gặp ${do3}`);
  if (!/[Hh]ình khai triển/.test(de)) loi.push("đề không nhắc tới hình khai triển");
  if (/ gồm /.test(de) && !manh.test(de)) loi.push("các mảnh đề kể không giống hình vẽ");
  if (/kích thước khác nhau/.test(de) && new Set(do3).size !== do3.length) loi.push("đề nói kích thước khác nhau mà hình có hai kích thước bằng nhau");
  return loi;
}
/** Hình “hop” chỉ ghi số đo trên hình: ba số đo cùng đơn vị, đọc được, dài không bé hơn rộng */
export function loiHopTrenHinh(ds: [string, string, string]): string[] {
  const v = ds.map(giaTri);
  if (v.some((x) => !x || x.chieu !== "dài" || x.v.t <= 0n)) return [`số đo trên hình không đọc được: ${ds.join(", ")}`];
  const [a, b] = v.map((x) => x!.v);
  return a.t * b.m < b.t * a.m ? ["chiều dài bé hơn chiều rộng"] : [];
}
