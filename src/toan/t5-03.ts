import { boSo0, buocHangTP } from "./buoc-tinh";
import { tp, type May, dien, raSo, boSinh } from "./cong-cu";

/** Hai số có số chữ số thập phân la, lb; trả kết quả theo mẫu chung 10^l */
const T = (r: May, cong: boolean, la: number, lb: number, hinh: boolean, max = 90) => {
  const l = Math.max(la, lb), [a, b] = r.lap(() => [r.so(10 ** la, max * 10 ** la), r.so(lb ? 10 ** lb : 1, max * 10 ** lb)], ([x, y]) => (la === 0 || x % 10 !== 0) && (lb === 0 || y % 10 !== 0) && (cong || x * 10 ** (l - la) > y * 10 ** (l - lb)));
  const A = a * 10 ** (l - la), B = b * 10 ** (l - lb), k = cong ? A + B : A - B, p = cong ? "+" : "−", lech = cong ? a + b : Math.abs(a - b) || 1;
  return raSo(r, `Tính:\n${tp(a, la)} ${p} ${tp(b, lb)} = ?`, tp(k, l), [[la === lb ? tp(cong ? A + B + 10 ** l : Math.abs(A - B) + 10 ** l, l) : tp(lech, l), la === lb ? "Con kiểm tra lại phần nhớ." : "Con chưa đặt thẳng dấu phẩy."], [tp(k * 10, l), "Con đặt sai vị trí dấu phẩy."], [tp(k + 1, l), "Con kiểm tra lại hàng cuối cùng."]],
    ["Đặt tính sao cho các dấu phẩy thẳng cột, rồi tính như với số tự nhiên.", ...buocHangTP(a, la, b, lb, p), `${tp(a, la)} ${p} ${tp(b, lb)} = ${boSo0(k, l)}`], hinh ? { hinh: { loai: "dat-tinh", a: tp(a, la), b: tp(b, lb), phep: p } } : {});
};
// Cộng, trừ số thập phân, đặt thẳng dấu phẩy
export default boSinh("T5-03", 100000, {
  1: { cong1: (r) => T(r, true, 1, 1, true), tru1: (r) => T(r, false, 1, 1, true), cong2: (r) => T(r, true, 2, 2, true) },
  2: { congLech: (r) => T(r, true, r.so(1, 2), r.chon([1, 2]), true), truLech: (r) => { const a = r.so(0, 2); return T(r, false, a, a === 0 ? r.so(1, 2) : a === 1 ? 2 : 1, true); }, congNguyen: (r) => T(r, true, 2, 0, false) },
  3: {
    tim: (r) => { const a = r.so(101, 4999), b = r.so(11, 499); return dien(`Điền số còn thiếu:\n? + ${tp(b, 1)} = ${tp(a + b * 10, 2)}`, tp(a, 2), ["Muốn tìm số hạng, lấy tổng trừ số hạng kia.", ...buocHangTP(a + b * 10, 2, b, 1, "−"), `${tp(a + b * 10, 2)} − ${tp(b, 1)} = ${boSo0(a, 2)}`]); },
    thuanTien: (r) => { const a = r.lap(() => r.so(11, 89), (x) => x % 10 !== 0), b = r.so(105, 990), c = r.chon([100, 200]) - a; return raSo(r, `Tính bằng cách thuận tiện:\n${tp(a, 1)} + ${tp(b, 2)} + ${tp(c, 1)} = ?`, tp((a + c) * 10 + b, 2), [[tp(a * 10 + b, 2), "Con còn một số chưa cộng."]], [`Nhóm ${tp(a, 1)} + ${tp(c, 1)} trước vì được số tròn.`, `${tp(a, 1)} + ${tp(c, 1)} = ${(a + c) / 10}`, `${(a + c) / 10} + ${tp(b, 2)} = ${tp((a + c) * 10 + b, 2)}`]); },
    loiVan: (r) => {
      // a là vật to hơn khi đề nói to, nhỏ; số liệu đã nhân 100
      const [a, b, de, dv] = r.chon<() => [number, number, string, string]>([
        () => { const a = r.so(350, 595), b = r.so(155, 295); return [a, b, `Con ngỗng nặng ${tp(a, 2)} kg, con gà nặng ${tp(b, 2)} kg. Cả hai con nặng bao nhiêu?`, "kg"]; },
        () => { const a = r.so(150, 480), b = r.so(105, 350); return [a, b, `Tấm vải xanh dài ${tp(a, 2)} m, tấm vải đỏ dài ${tp(b, 2)} m. Cả hai tấm dài bao nhiêu?`, "m"]; },
        () => { const a = r.so(505, 985), b = r.so(105, 395); return [a, b, `Can to đựng ${tp(a, 2)} lít nước, can nhỏ đựng ${tp(b, 2)} lít. Cả hai can đựng bao nhiêu nước?`, "lít"]; },
        () => { const a = r.so(255, 495), b = r.so(105, 245); return [a, b, `Túi gạo nặng ${tp(a, 2)} kg, túi đỗ nặng ${tp(b, 2)} kg. Cả hai túi nặng bao nhiêu?`, "kg"]; },
        () => { const a = r.so(505, 985), b = r.so(405, 895); return [a, b, `Buổi sáng cô đưa thư đi ${tp(a, 2)} km, buổi chiều đi ${tp(b, 2)} km. Cả hai buổi cô đi bao nhiêu ki-lô-mét?`, "km"]; },
        () => { const a = r.so(305, 595), b = r.so(115, 285); return [a, b, `Quả dưa hấu nặng ${tp(a, 2)} kg, quả bí nặng ${tp(b, 2)} kg. Cả hai quả nặng bao nhiêu?`, "kg"]; },
      ])();
      return raSo(r, de, tp(a + b, 2), [[tp(a + b + 100, 2), "Con kiểm tra lại phần nguyên."], [tp(Math.abs(a - b) || 1, 2), "Hỏi “cả hai” thì làm phép cộng."]], ["Hỏi cả hai thì làm phép cộng, đặt thẳng dấu phẩy.", ...buocHangTP(a, 2, b, 2, "+"), `${tp(a, 2)} + ${tp(b, 2)} = ${boSo0(a + b, 2)} (${dv})`], { donVi: dv });
    },
  },
});
