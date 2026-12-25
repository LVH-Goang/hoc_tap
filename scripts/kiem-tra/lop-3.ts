import { KhongDoc, type Q, bang, chuThanhSo, docLaMa, lamTron, q, soSanh, tinh } from "./dai-so";
import { CANH_GOC, PHAN_TRON, laHinh } from "./kien-thuc";
import { type De, type Giai, type LoiGiai, can, chonMot, docSo, ghepHang, hangCua, hinh, mot, so, tach, tenHang, vietSo, xepTheo } from "./loi-giai";
import { T3_14 } from "./khoi";
import { datGio } from "./lop-1";
import { khaNang, nhacTen, nhieuNhat, xemGio } from "./lop-2";

/** "chữ số 7 thuộc hàng nào": chữ số ấy chỉ có một trong số đã cho */
export const thuocHang: Giai = (d) => {
  can(d, /thuộc hàng nào/);
  const [n, c] = so(d, 2), s = n.t.toString(), i = s.indexOf(c.t.toString());
  if (i < 0 || s.lastIndexOf(c.t.toString()) !== i) throw new Error("chữ số được hỏi phải có đúng một lần trong số");
  return chonMot(d, (x) => bang(hangCua(x), q(10n ** BigInt(s.length - 1 - i))));
};
export const lamTronSo: Giai = (d) => { can(d, /^Làm tròn/); return lamTron(so(d, 1)[0], hangCua(tenHang(d.de))); };

const lm = (s: string) => { const v = docLaMa(s); if (v === null) throw new KhongDoc(`“${s}” không phải số La Mã đúng quy tắc`); return v; };
const docLM: Giai = (d) => lm(tach(d.de, /Số La Mã ([IVX]+) là số nào/)[0]);
const vietLM: Giai = (d) => { can(d, /viết bằng số La Mã/); const [n] = so(d, 1); return chonMot(d, (x) => docLaMa(x) === Number(n.t)); };

/** Số đi sau một nhãn: doc("chiều dài") với "chiều dài 5 cm" → 5 */
export const sau = (d: De, nhan: string): Q => {
  const [x] = tach(d.de, new RegExp(`${nhan} ([\\d ]+(?:,\\d+)?)[  ]?(?:cm|dm|m|mm|km)(?![\\p{L}²³])`, "u"));
  return tinh(x).v;
};
const chuVi: Giai = (d, t) => t`(${sau(d, "chiều dài")} + ${sau(d, "chiều rộng")}) × 2`;

/** Các hàng của bảng số liệu, ô bị che là NaN */
export const bangMuc = (d: De) => hinh(d, "bang").hang.map((x) => ({ ten: x[0], so: x[1] === "?" ? NaN : Number(tinh(x[1]).v.t) }));

