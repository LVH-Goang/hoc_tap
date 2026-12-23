import { ketLuan } from "./buoc-tinh";
import { type May, dien, raSo, dienDau, boSinh, demNho } from "./cong-cu";

const congKN = (r: May, tu = 10, den = 89, b1 = 10) => r.lap(() => [r.so(tu, den), r.so(b1, 89)], ([a, b]) => a + b <= 99 && demNho(a, b, "+").luot === 0);
const truKN = (r: May, b1 = 10) => r.lap(() => [r.so(20, 99), r.so(b1, 89)], ([a, b]) => a > b && demNho(a, b, "−").luot === 0);
// Cộng, trừ trong phạm vi 100, không nhớ
export default boSinh("T1-05", 100, {
  1: {
    congChuc: (r) => { const a = r.so(1, 8), b = r.so(1, 9 - a), k = (a + b) * 10; return raSo(r, `Tính:\n${a * 10} + ${b * 10} = ?`, k, [[a + b, "Con nhớ đây là số chục nhé."]], [`${a} chục cộng ${b} chục là mấy chục?`, `${a * 10} + ${b * 10} = ${k}`]); },
    truChuc: (r) => { const a = r.so(2, 9), b = r.so(1, a - 1), k = (a - b) * 10; return raSo(r, `Tính:\n${a * 10} − ${b * 10} = ?`, k, [[a - b, "Con nhớ đây là số chục nhé."], [(a + b) * 10, "Dấu − là bớt đi nhé."]], [`${a} chục bớt ${b} chục là mấy chục?`, `${a * 10} − ${b * 10} = ${k}`]); },
    congLe: (r) => { const c = r.so(1, 8), d = r.so(1, 8), b = r.so(1, 9 - d), a = c * 10 + d; return raSo(r, `Tính:\n${a} + ${b} = ?`, a + b, [[a + b * 10, `${b} là đơn vị, con cộng vào số đơn vị nhé.`]], ["Cộng đơn vị với đơn vị, giữ nguyên số chục.", `${d} + ${b} = ${d + b}, giữ nguyên ${c} chục.`, `${a} + ${b} = ${a + b}`]); },
  },
  2: {
    cong: (r) => { const [a, b] = congKN(r); return raSo(r, `Tính:\n${a} + ${b} = ?`, a + b, [[a + b - 10, "Con cộng lại hàng chục nhé."], [Math.abs(a - b), "Dấu + là gộp lại."]], ["Cộng đơn vị trước, rồi cộng chục.", `${a % 10} + ${b % 10} = ${(a + b) % 10}; ${Math.floor(a / 10)} + ${Math.floor(b / 10)} = ${Math.floor((a + b) / 10)}`, `${a} + ${b} = ${a + b}`], { hinh: { loai: "dat-tinh", a: `${a}`, b: `${b}`, phep: "+" } }); },
    tru: (r) => { const [a, b] = truKN(r); return raSo(r, `Tính:\n${a} − ${b} = ?`, a - b, [[a - b + 10, "Con trừ lại hàng chục nhé."], [a + b, "Dấu − là bớt đi."]], ["Trừ đơn vị trước, rồi trừ chục.", `${a % 10} − ${b % 10} = ${(a - b) % 10}; ${Math.floor(a / 10)} − ${Math.floor(b / 10)} = ${Math.floor((a - b) / 10)}`, `${a} − ${b} = ${a - b}`], { hinh: { loai: "dat-tinh", a: `${a}`, b: `${b}`, phep: "−" } }); },
    truLe: (r) => { const [a, b] = r.lap(() => [r.so(21, 99), r.so(1, 9)], ([x, y]) => x % 10 >= y); return raSo(r, `Tính:\n${a} − ${b} = ?`, a - b, [[a - b * 10, `${b} là đơn vị, con trừ ở số đơn vị nhé.`]], ["Trừ ở số đơn vị, giữ nguyên số chục.", `${a % 10} − ${b} = ${(a % 10) - b}, giữ nguyên ${Math.floor(a / 10)} chục.`, `${a} − ${b} = ${a - b}`]); },
  },
  3: {
    timCong: (r) => { const [a, b] = congKN(r); return dien(`Điền số còn thiếu:\n${a} + ? = ${a + b}`, b, [`Từ ${a} thêm bao nhiêu để được ${a + b}?`, `${a + b} − ${a} = ${b}`], { sai: [[a + b, "Con tìm số thêm vào nhé."]] }); },
    soSanh: (r) => { const [a, b] = congKN(r), c = r.chon([a + b, a + b - 10, a + b + 1]); return dienDau(`${a} + ${b}`, `${c}`, a + b - c, ["Tính bên trái trước rồi so sánh.", `${a} + ${b} = ${a + b}. So sánh ${a + b} với ${c}.`, ketLuan(a + b, c, `${a} + ${b}`, `${c}`)]); },
    baSo: (r) => { const [a, b, c] = r.lap(() => [r.so(10, 60), r.so(10, 30), r.so(1, 9)], ([x, y, z]) => (x % 10) + (y % 10) + z <= 9 && x + y + z <= 99); return raSo(r, `Tính:\n${a} + ${b} + ${c} = ?`, a + b + c, [[a + b, "Con còn một số chưa cộng."]], ["Tính lần lượt từ trái sang phải.", `${a} + ${b} = ${a + b}`, `${a + b} + ${c} = ${a + b + c}`]); },
  },
});
