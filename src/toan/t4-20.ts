import { type May, boSinh, chon, dienDau, dungSai, noi, ps, raSo, sapXep, ucln } from "./cong-cu";

/** Tử, mẫu không chia hết cho nhau và không rút gọn được. lon: thương lớn hơn 1 hay không */
const cap = (r: May, lon = r.co()) => {
  const [a, b] = r.lap(() => [r.so(1, 25), r.so(2, 13)] as const, ([a, b]) => ucln(a, b) === 1 && (lon ? a > b : a < b));
  return { a, b };
};
const dauSo1 = (a: number, b: number) => (a > b ? "lớn hơn 1" : a < b ? "bé hơn 1" : "bằng 1");
const viSao = (a: number, b: number) => `Tử số ${a} ${a > b ? "lớn hơn" : a < b ? "bé hơn" : "bằng"} mẫu số ${b} nên {${a}/${b}} ${dauSo1(a, b)}.`;
const THUONG = "Thương của phép chia số tự nhiên cho số tự nhiên khác 0 viết được thành phân số: số bị chia là tử số, số chia là mẫu số.";

const CHIA = [
  { vat: (a: number) => `${a} cái bánh`, cho: (b: number) => `${b} bạn`, moi: "bạn", hoi: "cái bánh", dv: "cái bánh" },
  { vat: (a: number) => `${a} lít sữa`, cho: (b: number) => `${b} bình`, moi: "bình", hoi: "lít sữa", dv: "lít" },
  { vat: (a: number) => `${a} kg gạo`, cho: (b: number) => `${b} túi`, moi: "túi", hoi: "ki-lô-gam gạo", dv: "kg" },
  { vat: (a: number) => `${a} m dây`, cho: (b: number) => `${b} nhóm`, moi: "nhóm", hoi: "mét dây", dv: "m" },
  { vat: (a: number) => `${a} lít nước cam`, cho: (b: number) => `${b} can`, moi: "can", hoi: "lít nước cam", dv: "lít" },
  { vat: (a: number) => `${a} kg đường`, cho: (b: number) => `${b} hộp`, moi: "hộp", hoi: "ki-lô-gam đường", dv: "kg" },
  { vat: (a: number) => `${a} thanh sô-cô-la`, cho: (b: number) => `${b} bạn`, moi: "bạn", hoi: "thanh sô-cô-la", dv: "thanh" },
] as const;
const deChia = (c: (typeof CHIA)[number], a: number, b: number) => `Chia đều ${c.vat(a)} cho ${c.cho(b)}.`;

