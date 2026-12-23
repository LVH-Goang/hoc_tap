import { ps, ucln, gon, type May, dien, raSo, boSinh } from "./cong-cu";

const f = (r: May, den = 7) => r.lap(() => { const m = r.so(2, den); return [r.so(1, m + 1), m]; }, ([a, b]) => ucln(a, b) === 1);
const ra = (t: number, m: number) => (gon(t, m) === ps(t, m) ? ps(t, m) : `${ps(t, m)} = ${gon(t, m)}`);
const Ng = "Nhân tử với tử, mẫu với mẫu.", Cg = "Chia cho phân số thì nhân với phân số đảo ngược.";
/** Hai phân số không trùng nhau và không là nghịch đảo của nhau, để kết quả khác 1 */
const haiPS = (r: May, den: number) => r.lap(() => [...f(r, den), ...f(r, den)], ([a, b, c, d]) => a * c !== b * d && a * d !== b * c);
const nhan = (r: May, den: number) => { const [a, b, c, d] = haiPS(r, den); return raSo(r, `Tính:\n${ps(a, b)} × ${ps(c, d)} = ?`, gon(a * c, b * d), [[gon(a * d, b * c), "Con vừa làm phép chia."], [ps(a + c, b + d), "Nhân chứ không cộng."], [ps(a * c, b + d), "Mẫu số cũng phải nhân."]], [Ng, `${ps(a, b)} × ${ps(c, d)} = ${ra(a * c, b * d)}`]); };
const chia = (r: May, den: number) => { const [a, b, c, d] = haiPS(r, den); return raSo(r, `Tính:\n${ps(a, b)} : ${ps(c, d)} = ?`, gon(a * d, b * c), [[gon(a * c, b * d), "Con quên đảo ngược phân số thứ hai."], [gon(b * c, a * d), "Chỉ đảo ngược phân số thứ hai."]], [Cg, `${ps(a, b)} × ${ps(d, c)} = ${ra(a * d, b * c)}`]); };
// Nhân, chia phân số, trường hợp đơn giản
export default boSinh("T4-09", 1000, {
  1: { nhan: (r) => nhan(r, 5), chia: (r) => chia(r, 5), nhanSo: (r) => { const [a, b] = f(r), n = r.so(2, 6); return raSo(r, `Tính:\n${ps(a, b)} × ${n} = ?`, gon(a * n, b), [[ps(a, b * n), "Nhân số tự nhiên với tử số."], [ps(a * n, b * n), "Chỉ nhân với tử số."]], ["Lấy tử số nhân với số tự nhiên, giữ nguyên mẫu số.", `${ps(a, b)} × ${n} = ${ra(a * n, b)}`]); } },
  2: {
    nhanLon: (r) => nhan(r, 9), chiaLon: (r) => chia(r, 9),
    phanSoCua: (r) => { const m = r.so(2, 8), t = r.lap(() => r.so(1, m - 1), (x) => ucln(x, m) === 1), k = r.so(2, 12); return raSo(r, `${ps(t, m)} của ${m * k} là bao nhiêu?`, t * k, [[k, `Đó mới là ${ps(1, m)}. Con nhân tiếp với ${t}.`], [m * k - t, "Con làm phép nhân với phân số."]], [`Lấy ${m * k} nhân với ${ps(t, m)}.`, `${m * k} : ${m} × ${t} = ${t * k}`]); },
  },
  3: {
    tim: (r) => { const [a, b] = f(r, 6), [c, d] = f(r, 6); return dien(`Điền phân số còn thiếu:\n? × ${ps(a, b)} = ${gon(a * c, b * d)}`, gon(c, d), ["Muốn tìm thừa số, lấy tích chia cho thừa số kia.", `${gon(a * c, b * d)} : ${ps(a, b)} = ${gon(a * c, b * d)} × ${gon(b, a)} = ${gon(c, d)}`]); },
    loiVan: (r) => { const m = r.so(3, 8), t = r.lap(() => r.so(1, m - 1), (x) => ucln(x, m) === 1), k = r.so(Math.ceil(20 / m), Math.floor(45 / m)), n = m * k, [de, dv] = r.chon([[`Lớp có ${n} học sinh, ${ps(t, m)} số học sinh biết bơi. Có bao nhiêu học sinh biết bơi?`, "học sinh"], [`Một cửa hàng có ${n} kg gạo, đã bán ${ps(t, m)} số gạo. Cửa hàng đã bán bao nhiêu gạo?`, "kg"], [`Quãng đường dài ${n} km. Xe đã đi ${ps(t, m)} quãng đường. Xe đã đi bao nhiêu ki-lô-mét?`, "km"], [`Đàn gà có ${n} con, ${ps(t, m)} số gà là gà mái. Có bao nhiêu con gà mái?`, "con"], [`Quyển truyện có ${n} trang. Lan đã đọc ${ps(t, m)} số trang. Lan đã đọc bao nhiêu trang?`, "trang"], [`Vườn có ${n} cây, ${ps(t, m)} số cây là cây cam. Có bao nhiêu cây cam?`, "cây"]] as const); return raSo(r, de, t * k, [[k, `Đó mới là ${ps(1, m)}.`], [n - t * k, "Đó là phần còn lại."]], [`Tìm ${ps(t, m)} của ${n}.`, `${n} : ${m} × ${t} = ${t * k} (${dv})`], { donVi: dv }); },
    dienTich: (r) => { const [p, q, u, v] = haiPS(r, 6), [a, b, c, d] = p * v > u * q ? [p, q, u, v] : [u, v, p, q]; return raSo(r, `Tấm bìa hình chữ nhật có chiều dài ${ps(a, b)} m, chiều rộng ${ps(c, d)} m. Diện tích là bao nhiêu?`, gon(a * c, b * d), [[gon(a * d + b * c, b * d), "Đó là tổng hai cạnh. Diện tích thì nhân."]], ["Diện tích hình chữ nhật bằng chiều dài nhân chiều rộng.", `${ps(a, b)} × ${ps(c, d)} = ${ra(a * c, b * d)} (m²)`], { donVi: "m²" }); },
  },
});
