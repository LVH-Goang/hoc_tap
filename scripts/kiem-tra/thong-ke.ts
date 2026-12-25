import { KhongDoc, q } from "./dai-so";
import { type De, type Giai, can, cauHoi, chonMot, hinh, mot, tach, xepTheo } from "./loi-giai";

/** Đọc bảng, đọc dãy kết quả ghi lần lượt. Dùng cho T2-12, T4-17, T5-18. */
export type Dem = Map<string, number>;
const soO = (o: string): number => {
  if (o === "?") return NaN;
  if (!/^\d+$/.test(o)) throw new KhongDoc(`ô “${o}” không phải số lần`);
  return Number(o);
};
export const layDem = (m: Dem, k: string): number => {
  const v = m.get(k);
  if (v === undefined) throw new KhongDoc(`không thấy “${k}” trong ${[...m.keys()].join(", ")}`);
  return v;
};
export const tongDem = (m: Dem) => [...m.values()].join(" + ");
/** Bảng hai cột; khoa đổi tên hàng thành tên chung với đề */
export function docBangDem(d: De, khoa: (x: string) => string, cot = 1): Dem {
  const h = hinh(d, "bang"), m: Dem = new Map();
  for (const x of h.hang) {
    if (m.has(khoa(x[0]))) throw new Error(`bảng có hai hàng “${x[0]}”`);
    m.set(khoa(x[0]), soO(x[cot]));
  }
  return m;
}
/** Đếm từng loại trong phần ghi lần lượt sau dấu hai chấm: "...: cam, táo, cam." */
export function demDay(d: De): Dem {
  const [day] = tach(d.de, /: ([^.:?]+, [^.:?]+)\./), m: Dem = new Map();
  for (const x of day.split(", ")) m.set(x, (m.get(x) ?? 0) + 1);
  return m;
}
/** Ô có dấu ? ứng với loại nào; các ô đã điền phải khớp với dãy ghi */
export function oTrong(bang: Dem, dem: Dem): number {
  if (bang.size !== dem.size) throw new Error(`bảng có ${bang.size} hàng, dãy ghi có ${dem.size} loại`);
  const thieu = [...bang].filter(([, v]) => Number.isNaN(v));
  if (thieu.length !== 1) throw new Error(`bảng có ${thieu.length} ô dấu ?`);
  for (const [k, v] of bang) if (!Number.isNaN(v) && layDem(dem, k) !== v) throw new Error(`bảng ghi ${k} ${v}, dãy ghi có ${layDem(dem, k)}`);
  return layDem(dem, thieu[0][0]);
}
export function cucTriDem(d: De, m: Dem, nhieu: boolean, khoa: (x: string) => string): string {
  const k = (nhieu ? Math.max : Math.min)(...m.values());
  if ([...m.values()].filter((x) => x === k).length !== 1) throw new Error("có nhiều loại cùng nhiều nhất hoặc ít nhất");
  return chonMot(d, (x) => layDem(m, khoa(x)) === k);
}
/** Xếp các thẻ theo số lần; hai thẻ bằng nhau thì câu có hai đáp án */
export function xepDem(d: De, m: Dem, khoa: (x: string) => string): string[] {
  const v = d.luaChon.map((x) => layDem(m, khoa(x)));
  if (new Set(v).size !== v.length || v.length !== m.size) throw new Error(`thẻ thiếu hoặc có số lần bằng nhau: ${v}`);
  return xepTheo(d, (x) => q(layDem(m, khoa(x))));
}

// ---------- sự kiện của thí nghiệm ----------
const MAU = "đỏ|xanh|vàng|trắng";
/** cách gọi trong câu hỏi */
const TRONG_DE = `mặt ([NS]) xuất hiện|mặt ([1-6]) chấm xuất hiện|lấy được bóng (${MAU})|kim chỉ vào màu (${MAU})|rút được thẻ số (\\d)|nắp chai nằm (ngửa|úp)`;
const TRONG_BANG = new RegExp(`^(?:Mặt ([NS])|([1-6]) chấm|Màu (${MAU})|Thẻ số (\\d)|Nằm (ngửa|úp))$`);
/** Mọi sự kiện nhắc trong một đoạn, theo thứ tự đọc: "mặt N xuất hiện" là N */
export const suKien = (s: string): string[] => [...s.matchAll(new RegExp(TRONG_DE, "gi"))].map((k) => k.slice(1).find((x) => x !== undefined)!);
export function motSuKien(s: string): string {
  const ds = suKien(s);
  if (ds.length !== 1) throw new KhongDoc(`“${s}” nhắc ${ds.length} sự kiện, cần một`);
  return ds[0];
}
export const tenHang = (s: string): string => {
  const k = TRONG_BANG.exec(s);
  if (!k) throw new KhongDoc(`hàng lạ “${s}”`);
  return k.slice(1).find((x) => x !== undefined)!;
};
export const bangSuKien = (d: De) => docBangDem(d, tenHang);
/** "mặt có số chấm là số chẵn": các mặt hợp điều kiện */
export function matHop(s: string): string[] {
  const [y] = tach(s, /mặt có số chấm (là số chẵn|là số lẻ|lớn hơn [1-6]|bé hơn [1-6])/), n = Number(y.at(-1));
  return [1, 2, 3, 4, 5, 6].filter((x) => (/chẵn/.test(y) ? x % 2 === 0 : /lẻ/.test(y) ? x % 2 === 1 : /lớn/.test(y) ? x > n : x < n)).map(String);
}

