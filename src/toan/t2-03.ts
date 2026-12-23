import { ketLuan } from "./buoc-tinh";
import { type May, type Sai, dien, raSo, dungSai, noi, dienDau, boSinh, demNho, quenNho, truNguoc } from "./cong-cu";

/** Lời tính cộng từng hàng, từ phải sang trái: "8 + 7 = 15, viết 5 nhớ 1; 6 + 2 = 8, thêm 1 là 9, viết 9" */
export function buocCong(a: number, b: number): string {
  const ra: string[] = [];
  for (let nho = 0; a > 0 || b > 0; a = Math.floor(a / 10), b = Math.floor(b / 10)) {
    const x = a % 10, y = b % 10, t = x + y + nho, cuoi = a < 10 && b < 10;
    ra.push(`${x} + ${y} = ${x + y}${nho ? `, thêm 1 là ${t}` : ""}, viết ${cuoi || t < 10 ? t : `${t % 10} nhớ 1`}`);
    nho = t >= 10 ? 1 : 0;
  }
  return `${ra.join("; ")}.`;
}
/** Lời tính trừ từng hàng: "12 − 4 = 8, viết 8 nhớ 1; 2 thêm 1 là 3, 6 − 3 = 3, viết 3" */
export function buocTru(a: number, b: number): string {
  const ra: string[] = [], hieu = a - b;
  for (let nho = 0, i = 0; a > 0 || b > 0; a = Math.floor(a / 10), b = Math.floor(b / 10), i++) {
    const x = a % 10, y = (b % 10) + nho, muon = x < y, k = x - y + (muon ? 10 : 0), bo = i > 0 && Math.floor(hieu / 10 ** i) === 0; // số 0 đứng đầu hiệu thì không viết
    ra.push(`${nho ? `${y - 1} thêm 1 là ${y}, ` : ""}${muon ? x + 10 : x} − ${y} = ${k}${bo ? "" : `, viết ${k}`}${muon ? " nhớ 1" : ""}`);
    nho = muon ? 1 : 0;
  }
  return `${ra.join("; ")}.`;
}
const cong1 = (r: May) => r.lap(() => [r.so(5, 89), r.so(5, 89)], ([a, b]) => a + b <= 100 && demNho(a, b, "+").luot === 1 && a >= 10);
const tru1 = (r: May) => r.lap(() => [r.so(20, 99), r.so(4, 89)], ([a, b]) => a > b && demNho(a, b, "−").luot === 1);
const saiC = (a: number, b: number): Sai[] => [[quenNho(a, b), "Con quên nhớ 1 sang hàng chục."], [Math.abs(a - b), "Đây là phép cộng nhé."], [a + b + 10]];
const saiT = (a: number, b: number): Sai[] => [[truNguoc(a, b), "Không lấy số lớn trừ số bé ở từng hàng. Hàng đơn vị không đủ thì mượn 1 chục."], [a - b + 10, "Con quên trả 1 ở hàng chục."], [a + b, "Đây là phép trừ nhé."]];
// Cộng, trừ có nhớ trong phạm vi 100, nhớ một lượt
export default boSinh("T2-03", 100, {
  1: {
    cong20: (r) => { const a = r.so(3, 9), b = r.so(11 - a, 9); return raSo(r, `Tính:\n${a} + ${b} = ?`, a + b, [[a + b - 10, "Kết quả lớn hơn 10 nhé."], [a + b - 1, "Con đếm lại nhé."]], [`Tách ${b} thành ${10 - a} và ${b - 10 + a} để làm tròn 10.`, `${a} + ${10 - a} = 10, rồi 10 + ${a + b - 10} = ${a + b}`]); },
    tru20: (r) => { const a = r.so(11, 18), b = r.so(a - 9, 9); return raSo(r, `Tính:\n${a} − ${b} = ?`, a - b, [[b - (a - 10), "Con trừ ngược rồi."], [a - b + 1, "Con đếm lùi lại nhé."]], [`Trừ ${a - 10} để về 10, rồi trừ tiếp.`, `${a} − ${a - 10} = 10, rồi 10 − ${b - a + 10} = ${a - b}`]); },
    cong: (r) => { const [a, b] = cong1(r); return raSo(r, `Tính:\n${a} + ${b} = ?`, a + b, saiC(a, b), ["Cộng đơn vị trước. Nếu từ 10 trở lên thì nhớ 1 sang hàng chục.", buocCong(a, b), `${a} + ${b} = ${a + b}`], { hinh: { loai: "dat-tinh", a: `${a}`, b: `${b}`, phep: "+" } }); },
  },
  2: {
    cong: (r) => { const [a, b] = cong1(r); return raSo(r, `Tính:\n${a} + ${b} = ?`, a + b, saiC(a, b), ["Cộng đơn vị trước, nhớ 1 sang hàng chục.", buocCong(a, b), `${a} + ${b} = ${a + b}`]); },
    tru: (r) => { const [a, b] = tru1(r); return raSo(r, `Tính:\n${a} − ${b} = ?`, a - b, saiT(a, b), ["Hàng đơn vị không đủ trừ thì mượn 1 chục.", buocTru(a, b), `${a} − ${b} = ${a - b}`], { hinh: { loai: "dat-tinh", a: `${a}`, b: `${b}`, phep: "−" } }); },
    dungSai: (r) => { const [a, b] = cong1(r), dung = r.co(), v = dung ? a + b : quenNho(a, b); return dungSai(`Đúng hay sai?\n${a} + ${b} = ${v}`, dung, ["Con tự đặt tính lại, chú ý có nhớ.", buocCong(a, b), `${a} + ${b} = ${a + b}, nên câu này ${dung ? "đúng" : "sai"}.`]); },
  },
  3: {
    tim: (r) => { const [a, b] = tru1(r); return dien(`Điền số còn thiếu:\n? + ${b} = ${a}`, a - b, [`Từ ${a} bớt đi ${b} thì ra số cần tìm.`, buocTru(a, b), `${a} − ${b} = ${a - b}`], { sai: [[a + b, "Con làm phép trừ nhé."], [truNguoc(a, b), "Hàng đơn vị không đủ trừ thì mượn 1 chục."]] }); },
    timBiTru: (r) => { const [a, b] = cong1(r); return dien(`Điền số còn thiếu:\n? − ${b} = ${a}`, a + b, [`Số đó bớt ${b} thì còn ${a}. Lấy ${a} cộng lại ${b}.`, buocCong(a, b), `${a} + ${b} = ${a + b}`], { sai: [[Math.abs(a - b), "Con làm phép cộng nhé."], [quenNho(a, b), "Con quên nhớ 1 sang hàng chục."]] }); },
    soSanh: (r) => { const [a, b] = cong1(r), c = r.lap(() => r.chon([a + b, a + b - 10, a + b + 10, a + b - 1]), (x) => x <= 100); return dienDau(`${a} + ${b}`, `${c}`, a + b - c, ["Tính bên trái trước rồi so sánh.", buocCong(a, b), `${a} + ${b} = ${a + b}. So sánh ${a + b} với ${c}.`, ketLuan(a + b, c, `${a} + ${b}`, `${c}`)]); },
    noiPhep: (r) => { const [a, b] = tru1(r), [c, d] = r.lap(() => cong1(r), ([x, y]) => x + y !== a - b), [e, f] = r.lap(() => tru1(r), ([x, y]) => x - y !== a - b && x - y !== c + d); const cap = [[`${a} − ${b}`, `${a - b}`], [`${c} + ${d}`, `${c + d}`], [`${e} − ${f}`, `${e - f}`]] as const; return noi(r, "Nối phép tính với kết quả đúng.", cap, ["Tính từng phép, chú ý có nhớ.", cap.map(([x, y]) => `${x} = ${y}`).join("; ")]); },
  },
});
