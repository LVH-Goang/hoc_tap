import { buocHang } from "./buoc-tinh";
import { vs, type May, dien, raSo, dungSai, boSinh, demNho, quenNho, truNguoc } from "./cong-cu";

const cap = (r: May, cong: boolean, tu: number, den: number) => r.lap(() => [r.so(tu, den), r.so(Math.floor(tu / 10), den)], ([a, b]) => { const d = demNho(a, b, cong ? "+" : "−"); return (cong || a - b > 999) && d.luot >= 1 && d.luot <= 3 && !d.lienTiep; });
const tinh = (r: May, cong: boolean, tu: number, den: number, hinh = true) => {
  const [a, b] = cap(r, cong, tu, den), k = cong ? a + b : a - b, p = cong ? "+" : "−";
  return raSo(r, `Tính:\n${vs(a)} ${p} ${vs(b)} = ?`, k, [[cong ? quenNho(a, b) : truNguoc(a, b), cong ? "Con quên nhớ 1 sang hàng bên trái." : "Không đủ trừ thì mượn 1, đừng trừ ngược."], [k + 1000, "Con kiểm tra lại hàng nghìn."], [k + 10, "Con kiểm tra lại hàng chục."]],
    [cong ? "Đặt các hàng thẳng cột, cộng từ phải sang trái, có nhớ." : "Đặt các hàng thẳng cột, trừ từ phải sang trái, không đủ thì mượn 1.", ...buocHang(a, b, p), `${vs(a)} ${p} ${vs(b)} = ${vs(k)}`], hinh ? { hinh: { loai: "dat-tinh", a: vs(a), b: vs(b), phep: p } } : {});
};
// Cộng, trừ số nhiều chữ số, nhớ không quá ba lượt và không liên tiếp
export default boSinh("T4-02", 9999999, {
  1: { cong: (r) => tinh(r, true, 10000, 499999), tru: (r) => tinh(r, false, 10000, 999999) },
  2: { congLon: (r) => tinh(r, true, 100000, 4999999), truLon: (r) => tinh(r, false, 100000, 9999999), congNgang: (r) => tinh(r, true, 10000, 499999, false) },
  3: {
    timHang: (r) => { const [a, b] = cap(r, false, 100000, 999999); return dien(`Điền số còn thiếu:\n? + ${vs(b)} = ${vs(a)}`, a - b, ["Muốn tìm số hạng, lấy tổng trừ số hạng kia.", ...buocHang(a, b, "−"), `${vs(a)} − ${vs(b)} = ${vs(a - b)}`], { sai: [[a + b, "Con làm phép trừ nhé."], [truNguoc(a, b), "Không đủ trừ thì mượn 1."]] }); },
    timBiTru: (r) => { const [a, b] = cap(r, true, 100000, 899999); return dien(`Điền số còn thiếu:\n? − ${vs(b)} = ${vs(a)}`, a + b, ["Muốn tìm số bị trừ, lấy hiệu cộng số trừ.", ...buocHang(a, b, "+"), `${vs(a)} + ${vs(b)} = ${vs(a + b)}`], { sai: [[quenNho(a, b), "Con quên nhớ 1 rồi."]] }); },
    dungSai: (r) => { const [a, b] = cap(r, false, 10000, 999999), dung = r.co(), v = dung ? a - b : truNguoc(a, b); return dungSai(`Đúng hay sai?\n${vs(a)} − ${vs(b)} = ${vs(v)}`, dung, ["Con tự đặt tính lại, chú ý các lượt có nhớ.", ...buocHang(a, b, "−"), `${vs(a)} − ${vs(b)} = ${vs(a - b)}, nên câu này ${dung ? "đúng" : "sai"}.`]); },
  },
});
