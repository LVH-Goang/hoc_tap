import { boSinh, dien, dienDau, dungSai, noi, raSo, vs, demNho, type May } from "./cong-cu";
import { ketLuan } from "./buoc-tinh";

type So = { a: number; b: number; phep: "+" | "−"; c: number };
const lam = (a: number, b: number, phep: "+" | "−"): So => ({ a, b, phep, c: phep === "+" ? a + b : a - b });

/** Tròn trăm, kết quả không quá 1000 */
const tramCong = (r: May) => { const t = r.so(3, 10), a = r.so(1, t - 1); return lam(a * 100, (t - a) * 100, "+"); };
const tramTru = (r: May) => { const t = r.so(3, 10), a = r.so(1, t - 1); return lam(t * 100, a * 100, "−"); };
/** Hai số tròn chục qua 100: 80 + 50, 130 − 50 */
const chucCongQua = (r: May) => { const [a, b] = r.lap(() => [r.so(2, 9), r.so(2, 9)], ([x, y]) => x + y >= 10); return lam(a * 10, b * 10, "+"); };
const chucTruQua = (r: May) => { const { a, b, c } = chucCongQua(r); return lam(c, a === b || r.co() ? a : b, "−"); };
/** Số tròn chục có ba chữ số, không nhớ cho dễ nhẩm */
const chucLon = (r: May, phep: "+" | "−") => {
  const [a, b] = r.lap(() => [r.so(11, 89) * 10, r.so(2, 45) * 10], ([x, y]) => x % 100 !== 0 && (phep === "+" ? x + y <= 1000 : x > y) && demNho(x, y, phep).luot === 0);
  return lam(a, b, phep);
};

/** Câu nhẩm: tính theo trăm hoặc theo chục */
const nham = (r: May, x: So) => {
  const { a, b, phep, c } = x, tram = a % 100 === 0 && b % 100 === 0, don = tram ? 100 : 10, ten2 = tram ? "trăm" : "chục";
  return raSo(r, `Tính nhẩm:\n${vs(a)} ${phep} ${vs(b)} = ?`, c, [[c / don, `Đó là số ${ten2}. Con viết đủ số nhé.`], [phep === "+" ? Math.abs(a - b) : a + b, `Con xem lại dấu ${phep === "+" ? "cộng" : "trừ"} nhé.`], [c + don, `Con đếm lại số ${ten2} nhé.`], [c - don, `Con đếm lại số ${ten2} nhé.`]],
    [`Nhẩm theo ${ten2}.`, `${a / don} ${ten2} ${phep} ${b / don} ${ten2} = ${c / don} ${ten2}`, `${vs(a)} ${phep} ${vs(b)} = ${vs(c)}`]);
};

const LOI = [
  ["Trại cá có", "con cá", "thêm", "người ta thả thêm"],
  ["Kho có", "bao gạo", "thêm", "xe chở đến thêm"],
  ["Vườn có", "cây cam", "thêm", "bác trồng thêm"],
  ["Cửa hàng có", "quyển vở", "bớt", "đã bán"],
  ["Thư viện có", "quyển sách", "bớt", "đã cho mượn"],
  ["Trại gà có", "con gà", "bớt", "đã bán"],
] as const;

