/** Lời giải cho T4-18 đến T4-20 và T5-19 đến T5-21 (mục B2b). Chỉ đọc đề và lựa chọn. */
import { KhongDoc, PhepHong, type Q, bang, chia, lamTron, q, soSanh, tinh, tru } from "./dai-so";
import { type De, type Giai, type LoiGiai, type May, can, chieuXep, chonMot, gt, mot, so, tach, xepTheo } from "./loi-giai";
import { lamTronSo } from "./lop-3";
import { timAn } from "./tim-an";

/** "12 × 100 = 1 200. Đúng hay sai?" */
const dungSaiPhep: Giai = (d, t) => { const [trai, phai] = tach(d.de, /^([^=\n]+) = ([^=\n]+?)\. Đúng hay sai\?$/); return bang(t`${trai}`, gt(phai)); };

// ---------- T4-18 ----------
const NHAN18 = /như thế (?:có|nặng) bao nhiêu/, CHIA18 = /Hỏi mỗi \S+ có bao nhiêu|đóng được bao nhiêu|có bao nhiêu bao |xếp được bao nhiêu/;
const van18: Giai = (d, t) => {
  can(d, /[Mm]ỗi|đều/);
  const [a, b] = so(d, 2);
  return mot(d, NHAN18, CHIA18) ? t`${a} × ${b}` : t`${a} : ${b}`;
};
const T4_18: LoiGiai = { dungSai: dungSaiPhep, loiVanNhan: van18, loiVanChia: van18, tuLuan: van18 };

// ---------- T4-19 ----------
const TRAM_NGHIN = q(100000);
const tron = (x: Q) => lamTron(x, TRAM_NGHIN);
const uoc = (t: May, a: Q, p: string, b: Q) => (p === "+" ? t`${tron(a)} + ${tron(b)}` : t`${tron(a)} − ${tron(b)}`);
const uocBieuThuc = (t: May, s: string) => { const [a, p, b] = tach(s, /^([\d\u00a0]+) ([+−]) ([\d\u00a0]+)$/); return uoc(t, gt(a), p, gt(b)); };
const CA_HAI = /cả hai .+ khoảng bao nhiêu/, HON = /(nhiều|đông) hơn .*khoảng bao nhiêu/;
const vanUoc = (d: De, t: May, a: Q, b: Q) => {
  can(d, /Làm tròn mỗi số đến hàng trăm nghìn rồi ước lượng xem /);
  return uoc(t, a, mot(d, CA_HAI, HON) ? "+" : "−", b);
};
const uocDe: Giai = (d, t) => {
  const [loai, bt] = tach(d.de, /^Làm tròn mỗi số đến hàng trăm nghìn rồi ước lượng (tổng|hiệu):\n(.+)$/);
  if ((loai === "tổng") !== / \+ /.test(bt)) throw new Error("tên gọi không khớp phép tính");
  return uocBieuThuc(t, bt);
};
const T4_19: LoiGiai = {
  lamTron: (d, t) => { can(d, /hàng trăm nghìn/); return lamTronSo(d, t); },
  dungSai: (d) => { const [n, m] = tach(d.de, /^Làm tròn số ([\d\u00a0]+) đến hàng trăm nghìn được ([\d\u00a0]+)\. Đúng hay sai\?$/); return bang(tron(gt(n)), gt(m)); },
  noi: (d) => { can(d, /số làm tròn đến hàng trăm nghìn/); return d.veTrai.map((v) => tron(gt(v))); },
  uocTong: uocDe, uocHieu: uocDe,
  kiemUoc: (d, t) => {
    const [bt, v] = tach(d.de, /làm tròn mỗi số đến hàng trăm nghìn rồi ước lượng (.+) được ([\d\u00a0]+)\. .+ làm đúng hay sai\?$/);
    return bang(uocBieuThuc(t, bt), gt(v));
  },
  loiVan: (d, t) => { const [a, b] = so(d, 2); return vanUoc(d, t, a, b); },
  loiVanDungSai: (d, t) => {
    can(d, /trả lời: khoảng .+ trả lời đúng hay sai\?$/);
    const [a, b, v] = so(d, 3);
    return bang(vanUoc({ ...d, de: d.de.split(/ \S+ trả lời:/)[0] }, t, a, b), v);
  },
  chonKetQua: (d, t) => {
    const [bt] = tach(d.de, /^Không đặt tính, hãy ước lượng đến hàng trăm nghìn rồi chọn kết quả đúng:\n(.+) = \?$/), that = t`${bt}`, gan = uocBieuThuc(t, bt);
    const xa = (x: Q) => { const h = tru(x, gan); return h.t < 0n ? -h.t : h.t; };
    if (d.luaChon.some((x) => !bang(gt(x), that) && xa(gt(x)) < 300000n)) throw new Error("có lựa chọn sai quá gần số ước lượng, bé không phân biệt được");
    return chonMot(d, (x) => bang(gt(x), that));
  },
  xep: (d, t) => {
    can(d, /^Ước lượng đến hàng trăm nghìn rồi xếp/);
    const theoUoc = xepTheo(d, (x) => uocBieuThuc(t, x)), that = xepTheo(d, (x) => tinh(x).v, chieuXep(d));
    if (theoUoc.join() !== that.join()) throw new Error("xếp theo ước lượng khác xếp theo kết quả thật");
    return theoUoc;
  },
};

