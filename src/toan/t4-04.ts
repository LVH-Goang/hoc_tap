import { vs, dien, raSo, boSinh } from "./cong-cu";

// Tính chất phép tính và biểu thức chữ
export default boSinh("T4-04", 999999, {
  1: {
    giaoHoan: (r) => { const a = r.so(12, 480), b = r.lap(() => r.so(3, 90), (x) => x !== a), nhan = r.co(), p = nhan ? "×" : "+"; return raSo(r, `Không cần tính, điền số còn thiếu:\n${a} ${p} ${b} = ${b} ${p} ?`, a, [[b, "Số này đã có ở bên phải rồi."], [nhan ? a * b : a + b, "Đó là kết quả. Con chỉ cần tìm số còn thiếu."]], [`Đổi chỗ hai số trong phép ${nhan ? "nhân" : "cộng"} thì kết quả không đổi.`, `${a} ${p} ${b} = ${b} ${p} ${a}`]); },
    thayChu: (r) => { const a = r.so(3, 40), b = r.so(10, 90), c = r.chon(["a", "m", "x"]), cong = r.co(); return raSo(r, `Tính giá trị của biểu thức ${b + a} ${cong ? "+" : "−"} ${c} với ${c} = ${a}.`, cong ? b + a + a : b, [[cong ? b : b + 2 * a, "Con xem lại dấu phép tính."]], [`Thay chữ ${c} bằng số ${a} rồi tính.`, `${b + a} ${cong ? "+" : "−"} ${a} = ${cong ? b + 2 * a : b}`]); },
  },
  2: {
    ketHop: (r) => { const [x, y] = r.chon([[25, 4], [50, 2], [5, 20], [125, 8], [2, 500]]), a = r.so(3, 89); return raSo(r, `Tính bằng cách thuận tiện:\n${x} × ${a} × ${y} = ?`, x * y * a, [[x * a + y, "Cả hai đều là phép nhân."], [x * y * a / 10, "Con đếm lại số chữ số 0."]], [`Nhóm ${x} × ${y} trước vì được số tròn.`, `${x} × ${y} = ${vs(x * y)}`, `${vs(x * y)} × ${a} = ${vs(x * y * a)}`]); },
    thayChu2: (r) => { const a = r.so(2, 30), k = r.so(3, 9), b = r.so(5, 90), c = r.chon(["a", "n", "b"]); return raSo(r, `Tính giá trị của biểu thức ${k} × ${c} + ${b} với ${c} = ${a}.`, k * a + b, [[k * (a + b), "Nhân trước, cộng sau nhé."], [k + a + b, `Giữa ${k} và ${c} là phép nhân.`], [Number(`${k}${a}`) + b, `${k} × ${c} là phép nhân, không phải viết liền.`]], [`Thay ${c} bằng ${a}, tính phép nhân trước.`, `${k} × ${a} + ${b} = ${k * a} + ${b} = ${k * a + b}`]); },
    tongNhom: (r) => { const a = r.so(11, 89), t = r.chon([100, 200, 1000]), b = r.so(105, 890); return raSo(r, `Tính bằng cách thuận tiện:\n${a} + ${b} + ${t - a} = ?`, t + b, [[a + b, "Con còn một số chưa cộng."], [t + b - 100, "Con cộng lại nhé."]], [`Nhóm ${a} + ${t - a} trước vì được số tròn.`, `${a} + ${t - a} = ${vs(t)}`, `${vs(t)} + ${b} = ${vs(t + b)}`]); },
  },
  3: {
    phanPhoi: (r) => { const t = r.chon([10, 100]), a = r.so(t === 10 ? 2 : 11, t - (t === 10 ? 2 : 11)), k = r.so(12, 89); return raSo(r, `Tính bằng cách thuận tiện:\n${k} × ${a} + ${k} × ${t - a} = ?`, k * t, [[k * t * 2, `Số ${k} chỉ lấy một lần.`], [k * a + t - a, "Con còn phép nhân ở phía sau."]], [`Cả hai tích đều có thừa số ${k}.`, `${k} × (${a} + ${t - a}) = ${k} × ${t} = ${vs(k * t)}`]); },
    dienPP: (r) => { const a = r.so(12, 60), b = r.so(3, 20), c = r.so(3, 20); return dien(`Không cần tính, điền số còn thiếu:\n${a} × (${b} + ${c}) = ${a} × ${b} + ? × ${c}`, a, ["Nhân một số với một tổng: nhân số đó với từng số hạng rồi cộng lại.", `${a} × (${b} + ${c}) = ${a} × ${b} + ${a} × ${c}`]); },
    haiChu: (r) => { const a = r.so(20, 90), [b, c] = r.lap(() => [r.so(2, 9), r.so(2, 9)], ([x, y]) => x !== 2 || y !== 2); return raSo(r, `Tính giá trị của biểu thức a + b × c với a = ${a}, b = ${b}, c = ${c}.`, a + b * c, [[(a + b) * c, "Nhân trước, cộng sau nhé."], [a + b + c, "Giữa b và c là phép nhân."]], ["Thay chữ bằng số, tính phép nhân trước.", `${a} + ${b} × ${c} = ${a} + ${b * c} = ${a + b * c}`]); },
  },
});