// ---------- bài ----------
const thuong = (s: string) => s[0].toLowerCase() + s.slice(1);
/** Loại được hỏi là chữ cuối câu: "Có mấy bạn thích quả xoài?" */
const loaiHoi = (hoi: string, m: Dem): string => {
  const ds = [...m.keys()].filter((x) => hoi.endsWith(` ${x}?`));
  if (ds.length !== 1) throw new KhongDoc(`“${hoi}” hỏi ${ds.length} loại`);
  return ds[0];
};
/** Các bạn theo thứ tự khung, từ trên xuống */
const khungTen = (d: De): Dem => {
  const [vat, ten] = tach(d.de, /^Mỗi khung vẽ số (.+?) của một bạn, từ trên xuống: (.+?)\./), n = hinh(d, "dem-vat").nhom, t = ten.split(", ");
  if (!vat || t.length !== n.length || new Set(t).size !== t.length) throw new Error(`${t.length} tên mà có ${n.length} khung`);
  return new Map(t.map((x, i) => [x, n[i]]));
};
/** "Lan 4, Nam 7, Mai 5" có khớp với số đếm được không */
const khopGhi = (ghi: string, m: Dem): boolean => {
  const ds = ghi.split(", ").map((x) => tach(x, /^(.+) (\d+)$/));
  if (new Set(ds.map((x) => x[0])).size !== m.size || ds.length !== m.size) throw new KhongDoc(`“${ghi}” không ghi đủ mỗi bạn một số`);
  return ds.every(([t, n]) => layDem(m, t) === Number(n));
};
const haiHang = (d: De, m: Dem) => {
  const [a, b] = tach(cauHoi(d), /số (.+) nhiều hơn số (.+?) là bao nhiêu\?$/);
  return [layDem(m, loaiHoi(`${a}?`, m)), layDem(m, loaiHoi(`${b}?`, m))];
};
export const T2_12: Record<string, Giai> = {
  demDanhSach: (d) => { const m = demDay(d), h = cauHoi(d); can(d, /Có mấy [^?]+\?$/); return layDem(m, loaiHoi(h, m)); },
  demKhung: (d) => { const m = khungTen(d), [t] = tach(cauHoi(d), /^(.+?) có mấy .+\?$/); return layDem(m, t); },
  docBang: (d) => { can(d, /^Nhìn bảng: có bao nhiêu /); const m = docBangDem(d, thuong); return layDem(m, loaiHoi(cauHoi(d), m)); },
  ghiBang: (d) => { can(d, /Số cần ghi vào ô có dấu \? trong bảng/); return oTrong(docBangDem(d, thuong), demDay(d)); },
  phanLoai: (d) => {
    can(d, /Nối mỗi loại hình với số lượng/);
    const h = hinh(d, "cac-hinh").hinh, ma: Record<string, string> = { "Hình tròn": "tron", "Hình vuông": "vuong", "Hình tam giác": "tam-giac" };
    const n = d.veTrai.map((v) => h.filter((x) => x === ma[v]).length);
    if (n.reduce((a, b) => a + b, 0) !== h.length) throw new Error("có hình không thuộc loại nào trong vế trái");
    return n;
  },
  nhieuNhat: (d) => cucTriDem(d, demDay(d), mot(d, /được ghi nhiều lần nhất/, /được ghi ít lần nhất/), thuong),
  kiemTraGhi: (d) => { const [g] = tach(d.de, /ghi lại: (.+?)\. .+ ghi đúng cả ba số\. Đúng hay sai\?$/); return khopGhi(g, khungTen(d)); },
  chonGhi: (d) => { can(d, /^Nhìn biểu đồ tranh .+ Cách ghi nào đúng/); const h = hinh(d, "bieu-do-tranh"), m: Dem = new Map(h.muc.map((x) => [x.ten, x.so * h.moi])); return chonMot(d, (x) => khopGhi(x, m)); },
  xepLoai: (d) => { can(d, /Xếp theo số lần được ghi/); return xepDem(d, demDay(d), thuong); },
  tongBang: (d, t) => { can(d, /^Nhìn bảng: có tất cả bao nhiêu/); return t`${tongDem(docBangDem(d, thuong))}`; },
  honKem: (d, t) => { const [a, b] = haiHang(d, docBangDem(d, thuong)); return t`${a} − ${b}`; },
};

