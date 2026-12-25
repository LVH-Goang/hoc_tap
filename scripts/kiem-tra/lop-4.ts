import { KhongDoc, type Q, bang, chia, docLaMa, nhan, donViTrong, q, soSanh, tinh } from "./dai-so";
import { DAC_DIEM } from "./kien-thuc";
import { type De, type Giai, type LoiGiai, type May, can, cauHoi, chonMot, docSo, gt, hinh, hoiBen, mot, so, tach, vietSo, xepTheo } from "./loi-giai";
import { demHinh, tenHinh } from "./lop-1";
import { nhacTen, nhieuNhat } from "./lop-2";
import { lamTronSo, sau, thuocHang } from "./lop-3";
import { T4_17 } from "./thong-ke";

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

// ---------- T4-15: tìm phân số của một số ----------
/** Chia cho mẫu rồi nhân với tử, đúng thứ tự bé làm */
const phanCua = (t: May, f: Q, n: Q) => (f.t === 1n ? t`${n} : ${f.m}` : t`${n} : ${f.m} × ${f.t}`);
/** "{2/3} của 12" */
const cuaSo = (s: string, t: May) => { const [f, n] = tach(s, /^(\{\d+\/\d+\}) của (.+)$/); return phanCua(t, gt(f), gt(n)); };
/** Câu hỏi phải hỏi đúng phần mà phân số nói tới, không phải phần còn lại */
const DUNG_PHAN = [
  /, trong đó \{\S+\} số (?:bạn|cây) là (.+?)\. .+ có bao nhiêu (?:bạn )?\1\?/, / đã (dùng|đi được|đọc) \{\S+\} .+\. .+ đã \1 bao nhiêu/, /, đã (bán) \{\S+\} số .+\. .+ đã \1 bao nhiêu/,
  /Lượng nước trong bể bằng \{\S+\} sức chứa của bể\. Trong bể có bao nhiêu lít nước\?/, /, \{\S+\} số tem đó là tem (.+?)\. .+ có bao nhiêu chiếc tem \1\?/,
];
const phanVan: Giai = (d, t) => { can(d, new RegExp(DUNG_PHAN.map((r, i) => r.source.replaceAll("\\1", `\\k<p${i}>`).replace(/\((?!\?)/, `(?<p${i}>`)).join("|"))); const [n, f] = so(d, 2); return phanCua(t, f, n); };
const TEN_DV: Record<string, string> = { "ki-lô-gam": "kg", gam: "g", "mét": "m", "xăng-ti-mét": "cm" };

// ---------- T4-16: rút về đơn vị ----------
interface Rut { b: Q; T: Q; x: Q; xuoi: boolean; phan: string; gia: string }
/** Ba số kèm danh từ: "3 hộp … 36 chiếc. 5 hộp …" hỏi xuôi, "3 hộp … 36 chiếc. 60 chiếc …" hỏi ngược */
function docRut(d: De): Rut {
  const de = d.de.split("?")[0], ds = [...de.matchAll(/(\d{1,3}(?:\u00a0\d{3})+|\d+) (\p{L}+)/gu)].map((k) => [gt(k[1]), k[2]] as const);
  can(d, /như nhau|bằng nhau|cùng loại|cùng cỡ|chảy đều/);
  if (ds.length !== 3 || ds[0][1] === ds[1][1]) throw new KhongDoc(`không tách được ba số đo trong “${de}”`);
  const [[b, phan], [T, gia], [x, z]] = ds;
  if (z !== phan && z !== gia) throw new KhongDoc(`số thứ ba đi với “${z}”, không phải “${phan}” hay “${gia}”`);
  const hoi = z === phan ? `bao nhiêu (?:${gia}|${({ m: "mét", kg: "ki-lô-gam", "đồng": "tiền" } as Record<string, string>)[gia] ?? gia})(?!\\p{L})` : `mấy ${phan}(?!\\p{L})`;
  if (!new RegExp(hoi, "u").test(de)) throw new KhongDoc(`câu hỏi không hỏi “${hoi}”`);
  return { b, T, x, xuoi: z === phan, phan, gia };
}
const rutVe: Giai = (d, t) => { const r = docRut(d), k = t`${r.T} : ${r.b}`; return r.xuoi ? t`${k} × ${r.x}` : t`${r.x} : ${k}`; };
const rutXuoi: Giai = (d, t) => { if (!docRut(d).xuoi) throw new KhongDoc("cần câu hỏi giá trị của nhiều phần"); return rutVe(d, t); };
const rutNguoc: Giai = (d, t) => { if (docRut(d).xuoi) throw new KhongDoc("cần câu hỏi số phần"); return rutVe(d, t); };
const giaRut = (r: Rut) => { const k = chia(r.T, r.b); return r.xuoi ? nhan(k, r.x) : chia(r.x, k); };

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
  "T4-15": {
    tinh: (d, t) => cuaSo(tach(d.de, /^(.+) là bao nhiêu\?$/)[0], t),
    hinhThanh: (d, t) => { can(d, /^Cả thanh dài .+ chia thành .+ phần bằng nhau\. Phần tô màu dài bao nhiêu\?$/); const [n, m] = so(d, 2), h = hinh(d, "phan-so"); if (m.t !== BigInt(h.mau)) throw new Error(`đề nói ${m.t} phần, hình có ${h.mau} phần`); return t`${n} : ${m} × ${h.tu}`; },
    motPhan: phanVan, loiVan: phanVan, tuLuan: phanVan, tuLuanLon: phanVan,
    // Chỉ chọn cách tính nên không ghi phép vào máy
    phepTinh: (d) => { can(d, /^Muốn tìm .+ của .+, con tính thế nào\?$/); const [f, n] = so(d, 2); return chonMot(d, (x) => bang(tinh(x).v, nhan(n, f))); },
    dungSaiCach: (d) => { const [f, n, trai, phai] = tach(d.de, / tìm (\{\S+\}) của (.+?) như sau: (.+) = (.+)\. .+ làm đúng\. Đúng hay sai\?$/), v = nhan(gt(n), gt(f)); return bang(tinh(trai).v, v) && bang(gt(phai), v); },
    doiDonVi: (d, t) => { const [f, a, b] = tach(d.de, /^(\{\S+\}) (.+) bằng bao nhiêu (.+)\?$/), dv = (x: string) => tinh(`1 ${TEN_DV[x] ?? x}`), x = dv(a), y = dv(b); if (x.chieu !== y.chieu) throw new Error("hai đơn vị khác loại"); return phanCua(t, gt(f), chia(x.v, y.v)); },
    soSanh: (d, t) => { const [a, b] = tach(d.de, /^Chọn dấu thích hợp:\n(.+) \? (.+)$/).map((x) => cuaSo(x, t)); return ["<", "=", ">"][soSanh(a, b) + 1]; },
    noiKetQua: (d, t) => { can(d, /^Nối mỗi phần với giá trị đúng/); return d.veTrai.map((x) => cuaSo(x, t)); },
    aiNhieuHon: (d, t) => {
      const [a, , l1, f1, b, , l2, f2, l3] = tach(d.de, /^(.+?) có (\d+ .+?), đã (.+?) (\{\S+\}) số đó\. (.+?) có (\d+ .+?), đã (.+?) (\{\S+\}) số đó\. Bạn nào đã (.+?) nhiều .+ hơn\?$/), [n1, , n2] = so(d, 4);
      if (l1 !== l2 || l1 !== l3) throw new KhongDoc("ba chỗ nói ba việc khác nhau");
      const k = soSanh(phanCua(t, gt(f1), n1), phanCua(t, gt(f2), n2));
      return k > 0 ? a : k < 0 ? b : "Hai bạn bằng nhau";
    },
  },
  "T4-16": {
    /**
     * Phép đầu tiên đúng là phép mà lấy kết quả làm tiếp một phép với số còn lại thì ra đáp số.
     * Đề nói rõ "rút về đơn vị" hay "giá trị của 1 …" thì chỉ phép tìm một phần là đúng.
     */
    buocDau: (d) => {
      can(d, /Bước đầu tiên .+ phép tính nào\?$/);
      const r = docRut(d), ds = [r.b, r.T, r.x], kq = giaRut(r), roMotPhan = /rút về đơn vị|giá trị của (1|một) /.test(d.de);
      return chonMot(d, (x) => {
        const [a, p, b] = tach(x, /^([\d\u00a0]+) ([+−×:]) ([\d\u00a0]+)$/), v = tinh(x).v, con = [...ds];
        for (const y of [a, b]) { const i = con.findIndex((z) => bang(z, gt(y))); if (i < 0) throw new KhongDoc(`“${x}” có số không ở trong đề`); con.splice(i, 1); }
        if (roMotPhan) return bang(v, chia(r.T, r.b));
        // cộng, trừ số hộp với số chiếc thì vô nghĩa, dù có lúc tình cờ ra đúng số
        return (p === "×" || p === ":") && [nhan(v, con[0]), chia(v, con[0]), chia(con[0], v)].some((y) => bang(y, kq));
      });
    },
    motPhan: (d, t) => { const r = docRut(d); if (!r.xuoi || !bang(r.x, q(1))) throw new KhongDoc("cần câu hỏi giá trị của 1 phần"); return t`${r.T} : ${r.b}`; },
    xuoiNho: rutXuoi, xuoi: rutXuoi, tuLuanXuoi: rutXuoi,
    nguocNho: rutNguoc, nguoc: rutNguoc, tuLuanNguoc: rutNguoc,
    xepBuoc: (d, t) => {
      can(d, /Xếp các bước giải theo thứ tự\.$/);
      const r = docRut(d), kq = rutXuoi(d, t) as Q, k = chia(r.T, r.b);
      return xepTheo(d, (x) => {
        if (x === `Viết đáp số: ${x.slice(13)}`) { if (!bang(gt(x.slice(13)), kq)) throw new Error(`“${x}” sai đáp số`); return q(3); }
        // "Tìm số bút chì màu trong 1 hộp: 36 : 3 = 12", "Tìm giá tiền 5 quyển vở: …"
        const [c, phan, trai, phai] = tach(x, /^Tìm (?:số|giá tiền)(?: [^\d:]+)? (\d+) (\p{L}+)[^\d:]*: (.+) = (.+)$/u), mot = bang(gt(c), q(1));
        if (phan !== r.phan) throw new KhongDoc(`“${x}” nói về ${phan}, đề nói về ${r.phan}`);
        if (!mot && !bang(gt(c), r.x)) throw new Error(`“${x}” tìm số phần đề không hỏi`);
        if (!bang(tinh(trai).v, mot ? k : kq) || !bang(gt(phai), mot ? k : kq)) throw new Error(`“${x}” tính sai`);
        return q(mot ? 1 : 2);
      }, true);
    },
    dungSaiCach: (d, t) => { const [x] = tach(d.de, /\? .+? tính: (.+)\. Cách tính của .+ đúng\. Đúng hay sai\?$/); return bang(tinh(x).v, rutVe(d, t) as Q); },
    noiBang: (d, t) => {
      const [de, p, ten] = tach(d.de, /^(.+)\. Nối số (\p{L}+) với đúng số ([\p{L} -]+)\.$/u), ds = [...de.matchAll(/(\d{1,3}(?:\u00a0\d{3})+|\d+) (\p{L}+)/gu)];
      can(d, /như nhau|bằng nhau|cùng loại|cùng cỡ|chảy đều/);
      const g = ds[1]?.[2], goi = ({ m: "mét", kg: "ki-lô-gam", "đồng": "tiền" } as Record<string, string>)[g] ?? g;
      // "số mét vải" đi với 36 m, "số ghế" đi với 36 chiếc ghế: tên phải bắt đầu bằng đơn vị, hoặc là đồ vật đếm bằng chiếc có trong đề
      const khopTen = ten === goi || ten.startsWith(`${goi} `) || (g === "chiếc" && de.includes(ten));
      if (ds.length !== 2 || ds[0][2] !== p || !khopTen) throw new KhongDoc(`không đọc được “${de}”`);
      const k = t`${gt(ds[1][1])} : ${gt(ds[0][1])}`;
      if (d.luaChon.some((x) => !x.endsWith(` ${g}`))) throw new Error(`vế phải không theo đơn vị ${g}`);
      return d.veTrai.map((v) => t`${k} × ${tach(v, new RegExp(`^(\\d+) ${p}$`))[0]}`);
    },
  },
  "T4-17": T4_17,
};
