import { KhongDoc, bang, menhDe, q, soSanh, tinh } from "./dai-so";
import { CO_VAT } from "./kien-thuc";
import { type De, type Giai, type LoiGiai, can, chonMot, cucTri, dayCachDeu, docChu, ghepHang, gt, hinh, lienKe, mot, so, tach, tenHang, hangCua, vietSo } from "./loi-giai";
import { T2_12 } from "./thong-ke";
import { datGio, demHinh, demKhoiSo, noiDoVat, tenHinh, thuMay, tiaSo } from "./lop-1";

/** Chữ số của số tự nhiên ở một hàng */
export const chuSo = (n: { t: bigint }, hang: bigint): number => Number((n.t / hang) % 10n);
/** Đồng hồ: tìm cách đọc khớp với hình */
export const xemGio: Giai = (d) => { can(d, /Đồng hồ chỉ mấy giờ/); const h = hinh(d, "dong-ho"); return chonMot(d, (x) => bang(tinh(x).v, q(h.gio * 3600 + h.phut * 60))); };
/** Tìm tên của cột, hàng trong chữ. `thuong`: chữ cái đầu viết thường cũng được ("xe đỏ"), không dùng cho tên người vì "Hoa" khác "bông hoa". */
const ten = (s: string, thuong: boolean) => new RegExp(`(?<!\\p{L})[${s[0]}${thuong ? s[0].toLowerCase() : ""}]${s.slice(1).replace(/[.*+?^$()[\]{}|\\]/g, "\\$&")}(?![\\p{L}'])`, "u");
/** Số ứng với tên mà đề nhắc tới. Đề có tên đặt trong “…” thì chỉ xét những tên đó. */
export function nhacTen<T extends { ten: string }>(d: De, muc: readonly T[], soTen: number, thuong = false): T[] {
  const chu = [...d.de.matchAll(/“[^”]+”/g)].map((k) => k[0]).join(" ") || d.de;
  const ds = muc.map((m) => [m, ten(m.ten, thuong).exec(chu)?.index ?? -1] as const).filter((x) => x[1] >= 0).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  if (ds.length !== soTen) throw new KhongDoc(`đề nhắc ${ds.length} tên trong hình, cần ${soTen}`);
  return ds;
}
export function nhieuNhat(d: De, muc: readonly { ten: string; so: number }[], nhieu: boolean): string {
  const k = (nhieu ? Math.max : Math.min)(...muc.map((x) => x.so)), ds = muc.filter((x) => x.so === k);
  if (ds.length !== 1) throw new Error("có nhiều mục cùng nhiều nhất hoặc ít nhất");
  return chonMot(d, (x) => x === ds[0].ten);
}
/** Có thể, chắc chắn hay không thể: kết quả nào trong `tatCa` làm việc đó xảy ra */
export const khaNang = (dat: boolean[]) => (dat.every(Boolean) ? "Chắc chắn" : dat.some(Boolean) ? "Có thể" : "Không thể");
const bong: Giai = (d) => {
  const viec = tach(d.de, /Việc “lấy được bóng (.+?)” có thể, chắc chắn hay không thể xảy ra\?$/)[0].replaceAll("bóng ", "").split(" hoặc "), h = hinh(d, "hop-bong");
  if (!viec.every((x) => ["vàng", "đỏ", "xanh"].includes(x))) throw new KhongDoc(`màu lạ: ${viec}`);
  return khaNang([...Array<string>(h.vang).fill("vàng"), ...Array<string>(h.do).fill("đỏ")].map((m) => viec.includes(m)));
};
const tien: Giai = (d, t) => { can(d, /tất cả bao nhiêu tiền/); return t`${hinh(d, "tien").to.join(" + ")}`; };
const chiaDeu: Giai = (d, t) => { can(d, /đều|mỗi|bằng nhau/); const [a, b] = so(d, 2); return t`${a} : ${b}`; };
const nhanDeu: Giai = (d, t) => { can(d, /^Mỗi/); const [a, b] = so(d, 2); return t`${a} × ${b}`; };

const HON: Giai = (d, t) => { can(d, /(nhiều|nặng) hơn/); const [a, b] = so(d, 2); return t`${a} + ${b}`; };
const KEM: Giai = (d, t) => { can(d, /ít hơn|ngắn hơn|kém/); const [a, b] = so(d, 2); return t`${a} − ${b}`; };