const BANG = /ghi kết quả vào bảng/;
export const T4_17: Record<string, Giai> = {
  docBang: (d) => { can(d, BANG, /Có bao nhiêu lần/); return layDem(bangSuKien(d), motSuKien(cauHoi(d))); },
  demDay: (d) => { can(d, /Kết quả lần lượt là: .+ Có bao nhiêu lần/); return layDem(demDay(d), motSuKien(cauHoi(d))); },
  nhieuNhat: (d) => { can(d, BANG); return cucTriDem(d, bangSuKien(d), mot(d, /xảy ra nhiều lần nhất/, /xảy ra ít lần nhất/), motSuKien); },
  lapBang: (d) => { can(d, /Kết quả lần lượt là: .+ Số cần ghi vào ô có dấu \?/); return oTrong(bangSuKien(d), demDay(d)); },
  tongLan: (d, t) => { can(d, BANG, /Tổng số lần \p{L}+ là bao nhiêu/u); return t`${tongDem(bangSuKien(d))}`; },
  honKem: (d, t) => { can(d, BANG, / nhiều hơn số lần .+ là bao nhiêu/); const m = bangSuKien(d), [a, b, c] = suKien(cauHoi(d)); if (!b || c) throw new KhongDoc("cần đúng hai sự kiện"); return t`${layDem(m, a)} − ${layDem(m, b)}`; },
  dungSaiBang: (d) => { const [x, y] = tach(d.de, /bảng\. Số lần (.+?) nhiều hơn số lần (.+?)\. Đúng hay sai\?$/), m = bangSuKien(d); return layDem(m, motSuKien(x)) > layDem(m, motSuKien(y)); },
  conLai: (d, t) => {
    const [n, sk] = tach(d.de, /tất cả (\d+) lần\. Trong bảng, số lần (.+?) bị che\. Số đó là/), m = bangSuKien(d);
    if (!Number.isNaN(layDem(m, motSuKien(sk)))) throw new Error("hàng được hỏi không phải hàng bị che");
    const con = [...m.values()].filter((x) => !Number.isNaN(x));
    if (con.length !== m.size - 1) throw new Error("bị che nhiều hơn một ô");
    return t`${n} − ${con.join(" − ")}`;
  },
  gopXucXac: (d, t) => { can(d, BANG, /Có bao nhiêu lần xuất hiện mặt/); const m = bangSuKien(d); if (m.size !== 6) throw new Error("xúc xắc phải có 6 hàng"); return t`${matHop(cauHoi(d)).map((x) => layDem(m, x)).join(" + ")}`; },
  gopHaiBan: (d, t) => {
    const [a, b] = tach(d.de, /^(.+?) và (.+?) cùng .+ Cả hai bạn có bao nhiêu lần/), h = hinh(d, "bang").cot, k = motSuKien(cauHoi(d));
    if (h.length !== 3 || h[1] !== a || h[2] !== b) throw new Error(`cột của bảng là ${h.join(", ")}, đề nói ${a} và ${b}`);
    return t`${layDem(docBangDem(d, tenHang, 1), k)} + ${layDem(docBangDem(d, tenHang, 2), k)}`;
  },
  xepSuKien: (d) => { can(d, BANG, /Xếp theo số lần/); return xepDem(d, bangSuKien(d), tenHang); },
};