export const LOP_3: Record<string, LoiGiai> = {
  "T3-01": { viet: vietSo, doc: docSo, hang: thuocHang, tron: lamTronSo, tronNghin: lamTronSo, ghep: ghepHang },
  "T3-02": {
    doc: docLM, docLon: docLM, viet: vietLM, vietLon: vietLM,
    noiLM: (d) => d.veTrai.map(lm),
    xepLM: (d) => xepTheo(d, (x) => q(lm(x))),
    tinhLM: (d, t) => { const [a, b] = tach(d.de, /Kết quả của ([IVX]+) \+ ([IVX]+) viết bằng số La Mã/), k = t`${lm(a)} + ${lm(b)}`; return chonMot(d, (x) => bang(q(lm(x)), k)); },
    dungSai: (d) => { const [n, l] = tach(d.de, /^Số (\d+) viết bằng số La Mã là ([IVX]+)\. Đúng hay sai\?$/); return docLaMa(l) === Number(n); },
  },
  "T3-03": {}, "T3-04": {},
  "T3-05": { gapLan: (d, t) => { can(d, /Số lớn gấp .+ lần số bé\. Số bé là .+ Số lớn là bao nhiêu/); const [b, a] = so(d, 2); return t`${a} × ${b}`; } },
  "T3-06": {
    timDu: (d) => { can(d, /số dư là bao nhiêu/); const [a, b] = so(d, 2); return q(a.t % b.t); },
    biChiaDu: (d, t) => { can(d, /chia cho .+ được .+ dư .+ Số đó là/); const [b, k, r] = so(d, 3); if (r.t >= b.t) throw new Error("số dư không bé hơn số chia"); return t`${k} × ${b} + ${r}`; },
    thucTe: (d) => { can(d, /nhiều nhất .+ Cần ít nhất/); const [a, b] = so(d, 2); return q((a.t + b.t - 1n) / b.t); },
    duLonNhat: (d, t) => { can(d, /số dư lớn nhất/); return t`${so(d, 1)[0]} − 1`; },
  },
  "T3-07": {},
  "T3-08": {
    to: (d) => { can(d, /tô màu một phần mấy/); const h = hinh(d, "phan-so"); return q(h.tu, h.mau); },
    dem: (d) => { can(d, /chia thành mấy phần/); return hinh(d, "phan-so").mau; },
    cuaSo: (d, t) => { can(d, / của .+ là bao nhiêu/); const [f, n] = so(d, 2); return t`${n} : ${f.m}`; },
    dungSai: (d) => { can(d, /tô màu/); const h = hinh(d, "phan-so"); return bang(so(d, 1)[0], q(h.tu, h.mau)); },
    docPS: (d) => { can(d, /đọc là gì/); const [f] = so(d, 1); return chonMot(d, (x) => { const [a, b] = tach(x.toLowerCase(), /^(.+) phần (.+)$/); return bang(chuThanhSo(a), q(f.t)) && bang(chuThanhSo(b), q(f.m)); }); },
    vatDem: (d, t) => { can(d, /^Lấy /); const [f] = so(d, 1); return t`${hinh(d, "dem-vat").nhom.join(" + ")} : ${f.m}`; },
    lonHon: (d) => { can(d, /Thanh nào được tô nhiều hơn/); const h = hinh(d, "hai-phan-so"), k = soSanh(q(...h.a), q(...h.b)); if (!k) throw new Error("hai thanh tô bằng nhau"); return k > 0 ? "Thanh trên" : "Thanh dưới"; },
    timCa: (d, t) => { can(d, / của một số là .+ Số đó là/); const [f, k] = so(d, 2); return t`${k} × ${f.m}`; },
  },
  "T3-09": {
    gocVuong: (d) => { can(d, /Góc này là góc gì/); return hinh(d, "goc").do === 90 ? "Góc vuông" : "Góc không vuông"; },
    tenPhan: (d) => { can(d, /tô đỏ/); return { tam: "Tâm", "ban-kinh": "Bán kính", "duong-kinh": "Đường kính" }[hinh(d, "ten-hinh-tron").danhDau]; },
    doiBanKinh: (d, t) => { const [x] = so(d, 1); return mot(d, /có bán kính .+ Đường kính dài/, /có đường kính .+ Bán kính dài/) ? t`${x} × 2` : t`${x} : 2`; },
    trungDiem: (d, t) => { can(d, /M là trung điểm của đoạn thẳng AB\. AB dài .+ Đoạn (AM|MB) dài bao nhiêu/); return t`${so(d, 1)[0]} : 2`; },
    demVuong: (d) => { can(d, /mấy góc vuông/); const h = hinh(d, "cac-hinh").hinh, t = Object.keys(CANH_GOC).find((x) => x === ({ vuong: "hình vuông", "chu-nhat": "hình chữ nhật", tron: "hình tròn", "tam-giac": "hình tam giác" } as Record<string, string>)[h[0]]); if (h.length !== 1 || !t || !laHinh(h[0], t)) throw new KhongDoc("hình lạ"); return CANH_GOC[t][1]; },
    laTrungDiem: (d) => { can(d, /nằm giữa A và B.+M là trung điểm của AB/); return bang(sau(d, "AM ="), sau(d, "MB =")); },
    haiDoan: (d, t) => { can(d, /M là trung điểm của đoạn thẳng AB\. AM dài .+ Đoạn AB dài bao nhiêu/); return t`${so(d, 1)[0]} × 2`; },
    noiTen: (d) => d.veTrai.map((v) => { const k = d.luaChon.filter((x) => PHAN_TRON.some(([r, t]) => r.test(x) && t === v)); if (k.length !== 1) throw new KhongDoc(`“${v}” có ${k.length} mô tả khớp`); return k[0]; }),
    nuaHinh: (d, t) => { can(d, /đường kính .+ Từ tâm ra đến viền/); return t`${so(d, 1)[0]} : 2`; },
  },
  "T3-10": {
    chuViCN: (d, t) => { can(d, /Chu vi hình chữ nhật là/); return chuVi(d, t); },
    chuViHV: (d, t) => { can(d, /Chu vi hình vuông là/); return t`${sau(d, "cạnh")} × 4`; },
    demO: (d, t) => { can(d, /ô vuông có diện tích 1 cm².+Diện tích cả hình/); const h = hinh(d, "chu-nhat"); if (!h.luoi) throw new Error("hình không chia ô"); return t`${h.dai} × ${h.rong}`; },
    dienTichCN: (d, t) => { can(d, /Diện tích hình chữ nhật là/); return t`${sau(d, "chiều dài")} × ${sau(d, "chiều rộng")}`; },
    dienTichHV: (d, t) => { can(d, /Diện tích hình vuông là/); const a = sau(d, "cạnh"); return t`${a} × ${a}`; },
    nuaChuVi: (d, t) => { can(d, /Đường viền quanh/); return chuVi(d, t); },
    canhTuChuVi: (d, t) => { can(d, /Cạnh hình vuông dài/); return t`${sau(d, "chu vi")} : 4`; },
    rongTuDienTich: (d, t) => { can(d, /diện tích .+ cm², chiều rộng .+ Chiều dài là bao nhiêu/); const [s, r] = so(d, 2); return t`${s} : ${r}`; },
    gapDoi: (d, t) => { can(d, /chiều rộng .+ chiều dài gấp .+ lần chiều rộng\. Diện tích/); const [r, k] = so(d, 2), dai = t`${r} × ${k}`; return t`${dai} × ${r}`; },
    // Chỉ chọn phép tính, bé không phải tính ra kết quả nên không ghi phép vào máy
    chonCachTinh: (d) => { const a = sau(d, "chiều dài"), b = sau(d, "chiều rộng"), k = mot(d, /cho ta chu vi/, /cho ta diện tích/) ? tinh(`(${a.t} + ${b.t}) × 2`) : tinh(`${a.t} × ${b.t}`); return chonMot(d, (x) => bang(tinh(x).v, k.v)); },
  },
  "T3-11": {
    nhietKe: (d) => { can(d, /Nhiệt kế chỉ bao nhiêu độ C/); return hinh(d, "nhiet-ke").do; },
    xemGio, datGio,
    ngayThang: (d) => { const [t] = tach(d.de, /^Tháng (.+) có bao nhiêu ngày/), k = Number(chuThanhSo(t).t); if (k === 2) throw new Error("tháng hai có năm 28 có năm 29 ngày"); return new Date(Date.UTC(2023, k, 0)).getUTCDate(); },
    khoangGio: (d, t) => { can(d, /bắt đầu .+ trong .+ xong lúc .+ giờ mấy phút/); const [g, p, k, g2] = so(d, 4), x = t`${p} + ${k}`; if (!bang(g, g2) || x.t >= 60n) throw new Error("đã sang giờ khác"); return x; },
    nhietDo: (d, t) => { const [a, b] = so(d, 2); return mot(d, /tăng thêm/, /giảm đi/) ? t`${a} + ${b}` : t`${a} − ${b}`; },
    tongNang: (d, t) => { can(d, / có .+ g .+\. Cần thêm bao nhiêu gam .+ nữa để được 1 kg/); return t`1000 − ${so(d, 2)[0]}`; },
  },
  "T3-12": {
    doc: (d) => { can(d, /^Nhìn bảng: .+ bao nhiêu/); if (/hơn|tất cả|cả ba/.test(d.de)) throw new KhongDoc("đề không hỏi số của một hàng"); return nhacTen(d, bangMuc(d), 1, true)[0].so; },
    nhieuNhat: (d) => nhieuNhat(d, bangMuc(d), mot(d, /nào .+ nhiều .+ nhất/, /nào .+ ít .+ nhất/)),
    tong: (d, t) => { can(d, /cả ba .+ tất cả bao nhiêu/); if (bangMuc(d).length !== 3) throw new Error("bảng không có ba hàng"); return t`${bangMuc(d).map((x) => x.so).join(" + ")}`; },
    hieu: (d, t) => { can(d, /nhiều hơn/); const [a, b] = nhacTen(d, bangMuc(d), 2, true); return t`${a.so} − ${b.so}`; },
    dongXu: (d) => { can(d, /một mặt N và một mặt S\. Tung một lần thì có mấy khả năng/); return 2; },
    haiMau: (d) => { can(d, /mấy khả năng về màu/); const h = hinh(d, "hop-bong"); return Number(h.vang > 0) + Number(h.do > 0); },
    khaNang: (d) => {
      can(d, /Tung một đồng xu có mặt N và mặt S/);
      const v = tach(d.de, /Việc “hiện (.+?)” có thể, chắc chắn hay không thể xảy ra\?$/)[0];
      if (/cả hai mặt/.test(v)) return khaNang([false, false]);
      const m = v.replaceAll("mặt ", "").split(" hoặc ");
      if (!m.every((x) => x === "N" || x === "S")) throw new KhongDoc(`việc lạ “${v}”`);
      return khaNang(["N", "S"].map((x) => m.some((y) => y === x)));
    },
    thieu: (d, t) => {
      can(d, /^Cả ba .+ Số ở hàng .+ bị che/);
      const m = bangMuc(d), [x] = nhacTen(d, m, 1), biet = m.filter((y) => !Number.isNaN(y.so));
      if (!Number.isNaN(x.so) || biet.length !== 2) throw new Error("hàng được hỏi phải là hàng bị che");
      return t`${so(d, 1)[0]} − ${biet[0].so} − ${biet[1].so}`;
    },
  },
  "T3-13": {
    tuLuanGap: (d, t) => { can(d, /gấp .+ lần .+ Cả (hai|ngày)/); const [a, b] = so(d, 2), x = t`${a} × ${b}`; return t`${a} + ${x}`; },
    tuLuanTraLai: (d, t) => { can(d, /mỗi .+ giá .+ đưa .+ trả lại/); const [a, b, c] = so(d, 3), x = t`${b} × ${a}`; return t`${c} − ${x}`; },
    motBuoc: (d, t) => { can(d, /^Mỗi/); const [a, b] = so(d, 2); return t`${a} × ${b}`; },
    giamLan: (d, t) => { can(d, /, gấp .+ lần (sợi|số)/); const [a, b] = so(d, 2); return t`${a} : ${b}`; },
    gap: (d, t) => { can(d, /gấp .+ lần .+ Cả (hai|ngày)/); const [a, b] = so(d, 2), x = t`${a} × ${b}`; return t`${a} + ${x}`; },
    hon: (d, t) => { can(d, /nhiều hơn .+ Cả hai/); const [a, b] = so(d, 2), x = t`${a} + ${b}`; return t`${a} + ${x}`; },
    botChia: (d, t) => { can(d, /lấy ra|cắt đi|cho mượn/, /còn lại (xếp|chia)/); const [a, b, c] = so(d, 3), x = t`${a} − ${b}`; return t`${x} : ${c}`; },
    rutDonVi: (d, t) => { can(d, /như nhau .+ như thế/); const [b, a, c] = so(d, 3), x = t`${a} : ${b}`; return t`${x} × ${c}`; },
    traLai: (d, t) => { can(d, /mỗi .+ giá .+ đưa .+ trả lại/); const [a, b, c] = so(d, 3), x = t`${b} × ${a}`; return t`${c} − ${x}`; },
  },
  "T3-14": T3_14,
};