// Phân số và phép chia số tự nhiên
export default boSinh("T4-20", 1000, {
  1: {
    viet: (r) => {
      const { a, b } = cap(r);
      return raSo(r, `Viết thương của phép chia dưới dạng phân số:\n${a} : ${b} = ?`, ps(a, b), [[ps(b, a), "Số bị chia là tử số, số chia là mẫu số."]], [THUONG, `${a} : ${b} = {${a}/${b}}`]);
    },
    phepChia: (r) => {
      const { a, b } = cap(r);
      return chon(r, `Phân số {${a}/${b}} là thương của phép chia nào?`, `${a} : ${b}`, [[`${b} : ${a}`, "Tử số là số bị chia, mẫu số là số chia."], [`${a} : ${a + b}`, "Mẫu số chính là số chia."], [`${a + b} : ${b}`, "Tử số chính là số bị chia."]], [THUONG, `{${a}/${b}} = ${a} : ${b}`], { themGan: false });
    },
    soVoi1: (r) => {
      const b = r.so(2, 15), a = r.chon([b, r.so(1, b - 1), b + r.so(1, 9)]);
      return dienDau(`{${a}/${b}}`, "1", a - b, ["So sánh tử số với mẫu số: tử bé hơn mẫu thì phân số bé hơn 1.", viSao(a, b)]);
    },
    soTuNhien: (r) => {
      const n = r.so(2, 20), k = r.chon([1, 1, 2, 3, 4, 5]);
      return chon(r, `Phân số nào bằng số tự nhiên ${n}?`, ps(n * k, k), [[ps(k, n * k), "Con đã đổi chỗ tử số và mẫu số."], [ps(n, n), "Phân số có tử số bằng mẫu số thì bằng 1."], [ps(n + k, k), "Lấy tử số chia cho mẫu số để kiểm tra."], [ps(1, n), "Phân số này bé hơn 1."]],
        ["Lấy tử số chia cho mẫu số, được số nào thì phân số bằng số đó.", `{${n * k}/${k}} = ${n * k} : ${k} = ${n}`], { themGan: false });
    },
  },
  2: {
    chiaDeu: (r) => {
      const c = r.chon(CHIA), { a, b } = cap(r);
      return raSo(r, `${deChia(c, a, b)} Mỗi ${c.moi} được bao nhiêu ${c.hoi}? Viết kết quả bằng phân số.`, ps(a, b), [[ps(b, a), "Số đem chia là tử số, số phần là mẫu số."]], [`Lấy ${a} chia cho ${b}.`, `${a} : ${b} = {${a}/${b}}`], { donVi: c.dv });
    },
    phanLoai: (r) => {
      const loai = r.chon(["lon", "be", "bang"] as const);
      const lon = () => { const b = r.so(2, 9); return [b + r.so(1, 6), b] as const; };
      const be = () => { const b = r.so(3, 12); return [r.so(1, b - 1), b] as const; };
      const bang = () => { const b = r.so(2, 12); return [b, b] as const; };
      const tao = loai === "lon" ? [lon, be, be, bang] : loai === "be" ? [be, lon, lon, bang] : [bang, be, be, lon];
      const [d, ...s] = r.lap(() => tao.map((f) => f()), (x) => x.every(([a, b], i) => x.every(([c, e], j) => i === j || a * e !== c * b)));
      const chu = loai === "lon" ? "lớn hơn 1" : loai === "be" ? "bé hơn 1" : "bằng 1";
      return chon(r, `Phân số nào ${chu}?`, ps(...d), s.map(([a, b]) => [ps(a, b), `Phân số này ${dauSo1(a, b)}.`] as const), ["So sánh tử số với mẫu số của từng phân số.", viSao(...d)], { themGan: false });
    },
    soBiChia: (r) => {
      const { a, b } = cap(r), tu = r.co();
      return raSo(r, tu ? `Phép chia ? : ${b} có thương là phân số {${a}/${b}}. Số cần tìm là số nào?` : `Phép chia ${a} : ? có thương là phân số {${a}/${b}}. Số cần tìm là số nào?`, tu ? a : b,
        [[tu ? b : a, "Số bị chia là tử số, số chia là mẫu số."], [a + b]], [THUONG, `{${a}/${b}} = ${a} : ${b}, nên số cần tìm là ${tu ? a : b}.`]);
    },
    noi: (r) => {
      const ds = r.lap(() => [cap(r), cap(r), cap(r), cap(r)], (x) => x.every((p, i) => x.every((q, j) => i === j || p.a * q.b !== q.a * p.b)));
      return noi(r, "Nối mỗi phép chia với phân số chỉ thương của nó.", ds.map(({ a, b }) => [`${a} : ${b}`, ps(a, b)] as const), [THUONG, ds.map(({ a, b }) => `${a} : ${b} = {${a}/${b}}`).join("; ")]);
    },
  },
  3: {
    nhieuIt: (r) => {
      const c = r.chon(CHIA), { a, b } = cap(r), nhieu = r.co();
      const don = c.dv === "lít" ? "1 lít" : c.dv === "kg" ? "1 kg" : c.dv === "m" ? "1 m" : c.dv === "thanh" ? "1 thanh sô-cô-la" : "1 cái bánh";
      return dungSai(`${deChia(c, a, b)} Mỗi ${c.moi} được ${nhieu ? "nhiều hơn" : "ít hơn"} ${don}. Đúng hay sai?`, nhieu === a > b, [`Mỗi ${c.moi} được ${a} : ${b} = {${a}/${b}} (${c.dv}).`, viSao(a, b)]);
    },
    haiNhom: (r) => {
      const c = r.chon(CHIA), x = cap(r, true), y = cap(r, false), dao = r.co(), [m, h] = dao ? [y, x] : [x, y];
      const dung = dao ? "Nhóm Hai" : "Nhóm Một";
      return chon(r, `Nhóm Một chia đều ${c.vat(m.a)} cho ${c.cho(m.b)}. Nhóm Hai chia đều ${c.vat(h.a)} cho ${c.cho(h.b)}. Mỗi ${c.moi} của nhóm nào được nhiều hơn?`, dung,
        [[dao ? "Nhóm Một" : "Nhóm Hai", "Con so sánh mỗi phân số với 1 nhé."], ["Hai nhóm bằng nhau", "Một phân số lớn hơn 1, một phân số bé hơn 1."]],
        [`Nhóm Một được {${m.a}/${m.b}}, nhóm Hai được {${h.a}/${h.b}} (${c.dv}).`, viSao(x.a, x.b), viSao(y.a, y.b), `Vậy mỗi ${c.moi} của ${dung} được nhiều hơn.`], { themGan: false });
    },
    xep: (r) => {
      const m = r.so(4, 12), [p, q] = r.khac(2, 1, m - 1).sort((a, b) => a - b), b = r.so(2, 9), a = b + r.so(1, 7), n = r.so(2, 12);
      const tang = [ps(p, m), ps(q, m), ps(n, n), ps(a, b)], xuoi = r.co(), kq = xuoi ? tang : [...tang].reverse();
      return sapXep(r, `Xếp các phân số theo thứ tự từ ${xuoi ? "bé đến lớn" : "lớn đến bé"}.`, kq, [`So sánh với 1: {${p}/${m}} và {${q}/${m}} bé hơn 1, {${n}/${n}} bằng 1, {${a}/${b}} lớn hơn 1.`, `{${p}/${m}} bé hơn {${q}/${m}} vì cùng mẫu số và ${p} < ${q}.`, kq.join("; ")]);
    },
    thuongTuNhien: (r) => {
      const c = r.chon(CHIA), n = r.so(2, 9), b = r.so(2, 9);
      return raSo(r, `${deChia(c, n * b, b)} Mỗi ${c.moi} được mấy ${c.dv}?`, n, [[n * b, "Đó là số đem chia."], [b, "Đó là số phần được chia."]], [`Lấy ${n * b} chia cho ${b}.`, `${n * b} : ${b} = {${n * b}/${b}} = ${n} (${c.dv})`], { donVi: c.dv });
    },
  },
});
