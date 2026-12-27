import { type Phep, type Q, demNho, demNhoNhan, donViTrong, nguyen, q, soSanh, viet } from "./dai-so";
import type { De } from "./loi-giai";

/** Những gì cần để xét một câu có đúng phạm vi ở mục B1 của tài liệu hay không */
export interface Xet {
  d: De;
  /** các phép tính bé phải làm, kể cả phép trung gian */
  phep: Phep[];
  /** số bước tính, mỗi bước là một câu lời giải */
  buoc: number;
  /** số trong đề, hình, đáp án và mọi kết quả trung gian */
  so: Q[];
  /** số trong các lựa chọn, kể cả lựa chọn sai */
  luaChon: Q[];
}
type Luat = (x: Xet) => string[];

const lon = (a: Q, b: number) => soSanh(a, q(b)) > 0;
const ghi = (p: Phep) => `${viet(p.a)} ${p.p} ${viet(p.b)}`;
const haiSoTuNhien = (p: Phep) => nguyen(p.a) && nguyen(p.b);
const phanSoTrong = (s: string) => [...s.matchAll(/\{(\d+)\/(\d+)\}/g)].map((k) => [Number(k[1]), Number(k[2])]);

/** Mọi số, kể cả trong lựa chọn sai, không vượt quá n */
const den = (n: number): Luat => ({ so, luaChon }) => {
  const s = so.find((x) => lon(x, n)), l = luaChon.find((x) => lon(x, n));
  return [...(s ? [`số ${viet(s)} vượt quá ${n}`] : []), ...(l ? [`lựa chọn ${viet(l)} vượt quá ${n}`] : [])];
};
/** Mỗi phép cộng, trừ số tự nhiên nhớ từ a đến b lượt */
const nho = (a: number, b: number, khongLienTiep = false): Luat => ({ phep }) => phep.filter((p) => (p.p === "+" || p.p === "−") && haiSoTuNhien(p)).flatMap((p) => {
  const { luot, lienTiep } = demNho(p);
  return [
    ...(luot < a || luot > b ? [`${ghi(p)} nhớ ${luot} lượt, cho phép ${a === b ? a : `${a} đến ${b}`}`] : []),
    ...(khongLienTiep && lienTiep ? [`${ghi(p)} nhớ ở hai hàng liền nhau`] : []),
  ];
});
/** Chương trình lớp 3: nhớ không quá hai lượt và không liên tiếp, cả khi nhân với số có một chữ số */
const nhoNhan: Luat = ({ phep }) => phep.filter((p) => p.p === "×" && haiSoTuNhien(p)).flatMap((p) => {
  const [a, b] = p.a.t < p.b.t ? [p.b.t, p.a.t] : [p.a.t, p.b.t];
  if (b > 9n) return [];
  const { luot, lienTiep } = demNhoNhan(a, b);
  return luot > 2 || lienTiep ? [`${ghi(p)} nhớ ${luot} lượt${lienTiep ? ", có hai hàng liền nhau" : ""}`] : [];
});
/** Không nhớ; phép tính nằm trọn trong phạm vi 10 (như 7 + 3) thì không xét */
const khongNho: Luat = (x) => nho(0, 0)({ ...x, phep: x.phep.filter((p) => [p.a, p.b, p.kq].some((s) => lon(s, 10))) });
const chiPhep = (...ds: Phep["p"][]): Luat => ({ phep }) => phep.filter((p) => !ds.includes(p.p)).map((p) => `${ghi(p)} không thuộc bài này`);
const soBuoc = (a: number, b: number): Luat => ({ buoc }) => (buoc < a || buoc > b ? [`giải hết ${buoc} bước tính, cho phép ${a === b ? a : `${a} đến ${b}`}`] : []);
/** Số bước của MỘT ý: câu nối, câu xếp gồm nhiều ý độc lập nên không cộng dồn */
const soBuocMotY = (a: number, b: number): Luat => (x) => (x.d.dang === "noi" || x.d.dang === "sap-xep" ? [] : soBuoc(a, b)(x));
/** Phép nhân, chia nằm trong bảng của các số `bang`, số kia từ 1 đến 10 */
const trongBang = (...bang: number[]): Luat => ({ phep }) => phep.filter((p) => p.p === "×" || p.p === ":").flatMap((p) => {
  const [a, b] = [p.p === ":" ? p.kq : p.a, p.b].map((x) => (nguyen(x) ? Number(x.t) : 0));
  const hop = (x: number, y: number) => bang.includes(x) && y >= 1 && y <= 10;
  return hop(b, a) || (p.p === "×" && hop(a, b)) ? [] : [`${ghi(p)} nằm ngoài bảng ${bang.join(", ")}`];
});
/** Số nhân và số chia không quá n. Với phép nhân, xét thừa số bé hơn vì đặt tính lấy số đó làm số nhân. */
const nhanChia = (n: number): Luat => ({ phep }) => phep.filter((p) => p.p === "×" || p.p === ":").flatMap((p) => {
  const s = p.p === ":" || soSanh(p.a, p.b) > 0 ? p.b : p.a;
  return lon(s, n) ? [`${ghi(p)}: số ${p.p === ":" ? "chia" : "nhân"} vượt quá ${n}`] : [];
});
/** Phép chia hai số tự nhiên phải hết, trừ phép đổi phút ra giờ (chia 60) */
const chiaHet: Luat = ({ phep }) => phep.filter((p) => p.p === ":" && haiSoTuNhien(p) && !nguyen(p.kq) && p.b.t !== 60n).map((p) => `${ghi(p)} không hết`);
const soTuNhien: Luat = ({ so }) => so.filter((x) => !nguyen(x)).slice(0, 1).map((x) => `${viet(x)} không phải số tự nhiên`);
/** Đơn vị đo trong đề và lựa chọn chỉ lấy trong danh sách */
const donVi = (...ds: string[]): Luat => ({ d }) => [...new Set([d.de, ...d.luaChon].flatMap(donViTrong))].filter((x) => !ds.includes(x)).map((x) => `đơn vị “${x}” không thuộc bài này`);
/** Số chữ số sau dấu phẩy của số trong đề và đáp án */
const thapPhan = (n: number): Luat => ({ so }) => so.filter((x) => 10n ** BigInt(n) % x.m !== 0n).slice(0, 1).map((x) => `${viet(x)} có quá ${n} chữ số thập phân`);

