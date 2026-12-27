import { type May, boSinh, chon, dien, dienDau, dungSai, noi, sapXep, tp, vs, type Sai } from "./cong-cu";

/** k: một đơn vị lớn bằng 10^k đơn vị bé. max: số đơn vị lớn nhiều nhất cho hợp thực tế */
const DAI = [
  { be: "cm", lon: "m", k: 2, max: 9 }, { be: "mm", lon: "m", k: 3, max: 3 }, { be: "dm", lon: "m", k: 1, max: 40 },
  { be: "cm", lon: "dm", k: 1, max: 30 }, { be: "mm", lon: "cm", k: 1, max: 30 }, { be: "m", lon: "km", k: 3, max: 20 },
] as const;
const NANG = [
  { be: "g", lon: "kg", k: 3, max: 9 }, { be: "kg", lon: "tấn", k: 3, max: 12 }, { be: "kg", lon: "tạ", k: 2, max: 9 },
  { be: "kg", lon: "yến", k: 1, max: 9 }, { be: "tạ", lon: "tấn", k: 1, max: 12 },
] as const;
type Cap = (typeof DAI)[number] | (typeof NANG)[number];
const capNao = (r: May): Cap => (r.co() ? r.chon(DAI) : r.chon(NANG));
const he = (c: Cap) => 10 ** c.k;
const soThap = (n: number, c: Cap) => tp(n, c.k);
const quanHe = (c: Cap) => `1 ${c.be} = {1/${he(c)}} ${c.lon}.`;
const kep = (a: number, b: number, c: Cap) => `${a} ${c.lon} ${b} ${c.be}`;
/** Số đo hai đơn vị: a đơn vị lớn, b đơn vị bé (b < 10^k) */
const hai = (r: May, c: Cap) => {
  const a = r.so(1, c.max), b = r.co(0.5) && c.k > 1 ? r.so(1, 9) : r.so(1, he(c) - 1);
  return { a, b, n: a * he(c) + b };
};
const phanThuong = (a: number, b: number, c: Cap) => [quanHe(c), `${kep(a, b, c)} = ${a}{${b}/${he(c)}} ${c.lon} = ${soThap(a * he(c) + b, c)} ${c.lon}`];
/** Lỗi hay mắc: quên chữ số 0, đặt dấu phẩy lệch hàng */
const saiHai = (a: number, b: number, c: Cap): Sai[] => ([
  [`${a},${String(b).replace(/0+$/, "")}`, `Phần thập phân cần đủ hàng: 1 ${c.lon} = ${vs(he(c))} ${c.be}.`],
  [tp(a * he(c) * 10 + b, c.k + 1), "Con đặt thừa một chữ số 0 sau dấu phẩy."],
  [tp(a * he(c) + b, c.k - 1), `Con đặt dấu phẩy lệch. 1 ${c.lon} = ${vs(he(c))} ${c.be}.`],
  [vs(a * he(c) + b), "Con quên đặt dấu phẩy."],
] as Sai[]).filter(([x]) => !/,\d{4}/.test(String(x))); // lớp 5 chỉ tới hàng phần nghìn
const hoi = (r: May, de: string, dapAn: string, donVi: string, sai: readonly Sai[], gt: string[]) =>
  r.co(0.45) ? chon(r, de, dapAn, sai, gt, { donVi }) : dien(de, dapAn, gt, { donVi, sai });

/** Lời văn: số đo thật ngoài đời. a: khoảng đơn vị lớn */
const BC = [
  { c: DAI[0], a: [1, 1], b: [5, 50], de: (s: string) => `Bạn Lan cao ${s}. Chiều cao của Lan là bao nhiêu mét?` },
  { c: DAI[5], a: [1, 9], de: (s: string) => `Quãng đường từ nhà Nam đến thư viện dài ${s}. Quãng đường đó dài bao nhiêu ki-lô-mét?` },
  { c: NANG[0], a: [1, 3], de: (s: string) => `Một con cá nặng ${s}. Con cá đó nặng bao nhiêu ki-lô-gam?` },
  { c: NANG[1], a: [1, 8], de: (s: string) => `Một xe tải chở ${s} gạo. Xe tải đó chở bao nhiêu tấn gạo?` },
  { c: NANG[2], a: [1, 4], de: (s: string) => `Bác Tư thu hoạch được ${s} thóc. Bác thu được bao nhiêu tạ thóc?` },
  { c: DAI[4], a: [8, 17], de: (s: string) => `Chiếc bút chì của Hà dài ${s}. Chiếc bút chì dài bao nhiêu xăng-ti-mét?` },
  { c: DAI[0], a: [6, 9], de: (s: string) => `Chiều dài lớp học là ${s}. Lớp học dài bao nhiêu mét?` },
] as const;

