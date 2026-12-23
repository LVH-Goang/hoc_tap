import { KhongDoc, type Q, bang, chia, docLaMa, donViTrong, q, soSanh, tinh } from "./dai-so";
import { DAC_DIEM } from "./kien-thuc";
import { type De, type Giai, type LoiGiai, type May, can, cauHoi, chonMot, docSo, gt, hinh, hoiBen, mot, so, tach, vietSo, xepTheo } from "./loi-giai";
import { demHinh, tenHinh } from "./lop-1";
import { nhacTen, nhieuNhat } from "./lop-2";
import { lamTronSo, sau, thuocHang } from "./lop-3";

/** "biểu thức 3 × a + 5 với a = 4": thay chữ bằng số rồi tính */
const bieuThucChu: Giai = (d, t) => {
  const [bt, gan] = tach(d.de, /giá trị của biểu thức (.+?) với (.+)\.$/);
  const gia = new Map(gan.split(", ").map((x) => tach(x, /^([a-z]) = (\d+)$/) as [string, string]));
  const thay = bt.replace(/[a-z]/g, (c) => { const v = gia.get(c); if (!v) throw new KhongDoc(`chữ ${c} chưa có giá trị`); return v; });
  if (thay === bt) throw new KhongDoc("biểu thức không có chữ");
  return t`${thay}`;
};
/** Trung bình cộng của mọi số trong đề */
const trungBinh = (t: May, ds: Q[]) => t`(${ds.map((x) => x.t).join(" + ")}) : ${ds.length}`;
const tbc: Giai = (d, t) => { can(d, /^Tìm trung bình cộng của/); if (d.s.length < 2) throw new KhongDoc("cần ít nhất hai số"); return trungBinh(t, d.s); };
/** Tổng và hiệu: ra số lớn hoặc số bé */
const tongHieu = (t: May, tong: Q, hieu: Q, lon: boolean) => (lon ? t`(${tong} + ${hieu}) : 2` : t`(${tong} − ${hieu}) : 2`);
const tongHieuSo: Giai = (d, t) => { can(d, /Tổng hai số là .+ hiệu hai số là/); const [a, b] = so(d, 2); return tongHieu(t, a, b, mot(d, /Số lớn là/, /Số bé là/)); };
const loaiGoc = (x: number) => (x < 90 ? "Góc nhọn" : x === 90 ? "Góc vuông" : x < 180 ? "Góc tù" : "Góc bẹt");
const dacDiem = (cau: string, thoi: boolean): boolean => {
  const k = DAC_DIEM.find((x) => x[0].test(cau.toLowerCase()));
  if (!k) throw new KhongDoc(`chưa biết đặc điểm “${cau}”, thêm vào kien-thuc.ts`);
  return k[thoi ? 2 : 1];
};
const cot = (d: De) => hinh(d, "bieu-do-cot").muc;
const rut: Giai = (d, t) => { can(d, /như nhau .+ như thế|^Trong .+ giờ, một máy .+ Cứ như thế, trong .+ giờ máy/); const [b, a, c] = so(d, 3), x = t`${a} : ${b}`; return t`${x} × ${c}`; };
/** hai nhóm a × b và c × d */
const haiTich: Giai = (d, t) => { const [a, b, c, e] = so(d, 4), x = t`${b} × ${a}`, y = t`${e} × ${c}`; return t`${x} + ${y}`; };

