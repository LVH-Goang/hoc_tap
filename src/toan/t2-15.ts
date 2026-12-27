import { boSinh, chon, dungSai, noi, raSo, sapXep, vs, type May } from "./cong-cu";

const BUOC = [2, 5, 10] as const;
/** Dãy 5 số đếm thêm b, số đầu là bội của b, số cuối không quá tranTren */
const taoDay = (r: May, tranTren: number) => {
  const b = r.chon(BUOC), dau = r.so(1, Math.floor(tranTren / b) - 4) * b;
  return { b, d: [0, 1, 2, 3, 4].map((k) => dau + k * b) };
};
const viet = (ds: number[], che = -1) => ds.map((x, k) => (k === che ? "?" : vs(x))).join(", ");

const thieu = (r: May, tranTren: number, viTri: (r: May) => number) => {
  const { b, d } = taoDay(r, tranTren), i = viTri(r), moc = i ? `${vs(d[i - 1])} thêm ${b} là ${vs(d[i])}.` : `Số đứng trước thì bớt ${b}: ${vs(d[1])} − ${b} = ${vs(d[0])}.`;
  return raSo(r, `Đếm thêm ${b}. Điền số còn thiếu:\n${viet(d, i)}`, d[i], [[d[i] + 1, `Mỗi lần đếm thêm ${b}, không phải thêm 1.`], [d[i] - 1, `Mỗi lần đếm thêm ${b}.`], [d[i] + b, "Con đếm quá một bước."], [d[i] - b, "Con chưa đếm đủ bước."]],
    [`Mỗi số hơn số đứng trước ${b}.`, moc]);
};
const tiaSo = (r: May, tranTren: number) => {
  const b = r.chon(BUOC), tu = r.so(0, Math.floor(tranTren / b) - 5) * b, i = r.so(1, 5), kq = tu + i * b;
  return raSo(r, `Trên tia số, mỗi vạch đếm thêm ${b}. Dấu hỏi ở chỗ số nào?`, kq, [[tu + i, "Mỗi vạch không phải thêm 1."], [kq + b, "Con đếm quá một vạch."], [kq - b, "Con đếm thiếu một vạch."]],
    [`Từ số ở vạch bên trái, đếm thêm ${b}.`, `${vs(kq - b)} thêm ${b} là ${vs(kq)}.`], { hinh: { loai: "tia-so", tu, buoc: b, soVach: 6, danhDau: i } });
};

// Đếm thêm 2, 5, 10; tìm số còn thiếu trong dãy, không quá 1000
export default boSinh("T2-15", 1000, {
  1: {
    cuoiDay: (r) => thieu(r, 100, () => 4),
    tiaSo: (r) => tiaSo(r, 100),
    soTiep: (r) => {
      const b = r.chon(BUOC), n = r.so(1, Math.floor(100 / b) - 1) * b;
      return raSo(r, `Đếm thêm ${b}. Số đứng ngay sau ${n} là số nào?`, n + b, [[n + 1, `Đếm thêm ${b}, không phải thêm 1.`], [n - b, "Đếm thêm thì số lớn dần."], [n + 2 * b, "Con đếm quá một bước."]],
        [`Lấy ${n} thêm ${b}.`, `${n} + ${b} = ${n + b}`]);
    },
  },
  2: {
    giuaDay: (r) => thieu(r, 1000, (m) => m.so(1, 3)),
    cuoiDay: (r) => thieu(r, 1000, () => 4),
    tiaSo: (r) => tiaSo(r, 995),
    dungSai: (r) => {
      const { b, d } = taoDay(r, 500), dung = r.co(), i = r.so(1, 4), ds = [...d];
      if (!dung) ds[i] += b === 2 ? 1 : b === 5 ? r.chon([-1, 1]) : 5;
      return dungSai(`Dãy số này đếm thêm ${b}. Đúng hay sai?\n${viet(ds)}`, dung, [`Xem mỗi số có hơn số trước đúng ${b} không.`, `Dãy đúng là ${viet(d)}, nên câu này ${dung ? "đúng" : "sai"}.`]);
    },
  },
  3: {
    dauDay: (r) => thieu(r, 1000, () => 0),
    demThem: (r) => {
      const b = r.chon(BUOC), k = r.so(3, 5), n = r.so(1, 30) * b, kq = n + k * b;
      return raSo(r, `Bắt đầu từ ${n}, đếm thêm ${b} liên tiếp ${k} lần. Con đến số nào?`, kq, [[kq - b, "Con đếm thiếu một lần."], [kq + b, "Con đếm thừa một lần."], [n + k, `Mỗi lần thêm ${b}, không phải thêm 1.`]],
        [`Đếm từng bước, mỗi bước thêm ${b}.`, `Đếm: ${viet(Array.from({ length: k + 1 }, (_, j) => n + j * b))}.`]);
    },
    buocNao: (r) => {
      const { b, d } = taoDay(r, 1000);
      return chon(r, `Dãy số ${viet(d.slice(0, 4))} đếm thêm mấy?`, b, [1, 2, 5, 10, 100].filter((x) => x !== b).map((x) => [x] as const),
        ["Lấy số đứng sau trừ số đứng liền trước.", `${vs(d[1])} − ${vs(d[0])} = ${b}, nên dãy đếm thêm ${b}.`], { themGan: false });
    },
    xepDay: (r) => {
      const { b, d } = taoDay(r, 1000);
      return sapXep(r, `Chạm các số theo thứ tự đếm thêm ${b}.`, d.slice(0, 4).map(vs), ["Tìm số bé nhất trước.", `Đếm thêm ${b}: ${viet(d.slice(0, 4))}.`]);
    },
    noiSo: (r) => {
      const s = r.khac(3, 3, 40).map((x) => x * 10), b = r.chon(BUOC), cap = s.map((n) => [`Sau ${n}`, vs(n + b)] as const);
      return noi(r, `Đếm thêm ${b}. Nối mỗi số với số đứng ngay sau nó.`, cap, [`Số đứng sau hơn số trước ${b}.`, s.map((n) => `${n} thêm ${b} là ${vs(n + b)}`).join("; ") + "."]);
    },
  },
});