/** n số đo khác nhau cùng loại, tính theo đơn vị bé nhất, viết ở nhiều cách */
const nhieuDo = (r: May, n: number) => {
  const c = r.chon([DAI[0], DAI[5], NANG[0], NANG[1], NANG[2]] as const), h = he(c), a = r.so(1, c.max);
  const ds = r.lap(() => r.khac(n, 1, h - 1).map((b) => a * h + b), (x) => new Set(x).size === n);
  // thêm các số dễ nhầm như 2,5 và 2,05
  const b = r.so(1, 9);
  ds[0] = a * h + (b * h) / 10; ds[1] = a * h + b;
  const gia = [...new Set(ds)];
  return { c, gia };
};
const vietDo = (r: May, v: number, c: Cap) => r.chon([`${soThap(v, c)} ${c.lon}`, kep(Math.floor(v / he(c)), v % he(c), c), `${vs(v)} ${c.be}`]);

// Viết số đo độ dài, khối lượng dưới dạng số thập phân
export default boSinh("T5-20", 1000000, {
  1: {
    motDonVi: (r) => {
      const c = capNao(r), n = r.lap(() => r.so(1, he(c) * 3 - 1), (x) => x % he(c) !== 0), dung = soThap(n, c);
      return hoi(r, `Viết số thập phân thích hợp:\n${vs(n)} ${c.be} = ? ${c.lon}`, dung, c.lon,
        [[tp(n, c.k < 3 ? c.k + 1 : c.k - 2), "Con đặt dấu phẩy lệch hàng."], [tp(n, c.k - 1), "Con đặt dấu phẩy lệch một hàng."], [vs(n * he(c)), "Đổi từ đơn vị bé ra đơn vị lớn thì chia, không nhân."]],
        [quanHe(c), `${vs(n)} ${c.be} = {${n}/${he(c)}} ${c.lon} = ${dung} ${c.lon}`]);
    },
    haiDonVi: (r) => {
      const c = capNao(r), { a, b, n } = hai(r, c);
      return hoi(r, `Viết số thập phân thích hợp:\n${kep(a, b, c)} = ? ${c.lon}`, soThap(n, c), c.lon, saiHai(a, b, c), phanThuong(a, b, c));
    },
    dungSai: (r) => {
      const c = r.lap(() => capNao(r), (x) => x.k > 1), a = r.so(1, c.max), b = r.so(1, 9), n = a * he(c) + b, dung = r.co(), ghi = dung ? soThap(n, c) : `${a},${b}`;
      return dungSai(`${kep(a, b, c)} = ${ghi} ${c.lon}. Đúng hay sai?`, dung, phanThuong(a, b, c));
    },
  },
  2: {
    soDoNao: (r) => {
      const c = r.lap(() => capNao(r), (x) => x.k > 1), { a, b, n } = hai(r, c);
      return chon(r, `Số đo nào bằng ${kep(a, b, c)}?`, `${soThap(n, c)} ${c.lon}`, saiHai(a, b, c).map(([v, l]) => [`${v} ${c.lon}`, l] as const), phanThuong(a, b, c), { themGan: false });
    },
    nguocLai: (r) => {
      const c = capNao(r), { a, b, n } = hai(r, c);
      return hoi(r, `Viết số thích hợp:\n${soThap(n, c)} ${c.lon} = ? ${c.be}`, vs(n), c.be,
        [[vs(a * 10 + b), `Con nhớ 1 ${c.lon} = ${vs(he(c))} ${c.be}.`], [vs(n * 10), "Con nhân thừa một chữ số 0."], [vs(b), "Con còn phần nguyên nữa."]],
        [`1 ${c.lon} = ${vs(he(c))} ${c.be}.`, `${soThap(n, c)} ${c.lon} = ${kep(a, b, c)} = ${vs(n)} ${c.be}`]);
    },
    noi: (r) => {
      const c = r.lap(() => capNao(r), (x) => x.k > 1), a = r.so(1, c.max), h = he(c), b = r.so(1, 9);
      // ba số đo dễ nhầm nhau: a,b; a,0b; 0,ab hoặc a,bb
      const ds = [a * h + (b * h) / 10, a * h + b, r.lap(() => a * h + r.so(11, h - 1), (v) => v % h !== (b * h) / 10 && v % h !== b)];
      const chu = (v: number) => kep(Math.floor(v / h), v % h, c);
      return noi(r, "Nối mỗi số đo với số thập phân bằng nó.", ds.map((v) => [chu(v), `${soThap(v, c)} ${c.lon}`] as const), [quanHe(c), ds.map((v) => `${chu(v)} = ${soThap(v, c)} ${c.lon}`).join("; ")]);
    },
  },
  3: {
    loiVan: (r) => {
      const x = r.chon(BC), c: Cap = x.c, a = r.so(x.a[0], x.a[1]), b = "b" in x ? r.so(x.b[0], x.b[1]) : r.so(1, he(c) - 1), n = a * he(c) + b;
      return hoi(r, x.de(kep(a, b, c)), soThap(n, c), c.lon, saiHai(a, b, c), phanThuong(a, b, c));
    },
    soSanh: (r) => {
      const c = r.lap(() => capNao(r), (x) => x.k > 1), h = he(c), a = r.so(1, c.max), b = r.so(1, 9);
      const trai = a * h + r.chon([b, (b * h) / 10]), phai = a * h + r.chon([b, (b * h) / 10]);
      const tr = kep(a, trai % h, c), ph = `${soThap(phai, c)} ${c.lon}`;
      return dienDau(tr, ph, trai - phai, [`Đổi hai số đo về cùng đơn vị ${c.lon} rồi so sánh.`, `${tr} = ${soThap(trai, c)} ${c.lon}`, `${soThap(trai, c)} ${trai > phai ? ">" : trai < phai ? "<" : "="} ${soThap(phai, c)}`]);
    },
    xep: (r) => {
      const { c, gia } = r.lap(() => nhieuDo(r, 4), (x) => x.gia.length === 4);
      const tang = r.co(), ds = gia.sort((p, q) => (tang ? p - q : q - p)).map((v) => ({ v, chu: vietDo(r, v, c) }));
      return sapXep(r, `Xếp các số đo theo thứ tự từ ${tang ? "bé đến lớn" : "lớn đến bé"}.`, ds.map((x) => x.chu), [`Đổi tất cả về đơn vị ${c.lon} rồi so sánh.`, ds.map((x) => `${x.chu} = ${soThap(x.v, c)} ${c.lon}`).join("; ")]);
    },
    tong: (r) => {
      const c = r.chon([DAI[0], DAI[5], NANG[0], NANG[1]] as const), x = hai(r, c), y = hai(r, c), s = x.n + y.n;
      const u = `${kep(x.a, x.b, c)}`, w = kep(y.a, y.b, c);
      const de = c.lon === "m" ? `Đoạn dây thứ nhất dài ${u}, đoạn dây thứ hai dài ${w}. Cả hai đoạn dài bao nhiêu mét?`
        : c.lon === "km" ? `Quãng đường thứ nhất dài ${u}, quãng đường thứ hai dài ${w}. Cả hai quãng đường dài bao nhiêu ki-lô-mét?`
        : c.lon === "kg" ? `Túi thứ nhất nặng ${u}, túi thứ hai nặng ${w}. Cả hai túi nặng bao nhiêu ki-lô-gam?`
        : `Xe thứ nhất chở ${u} hàng, xe thứ hai chở ${w} hàng. Cả hai xe chở bao nhiêu tấn hàng?`;
      return hoi(r, de,
        soThap(s, c), c.lon, [[soThap(Math.abs(x.n - y.n), c), "Đề hỏi cả hai, con cần cộng."], [tp(x.a * 10 + y.a * 10 + x.b + y.b, 1), `Con đổi đúng theo 1 ${c.lon} = ${vs(he(c))} ${c.be}.`], [soThap(s + he(c), c)], [soThap(x.n, c), "Đó mới là một phần."]],
        ["Đổi từng số đo ra số thập phân rồi cộng.", `${kep(x.a, x.b, c)} = ${soThap(x.n, c)} ${c.lon}; ${kep(y.a, y.b, c)} = ${soThap(y.n, c)} ${c.lon}`, `${soThap(x.n, c)} + ${soThap(y.n, c)} = ${soThap(s, c)} (${c.lon})`]);
    },
  },
});