// ---------- T4-20 ----------
const phepChia = (x: string) => tach(x, /^(\d+) : (\d+)$/);
const chiaDeu = /^Chia đều (\d+) (.+?) cho (\d+) (.+?)\. Mỗi (\S+) được (.+)$/;
function docChiaDeu(d: De) {
  const [a, vat, b, nhom, moi, hoi] = tach(d.de, chiaDeu);
  if (nhom !== moi) throw new Error(`chia cho ${nhom} mà hỏi mỗi ${moi}`);
  return { a: Number(a), b: Number(b), vat, hoi };
}
const dau1 = (a: Q) => soSanh(a, q(1));
const T4_20: LoiGiai = {
  phepChia: (d) => { const [a, b] = tach(d.de, /^Phân số \{(\d+)\/(\d+)\} là thương của phép chia nào\?$/); return chonMot(d, (x) => { const [c, e] = phepChia(x); return c === a && e === b; }); },
  soTuNhien: (d) => { const [n] = tach(d.de, /^Phân số nào bằng số tự nhiên (\d+)\?$/); return chonMot(d, (x) => bang(gt(x), gt(n))); },
  chiaDeu: (d) => { can(d, /Viết kết quả bằng phân số\.$/); const x = docChiaDeu(d); return q(x.a, x.b); },
  thuongTuNhien: (d, t) => { const x = docChiaDeu(d); tach(x.hoi, /^(mấy) /); return t`${x.a} : ${x.b}`; },
  nhieuIt: (d) => {
    const x = docChiaDeu(d), [chieu, don] = tach(x.hoi, /^(nhiều hơn|ít hơn) 1 (.+?)\. Đúng hay sai\?$/);
    if (!x.vat.startsWith(don)) throw new Error(`chia ${x.vat} mà so với 1 ${don}`);
    return chieu === "nhiều hơn" ? x.a > x.b : x.a < x.b;
  },
  phanLoai: (d) => {
    const [k] = tach(d.de, /^Phân số nào (lớn hơn|bé hơn|bằng) 1\?$/);
    return chonMot(d, (x) => dau1(gt(x)) === (k === "lớn hơn" ? 1 : k === "bé hơn" ? -1 : 0));
  },
  soBiChia: (d) => {
    const [a, b, tu, mau] = tach(d.de, /^Phép chia (\?|\d+) : (\?|\d+) có thương là phân số \{(\d+)\/(\d+)\}\. Số cần tìm là số nào\?$/);
    if (a === "?" && b === mau) return Number(tu);
    if (b === "?" && a === tu) return Number(mau);
    throw new Error("phép chia không khớp phân số");
  },
  haiNhom: (d) => {
    const [a, vat, b, c, vat2, e] = tach(d.de, /^Nhóm Một chia đều (\d+) (.+?) cho (\d+) .+?\. Nhóm Hai chia đều (\d+) (.+?) cho (\d+) .+?\. Mỗi .+ của nhóm nào được nhiều hơn\?$/);
    if (vat !== vat2) throw new Error("hai nhóm chia hai thứ khác nhau");
    const k = soSanh(q(BigInt(a), BigInt(b)), q(BigInt(c), BigInt(e))), dung = k > 0 ? "Nhóm Một" : k < 0 ? "Nhóm Hai" : "Hai nhóm bằng nhau";
    return chonMot(d, (x) => x === dung);
  },
};

