import { KhongDoc, bang, soSanh, tinh } from "./dai-so";
import { DO_VAT, CANH_GOC, laHinh } from "./kien-thuc";
import { type De, type Giai, type LoiGiai, can, chonMot, cucTri, dayCachDeu, docHang, docSo, ghepHang, gt, hinh, lienKe, mot, so, tach, vietSo } from "./loi-giai";

export const THU = ["thứ hai", "thứ ba", "thứ tư", "thứ năm", "thứ sáu", "thứ bảy", "chủ nhật"];
export const thuMay = (s: string): number => {
  const i = THU.indexOf(s.trim().toLowerCase());
  if (i < 0) throw new KhongDoc(`“${s}” không phải ngày trong tuần`);
  return i;
};
/** Đếm vật trong hình, trừ những vật bị gạch */
export const demVat: Giai = (d) => { can(d, /Có (mấy|bao nhiêu)/); const h = hinh(d, "dem-vat"); return h.nhom.reduce((a, b) => a + b) - (h.gach ?? 0); };
export const demKhoiSo: Giai = (d) => { const h = hinh(d, "khoi-so"); return h.tram * 100 + h.chuc * 10 + h.donVi; };
export const tiaSo: Giai = (d) => { const h = hinh(d, "tia-so"); return h.tu + h.buoc * h.danhDau; };
/** Hình vẽ một hình: chọn mọi tên gọi đúng, phải có đúng một */
export const tenHinh: Giai = (d) => { can(d, /Đây là (hình|khối) gì/); const h = hinh(d, "cac-hinh"); if (h.hinh.length !== 1) throw new KhongDoc("có nhiều hình"); return chonMot(d, (x) => laHinh(h.hinh[0], x)); };
export const demHinh: Giai = (d) => { const [t] = tach(d.de, /^Có mấy (.+)\?$/); return hinh(d, "cac-hinh").hinh.filter((x) => laHinh(x, t)).length; };
export const noiDoVat: Giai = (d) => d.veTrai.map((v) => {
  const k = DO_VAT[v.toLowerCase()];
  if (!k) throw new KhongDoc(`chưa biết “${v}” giống hình nào, thêm vào kien-thuc.ts`);
  return k[0].toUpperCase() + k.slice(1);
});
/** "lúc 7 giờ 15 phút" → kim đồng hồ phải chỉ như vậy */
export const datGio: Giai = (d) => {
  const [g, p] = tach(d.de, /(?:chỉ|lúc) (\d+) giờ(?: (\d+) phút)?\./);
  return { gio: Number(g), phut: Number(p ?? 0) };
};

const CONG = /tất cả|Cả hai|Cả ngày|cả hai/, TRU = /[Cc]òn lại|chưa đọc|trong đó/;
/** Lời văn một bước: gộp lại thì cộng, tìm phần còn lại thì trừ */
const congHayTru = (d: De) => { const [a, b] = so(d, 2); return { a, b, cong: mot(d, CONG, TRU) }; };
const loiVan: Giai = (d, t) => { const x = congHayTru(d); return x.cong ? t`${x.a} + ${x.b}` : t`${x.a} − ${x.b}`; };

