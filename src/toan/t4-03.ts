import { buocChia, buocNhan, nhamTron } from "./buoc-tinh";
import { vs, type May, chon, dien, raSo, boSinh } from "./cong-cu";

const N = (r: May, tu: number, den: number, hinh: boolean) => { const a = r.so(tu, den), b = r.lap(() => r.so(12, 98), (x) => x % 10 !== 0), c = Math.floor(b / 10), d = b % 10; return raSo(r, `Tính:\n${vs(a)} × ${b} = ?`, a * b, [[a * d + a * c, "Tích riêng thứ hai phải lùi sang trái một hàng."], [a * c * 10, `Con còn thiếu ${vs(a)} × ${d}.`], [a * b + 100, "Con cộng lại hai tích riêng nhé."]], [`Nhân ${vs(a)} với ${d}, rồi với ${c * 10}, sau đó cộng lại.`, ...buocNhan(a, b), `${vs(a)} × ${b} = ${vs(a * d)} + ${vs(a * c * 10)} = ${vs(a * b)}`], hinh ? { hinh: { loai: "dat-tinh", a: vs(a), b: `${b}`, phep: "×" } } : {}); };
const Ch = (r: May, tu: number, den: number) => { const b = r.lap(() => r.so(11, 95), (x) => x % 10 !== 0), k = r.lap(() => r.so(tu, den), (x) => x !== Math.round(b / 10) * 10); return raSo(r, `Tính:\n${vs(b * k)} : ${b} = ?`, k, [[k * 10, "Con thừa chữ số 0 ở thương."], [k + 1, `Con thử lại bằng phép nhân với ${b}.`], [k - 1, `Con thử lại bằng phép nhân với ${b}.`]], [nhamTron(b), ...buocChia(b * k, b), `${vs(b * k)} : ${b} = ${vs(k)}. Thử lại: ${vs(k)} × ${b} = ${vs(b * k)}.`]); };
// Nhân, chia với số không quá hai chữ số
export default boSinh("T4-03", 9999999, {
  1: {
    nhan2: (r) => N(r, 12, 99, true),
    nhan10: (r) => {
      const a = r.so(12, 999), k = r.so(1, 9), h = k * 10, tich = a * h;
      if (r.co()) return raSo(r, `Tính:\n${a} × ${h} = ?`, tich, [[a * k, "Con còn thiếu một chữ số 0 ở bên phải."], [tich * 10, "Con viết thừa một chữ số 0."]], k === 1 ? ["Nhân với 10 thì viết thêm một chữ số 0 vào bên phải.", `${a} × 10 = ${vs(tich)}`] : [`Nhân với ${k} trước, rồi viết thêm một chữ số 0 vào bên phải.`, ...buocNhan(a, k), `${a} × ${k} = ${vs(a * k)}, nên ${a} × ${h} = ${vs(tich)}`]);
      return raSo(r, `Tính:\n${vs(tich)} : ${h} = ?`, a, [[a * 10, "Con bỏ bớt một chữ số 0 ở cả hai số rồi mới chia nhé."]], ["Cùng bỏ một chữ số 0 ở số bị chia và số chia, rồi chia.", ...(k === 1 ? [] : buocChia(a * k, k)), k === 1 ? `${vs(tich)} : 10 = ${a}` : `${vs(a * k)} : ${k} = ${a}, nên ${vs(tich)} : ${h} = ${a}`]);
    },
    chia1: (r) => { const b = r.so(3, 9), k = r.so(123, 4999); return raSo(r, `Tính:\n${vs(b * k)} : ${b} = ?`, k, [[k * 10, "Con thừa chữ số 0 ở thương."], [k + 10, "Con kiểm tra lại từng lượt chia."]], ["Chia lần lượt từ trái sang phải, hạ từng chữ số.", ...buocChia(b * k, b), `${vs(b * k)} : ${b} = ${vs(k)}`]); },
  },
  2: { nhan3: (r) => N(r, 102, 999, true), chia2: (r) => Ch(r, 11, 99), nhan4: (r) => N(r, 1002, 4999, false) },
  3: {
    chiaLon: (r) => Ch(r, 102, 999),
    coDu: (r) => { const b = r.so(12, 49), k = r.lap(() => r.so(5, 60), (x) => x !== Math.round(b / 10) * 10), d = r.so(1, b - 1), a = b * k + d; return chon(r, `Tính:\n${vs(a)} : ${b} = ?`, `${k} dư ${d}`, [[`${k - 1} dư ${d + b}`, "Số dư phải bé hơn số chia."], [`${k} dư ${d === 1 ? 2 : d - 1}`, "Con tính lại số dư."], [`${k + 1} dư ${d}`, "Con thử lại bằng phép nhân."]], [`${nhamTron(b)} Số dư phải bé hơn số chia.`, ...buocChia(a, b), `Thử lại: ${k} × ${b} + ${d} = ${vs(a)}.`, `Vậy ${vs(a)} : ${b} = ${k} dư ${d}.`]); },
    timThua: (r) => { const b = r.so(12, 60), k = r.so(21, 250); return dien(`Điền số còn thiếu:\n? × ${b} = ${vs(b * k)}`, k, ["Muốn tìm thừa số, lấy tích chia cho thừa số kia.", nhamTron(b), ...buocChia(b * k, b), `${vs(b * k)} : ${b} = ${k}`]); },
  },
});