// ---------- T5-19 ----------
const NHAN19 = /như thế (?:nặng|đựng|dài tất cả|dày) bao nhiêu/, CHIA19 = /(?:chia|rót|cắt|đóng) được bao nhiêu|có bao nhiêu (?:cái|tờ)/;
const van19: Giai = (d, t) => {
  const [a, b] = so(d, 2), nhan = mot(d, NHAN19, CHIA19), don = nhan ? a : b;
  if (![q(1, 10), q(1, 100), q(1, 1000)].some((x) => bang(x, don))) throw new Error("mỗi phần không phải 0,1; 0,01 hay 0,001");
  return nhan ? t`${b} × ${a}` : t`${a} : ${b}`;
};
const T5_19: LoiGiai = {
  dungSai: dungSaiPhep, loiVanNhan: van19, loiVanChia: van19, tuLuan: van19,
  cungKetQua: (d, t) => { const [bt] = tach(d.de, /^Phép tính nào có cùng kết quả với (.+)\?$/), v = t`${bt}`; return chonMot(d, (x) => bang(tinh(x).v, v)); },
};

// ---------- T5-20 ----------
const DV = "mm|cm|dm|km|m|kg|g|yến|tạ|tấn";
const SO_DO = new RegExp(`\\d[\\d\\u00a0]*(?:,\\d+)? (?:${DV})(?!\\p{L})(?: \\d+ (?:${DV})(?!\\p{L}))?`, "gu");
/** Đổi một số đo (có thể ghép hai đơn vị) ra đơn vị `ra` */
function doi(s: string, ra: string): Q {
  const x = tinh(s), y = tinh(`1 ${ra}`);
  if (x.chieu !== y.chieu) throw new Error(`không đổi được “${s}” ra ${ra}`);
  return chia(x.v, y.v);
}
const dienDoi: Giai = (d) => { const [trai, ra] = tach(d.cuoi, new RegExp(`^(.+) = \\? (${DV})$`)); return doi(trai, ra); };
const HOI_DV: [RegExp, string][] = [
  [/bao nhiêu mét\?$/, "m"], [/bao nhiêu ki-lô-mét\?$/, "km"], [/bao nhiêu ki-lô-gam\?$/, "kg"], [/bao nhiêu tấn (?:gạo|hàng)\?$/, "tấn"], [/bao nhiêu tạ thóc\?$/, "tạ"], [/bao nhiêu xăng-ti-mét\?$/, "cm"],
];
function hoiDv(d: De): string {
  const k = HOI_DV.filter((x) => x[0].test(d.de));
  if (k.length !== 1) throw new KhongDoc("không rõ đề hỏi đơn vị nào");
  return k[0][1];
}
const soDoTrong = (d: De, n: number) => {
  const ds = d.de.match(SO_DO) ?? [];
  if (ds.length !== n) throw new KhongDoc(`đề có ${ds.length} số đo, cần ${n}`);
  return ds;
};
/** Đáp số là số, lựa chọn có kèm đơn vị: đơn vị của lựa chọn đúng phải là đơn vị đề hỏi */
const T5_20: LoiGiai = {
  motDonVi: dienDoi, haiDonVi: dienDoi, nguocLai: dienDoi,
  dungSai: (d) => { const [trai, v, ra] = tach(d.de, new RegExp(`^(.+) = ([\\d\\u00a0,]+) (${DV})\\. Đúng hay sai\\?$`)); return bang(doi(trai, ra), gt(v)); },
  soDoNao: (d) => { const [s] = tach(d.de, /^Số đo nào bằng (.+)\?$/), v = tinh(s); return chonMot(d, (x) => { const k = tinh(x); return k.chieu === v.chieu && bang(k.v, v.v); }); },
  loiVan: (d) => doi(soDoTrong(d, 1)[0]!, hoiDv(d)),
  tong: (d, t) => {
    can(d, /Cả hai /);
    const [a, b] = soDoTrong(d, 2), tong = t`${a!} + ${b!}`;
    return chia(tong, tinh(`1 ${hoiDv(d)}`).v);
  },
};