// Tính nhẩm số tròn chục, tròn trăm trong phạm vi 1000
export default boSinh("T2-14", 1000, {
  1: {
    tramCong: (r) => nham(r, tramCong(r)),
    tramTru: (r) => nham(r, tramTru(r)),
    demTram: (r) => {
      const { a, b, phep, c } = r.co() ? tramCong(r) : tramTru(r);
      return raSo(r, `${a / 100} trăm ${phep} ${b / 100} trăm = ? trăm`, c / 100, [[c, "Đề hỏi mấy trăm, con ghi số trăm thôi."], [phep === "+" ? Math.abs(a - b) / 100 : (a + b) / 100, "Con xem lại dấu nhé."]],
        ["Đếm theo từng trăm như đếm đơn vị.", `${a / 100} trăm ${phep} ${b / 100} trăm = ${c / 100} trăm`]);
    },
  },
  2: {
    chucCong: (r) => nham(r, chucCongQua(r)),
    chucTru: (r) => nham(r, chucTruQua(r)),
    lonCong: (r) => nham(r, chucLon(r, "+")),
    lonTru: (r) => nham(r, chucLon(r, "−")),
    dungSai: (r) => {
      const { a, b, phep, c } = chucLon(r, r.chon(["+", "−"] as const)), dung = r.co();
      const viet = dung ? c : r.lap(() => c + r.chon([-100, -10, 10, 100]), (x) => x > 0 && x <= 1000);
      return dungSai(`Đúng hay sai?\n${vs(a)} ${phep} ${vs(b)} = ${vs(viet)}`, dung, ["Con nhẩm theo chục rồi so.", `${vs(a)} ${phep} ${vs(b)} = ${vs(c)}, nên câu này ${dung ? "đúng" : "sai"}.`]);
    },
  },
  3: {
    tim: (r) => {
      const { a, b, c } = tramCong(r);
      return dien(`Điền số còn thiếu:\n${vs(a)} + ? = ${vs(c)}`, b, [`Từ ${vs(a)} cần thêm mấy trăm để được ${vs(c)}?`, `${vs(c)} − ${vs(a)} = ${vs(b)}`], { sai: [[a + c, "Con tìm số thêm vào."]] });
    },
    timBiTru: (r) => {
      const { a, b, c } = chucLon(r, "−");
      return dien(`Điền số còn thiếu:\n? − ${vs(b)} = ${vs(c)}`, a, [`Số nào bớt đi ${vs(b)} thì còn ${vs(c)}?`, `${vs(c)} + ${vs(b)} = ${vs(a)}`], { sai: [[Math.abs(c - b), "Con gộp phần còn lại với phần đã bớt."]] });
    },
    loiVan: (r) => {
      const [dau, vat, kieu, viec] = r.chon(LOI), c = kieu === "thêm" ? chucLon(r, "+") : chucLon(r, "−");
      const de = `${dau} ${vs(c.a)} ${vat}, ${viec} ${vs(c.b)} ${vat}. ${kieu === "thêm" ? "Lúc này có tất cả" : "Còn lại"} bao nhiêu ${vat}?`;
      return raSo(r, de, c.c, [[kieu === "thêm" ? c.a - c.b : c.a + c.b, kieu === "thêm" ? "Nhiều lên thì làm phép cộng." : "Bớt đi thì làm phép trừ."], [c.c + 100, "Con nhẩm lại hàng trăm."], [c.c - 10, "Con nhẩm lại hàng chục."]],
        [`Số ${vat} nhiều lên hay ít đi so với ${vs(c.a)}?`, `${vs(c.a)} ${c.phep} ${vs(c.b)} = ${vs(c.c)}`]);
    },
    soSanh: (r) => {
      const { a, b, phep, c } = chucLon(r, r.chon(["+", "−"] as const)), d = r.lap(() => c + r.chon([-100, -10, 0, 10, 100]), (x) => x > 0 && x <= 1000);
      return dienDau(`${vs(a)} ${phep} ${vs(b)}`, vs(d), c - d, ["Nhẩm bên trái trước rồi so sánh.", `${vs(a)} ${phep} ${vs(b)} = ${vs(c)}.`, ketLuan(c, d, `${vs(a)} ${phep} ${vs(b)}`, vs(d))]);
    },
    noiPhep: (r) => {
      const kq = r.khac(3, 3, 9).map((k) => k * 100);
      const cap = kq.map((k) => { if (r.co()) { const a = r.so(1, k / 100 - 1) * 100; return [`${a} + ${k - a}`, vs(k)] as const; } const b = r.so(1, 10 - k / 100) * 100; return [`${vs(k + b)} − ${b}`, vs(k)] as const; });
      return noi(r, "Nối phép tính với kết quả đúng.", cap, ["Nhẩm từng phép tính theo trăm.", cap.map(([x, y]) => `${x} = ${y}`).join("; ")]);
    },
  },
});
