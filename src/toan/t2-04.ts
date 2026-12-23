import { ketLuan } from "./buoc-tinh";
import { buocCong, buocTru } from "./t2-03";
import { vs, type May, dien, raSo, dungSai, dienDau, boSinh, demNho, quenNho, truNguoc } from "./cong-cu";

const congN = (r: May, luot: number) => r.lap(() => [r.so(101, 899), r.so(101, 899)], ([a, b]) => a + b <= 1000 && demNho(a, b, "+").luot === luot);
const truN = (r: May, luot: number) => r.lap(() => [r.so(201, 999), r.so(101, 899)], ([a, b]) => a > b && demNho(a, b, "−").luot === luot);
const C = (r: May, luot: number, hinh: boolean) => { const [a, b] = congN(r, luot); return raSo(r, `Tính:\n${a} + ${b} = ?`, a + b, [[quenNho(a, b), "Con quên nhớ 1 sang hàng bên trái."], [a + b + 100, "Con cộng lại hàng trăm nhé."], [a + b - 10, "Con cộng lại hàng chục nhé."]], [luot ? "Cộng từ phải sang trái, nhớ 1 khi tổng từ 10 trở lên." : "Cộng từ phải sang trái: đơn vị, chục, trăm.", buocCong(a, b), `${a} + ${b} = ${a + b}`], hinh ? { hinh: { loai: "dat-tinh", a: `${a}`, b: `${b}`, phep: "+" } } : {}); };
const Tr = (r: May, luot: number, hinh: boolean) => { const [a, b] = truN(r, luot); return raSo(r, `Tính:\n${a} − ${b} = ?`, a - b, [[truNguoc(a, b), "Không đủ trừ thì mượn 1 ở hàng bên trái, đừng trừ ngược."], [a - b + 100, "Con trừ lại hàng trăm nhé."], [a - b + 10, luot ? "Con quên trả 1 rồi." : "Con trừ lại hàng chục nhé."]], [luot ? "Trừ từ phải sang trái, không đủ thì mượn 1." : "Trừ từ phải sang trái: đơn vị, chục, trăm.", buocTru(a, b), `${a} − ${b} = ${a - b}`], hinh ? { hinh: { loai: "dat-tinh", a: `${a}`, b: `${b}`, phep: "−" } } : {}); };
// Cộng, trừ trong phạm vi 1000, nhớ không quá một lượt
export default boSinh("T2-04", 1000, {
  1: { cong: (r) => C(r, 0, true), tru: (r) => Tr(r, 0, true), tronTram: (r) => { const a = r.so(1, 8), b = r.so(1, 9 - a); return raSo(r, `Tính:\n${a * 100} + ${b * 100} = ?`, (a + b) * 100, [[a + b, "Đây là số trăm nhé."], [(a + b) * 10, "Đây là số trăm nhé."]], [`${a} trăm cộng ${b} trăm là mấy trăm?`, `${a * 100} + ${b * 100} = ${(a + b) * 100}`]); } },
  2: { congNho: (r) => C(r, 1, true), truNho: (r) => Tr(r, 1, true), congNhoKhongHinh: (r) => C(r, 1, false) },
  3: {
    tim: (r) => { const [a, b] = truN(r, 1); return dien(`Điền số còn thiếu:\n${b} + ? = ${a}`, a - b, [`Từ ${a} bớt đi ${b} thì ra số cần tìm.`, buocTru(a, b), `${a} − ${b} = ${a - b}`], { sai: [[truNguoc(a, b), "Không đủ trừ thì mượn 1 ở hàng bên trái."]] }); },
    dungSai: (r) => { const [a, b] = truN(r, 1), dung = r.co(), v = dung ? a - b : truNguoc(a, b); return dungSai(`Đúng hay sai?\n${a} − ${b} = ${v}`, dung, ["Con tự đặt tính lại, chú ý có nhớ.", buocTru(a, b), `${a} − ${b} = ${a - b}, nên câu này ${dung ? "đúng" : "sai"}.`]); },
    soSanh: (r) => { const [a, b] = congN(r, 1), c = r.lap(() => r.chon([a + b, quenNho(a, b), a + b + 10, a + b - 100]), (x) => x <= 1000 && x > 0); return dienDau(`${a} + ${b}`, vs(c), a + b - c, ["Tính bên trái trước rồi so sánh.", buocCong(a, b), `${a} + ${b} = ${vs(a + b)}. So sánh với ${vs(c)}.`, ketLuan(a + b, c, `${a} + ${b}`, vs(c))]); },
  },
});