// ---------- T5-21 ----------
const giaTriAn = (pt: string, t: May) => timAn(pt, t).x;
const van21: Giai = (d, t) => {
  const ds: [RegExp, (a: Q, b: Q) => Q][] = [
    [/^Sau khi cắt đi .+ m thì sợi dây còn lại .+ m\. Hỏi lúc đầu sợi dây dài bao nhiêu mét\?$/, (a, b) => t`${b} + ${a}`],
    [/^Trong thùng có .+ lít dầu\. Sau khi rót ra một số lít thì trong thùng còn .+ lít\. Hỏi đã rót ra bao nhiêu lít dầu\?$/, (a, b) => t`${a} − ${b}`],
    [/Mẹ bỏ thêm .+ kg cam nữa thì rổ có tất cả .+ kg\. Hỏi lúc đầu rổ có bao nhiêu/, (a, b) => t`${b} − ${a}`],
    [/^Buổi sáng Nam đi được .+ km\. .+ cả ngày Nam đi được .+ km\. Hỏi buổi chiều Nam đi được bao nhiêu/, (a, b) => t`${b} − ${a}`],
    [/^Có \d+ can như nhau đựng tất cả .+ lít nước\. Hỏi mỗi can đựng bao nhiêu/, (a, b) => t`${b} : ${a}`],
    [/^Cắt một tấm vải thành \d+ mảnh bằng nhau thì mỗi mảnh dài .+ m\. Hỏi lúc đầu tấm vải dài bao nhiêu/, (a, b) => t`${b} × ${a}`],
    [/^Chia đều .+ kg gạo vào các túi thì được \d+ túi\. Hỏi mỗi túi có bao nhiêu/, (a, b) => t`${a} : ${b}`],
  ];
  // câu tự luận có thêm dòng dặn cách làm, lời văn là dòng đầu
  const k = ds.filter((x) => x[0].test(d.de.split("\n")[0]!));
  if (k.length !== 1) throw new KhongDoc(`đề khớp ${k.length} mẫu lời văn`);
  const [a, b] = so(d, 2);
  return k[0][1](a, b);
};
const T5_21: LoiGiai = {
  chonCach: (d, t) => {
    const v = giaTriAn(tach(d.de, /^Để tìm số thay cho dấu \? trong (.+), con làm phép tính nào\?$/)[0], t);
    return chonMot(d, (x) => { try { return bang(tinh(x).v, v); } catch (e) { if (e instanceof PhepHong) return false; throw e; } });
  },
  noi: (d, t) => { can(d, /số thay cho dấu \?/); return d.veTrai.map((v) => giaTriAn(v, t)); },
  dungSai: (d, t) => { const [pt, v] = tach(d.de, /^Trong (.+), số thay cho dấu \? là ([\d\u00a0,]+)\. Đúng hay sai\?$/); return bang(giaTriAn(pt, t), gt(v)); },
  loiVan: van21, tuLuan: van21,
  xep: (d, t) => { can(d, /^Tìm số thay cho dấu \? rồi xếp/); return xepTheo(d, (x) => giaTriAn(x, t)); },
};

export const MO_RONG_45: Record<string, LoiGiai> = { "T4-18": T4_18, "T4-19": T4_19, "T4-20": T4_20, "T5-19": T5_19, "T5-20": T5_20, "T5-21": T5_21 };