/** "Tỉ số của số lần E và tổng số lần tung": trả về sự kiện E */
const tiSoCua = (s: string): string => motSuKien(tach(s, /[Tt]ỉ số của số lần (.+?) và tổng số lần (?:tung|lấy|quay|rút)/)[0]);
/** Phân số viết trong đề, giữ nguyên tử và mẫu, không rút gọn */
const phanSoGoc = (s: string) => tach(s, /\{(\d+)\/(\d+)\}/).map(Number);
const tongSo = (m: Dem) => [...m.values()].reduce((a, b) => a + b, 0);
/** "Trong 22 lần tung có 13 lần mặt S xuất hiện" */
const trongLan = (d: De): [n: number, a: number, k: string] => { const [n, a, s] = tach(d.de, /Trong (\d+) lần \p{L}+ có (\d+) lần (.+?)[.,]/u); return [Number(n), Number(a), motSuKien(s)]; };
export const T5_18: Record<string, Giai> = {
  vietTiSo: (d) => { can(d, /là phân số nào\?$/); const [n, a, k] = trongLan(d); if (tiSoCua(d.de) !== k) throw new KhongDoc("hỏi sự kiện khác với số đã cho"); return q(a, n); },
  tuBang: (d) => { const [n] = tach(d.de, /tất cả (\d+) lần\. Nhìn bảng: .+ là phân số nào\?$/), m = bangSuKien(d); if (tongSo(m) !== Number(n)) throw new Error(`bảng cộng lại được ${tongSo(m)}, đề nói ${n} lần`); return q(layDem(m, tiSoCua(d.de)), Number(n)); },
  yNghia: (d) => {
    const [a, n] = phanSoGoc(d.de), k = tiSoCua(d.de), [x] = tach(d.de, /Số (\d+) cho biết điều gì\?$/);
    return chonMot(d, (y) => (/^Tổng số lần \p{L}+$/u.test(y) ? n : motSuKien(tach(y, /^Số lần (.+)$/)[0]) === k ? a : n - a) === Number(x));
  },
  tinhTong: (d, t) => { can(d, BANG, /là phân số nào\?$/); const m = bangSuKien(d); return q(layDem(m, tiSoCua(d.de)), t`${tongDem(m)}`.t); },
  toiGian: (d) => { can(d, /thành phân số tối giản/); const [n, a, k] = trongLan(d); if (tiSoCua(d.de) !== k) throw new KhongDoc("hỏi sự kiện khác với số đã cho"); return q(a, n); },
  suKienKia: (d, t) => { const [n, a, k] = trongLan(d), kia = motSuKien(tach(d.de, /, còn lại là (.+?)\./)[0]), hoi = tiSoCua(d.de); if (kia === k || hoi !== kia) throw new KhongDoc("phải hỏi sự kiện còn lại"); return q(t`${n} − ${a}`.t, n); },
  dungSaiTiSo: (d, t) => { can(d, BANG, /\} *\. Đúng hay sai\?$/); const m = bangSuKien(d), [a, n] = phanSoGoc(d.de); return a * Number(t`${tongDem(m)}`.t) === n * layDem(m, tiSoCua(d.de)); },
  timSoLan: (d, t) => { const [n] = tach(d.de, /tất cả (\d+) lần\./), [a, b] = phanSoGoc(d.de); if (motSuKien(cauHoi(d)) !== tiSoCua(d.de)) throw new KhongDoc("hỏi sự kiện khác với tỉ số đã cho"); return t`${n} : ${b} × ${a}`; },
  noiTiSo: (d, t) => { can(d, BANG, /tỉ số của số lần nó xảy ra và tổng số lần/); const m = bangSuKien(d), n = t`${tongDem(m)}`.t; return d.veTrai.map((v) => q(layDem(m, motSuKien(v)), n)); },
  gopXucXac: (d, t) => { can(d, BANG, /Tỉ số của số lần xuất hiện mặt .+ và tổng số lần tung là phân số nào/); const m = bangSuKien(d); if (m.size !== 6) throw new Error("xúc xắc phải có 6 hàng"); const a = t`${matHop(cauHoi(d)).map((x) => layDem(m, x)).join(" + ")}`; return q(a.t, t`${tongDem(m)}`.t); },
  soSanhHaiBan: (d) => {
    const [t, u] = tach(d.de, /^(.+?) và (.+?) cùng /), cau = (x: string) => { const [n, a, s] = tach(d.de, new RegExp(`\\. ${x} \\p{L}+ (\\d+) lần, có (\\d+) lần (.+?)\\.`, "u")); return { a: Number(a), n: Number(n), k: motSuKien(s) }; };
    const x = cau(t), y = cau(u), h = tiSoCua(cauHoi(d));
    can(d, /Bạn nào có tỉ số .+ lớn hơn\?$/);
    if (x.k !== h || y.k !== h) throw new KhongDoc("hai bạn được kể sự kiện khác với sự kiện được hỏi");
    const hieu = x.a * y.n - y.a * x.n;
    return hieu > 0 ? t : hieu < 0 ? u : "Hai tỉ số bằng nhau";
  },
};
