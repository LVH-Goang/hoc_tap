import { ketLuan } from "./buoc-tinh";
import { vs, type May, dien, raSo, dienDau, boSinh } from "./cong-cu";

/** Lỗi nhân từng hàng mà quên cộng phần nhớ */
const quen = (a: number, b: number) => { let k = 0, h = 1; for (let x = a; x > 0; x = Math.floor(x / 10)) { k += (x < 10 ? x * b : ((x % 10) * b) % 10) * h; h *= 10; } return k; };
/** Lời tính nhân từng hàng, từ phải sang trái */
const buocNhan = (a: number, b: number) => {
  const ra: string[] = [];
  for (let x = a, nho = 0; x > 0; x = Math.floor(x / 10)) {
    const c = x % 10, t = c * b + nho;
    ra.push(`${b} × ${c} = ${c * b}${nho ? `, thêm ${nho} là ${t}` : ""}, viết ${x < 10 || t < 10 ? t : `${t % 10} nhớ ${Math.floor(t / 10)}`}`);
    nho = Math.floor(t / 10);
  }
  return `${ra.join("; ")}.`;
};
/** Số lượt nhớ sang hàng bên trái, −1 nếu nhớ quá hai lượt hoặc ở hai hàng liền nhau. Hàng cao nhất viết luôn nên không tính. */
const luotNho = (a: number, b: number) => {
  let luot = 0, nho = 0;
  for (let x = a; x >= 10; x = Math.floor(x / 10)) {
    const moi = Math.floor(((x % 10) * b + nho) / 10);
    if (moi && nho) return -1;
    if (moi) luot++;
    nho = moi;
  }
  return luot > 2 ? -1 : luot;
};
/** Chọn số nhân trước để các số từ 2 đến 9 ra đều nhau. Khoảng 8 trong 10 câu phải có nhớ. */
const cap = (r: May, tu: number, den: number, nhanMax = 9) => {
  const b = r.so(2, nhanMax), it = r.co(0.8) ? 1 : 0;
  return [r.lap(() => r.so(tu, den), (a) => a * b <= 100000 && a % 10 !== 0 && luotNho(a, b) >= it), b];
};
const N = (r: May, tu: number, den: number, hinh = true, nhanMax = 9) => { const [a, b] = cap(r, tu, den, nhanMax); return raSo(r, `Tính:\n${vs(a)} × ${b} = ?`, a * b, [[quen(a, b), "Con quên cộng phần nhớ rồi."], [a * b - 10 * b, "Con kiểm tra lại hàng chục."], [a + b, "Dấu × là phép nhân."]], ["Nhân từ phải sang trái, nhớ cộng phần nhớ.", buocNhan(a, b), `${vs(a)} × ${b} = ${vs(a * b)}`], hinh ? { hinh: { loai: "dat-tinh", a: vs(a), b: `${b}`, phep: "×" } } : {}); };
// Nhân với số có một chữ số, kết quả không quá 100 000
export default boSinh("T3-05", 100000, {
  1: { hai: (r) => N(r, 11, 99), ba: (r) => N(r, 101, 499), tronChuc: (r) => { const a = r.so(2, 9), b = r.so(2, 9), h = r.chon([10, 100]); return raSo(r, `Tính:\n${a * h} × ${b} = ?`, a * b * h, [[a * b, "Con quên chữ số 0 rồi."], [(a * b * h) / 10 * 100, "Con thừa chữ số 0."]], [`${a} ${h === 10 ? "chục" : "trăm"} nhân ${b} là mấy ${h === 10 ? "chục" : "trăm"}?`, `${a * h} × ${b} = ${vs(a * b * h)}`]); } },
  2: { bon: (r) => N(r, 1001, 9999), nam: (r) => N(r, 10001, 49999, true, 7), baNgang: (r) => N(r, 101, 999, false) },
  3: {
    tim: (r) => { const [a, b] = cap(r, 101, 9999); return dien(`Điền số còn thiếu:\n? : ${b} = ${vs(a)}`, a * b, ["Muốn tìm số bị chia, lấy thương nhân với số chia.", buocNhan(a, b), `${vs(a)} × ${b} = ${vs(a * b)}`], { sai: [[quen(a, b), "Con quên cộng phần nhớ rồi."]] }); },
    gapLan: (r) => { const [a, b] = cap(r, 120, 9999); return raSo(r, `Số lớn gấp ${b} lần số bé. Số bé là ${vs(a)}. Số lớn là bao nhiêu?`, a * b, [[a + b, "Gấp một số lần thì làm phép nhân."], [quen(a, b), "Con quên cộng phần nhớ rồi."]], ["Gấp một số lên nhiều lần thì làm phép nhân.", buocNhan(a, b), `${vs(a)} × ${b} = ${vs(a * b)}`]); },
    soSanh: (r) => { const [a, b] = cap(r, 101, 2999), c = r.chon([a * b, quen(a, b), a * b + 10]); return dienDau(`${vs(a)} × ${b}`, vs(c), a * b - c, ["Tính bên trái trước rồi so sánh.", buocNhan(a, b), `${vs(a)} × ${b} = ${vs(a * b)}. So sánh với ${vs(c)}.`, ketLuan(a * b, c, `${vs(a)} × ${b}`, vs(c))]); },
  },
});
