import { type May, vs, dien, raSo, noi, boSinh } from "./cong-cu";
import { docChu } from "./doc-so";

const tach = (n: number) => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
const so3 = (r: May) => r.lap(() => r.so(101, 999), (n) => { const [a, b, c] = tach(n); return a !== b && b !== c && a !== c; });
// Số đến 1000: trăm, chục, đơn vị, tia số
export default boSinh("T2-01", 1000, {
  1: {
    khoi: (r) => { const n = r.so(1, 4) * 100 + r.so(0, 9) * 10 + r.so(1, 9), [a, b, c] = tach(n); return raSo(r, "Hình này là số nào?", n, [[a * 100 + c * 10 + b, "Thanh dài là chục, ô nhỏ là đơn vị."], [a * 10 + b, "Con đếm đủ trăm, chục và đơn vị nhé."]], ["Tấm to là 1 trăm, thanh dài là 1 chục, ô nhỏ là 1 đơn vị.", `${a} trăm, ${b} chục, ${c} đơn vị là ${n}.`], { hinh: { loai: "khoi-so", tram: a, chuc: b, donVi: c } }); },
    viet: (r) => { const n = r.so(101, 999), [a, b, c] = tach(n); return raSo(r, `Số “${docChu(n)}” viết là gì?`, n, [[a * 100 + c * 10 + b, "Con xem lại hàng chục và hàng đơn vị."], [a * 10 + b, "Số này có ba chữ số nhé."]], ["Viết lần lượt: trăm, chục, đơn vị.", `“${docChu(n)}” viết là ${n}.`]); },
    hang: (r) => { const n = so3(r), t = tach(n), i = r.so(0, 2), H = ["trăm", "chục", "đơn vị"]; return raSo(r, `Trong số ${n}, chữ số hàng ${H[i]} là chữ số nào?`, t[i], [[t[(i + 1) % 3], "Từ trái sang phải là trăm, chục, đơn vị."], [t[(i + 2) % 3], "Từ trái sang phải là trăm, chục, đơn vị."]], ["Từ trái sang phải là hàng trăm, hàng chục, hàng đơn vị.", `Hàng ${H[i]} của ${n} là ${t[i]}.`]); },
  },
  2: {
    ghep: (r) => { const n = so3(r), [a, b, c] = tach(n); return raSo(r, `${a} trăm, ${b} chục, ${c} đơn vị là số nào?`, n, [[a * 100 + c * 10 + b, "Con viết chục trước, đơn vị sau."], [a + b + c, "Con viết các chữ số liền nhau, không cộng lại."]], ["Viết lần lượt trăm, chục, đơn vị.", `Số đó là ${n}.`]); },
    lienKe: (r) => { const n = r.so(101, 999), sau = r.co(); return raSo(r, `Số liền ${sau ? "sau" : "trước"} của ${n} là số nào?`, sau ? n + 1 : n - 1, [[sau ? n - 1 : n + 1, sau ? "Liền sau là thêm 1." : "Liền trước là bớt 1."]], [sau ? "Số liền sau hơn số đã cho 1 đơn vị." : "Số liền trước kém số đã cho 1 đơn vị.", sau ? `${n} + 1 = ${vs(n + 1)}` : `${n} − 1 = ${n - 1}`]); },
    tiaSo: (r) => { const b = r.chon([10, 100]), tu = b === 100 ? 0 : r.so(1, 8) * 100, i = r.so(1, 5), k = tu + b * i; return raSo(r, "Dấu hỏi ở chỗ số nào?", k, [[tu + i, `Mỗi vạch hơn nhau ${b} nhé.`]], [`Mỗi vạch hơn vạch trước ${b}.`, `${k - b} thêm ${b} là ${k}.`], { hinh: { loai: "tia-so", tu, buoc: b, soVach: 7, danhDau: i } }); },
  },
  3: {
    tachTong: (r) => { const n = so3(r), p = [Math.floor(n / 100) * 100, (Math.floor(n / 10) % 10) * 10, n % 10], i = r.lap(() => r.so(0, 2), (x) => p[x] > 0); return dien(`Điền số còn thiếu:\n${n} = ${p.map((x, k) => (k === i ? "?" : x)).join(" + ")}`, p[i], ["Tách số thành trăm, chục, đơn vị.", `${n} = ${p.join(" + ")}`], { sai: [[p[i] / 10 ** (2 - i), "Chữ số này đứng ở hàng lớn hơn, con thêm chữ số 0."]] }); },
    day: (r) => { const b = r.chon([1, 10, 100]), a = b === 100 ? r.so(100, 500) : r.so(100, 900), i = r.so(1, 3), d = [0, 1, 2, 3, 4].map((k) => a + k * b); return dien(`Điền số còn thiếu:\n${d.map((x, k) => (k === i ? "?" : x)).join(", ")}`, d[i], [`Mỗi số hơn số đứng trước ${b}.`, `${d[i - 1]} + ${b} = ${d[i]}`]); },
    noiDoc: (r) => { const a = r.so(1, 9), b = r.lap(() => r.so(1, 9), (x) => x !== a), ds = [a * 100 + b, a * 100 + b * 10, b * 100 + a * 10]; return noi(r, "Nối số với cách đọc.", ds.map((n) => [`${n}`, docChu(n)] as const), ["Chữ số 0 ở hàng chục đọc là “linh”.", ds.map((n) => `${n}: ${docChu(n)}`).join("; ")]); },
  },
});