const L1: Luat[] = [soTuNhien, chiPhep("+", "−"), khongNho];
const L2: Luat[] = [den(1000), soTuNhien, trongBang(2, 5), nho(0, 1), chiaHet];
const L3: Luat[] = [den(100000), soTuNhien, nhanChia(10), chiaHet];
const L4: Luat[] = [den(999999999), soTuNhien, chiaHet];

/** Cộng trừ số tròn chục, tròn trăm: mỗi số hạng tròn chục; chemChuc cho phép đếm theo số chục (1 đến 9) */
const tronChuc = (chemChuc: boolean): Luat => ({ phep }) => phep.filter((p) => [p.a, p.b].some((x) => !nguyen(x) || (x.t % 10n !== 0n && !(chemChuc && x.t <= 9n)))).map((p) => `${ghi(p)} không phải số tròn chục`);
/** Bảng nhân, bảng chia 2 đến 9 của lớp 3: một thừa số (số chia hoặc thương) từ 2 đến 9, số kia từ 1 đến 10 */
const bangCuuChuong: Luat = ({ phep }) => phep.filter((p) => p.p === "×" || p.p === ":").flatMap((p) => {
  const [a, b] = [p.p === ":" ? p.kq : p.a, p.b].map((x) => (nguyen(x) ? Number(x.t) : 0));
  const hop = (x: number, y: number) => x >= 2 && x <= 9 && y >= 1 && y <= 10;
  return hop(a, b) || hop(b, a) ? [] : [`${ghi(p)} nằm ngoài bảng nhân chia 2 đến 9`];
});
/** Mỗi phép nhân có một thừa số, mỗi phép chia có số chia thuộc danh sách */
const nhanVoi = (...ds: string[]): Luat => ({ phep }) => phep.filter((p) => (p.p === "×" && !ds.includes(viet(p.a)) && !ds.includes(viet(p.b))) || (p.p === ":" && !ds.includes(viet(p.b)))).map((p) => `${ghi(p)} không phải nhân, chia nhẩm của bài này`);