export const LOP_1: Record<string, LoiGiai> = {
  "T1-01": { dem: demVat, demNhieu: demVat, doc: docSo, viet: vietSo, vietLon: vietSo, lienKe, day: dayCachDeu, tiaSo },
  "T1-02": {
    khoi: demKhoiSo,
    mayChuc: (d) => { const [n] = so(d, 1), x = Number(n.t); return mot(d, /mấy chục/, /mấy đơn vị/) ? Math.floor(x / 10) : x % 10; },
    ghep: ghepHang, tronChuc: (d) => { can(d, /chục bằng bao nhiêu\?/); return docHang(d.de); },
    noiSo: (d) => d.veTrai.map(docHang),
    dungSai: (d) => { const [n, con] = tach(d.de, /^Số (\d+) gồm (.+)\. Đúng hay sai\?$/); return bang(gt(n), docHang(con)); },
  },
  "T1-03": {
    lonNhat3: cucTri, lonNhat4: cucTri,
    nhieuHon: (d) => { can(d, /nhiều .+ hơn\?/); const [a, b] = hinh(d, "dem-vat").nhom; if (a === b) throw new Error("hai nhóm bằng nhau"); return a > b ? "Nhóm trên" : "Nhóm dưới"; },
    giua: (d) => { can(d, /lớn hơn .+ và bé hơn/); const [a, b] = so(d, 2); return chonMot(d, (x) => soSanh(gt(x), a) > 0 && soSanh(gt(x), b) < 0); },
  },
  "T1-04": {
    gop: (d, t) => { can(d, /tất cả/); const [a, b] = hinh(d, "dem-vat").nhom; return t`${a} + ${b}`; },
    bot: (d, t) => { can(d, /Gạch đi .+ Còn lại/); const h = hinh(d, "dem-vat"); return t`${h.nhom[0]} − ${so(d, 1)[0]}`; },
  },
  "T1-05": {},
  "T1-06": {
    ten: tenHinh, khoi: tenHinh, dem: demHinh, demKhoi: demHinh, doVat: noiDoVat,
    coHinh: (d) => { const [t] = tach(d.de, /^Ở đây có (.+)\. Đúng hay sai\?$/); return hinh(d, "cac-hinh").hinh.some((x) => laHinh(x, t)); },
    canh: (d) => { const ba = mot(d, /có 3 cạnh/, /không có cạnh thẳng/); return chonMot(d, (x) => { const k = CANH_GOC[x.toLowerCase()]; if (!k) throw new KhongDoc(`hình lạ “${x}”`); return k[0] === (ba ? 3 : 0); }); },
    demKhoiPhang: (d) => {
      const y = [...d.de.matchAll(/(\d+) (hình [\p{L} ]+?)(?= và |\.)/gu)], h = hinh(d, "cac-hinh").hinh;
      if (y.length !== 2) throw new KhongDoc("cần hai loại hình trong đề");
      return y.every((k) => h.filter((x) => laHinh(x, k[2])).length === Number(k[1]));
    },
  },
  "T1-07": {
    doVat: (d) => { can(d, /Bút chì dài/); const h = hinh(d, "thuoc"); if (h.vat !== "but-chi") throw new Error("hình không phải bút chì"); return h.dai; },
    doDoan: (d) => { can(d, /Đoạn thẳng dài/); const h = hinh(d, "thuoc"); if (h.vat !== "doan-thang") throw new Error("hình không phải đoạn thẳng"); return h.dai; },
    // bé đếm số khoảng từ đầu này đến đầu kia, không phải làm phép trừ
    doLech: (d) => { can(d, /Bút chì dài/); const h = hinh(d, "thuoc"); if (!h.tu) throw new KhongDoc("bút chì phải đặt lệch vạch 0"); return h.dai; },
    daiHon: (d) => {
      const v = [...d.de.matchAll(/([^.]+?) dài (\d+ cm)\./g)].map((k) => [k[1].trim(), tinh(k[2]).v] as const), dai = mot(d, /dài hơn\?/, /ngắn hơn\?/);
      if (v.length !== 2 || bang(v[0][1], v[1][1])) throw new KhongDoc("cần hai vật dài khác nhau");
      return v[(soSanh(v[0][1], v[1][1]) > 0) === dai ? 0 : 1][0];
    },
    noiLai: (d, t) => { can(d, /nối tiếp nhau .+ tất cả/); const [a, b] = so(d, 2); return t`${a} + ${b}`; },
  },
  "T1-08": {
    xemGio: (d) => { const h = hinh(d, "dong-ho"); if (h.phut) throw new Error("không phải giờ đúng"); return h.gio; },
    datGio, gioViec: datGio,
    ngayMai: (d) => { const [h] = tach(d.de, /Hôm nay là (.+?)\. /), sau = mot(d, /Ngày mai là/, /Hôm qua là/) ? 1 : 6; return chonMot(d, (x) => thuMay(x) === (thuMay(h) + sau) % 7); },
    xepNgay: (d) => { can(d, /thứ tự trong tuần/); return [...d.luaChon].sort((a, b) => thuMay(a) - thuMay(b)); },
    themGio: (d, t) => { can(d, /giờ nữa là mấy giờ/); const [a, b] = so(d, 2); return t`${a} + ${b}`; },
    kimDai: (d) => { can(d, /giờ đúng/); return mot(d, /kim dài/, /kim ngắn/) ? 12 : so(d, 1)[0]; },
  },
  "T1-09": {
    tuLuanCong: loiVan, tuLuanTru: loiVan,
    them: loiVan, bot: loiVan, phan: loiVan,
    chonPhep: (d, t) => {
      can(d, /Chọn phép tính đúng/);
      const x = congHayTru(d), k = x.cong ? t`${x.a} + ${x.b}` : t`${x.a} − ${x.b}`;
      // phép tính phải dùng đúng hai số của bài, đúng dấu
      return chonMot(d, (c) => { const p = tach(c, /^\d+ ([+−]) \d+$/)[0]; return (p === "+") === x.cong && bang(tinh(c).v, k); });
    },
  },
};
