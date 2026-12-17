import { raSo, dienDau, boSinh } from "./cong-cu";

const R1 = "Có nhân, chia và cộng, trừ thì làm nhân, chia trước.", R2 = "Có dấu ngoặc thì làm trong ngoặc trước.", R3 = "Chỉ có cộng, trừ hoặc chỉ có nhân, chia thì làm từ trái sang phải.";
// Biểu thức không quá hai phép tính, có dấu ngoặc
export default boSinh("T3-07", 100000, {
  1: {
    traiPhai: (r) => { const a = r.so(30, 90), b = r.so(5, 25), c = r.so(2, 20); return raSo(r, `Tính:\n${a} − ${b} + ${c} = ?`, a - b + c, [[a - b - c, "Con làm lần lượt: trừ trước, rồi cộng."], [a - b, "Con còn chưa cộng số cuối."]], [R3, `${a} − ${b} = ${a - b}`, `${a - b} + ${c} = ${a - b + c}`]); },
    nhanChia: (r) => { const b = r.so(2, 9), k = r.so(2, 9), c = r.so(2, 9); return raSo(r, `Tính:\n${b * k} : ${b} × ${c} = ?`, k * c, [[k, "Con còn phép nhân nữa."], [k + c, "Phép tính thứ hai là nhân."]], [R3, `${b * k} : ${b} = ${k}`, `${k} × ${c} = ${k * c}`]); },
  },
  2: {
    congNhan: (r) => { const a = r.so(5, 60), b = r.so(2, 9), c = r.so(2, 9); return raSo(r, `Tính:\n${a} + ${b} × ${c} = ?`, a + b * c, [[(a + b) * c, R1], [a + b + c, "Dấu × là phép nhân."]], [R1, `${b} × ${c} = ${b * c}`, `${a} + ${b * c} = ${a + b * c}`]); },
    truChia: (r) => { const b = r.so(2, 9), k = r.so(2, 9), a = r.so(20, 90); return raSo(r, `Tính:\n${a} − ${b * k} : ${b} = ?`, a - k, [...(a > b * k && (a - b * k) % b === 0 ? [[(a - b * k) / b, R1] as const] : []), [a + k, "Dấu thứ nhất là dấu trừ."], [k, "Con còn phép trừ nữa."]], [R1, `${b * k} : ${b} = ${k}`, `${a} − ${k} = ${a - k}`]); },
    ngoac: (r) => { const a = r.so(5, 40), b = r.so(2, 20), c = r.so(2, 9); return raSo(r, `Tính:\n(${a} + ${b}) × ${c} = ?`, (a + b) * c, [[a + b * c, R2], [a + b + c, "Ngoài ngoặc là phép nhân."]], [R2, `${a} + ${b} = ${a + b}`, `${a + b} × ${c} = ${(a + b) * c}`]); },
  },
  3: {
    ngoacTru: (r) => { const c = r.so(5, 40), b = r.so(c + 2, 80), a = r.so(b + 3, 200); return raSo(r, `Tính:\n${a} − (${b} − ${c}) = ?`, a - (b - c), [[a - b - c, R2], [a - b, "Con chưa dùng hết các số."]], [R2, `${b} − ${c} = ${b - c}`, `${a} − ${b - c} = ${a - b + c}`]); },
    ngoacChia: (r) => { const c = r.so(2, 9), k = r.so(5, 40), t = c * k, b = r.so(1, t - 1), a = t - b; return raSo(r, `Tính:\n(${a} + ${b}) : ${c} = ?`, k, [[t, "Con còn phép chia nữa."]], [R2, `${a} + ${b} = ${t}`, `${t} : ${c} = ${k}`]); },
    soSanh: (r) => { 
      const a = r.so(3, 20), b = r.so(2, 15), c = r.so(2, 6), t = a + b + c + r.so(1, 30);
      const cap = r.chon([
        [[`(${a} + ${b}) × ${c}`, (a + b) * c], [`${a} + ${b} × ${c}`, a + b * c]],
        [[`${t} − (${a} + ${c})`, t - a - c], [`${t} − ${a} − ${c}`, t - a - c]],
        [[`${t} − (${a} + ${c})`, t - a - c], [`${t} − ${a} + ${c}`, t - a + c]],
      ] as [string, number][][]), [x, y] = r.xao(cap);
      return dienDau(x[0], y[0], x[1] - y[1], ["Tính từng bên. Bên có ngoặc thì làm trong ngoặc trước.", `Bên trái bằng ${x[1]}, bên phải bằng ${y[1]}.`]);
    },
  },
});
