import { chon, dien, raSo, sapXep, boSinh } from "./cong-cu";
import { docChu } from "./doc-so";
import { vatDem } from "./boi-canh";

// Đếm, đọc, viết số: đến 10 rồi đến 100
export default boSinh("T1-01", 100, {
  1: {
    dem: (r) => {
      const n = r.so(1, 10), v = vatDem(r);
      return raSo(r, `Có mấy ${v.ten}?`, n, [[n - 1, "Con đếm lại, đừng bỏ sót nhé."], [n + 1, "Con đếm mỗi hình một lần thôi nhé."]],
        ["Chỉ vào từng hình và đếm: một, hai, ba…", `Đếm đến hình cuối cùng là ${n}.`], { hinh: { loai: "dem-vat", vat: v.ma, nhom: [n] } });
    },
    doc: (r) => {
      const [n, a, b] = r.khac(3, 0, 10);
      return chon(r, `Số ${n} đọc là gì?`, docChu(n), [[docChu(a)], [docChu(b)]], ["Đọc to dãy số từ không đến mười.", `${n} đọc là ${docChu(n)}.`]);
    },
    viet: (r) => {
      const n = r.so(0, 10);
      return raSo(r, `“${docChu(n)}” viết là số nào?`, n, [], [n ? "Đếm từ không rồi dừng ở số cần tìm." : "Không có vật nào thì ta viết số mấy?", `“${docChu(n)}” viết là ${n}.`]);
    },
  },
  2: {
    demNhieu: (r) => {
      const n = r.so(11, 20), v = vatDem(r);
      return raSo(r, `Có bao nhiêu ${v.ten}?`, n, [[n - 1, "Con đếm lại, đừng bỏ sót nhé."], [n + 1, "Con đếm mỗi hình một lần thôi nhé."]],
        ["Mỗi hàng có 5 hình. Đếm theo từng hàng cho nhanh.", `Đếm hết các hàng được ${n}.`], { hinh: { loai: "dem-vat", vat: v.ma, nhom: [n] } });
    },
    vietLon: (r) => {
      const n = r.so(21, 99), dao = (n % 10) * 10 + Math.floor(n / 10);
      return raSo(r, `Số “${docChu(n)}” viết là gì?`, n, [[dao, "Con viết ngược rồi. Số chục đứng trước nhé."], [Math.floor(n / 10) * 10, "Con viết thiếu số đơn vị."]],
        ["Nghe số chục trước, rồi đến số đơn vị.", `“${docChu(n)}” viết là ${n}.`]);
    },
    lienKe: (r) => {
      const n = r.so(1, 98), sau = r.co();
      return raSo(r, `Số liền ${sau ? "sau" : "trước"} của ${n} là số nào?`, sau ? n + 1 : n - 1, [[sau ? n - 1 : n + 1, sau ? "Liền sau là thêm 1 nhé." : "Liền trước là bớt 1 nhé."], [n, "Đó là số đã cho rồi."]],
        [sau ? "Số liền sau là số đếm ngay sau, thêm 1." : "Số liền trước là số đếm ngay trước, bớt 1.", sau ? `${n} thêm 1 là ${n + 1}.` : `${n} bớt 1 là ${n - 1}.`]);
    },
  },
  3: {
    day: (r) => {
      const b = r.chon([1, 1, 2, 10]), a = b === 10 ? r.so(1, 6) * 10 : r.so(1, 90), i = r.so(1, 3), d = [0, 1, 2, 3, 4].map((k) => a + k * b).filter((x) => x <= 100);
      return dien(`Điền số còn thiếu:\n${d.map((x, k) => (k === i ? "?" : x)).join(", ")}`, d[i], [`Mỗi số hơn số đứng trước ${b}.`, `${d[i - 1]} thêm ${b} là ${d[i]}.`]);
    },
    tiaSo: (r) => {
      const tu = r.chon([0, 5, 10, 20]), i = r.so(1, 8);
      return raSo(r, "Dấu hỏi ở chỗ số nào?", tu + i, [[tu + i + 1, "Con đếm lại từng vạch nhé."], [tu + i - 1, "Con đếm lại từng vạch nhé."]], ["Nhìn số ngay bên trái rồi đếm thêm 1.", `Sau ${tu + i - 1} là ${tu + i}.`], { hinh: { loai: "tia-so", tu, buoc: 1, soVach: 10, danhDau: i } });
    },
    xepDem: (r) => {
      const a = r.so(1, 96), d = [a, a + 1, a + 2, a + 3].map(String);
      return sapXep(r, "Chạm các số theo thứ tự đếm, từ bé đến lớn.", d, ["Tìm số bé nhất trước.", `Đếm thêm 1 ta được số tiếp theo: ${d.join(" < ")}.`, `Thứ tự đúng là: ${d.join("; ")}.`]);
    },
  },
});