export const LOP_2: Record<string, LoiGiai> = {
  "T2-01": {
    khoi: demKhoiSo, viet: vietSo, ghep: ghepHang, lienKe, tiaSo, day: dayCachDeu,
    hang: (d) => { const [n] = so(d, 1); can(d, /chữ số hàng/); return chuSo(n, hangCua(tenHang(d.de)).t); },
    noiDoc: (d) => d.veTrai.map((v) => { const k = d.luaChon.filter((x) => bang(docChu(x), gt(v))); if (k.length !== 1) throw new Error(`${v} có ${k.length} cách đọc khớp`); return k[0]; }),
  },
  "T2-02": {
    cucTri3: cucTri, cucTri4: cucTri,
    chuSo: (d) => { can(d, /Chữ số nào/); if (d.cuoi.split("…").length !== 2) throw new KhongDoc("cần đúng một ô trống …"); return chonMot(d, (x) => /^\d$/.test(x) && menhDe(d.cuoi.replace("…", x))); },
  },
  "T2-03": {}, "T2-04": {},
  "T2-05": { nhom: nhanDeu, doiSong: nhanDeu, day: dayCachDeu },
  "T2-06": { chiaHinh: chiaDeu, doiSong: chiaDeu },
  "T2-07": {
    ten: tenHinh, dem: demHinh, demKhoi: demHinh, doVat: noiDoVat,
    demDoan: (d) => { const [t] = tach(d.de, /Đường gấp khúc ([A-Z]+) gồm mấy đoạn thẳng/), n = hinh(d, "gap-khuc").doan.length; if (n !== t.length - 1) throw new Error("tên đường gấp khúc không khớp số đoạn"); return n; },
    doDai: (d, t) => { can(d, /Đường gấp khúc dài bao nhiêu/); return t`${hinh(d, "gap-khuc").doan.join(" + ")}`; },
    doanThieu: (d, t) => { can(d, /Đường gấp khúc ABC dài .+ Đoạn (AB|BC) dài .+ Đoạn (AB|BC) dài bao nhiêu/); const [k, a] = so(d, 2); return t`${k} − ${a}`; },
    bangNhau: (d, t) => { can(d, /gồm .+ đoạn thẳng, mỗi đoạn dài/); const [n, a] = so(d, 2); return t`${a} × ${n}`; },
  },
  "T2-08": {
    donVi: (d) => {
      const vat = CO_VAT.find((x) => x[0].test(d.de)), [n] = so(d, 1);
      if (!vat) throw new KhongDoc("chưa biết vật này nặng, dài bao nhiêu, thêm vào kien-thuc.ts");
      return chonMot(d, (x) => { const k = tinh(`${n.t} ${x}`); return k.chieu === vat[1] && soSanh(k.v, q(vat[2])) >= 0 && soSanh(k.v, q(vat[3])) <= 0; });
    },
    loiVan: (d, t) => { can(d, /còn lại/); const [a, b] = so(d, 2); return t`${a} − ${b}`; },
  },
  "T2-09": {
    xemGio, datGio, tien,
    chieu: (d, t) => { can(d, /mấy giờ chiều/); const [g] = so(d, 1); if (g.t < 13n || g.t > 18n) throw new Error(`${g.t} giờ không phải buổi chiều`); return t`${g} − 12`; },
    tuanSau: (d, t) => {
      const [a, n, b] = tach(d.de, /Hôm nay là (.+?), ngày (\d+)\. (.+?) tuần sau là ngày mấy/);
      if (thuMay(a) !== thuMay(b)) throw new KhongDoc("hai thứ khác nhau");
      if (Number(n) + 7 > 28) throw new Error("có thể đã sang tháng khác");
      return t`${n} + 7`;
    },
    traLai: (d, t) => { can(d, /giá .+ đưa tờ .+ trả lại/); const [g, c] = so(d, 2); return t`${c} − ${g}`; },
    noiGio: (d) => d.veTrai.map((v) => { const g = Number(tach(v, /^(\d+) giờ$/)[0]); return `${g - 12} giờ ${g <= 18 ? "chiều" : "tối"}`; }),
  },
  "T2-10": {
    doc: (d) => { can(d, /có mấy/); return nhacTen(d, hinh(d, "bieu-do-tranh").muc, 1)[0].so; },
    nhieuNhat: (d) => nhieuNhat(d, hinh(d, "bieu-do-tranh").muc, mot(d, /có nhiều .+ nhất/, /có ít .+ nhất/)),
    hon: (d, t) => { can(d, /nhiều hơn/); const [a, b] = nhacTen(d, hinh(d, "bieu-do-tranh").muc, 2); return t`${a.so} − ${b.so}`; },
    tong: (d, t) => { can(d, /Cả ba bạn/); const m = hinh(d, "bieu-do-tranh").muc; if (m.length !== 3) throw new Error("hình không có ba bạn"); return t`${m.map((x) => x.so).join(" + ")}`; },
    khaNang: bong,
    moiHinh: (d, t) => { const h = hinh(d, "bieu-do-tranh"), [k] = so(d, 1); can(d, /Mỗi hình là/); if (Number(k.t) !== h.moi) throw new Error("đề và hình ghi khác nhau: mỗi hình là mấy"); return t`${k} × ${nhacTen(d, h.muc, 1)[0].so}`; },
  },
  "T2-11": {
    tuLuanHon: HON,
    tuLuanNhanChia: (d, t) => mot(d, /^Chia đều|^Có \d+ .+ xếp mỗi|thành \d+ đoạn bằng nhau/, /^Mỗi/) ? chiaDeu(d, t) : nhanDeu(d, t),
    hon: HON, kem: KEM, nhan: nhanDeu, chia: chiaDeu,
    nghin: (d, t) => { can(d, /trong đó|còn lại|Còn phải/); const [a, b] = so(d, 2); return t`${a} − ${b}`; },
  },
  "T2-12": T2_12,
};
