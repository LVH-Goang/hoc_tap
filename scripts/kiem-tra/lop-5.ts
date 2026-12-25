import { KhongDoc, type Q, bang, chia, lamTron, nhan, q, soSanh } from "./dai-so";
import { type De, type LoiGiai, type May, can, cauHoi, chonMot, gt, hinh, hoiBen, mot, so, tach, vietSo, xepTheo } from "./loi-giai";
import { nhacTen, nhieuNhat } from "./lop-2";
import { sau } from "./lop-3";
import { T5_15 } from "./khoi";
import { T5_16 } from "./may-tinh";
import { T5_17 } from "./thoi-gian";
import { T5_18 } from "./thong-ke";

const HANG_LE: Record<string, number> = { "phần mười": 1, "phần trăm": 2, "phần nghìn": 3 };
/** Tổng tỉ, hiệu tỉ: bé = a phần, lớn = b phần */
const chiaPhan = (t: May, so: Q, ti: Q, tong: boolean, lon: boolean): Q => {
  const a = ti.t, b = ti.m;
  if (a >= b) throw new Error("tỉ số của số bé và số lớn phải bé hơn 1");
  const p = tong ? t`${q(a)} + ${q(b)}` : t`${q(b)} − ${q(a)}`, mot = t`${so} : ${p}`;
  return t`${mot} × ${q(lon ? b : a)}`;
};
/** "Số bạn nam bằng {2/3} số bạn nữ. Có bao nhiêu bạn nữ?" */
const tiVan = (d: De, t: May, tong: boolean): Q => {
  const cau = d.de.split(/(?<=\.)\s/).find((x) => / bằng \{/.test(x)) ?? "", [x, y] = tach(cau, /^(.+?)(?: dài)? bằng \{\d+\/\d+\} (.+)\.$/), [s, f] = so(d, 2);
  return chiaPhan(t, s, f, tong, hoiBen(x, y, cauHoi(d)) === 2);
};
const PI = (d: De, x: Q) => { can(d, /Dùng 3,14/); if (!bang(x, q(314, 100))) throw new KhongDoc("số cuối phải là 3,14"); return x; };
const phanTramCua = (t: May, n: Q, p: Q) => t`${n} : 100 × ${p}`;
/** Các số đi với "dài", "rộng", "cao" của hình hộp */
const hop = (d: De) => { can(d, /hình hộp chữ nhật/i); return [sau(d, "dài"), sau(d, "rộng"), sau(d, "cao")]; };
const quat = (d: De) => hinh(d, "bieu-do-quat").muc;
/** Tỉ lệ bản đồ 1 : t, trả về t */
const tiLe = (x: Q, y: Q) => { if (!bang(x, q(1))) throw new KhongDoc("tỉ lệ phải có dạng 1 : …"); return y; };
const dtTron = (t: May, r: Q, pi: Q) => t`${r} × ${r} × ${pi}`;

export const LOP_5: Record<string, LoiGiai> = {
  "T5-01": {
    doc: (d) => { can(d, /phần nguyên là số nào/); const [x] = so(d, 1); return q(x.t / x.m); },
    loiVan: (d, t) => { can(d, /Còn mấy phần|[Cc]òn lại/); const [a, b] = so(d, 2), x = t`${a} + ${b}`; return t`1 − ${x}`; },
  },
  "T5-02": {
    viet: vietSo,
    hang: (d) => {
      can(d, /thuộc hàng nào/);
      const [n, le, c] = tach(d.de, /Trong số (\d+),(\d+), chữ số (\d) /), i = le.indexOf(c);
      if (i < 0 || le.lastIndexOf(c) !== i || n.includes(c)) throw new Error("chữ số được hỏi phải có đúng một lần");
      return chonMot(d, (x) => HANG_LE[x.replace("Hàng ", "")] === i + 1);
    },
    lamTron: (d) => { can(d, /^Làm tròn .+ đến hàng phần mười/); return lamTron(so(d, 1)[0], q(1, 10)); },
    lamTronNguyen: (d) => { can(d, /^Làm tròn .+ đến số tự nhiên gần nhất/); return lamTron(so(d, 1)[0], q(1)); },
    bangNhau: (d) => { can(d, /Số nào bằng/); return chonMot(d, (x) => bang(gt(x), so(d, 1)[0])); },
    giua: (d) => { can(d, /lớn hơn .+ và bé hơn/); const [a, b] = so(d, 2); return chonMot(d, (x) => soSanh(gt(x), a) > 0 && soSanh(gt(x), b) < 0); },
  },
  "T5-03": { loiVan: (d, t) => { can(d, /Cả hai/); const [a, b] = so(d, 2); return t`${a} + ${b}`; } },
  "T5-04": { loiVan: (d, t) => { can(d, /^Mỗi/); const [a, b] = so(d, 2); return t`${a} × ${b}`; } },
  "T5-05": {
    tuLuanTongTi: (d, t) => {
      const [tong] = so(d, 2), [x, a, b, y] = tach(d.de, /(?:Số|Lượng nước ở) (.+?) bằng \{(\d+)\/(\d+)\} (?:số|lượng nước ở) (.+?)\./);
      const hoi = d.de.split("\n")[0].split(/(?<=\.)\s/).at(-1) ?? "", cuoi = (s: string) => s.trim().split(" ").at(-1)!;
      const hoiX = hoi.includes(cuoi(x)), hoiY = hoi.includes(cuoi(y));
      if (hoiX === hoiY) throw new KhongDoc(`câu hỏi phải nhắc đúng một trong “${x}” và “${y}”: ${hoi}`);
      const mot1 = t`${tong} : (${a} + ${b})`;
      return t`${mot1} × ${hoiX ? a : b}`;
    },
    tiSo: (d) => {
      const [a, x, b, y, u, v] = tach(d.de, /^Có (\d+) (.+) và (\d+) (.+)\. Tỉ số của số (.+) và số (.+) là/), so = new Map([[x, a], [y, b]]);
      if (!so.has(u) || !so.has(v) || u === v) throw new KhongDoc("tỉ số của hai thứ không có trong đề");
      return q(BigInt(so.get(u)!), BigInt(so.get(v)!));
    },
    tongTi: (d, t) => { can(d, /^Tổng hai số là/); const [s, k] = so(d, 2); return chiaPhan(t, s, mot(d, /Số lớn gấp \d+ lần số bé/, /Tỉ số của số bé và số lớn là/) ? chia(q(1), k) : k, true, mot(d, /Số lớn là bao/, /Số bé là bao/)); },
    hieuTi: (d, t) => { can(d, /^Hiệu hai số là/, /Tỉ số của số bé và số lớn là/); const [s, f] = so(d, 2); return chiaPhan(t, s, f, false, mot(d, /Số lớn là bao/, /Số bé là bao/)); },
    tongVan: (d, t) => { can(d, /có|chứa/); if (/ hơn /.test(d.de)) throw new KhongDoc("đề cho hiệu, không phải tổng"); return tiVan(d, t, true); },
    hieuVan: (d, t) => {
      const [x, y] = tach(d.de, /^(.+?) (?:ít|ngắn) hơn (.+?) \d/), [x2, y2] = tach(d.de, /\. (.+?)(?: dài)? bằng \{\d+\/\d+\} (.+?)\. /);
      // bên ít hơn trong câu đầu phải là bên đứng trước "bằng" trong câu sau
      if (hoiBen(x2, y2, x) !== 1 || hoiBen(x2, y2, y) !== 2) throw new KhongDoc("hai câu không cùng nói về một bên");
      return tiVan(d, t, false);
    },
  },
  "T5-06": {
    // luôn hỏi phần còn lại: "P% là vịt" hỏi gà, "P% tham gia" hỏi không tham gia
    tuLuanNam: (d, t) => {
      const [n, p] = so(d, 2), hoi = d.de.split("\n")[0].split(/(?<=\.)\s/).at(-1) ?? "", la = /% là (.+?)\./.exec(d.de);
      if (la) { if (hoi.includes(la[1].trim().split(" ").at(-1)!)) throw new KhongDoc(`câu hỏi nhắc đúng phần đã cho: ${hoi}`); }
      else can(d, /% số .+ tham gia/, /bao nhiêu .+ không tham gia/);
      return t`${n} − ${phanTramCua(t, n, p)}`;
    },
    viet: (d) => { can(d, /bao nhiêu phần trăm/); return nhan(so(d, 1)[0], q(100)); },
    tuTP: (d) => { can(d, /bao nhiêu phần trăm/); return nhan(so(d, 1)[0], q(100)); },
    muoi: (d, t) => { can(d, /^\d+% của/); const [p, n] = so(d, 2); return phanTramCua(t, n, p); },
    giaTri: (d, t) => { can(d, /^Tìm \d+% của/); const [p, n] = so(d, 2); return phanTramCua(t, n, p); },
    timTi: (d, t) => { can(d, /tỉ số phần trăm của/); const [a, b] = so(d, 2); return t`${a} : ${b} × 100`; },
    giamGia: (d, t) => { can(d, /giảm giá \d+%/); const [g, p] = so(d, 2), x = phanTramCua(t, g, p); return mot(d, /Sau khi giảm, giá còn/, /Số tiền được giảm/) ? t`${g} − ${x}` : x; },
    lop: (d, t) => { can(d, /chiếm bao nhiêu phần trăm/); const [b, a] = so(d, 2); return t`${a} : ${b} × 100`; },
    conLai: (d, t) => { can(d, /đã (bán|dùng|cắt đi) \d+%.+ còn lại/); const [n, p] = so(d, 2), x = phanTramCua(t, n, p); return t`${n} − ${x}`; },
  },
  "T5-07": {
    yNghia: (d) => { can(d, /1 cm trên bản đồ ứng với bao nhiêu xăng-ti-mét/); const [a, b] = so(d, 3); return tiLe(a, b); },
    raMet: (d, t) => { can(d, /trên bản đồ dài .+ Ngoài thật dài bao nhiêu mét/); const [a, b, n] = so(d, 3), x = t`${n} × ${tiLe(a, b)}`; return t`${x} : 100`; },
    raKm: (d, t) => { can(d, /cách nhau .+ trên bản đồ\. Ngoài thật, .+ cách nhau bao nhiêu ki-lô-mét/); const [a, b, n] = so(d, 3), x = t`${n} × ${tiLe(a, b)}`; return t`${x} : 100000`; },
    veBanDo: (d, t) => { can(d, /sân dài .+ m\. Trên bản đồ .+ bao nhiêu xăng-ti-mét/); const [m, a, b] = so(d, 3), x = t`${m} × 100`; return t`${x} : ${tiLe(a, b)}`; },
    timTiLe: (d, t) => { can(d, /dài .+ m, vẽ trên bản đồ dài .+ cm/); const [m, n] = so(d, 2), x = t`${m} × 100`, k = t`${x} : ${n}`; return chonMot(d, (c) => { const [a, b] = tach(c, /^(.+) : (.+)$/); return bang(tiLe(gt(a), gt(b)), k); }); },
    chuViThat: (d, t) => { can(d, /Chu vi thật .+ bao nhiêu mét/); const [a, b] = so(d, 4), x = t`(${sau(d, "chiều dài")} + ${sau(d, "chiều rộng")}) × 2`, y = t`${x} × ${tiLe(a, b)}`; return t`${y} : 100`; },
  },
  "T5-08": {
    tuLuanHinhThang: (d, t) => { can(d, /hình thang/, /Diện tích/); const [a, b, h] = so(d, 3); return t`(${a} + ${b}) × ${h} : 2`; },
    tamGiac: (d, t) => { can(d, /Hình tam giác .+ Diện tích/); return t`${sau(d, "đáy")} × ${sau(d, "chiều cao")} : 2`; },
    tamGiacTP: (d, t) => { can(d, /Hình tam giác .+ Diện tích/); return t`${sau(d, "đáy")} × ${sau(d, "chiều cao")} : 2`; },
    thang: (d, t) => { can(d, /Hình thang .+ Diện tích/); return t`(${sau(d, "đáy lớn")} + ${sau(d, "đáy bé")}) × ${sau(d, "chiều cao")} : 2`; },
    tron: (d, t) => { can(d, /Hình tròn .+ Diện tích/); const [, pi] = so(d, 2); return dtTron(t, sau(d, "bán kính"), PI(d, pi)); },
    tronD: (d, t) => { can(d, /Hình tròn .+ Diện tích/); const [, pi] = so(d, 2); return dtTron(t, t`${sau(d, "đường kính")} : 2`, PI(d, pi)); },
    timCao: (d, t) => { can(d, /Hình tam giác có diện tích .+ đáy .+ Chiều cao là/); const [s, a] = so(d, 2); return t`${s} × 2 : ${a}`; },
    conLai: (d, t) => {
      can(d, /hình chữ nhật .+ hình tròn .+ Diện tích phần đất còn lại/);
      const a = sau(d, "dài"), b = sau(d, "rộng"), r = sau(d, "bán kính"), x = t`${a} × ${b}`, y = dtTron(t, r, PI(d, so(d, 4)[3]));
      if (soSanh(nhan(r, q(2)), a) > 0 || soSanh(nhan(r, q(2)), b) > 0) throw new Error("ao to hơn vườn");
      return t`${x} − ${y}`;
    },
    thangVan: (d, t) => { can(d, /hình thang .+ đáy lớn hơn đáy bé .+ Diện tích/); const b = sau(d, "có đáy bé"), x = t`${b} + ${sau(d, "đáy lớn hơn đáy bé")}`; return t`(${x} + ${b}) × ${sau(d, "chiều cao")} : 2`; },
  },
  "T5-09": {
    tuD: (d, t) => { can(d, /Hình tròn .+ Chu vi là/); return t`${sau(d, "đường kính")} × ${PI(d, so(d, 2)[1])}`; },
    tuR: (d, t) => { can(d, /Hình tròn .+ Chu vi là/); return t`${sau(d, "bán kính")} × 2 × ${PI(d, so(d, 2)[1])}`; },
    tuDTP: (d, t) => { can(d, /Hình tròn .+ Chu vi là/); return t`${sau(d, "đường kính")} × ${PI(d, so(d, 2)[1])}`; },
    timD: (d, t) => { can(d, /Đường kính là/); return t`${sau(d, "chu vi")} : ${PI(d, so(d, 2)[1])}`; },
    banhXe: (d, t) => { can(d, /Bánh xe lăn .+ vòng .+ bao nhiêu xăng-ti-mét/); const [, n, pi] = so(d, 3), x = t`${sau(d, "đường kính")} × ${PI(d, pi)}`; return t`${x} × ${n}`; },
    hang: (d, t) => { can(d, /hai vòng dây quanh bồn/); const x = t`${sau(d, "bán kính")} × 2 × ${PI(d, so(d, 2)[1])}`; return t`${x} × 2`; },
    nuaTron: (d, t) => { can(d, /Một nửa hình tròn .+ gồm cả đường kính/); const a = sau(d, "đường kính"), x = t`${a} × ${PI(d, so(d, 2)[1])} : 2`; return t`${x} + ${a}`; },
  },
  "T5-10": {
    theTich: (d, t) => { can(d, /Thể tích là/); const [a, b, c] = hop(d); return t`${a} × ${b} × ${c}`; },
    theTichLP: (d, t) => { can(d, /Hình lập phương .+ Thể tích là/); const a = sau(d, "cạnh"); return t`${a} × ${a} × ${a}`; },
    xungQuanh: (d, t) => { can(d, /Diện tích xung quanh là/); const [a, b, c] = hop(d); return t`(${a} + ${b}) × 2 × ${c}`; },
    toanPhan: (d, t) => { can(d, /Diện tích toàn phần là/); const [a, b, c] = hop(d); return t`(${a} × ${b} + ${a} × ${c} + ${b} × ${c}) × 2`; },
    lapPhuong: (d, t) => { can(d, /Hình lập phương/); const a = sau(d, "cạnh"); return t`${a} × ${a} × ${mot(d, /Diện tích toàn phần/, /Diện tích xung quanh/) ? 6 : 4}`; },
    beNuoc: (d, t) => { can(d, /dm.+ bao nhiêu lít/); const [a, b, c] = hop(d); return t`${a} × ${b} × ${c}`; },
    timCao: (d, t) => { can(d, /có thể tích .+ Chiều cao là/); const [v] = so(d, 3), x = t`${sau(d, "chiều dài")} × ${sau(d, "chiều rộng")}`; return t`${v} : ${x}`; },
    hopKhongNap: (d, t) => { can(d, /không có nắp.+ Diện tích bìa/); const [a, b, c] = hop(d), x = t`(${a} + ${b}) × 2 × ${c}`; return t`${x} + ${a} × ${b}`; },
  },
  "T5-11": {},
  "T5-12": {
    tuLuanVanToc: (d, t) => { can(d, /Với vận tốc đó/); const [s1, g, s2] = so(d, 3), v = t`${s1} : ${g}`; return t`${s2} : ${v}`; },
    vanToc: (d, t) => { can(d, /km trong .+ giờ\. Vận tốc/); const [s, g] = so(d, 2); return t`${s} : ${g}`; },
    quangDuong: (d, t) => { can(d, /vận tốc .+ trong .+ giờ\. Quãng đường/); const [v, g] = so(d, 2); return t`${v} × ${g}`; },
    thoiGian: (d, t) => { can(d, /quãng đường .+ với vận tốc .+ Thời gian/); const [s, v] = so(d, 2); return t`${s} : ${v}`; },
    gioRuoi: (d, t) => { can(d, /vận tốc .+ trong \d+ giờ \d+ phút\. Quãng đường/); const [v, g, p] = so(d, 3), x = t`${g} + ${p} : 60`; return t`${v} × ${x}`; },
    chayBo: (d, t) => { can(d, /m\/giây trong .+ giây\. .+ bao nhiêu mét/); const [v, g] = so(d, 2); return t`${v} × ${g}`; },
    phut: (d, t) => { can(d, /km trong .+ phút\. Vận tốc .+ ki-lô-mét trên giờ/); const [s, p] = so(d, 2), x = t`60 : ${p}`; return t`${s} × ${x}`; },
    nguocChieu: (d, t) => { can(d, /ngược chiều để gặp nhau/); const [s, a, b] = so(d, 3), x = t`${a} + ${b}`; return t`${s} : ${x}`; },
    cungChieu: (d, t) => { can(d, /Xe máy đi với vận tốc .+ đuổi theo xe đạp .+ phía trước, cách .+ Xe đạp đi với vận tốc .+ xe máy đuổi kịp/); const [b, s, a] = so(d, 3), x = t`${b} − ${a}`; return t`${s} : ${x}`; },
    gioDenNoi: (d, t) => { can(d, /xuất phát lúc .+ Đến nơi lúc mấy giờ/); const [g, v, s] = so(d, 3), x = t`${s} : ${v}`; return t`${g} + ${x}`; },
  },
  "T5-13": {
    doc: (d) => { can(d, /chiếm bao nhiêu phần trăm/); return nhacTen(d, quat(d), 1)[0].so; },
    cucTri: (d) => nhieuNhat(d, quat(d), mot(d, /nhiều nhất/, /ít nhất/)),
    tong: (d, t) => { can(d, /chiếm tất cả/); const [a, b] = nhacTen(d, quat(d), 2); return t`${a.so} + ${b.so}`; },
    soLuong: (d, t) => { can(d, /Có tất cả/); return phanTramCua(t, so(d, 1)[0], q(nhacTen(d, quat(d), 1)[0].so)); },
    chenh: (d, t) => { can(d, /Có tất cả .+ nhiều hơn/); const [a, b] = nhacTen(d, quat(d), 2), x = t`${a.so} − ${b.so}`; return phanTramCua(t, so(d, 1)[0], x); },
    xep: (d) => xepTheo(d, (x) => { const c = quat(d).find((y) => y.ten === x); if (!c) throw new KhongDoc(`không có phần “${x}”`); return q(c.so); }),
  },
  "T5-14": {
    tuLuanGiamGia: (d, t) => { can(d, /giảm giá \d+%/, /mua/); const [gia, p, n] = so(d, 3), x = phanTramCua(t, gia, p), y = t`${gia} − ${x}`; return t`${y} × ${n}`; },
    tien: (d, t) => { can(d, /mỗi .+ giá .+ đưa .+ trả lại/); const [a, g, b] = so(d, 3), x = t`${g} × ${a}`; return t`${b} − ${x}`; },
    rut: (d, t) => { can(d, /như thế|^Với .+ lít xăng, một xe máy đi được .+ Với .+ lít xăng, xe đó đi được/); const [n, a, m] = so(d, 3), x = t`${a} : ${n}`; return t`${x} × ${m}`; },
    ruong: (d, t) => { can(d, /chiều dài hơn chiều rộng .+ Cứ 100 m² thu được/); const [w, h, tram, k] = so(d, 4), a = t`${w} + ${h}`, s = t`${a} × ${w}`; return t`${s} : ${tram} × ${k}`; },
    banHang: (d, t) => { can(d, /Buổi sáng bán \d+% .+ buổi chiều bán .+ còn lại/); const [a, p, b] = so(d, 3), x = phanTramCua(t, a, p); return t`${a} − ${x} − ${b}`; },
    haiChang: (d, t) => { can(d, /giờ với vận tốc .+ sau đó .+ Cả quãng đường/); const [g, a, h, b] = so(d, 4), x = t`${a} × ${g}`, y = t`${b} × ${h}`; return t`${x} + ${y}`; },
    latNen: (d, t) => { can(d, /hình chữ nhật .+ gạch hình vuông .+ bao nhiêu viên/); const c = sau(d, "cạnh"), x = t`${sau(d, "dài")} × ${sau(d, "rộng")} × 10000`, y = t`${c} × ${c}`; return t`${x} : ${y}`; },
    beNuoc: (d, t) => { can(d, /dm.+ đến \d+% thể tích\. Cần đổ thêm bao nhiêu lít/); const [a, b, c, p] = so(d, 4), x = t`${a} × ${b} × ${c}`, y = t`100 − ${p}`; return phanTramCua(t, x, y); },
  },
  "T5-15": T5_15, "T5-16": T5_16, "T5-17": T5_17, "T5-18": T5_18,
};