/**
 * Luật từng bài theo mục B1. Luật chung của lớp (L1 đến L4) suy ra từ các bài tính của lớp đó:
 * lớp 1 chưa học cộng trừ có nhớ, lớp 2 chỉ có bảng 2 và 5 và nhớ không quá một lượt,
 * lớp 3 chỉ nhân chia với số có một chữ số.
 */
export const PHAM_VI: Record<string, Luat[]> = {
  "T1-01": [den(100), ...L1],
  "T1-02": [den(99), ...L1],
  "T1-03": [den(100), ...L1, ({ d }) => (d.luaChon.length > 4 ? ["nhóm có hơn 4 số"] : [])],
  "T1-04": [den(10), ...L1],
  "T1-05": [den(100), ...L1],
  "T1-06": [den(10), ...L1],
  "T1-07": [den(100), ...L1, donVi("cm")],
  "T1-08": [den(12), ...L1],
  "T1-09": [den(100), ...L1, soBuoc(1, 1)],

  "T2-01": L2,
  "T2-02": L2,
  "T2-03": [den(100), ...L2, nho(1, 1)],
  "T2-04": L2,
  // bài này được cộng lặp lại 2 + 2 + 2 để dẫn vào phép nhân
  "T2-05": [den(50), ...L2, ({ phep }) => phep.filter((p) => p.p === "−" || (p.p === "+" && p.b.t !== 2n && p.b.t !== 5n)).map((p) => `${ghi(p)} không thuộc bảng nhân`)],
  "T2-06": [den(50), ...L2, chiPhep("×", ":")],
  "T2-07": [den(100), ...L2],
  "T2-08": [...L2, donVi("cm", "dm", "m", "km", "kg", "lít")],
  "T2-09": [...L2, ({ d }) => [
    ...[d.de, ...d.luaChon].flatMap((s) => [...s.matchAll(/(\d+) phút/g)]).filter((k) => k[1] !== "15" && k[1] !== "30").map((k) => `${k[0]}: kim phút chỉ được ở số 3 hoặc số 6`),
    ...(d.hinh?.loai === "dong-ho" && ![0, 15, 30].includes(d.hinh.phut) ? ["kim phút trong hình không ở số 3 hay số 6"] : []),
  ]],
  "T2-10": [den(100), ...L2],
  "T2-11": [...L2, soBuoc(1, 1)],

  "T2-12": [den(100), ...L2, chiPhep("+", "−"), ({ d }) => {
    // không quá 4 nhóm, xét ở bảng, khung, biểu đồ và các loại hình
    const h = d.hinh, n = h?.loai === "bang" ? h.hang.length : h?.loai === "dem-vat" ? h.nhom.length : h?.loai === "bieu-do-tranh" ? h.muc.length : h?.loai === "cac-hinh" ? new Set(h.hinh).size : 0;
    const day = /: ([^.:?]+, [^.:?]+)\./.exec(d.de), m = Math.max(n, day ? new Set(day[1].split(", ")).size : 0);
    return m > 4 ? [`có ${m} nhóm, cho phép 4`] : [];
  }],

  "T3-01": L3,
  "T3-02": [den(20), ...L3],
  "T3-03": [...L3, chiPhep("+", "−"), nho(0, 2, true)],
  "T3-04": [...L3, chiPhep("×", ":"), trongBang(2, 3, 4, 5, 6, 7, 8, 9)],
  "T3-05": [...L3, nhanChia(9), nhoNhan],
  // chia có dư chỉ ở câu có lựa chọn "… dư …"
  "T3-06": [den(100000), nhanChia(9), (x) => (x.d.luaChon.some((s) => / dư /.test(s)) ? [] : chiaHet(x))],
  "T3-07": [...L3, ({ d }) => d.cuoi.split(/[=?<>]/).filter((v) => (v.match(/[+−×:]/g) ?? []).length > 2).map((v) => `“${v.trim()}” có quá hai phép tính`)],
  "T3-08": [den(100), nhanChia(10), chiaHet, ({ d }) => [d.de, ...d.luaChon].flatMap(phanSoTrong).filter((x) => x[0] !== 1).map((x) => `${x.join("/")} không phải một phần mấy`)],
  "T3-09": L3,
  "T3-10": [...L3, donVi("cm", "m", "cm²")],
  "T3-11": [...L3, donVi("mm", "cm", "m", "g", "kg", "ml", "lít", "°C", "độ", "phút", "giờ", "ngày", "tháng", "năm")],
  "T3-12": [den(1000), ...L3],
  "T3-13": [...L3, soBuoc(1, 2)],

  // Mục B2b, đợt 26/12/2026
  "T1-10": [den(10), ...L1],
  "T1-11": [den(90), ...L1, tronChuc(true)],
  "T1-12": [den(100), ...L1],
  "T2-13": [den(100), ...L2, chiPhep("+", "−")],
  "T2-14": [...L2, chiPhep("+", "−"), tronChuc(false)],
  // đếm thêm không phải đặt tính nên không xét lượt nhớ; bước đếm 2, 5, 10 được xét trong lời giải
  "T2-15": [den(1000), soTuNhien, chiPhep("+", "−")],
  // lớp 3: cộng trừ nhớ không quá hai lượt và không liên tiếp, như T3-03
  "T3-15": [den(1000), soTuNhien, chiaHet, bangCuuChuong, nho(0, 2, true), soBuocMotY(0, 1)],
  "T3-16": [...L3, den(1000), chiPhep("×", ":"), nhanChia(9), soBuocMotY(0, 1)],
  "T3-17": [...L3, chiPhep("+", "−"), donVi("đồng", "phút", "giờ"), soBuoc(0, 2)],

  "T3-14": [...L3, donVi("cm"), chiPhep("×", ":", "−"), soBuoc(0, 1)],

  "T4-01": L4,
  "T4-02": [...L4, chiPhep("+", "−"), nho(0, 3, true)],
  "T4-03": [den(999999999), chiPhep("×", ":"),
    ({ phep }) => phep.filter((p) => lon(p.b, 99)).map((p) => `${ghi(p)}: số ${p.p === "×" ? "nhân" : "chia"} có hơn hai chữ số`),
    (x) => (x.d.luaChon.some((s) => / dư /.test(s)) ? [] : chiaHet(x))],
  "T4-04": L4,
  "T4-05": L4,
  "T4-06": L4,
  "T4-07": [den(1000)],
  "T4-08": [({ d }) => { const m = phanSoTrong(d.de).map((x) => x[1]); return m.some((a) => m.some((b) => a % b && b % a)) ? [`mẫu ${m.join(", ")} không cùng và không chia hết cho nhau`] : []; }],
  // "trường hợp đơn giản": tử và mẫu trong đề không quá hai chữ số
  "T4-09": [({ d }) => phanSoTrong(d.de).filter((x) => x.some((y) => y > 99)).map((x) => `${x.join("/")} chưa phải trường hợp đơn giản`)],
  "T4-10": [den(360), ...L4],
  "T4-11": L4,
  "T4-12": [...L4, donVi("yến", "tạ", "tấn", "kg", "mm²", "cm²", "dm²", "m²", "giây", "phút", "giờ", "thế kỉ", "năm")],
  "T4-13": L4,
  "T4-14": [...L4, nhanChia(99), soBuoc(2, 3)],

  "T4-15": [den(100000), chiaHet, nhanChia(99), chiPhep("×", ":"), ({ d, phep }) => {
    const ps = [d.de, ...d.veTrai].flatMap(phanSoTrong), n = Math.max(1, ps.length), dem = (p: string) => phep.filter((x) => x.p === p).length;
    return [
      ...ps.filter(([a, b]) => a >= b).map((x) => `${x.join("/")} không bé hơn 1`),
      ...(dem(":") > n || dem("×") > n ? [`${dem(":")} phép chia và ${dem("×")} phép nhân cho ${n} phân số`] : []),
    ];
  }],
  // câu nối tìm một phần rồi nhân cho từng vế
  "T4-16": [...L4, nhanChia(99), chiPhep("×", ":"), (x) => (x.d.dang === "noi" ? [] : soBuoc(0, 2)(x))],
  "T4-17": [den(100), ...L4, chiPhep("+", "−")],

  "T4-18": [...L4, chiPhep("×", ":"), nhanVoi("10", "100", "1000")],
  "T4-19": [...L4, chiPhep("+", "−")],
  // thương là phân số nên không đòi chia hết
  "T4-20": [den(1000), chiPhep(":")],
  "T5-19": [thapPhan(3), nhanVoi("{1/10}", "{1/100}", "{1/1000}", "10", "100", "1000"), soBuocMotY(0, 3)],
  "T5-20": [thapPhan(3), chiPhep("+", "−"), donVi("mm", "cm", "dm", "m", "km", "g", "kg", "yến", "tạ", "tấn")],
  "T5-21": [den(10000), thapPhan(3), soBuocMotY(0, 1)],

  // mẫu chung là tích hai mẫu, giữ tích không quá 100
  "T5-01": [({ d }) => { const m = phanSoTrong(d.de).map((x) => x[1]); return m.length === 2 && m[0] * m[1] > 100 ? [`mẫu chung ${m[0] * m[1]} quá lớn`] : []; }],
  "T5-02": [thapPhan(3)],
  "T5-03": [thapPhan(3), chiPhep("+", "−")],
  // được cộng ở câu tính thuận tiện a × 3 + a × 7
  "T5-04": [chiPhep("×", ":", "+")],
  "T5-05": [chiaHet],
  "T5-06": [({ d }) => [...d.de.matchAll(/(\d+)%/g)].filter((k) => Number(k[1]) > 100).map((k) => `${k[0]} vượt quá 100%`)],
  "T5-07": [soTuNhien, chiaHet],
  "T5-08": [],
  "T5-09": [],
  "T5-10": [soTuNhien, chiaHet],
  "T5-11": [donVi("km²", "ha", "m²", "cm³", "dm³", "m³", "lít", "ml")],
  "T5-12": [chiaHet],
  "T5-13": [],
  "T5-14": [soBuoc(1, 4)],
  // chỉ nhận biết: không có phép tính nào
  "T5-15": [soTuNhien, donVi("cm"), soBuoc(0, 0), ({ d }) => (d.hinh?.loai === "khai-trien" && d.hinh.o.length !== 6 ? [`hình khai triển có ${d.hinh.o.length} ô`] : [])],
  "T5-16": [den(10000000), ({ phep }) => (phep.length > 2 ? [`phải bấm ${phep.length} phép tính`] : [])],
  "T5-17": [den(100000), soTuNhien, chiaHet, donVi("ngày", "giờ", "phút", "giây"),
    ({ phep }) => phep.filter((p) => (p.p === "×" || p.p === ":") && ![60n, 24n].includes(p.b.t) && lon(p.b, 9)).map((p) => `${ghi(p)}: số ${p.p === ":" ? "chia" : "nhân"} có hơn một chữ số`)],
  // tỉ số của số lần và tổng số lần nên không quá 1; bài không gọi là xác suất. Câu đúng sai được nêu tỉ số viết ngược.
  "T5-18": [({ d, so }) => [
    ...so.filter((x) => d.dang !== "dung-sai" && !nguyen(x) && lon(x, 1)).map((x) => `tỉ số ${viet(x)} lớn hơn 1`),
    ...so.filter((x) => nguyen(x) && lon(x, 100)).map((x) => `số lần ${viet(x)} vượt quá 100`),
    ...(/xác suất/i.test(d.de) ? ["đề dùng từ xác suất"] : []),
  ]],
};
