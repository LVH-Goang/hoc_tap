import { ketLuan } from "./buoc-tinh";
import { buocCong, buocTru } from "./t2-03";
import { vs, type May, dien, raSo, dienDau, boSinh, demNho, quenNho, truNguoc } from "./cong-cu";

/** Có nhớ một hoặc hai lượt, không nhớ ở hai hàng liền nhau */
const nhoVua = (a: number, b: number, phep: "+" | "−") => { const { luot, lienTiep } = demNho(a, b, phep); return luot >= 1 && luot <= 2 && !lienTiep; };
const cap = (r: May, cong: boolean, tu: number, den: number) => r.lap(() => [r.so(tu, den), r.so(Math.floor(tu / 10), den)], ([a, b]) => (cong ? a + b <= 100000 : a - b > 99) && nhoVua(a, b, cong ? "+" : "−"));
const tinh = (r: May, cong: boolean, tu: number, den: number, hinh: boolean) => {
  const [a, b] = cap(r, cong, tu, den), k = cong ? a + b : a - b, p = cong ? "+" : "−";
  return raSo(r, `Tính:\n${vs(a)} ${p} ${vs(b)} = ?`, k, [[cong ? quenNho(a, b) : truNguoc(a, b), cong ? "Con quên nhớ 1 sang hàng bên trái." : "Không đủ trừ thì mượn 1, đừng trừ ngược."], [cong ? k + 1000 : k + 100, "Con kiểm tra lại từng hàng nhé."], [cong ? k - 10 : k + 10, "Con kiểm tra lại hàng chục nhé."]],
    [cong ? "Đặt các hàng thẳng cột, cộng từ phải sang trái, có nhớ." : "Đặt các hàng thẳng cột, trừ từ phải sang trái, không đủ thì mượn 1.", cong ? buocCong(a, b) : buocTru(a, b), `${vs(a)} ${p} ${vs(b)} = ${vs(k)}`], hinh ? { hinh: { loai: "dat-tinh", a: vs(a), b: vs(b), phep: p } } : {});
};
// Cộng, trừ đến 5 chữ số
export default boSinh("T3-03", 100000, {
  1: { cong4: (r) => tinh(r, true, 1000, 9999, true), tru4: (r) => tinh(r, false, 1000, 9999, true), tronNghin: (r) => { const a = r.so(2, 50), b = r.so(1, a - 1), cong = r.co(), k = cong ? a + b : a - b; return raSo(r, `Tính:\n${vs(a * 1000)} ${cong ? "+" : "−"} ${vs(b * 1000)} = ?`, k * 1000, [[k * 100, "Con đếm lại số chữ số 0."], [(cong ? a - b : a + b) * 1000, "Con nhìn lại dấu phép tính."]], [`${a} nghìn ${cong ? "cộng" : "trừ"} ${b} nghìn là mấy nghìn?`, `${vs(a * 1000)} ${cong ? "+" : "−"} ${vs(b * 1000)} = ${vs(k * 1000)}`]); } },
  2: { cong5: (r) => tinh(r, true, 10000, 79999, true), tru5: (r) => tinh(r, false, 10000, 99999, true), cong5Ngang: (r) => tinh(r, true, 10000, 79999, false) },
  3: {
    timHang: (r) => { const [a, b] = cap(r, false, 10000, 99999); return dien(`Điền số còn thiếu:\n? + ${vs(b)} = ${vs(a)}`, a - b, ["Muốn tìm số hạng, lấy tổng trừ số hạng kia.", buocTru(a, b), `${vs(a)} − ${vs(b)} = ${vs(a - b)}`], { sai: [[a + b, "Con làm phép trừ nhé."], [truNguoc(a, b), "Không đủ trừ thì mượn 1."]] }); },
    timBiTru: (r) => { const [a, b] = cap(r, true, 10000, 59999); return dien(`Điền số còn thiếu:\n? − ${vs(b)} = ${vs(a)}`, a + b, ["Muốn tìm số bị trừ, lấy hiệu cộng số trừ.", buocCong(a, b), `${vs(a)} + ${vs(b)} = ${vs(a + b)}`], { sai: [[quenNho(a, b), "Con quên nhớ 1 rồi."]] }); },
    soSanh: (r) => { const [a, b] = cap(r, true, 1000, 40000), c = r.lap(() => r.chon([a + b, quenNho(a, b), a + b + 100, a + b - 1]), (x) => x > 0 && x <= 100000); return dienDau(`${vs(a)} + ${vs(b)}`, vs(c), a + b - c, ["Tính bên trái trước rồi so sánh.", buocCong(a, b), `${vs(a)} + ${vs(b)} = ${vs(a + b)}. So sánh với ${vs(c)}.`, ketLuan(a + b, c, `${vs(a)} + ${vs(b)}`, vs(c))]); },
  },
});