export const LOP_4: Record<string, LoiGiai> = {
  "T4-01": {
    doc: docSo, viet: vietSo, hang: thuocHang, tron: lamTronSo,
    chanLe: (d) => { const chan = mot(d, /số chẵn/, /số lẻ/); return chonMot(d, (x) => (gt(x).t % 2n === 0n) === chan); },
    giaTri: (d) => { can(d, /Giá trị của chữ số/); const [c, n] = so(d, 2), s = n.t.toString(), i = s.indexOf(c.t.toString()); if (i < 0 || s.lastIndexOf(c.t.toString()) !== i) throw new Error("chữ số phải có đúng một lần"); return q(c.t * 10n ** BigInt(s.length - 1 - i)); },
    chanLienTiep: (d, t) => { const [n] = so(d, 1), chan = mot(d, /^Số chẵn liền sau số chẵn/, /^Số lẻ liền sau số lẻ/); if ((n.t % 2n === 0n) !== chan) throw new Error("số đã cho không chẵn lẻ như đề nói"); return t`${n} + 2`; },
  },
  "T4-02": {}, "T4-03": {},
  "T4-04": { thayChu: bieuThucChu, thayChu2: bieuThucChu, haiChu: bieuThucChu },
  "T4-05": {
    tuLuanBonNgay: (d, t) => { can(d, /^(Bốn|Trong bốn) .+ Trung bình mỗi/); return trungBinh(t, so(d, 4)); },
    hai: tbc, ba: tbc, bon: tbc, baLon: tbc,
    loiVan: (d, t) => { can(d, /^Ba .+ Trung bình mỗi/); return trungBinh(t, so(d, 3)); },
    timSo: (d, t) => { can(d, /Trung bình cộng của hai số là .+ Số thứ nhất là .+ Số thứ hai là/); const [m, a] = so(d, 2), x = t`${m} × 2`; return t`${x} − ${a}`; },
    timTong: (d, t) => { can(d, /Tổng của .+ số đó/); const [n, m, n2] = so(d, 3); if (!bang(n, n2)) throw new KhongDoc("số các số khác nhau"); return t`${m} × ${n}`; },
    nhom: (d, t) => {
      if (/^Tìm trung bình cộng/.test(d.de)) return tbc(d, t);
      can(d, /xe đầu mỗi xe chở .+ xe sau mỗi xe chở .+ Trung bình mỗi xe/);
      const [m, a, n, b] = so(d, 4), x = t`${a} × ${m} + ${b} × ${n}`, y = t`${m} + ${n}`;
      return t`${x} : ${y}`;
    },
  },
  "T4-06": {
    tuLuanTongHieu: (d, t) => {
      const [a, b] = so(d, 2), cau = d.de.split(/(?<=\.)\s/).find((x) => /(nhiều|dài) hơn/.test(x)) ?? "";
      const [x, y] = tach(cau, /^(.+?) (?:nhiều|dài) hơn (.+?) \d+(?![\p{L}\d]) /u);
      return tongHieu(t, a, b, hoiBen(x, y, cauHoi({ ...d, de: d.de.split("\n")[0] })) === 1);
    },
    tim: tongHieuSo, timLon: tongHieuSo,
    loiVan: (d, t) => {
      const [a, b] = so(d, 2), cau = d.de.split(/(?<=\.)\s/).find((x) => /(nhiều|dài) hơn/.test(x)) ?? "";
      const [x, y] = tach(cau, /^(.+?) (?:nhiều|dài) hơn (.+?) \d/);
      return tongHieu(t, a, b, hoiBen(x, y, cauHoi(d)) === 1);
    },
    nuaChuVi: (d, t) => { can(d, /chu vi .+ Chiều dài hơn chiều rộng/); const [c, h] = so(d, 2), x = t`${c} : 2`; return tongHieu(t, x, h, mot(d, /Chiều dài là bao nhiêu/, /Chiều rộng là bao nhiêu/)); },
    tuTBC: (d, t) => { can(d, /Trung bình cộng của hai số là .+ Số lớn hơn số bé/); const [m, h] = so(d, 2), x = t`${m} × 2`; return tongHieu(t, x, h, mot(d, /Số lớn là/, /Số bé là/)); },
  },
  "T4-07": {
    to: (d) => { can(d, /phần đã tô màu/); const h = hinh(d, "phan-so"); return q(h.tu, h.mau); },
    thuong: (d) => { can(d, /thương của phép chia/); const [a, b] = so(d, 2); return q(a.t, b.t); },
    rutGon: (d) => { can(d, /Rút gọn .+ tối giản/); return so(d, 1)[0]; },
  },
  "T4-08": { loiVan: (d, t) => { can(d, /[Cc]òn lại/); const [a, b] = so(d, 2), x = t`${a} + ${b}`; return t`1 − ${x}`; } },
  "T4-09": {
    phanSoCua: (d, t) => { can(d, / của .+ là bao nhiêu/); const [f, n] = so(d, 2); return t`${n} × ${f}`; },
    loiVan: (d, t) => { can(d, /(đã \p{L}+) \{.+ \1 bao nhiêu|(biết bơi)\. Có bao nhiêu .+ \2\?|là (?:con )?(.+?)\. Có bao nhiêu (?:con )?\3\?/u); // hỏi đúng phần mà phân số nói tới
      const [n, f] = so(d, 2); return t`${n} × ${f}`; },
    dienTich: (d, t) => { can(d, /hình chữ nhật có chiều dài .+ chiều rộng .+ Diện tích là/); const [a, b] = so(d, 2); return t`${a} × ${b}`; },
  },
  "T4-10": {
    tenGoc: (d) => { can(d, /góc gì/); return loaiGoc(hinh(d, "goc").do); },
    haiDuong: (d) => { can(d, /Hai đường thẳng này/); return { "vuong-goc": "Vuông góc", "song-song": "Song song", "cat-nhau": "Cắt nhau nhưng không vuông góc" }[hinh(d, "hai-duong").kieu]; },
    theoDo: (d) => { can(d, /số đo .+° là góc gì/); return loaiGoc(Number(so(d, 1)[0].t)); },
    gocVuong: (d, t) => { can(d, /Một góc .+ được chia thành .+ góc bằng nhau\. Mỗi góc/); const [k] = so(d, 1); return mot(d, /góc bẹt/, /góc vuông/) ? t`180 : ${k}` : t`90 : ${k}`; },
    // ABCD đi một vòng quanh hình: AB đối diện CD, kề BC và AD
    cacCanh: (d) => {
      const [k] = tach(d.de, /^Trong hình chữ nhật ABCD, cạnh (AB|BC|CD|AD) /), ngang = ["AB", "CD"], doc = ["AD", "BC"];
      const cung = ngang.includes(k) ? ngang : doc, het = mot(d, /song song với/, /vuông góc với/) ? cung.filter((x) => x !== k) : cung === ngang ? doc : ngang;
      return chonMot(d, (x) => { const c = [...x.matchAll(/[A-D]{2}/g)].map((k) => k[0]).sort(); return /^Chỉ/.test(x) ? c.join() === het.join() : c.every((y) => het.includes(y)); });
    },
    xepGoc: (d) => xepTheo(d, (x) => q(x === "Góc vuông" ? 90 : x === "Góc bẹt" ? 180 : Number(tach(x, /^Góc (\d+)°$/)[0]))),
    gocConLai: (d, t) => { can(d, /chia thành hai góc/); const [a] = so(d, 1); return mot(d, /góc bẹt/, /góc vuông/) ? t`180 − ${a}` : t`90 − ${a}`; },
    dongHo: (d) => { can(d, /giờ đúng, hai kim đồng hồ tạo thành góc gì/); const g = Number(so(d, 1)[0].t) % 12; if (!g) throw new Error("12 giờ hai kim trùng nhau"); return loaiGoc(Math.min(g, 12 - g) * 30); },
  },
  "T4-11": {
    ten: tenHinh, dem: demHinh,
    dacDiem: (d) => { const thoi = mot(d, /^Hình thoi có/, /^Hình bình hành có/); return chonMot(d, (x) => dacDiem(x, thoi)); },
    canhThoi: (d, t) => { can(d, /Hình thoi có một cạnh .+ Tổng độ dài bốn cạnh/); return t`${so(d, 1)[0]} × 4`; },
    canhDoi: (d) => { const [c] = tach(d.de, /Hình bình hành ABCD .+ Cạnh (CD|AD) dài/); return sau(d, c === "CD" ? "AB =" : "BC ="); },
    chuVi: (d, t) => { can(d, /Hình bình hành có hai cạnh liền nhau .+ Tổng độ dài bốn cạnh/); const [a, b] = so(d, 2); return t`(${a} + ${b}) × 2`; },
    tuChuVi: (d, t) => { can(d, /Hình thoi có tổng độ dài bốn cạnh .+ Mỗi cạnh/); return t`${so(d, 1)[0]} : 4`; },
    dungSai: (d) => { const [h, c] = tach(d.de, /^Hình (thoi|bình hành)(?: nào cũng)? (?:có )?(.+?)\. Đúng hay sai\?$/); return dacDiem(c, h === "thoi"); },
  },
  "T4-12": {
    theKi: (d) => { const [n] = tach(d.de, /^Năm (\d+) thuộc thế kỉ nào/), k = Math.ceil(Number(n) / 100); return chonMot(d, (x) => docLaMa(tach(x, /^Thế kỉ ([IVX]+)$/)[0]) === k); },
    loiVan: (d, t) => { 
      can(d, /[Cc]òn lại .*bao nhiêu|nặng hơn .+ bao nhiêu/);
      const [a, b] = so(d, 2), dv = donViTrong(d.de);
      if (dv.length !== 2) throw new KhongDoc("cần đúng hai số đo");
      // 1 đơn vị lớn bằng mấy đơn vị bé, tra trong bảng đơn vị của máy
      const he = chia(tinh(`1 ${dv[0]}`).v, tinh(`1 ${dv[1]}`).v), m = t`${a} × ${he}`;
      return t`${m} − ${b}`;
    },
  },
  "T4-13": {
    doc: (d) => { can(d, /chỉ bao nhiêu/); return nhacTen(d, cot(d), 1)[0].so; },
    cucTri: (d) => nhieuNhat(d, cot(d), mot(d, /cao nhất/, /thấp nhất/)),
    hieu: (d, t) => { can(d, / hơn cột/); const [a, b] = nhacTen(d, cot(d), 2); return t`${a.so} − ${b.so}`; },
    tong: (d, t) => { can(d, /Cả bốn cột có tất cả/); if (cot(d).length !== 4) throw new Error("hình không có bốn cột"); return t`${cot(d).map((x) => x.so).join(" + ")}`; },
    trungBinh: (d, t) => { can(d, /Trung bình mỗi cột/); return trungBinh(t, cot(d).map((x) => q(x.so))); },
    demHon: (d) => { const m = gt(tach(d.de, /Có mấy cột chỉ số lớn hơn ([\d ]+) /)[0]); return cot(d).filter((x) => soSanh(q(x.so), m) > 0).length; },
    xep: (d) => xepTheo(d, (x) => { const c = cot(d).find((y) => y.ten === x); if (!c) throw new KhongDoc(`không có cột “${x}”`); return q(c.so); }),
  },
  "T4-14": {
    tuLuanTien: (d, t) => { can(d, /giá .+ và .+ giá .+ phải trả bao nhiêu/); return haiTich(d, t); },
    // tổng đi trước hoặc đi sau số phần tuỳ câu chữ: số lớn hơn trong hai số đầu là tổng
    tuLuanRut: (d, t) => { can(d, /như nhau|Cứ như thế|như vậy/); const [p, r, c] = so(d, 3), [tong, n] = soSanh(p, r) > 0 ? [p, r] : [r, p], x = t`${tong} : ${n}`; return t`${x} × ${c}`; },
    truChia: (d, t) => { can(d, /Sau khi bán|tặng/, /còn lại (đóng|chia) đều/); const [a, b, c] = so(d, 3), x = t`${a} − ${b}`; return t`${x} : ${c}`; },
    gapBot: (d, t) => { can(d, /gấp .+ lần .+ ít hơn/); const [a, b, c] = so(d, 3), x = t`${a} × ${b}`; return t`${x} − ${c}`; },
    haiTich: (d, t) => { can(d, /mỗi .+ và .+ mỗi .+ Có tất cả/); return haiTich(d, t); },
    tien: (d, t) => { can(d, /giá .+ và .+ giá .+ phải trả bao nhiêu/); return haiTich(d, t); },
    rut,
    baBuoc: (d, t) => { can(d, /Ngày đầu .+ Ngày thứ hai .+ nhiều hơn ngày đầu .+ Ngày thứ ba .+ Trung bình mỗi ngày/); const [a, h, g] = so(d, 3), x = t`${a} + ${h}`, y = t`${a} + ${x} + ${g}`; return t`${y} : 3`; },
    vuon: (d, t) => { can(d, /hình chữ nhật .+ Cứ 1 m² thu được .+ Cả thửa ruộng/); const [, , , k] = so(d, 4), x = t`${sau(d, "chiều dài")} × ${sau(d, "chiều rộng")}`; return t`${x} × ${k}`; },
  },
};
