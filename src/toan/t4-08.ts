import { ps, gon, type May, type Sai, dien, raSo, boSinh } from "./cong-cu";

const tinh = (r: May, k: number, cong: boolean) => {
  const b = r.so(k === 1 ? 3 : 2, 9), d = b * k, [a, c] = r.lap(() => [r.so(1, b - 1 || 1), r.so(1, d - 1)], ([x, y]) => (cong ? true : x * k > y)), dao = cong && r.co();
  const t = cong ? a * k + c : a * k - c, p = cong ? "+" : "−", kq = gon(t, d), x = ps(a, b), y = ps(c, d);
  const sai: Sai[] = k === 1 ? [[cong ? ps(a + c, b + d) : a * 1 - c > 0 ? ps(a - c, 2 * b) : ps(a, d + 1), "Giữ nguyên mẫu số, chỉ cộng hoặc trừ tử số."], [ps(cong ? Math.abs(a - c) || 1 : a + c, d), "Con nhìn lại dấu phép tính."], [ps(t + 1, d), "Con tính lại tử số nhé."]] : [[cong ? ps(a + c, b + d) : ps(a * k + c, d), cong ? "Phải quy đồng trước, không cộng tử với tử, mẫu với mẫu." : "Con nhìn lại dấu phép tính."], [ps(cong ? a + c : Math.abs(a - c) || 1, d), "Con quên nhân tử số khi quy đồng."]];
  return raSo(r, `Tính:\n${dao ? y : x} ${p} ${dao ? x : y} = ?`, kq, sai, k === 1 ? [`Cùng mẫu số thì ${cong ? "cộng" : "trừ"} tử số, giữ nguyên mẫu số.`, `${dao ? y : x} ${p} ${dao ? x : y} = ${ps(t, d)}${kq === ps(t, d) ? "" : ` = ${kq}`}`] : [`Quy đồng về mẫu ${d}: ${x} = ${ps(a * k, d)}.`, `${dao ? y : ps(a * k, d)} ${p} ${dao ? ps(a * k, d) : y} = ${ps(t, d)}${kq === ps(t, d) ? "" : ` = ${kq}`}`]);
};
// Cộng, trừ phân số cùng mẫu, hoặc một mẫu chia hết cho mẫu kia
export default boSinh("T4-08", 1000, {
  1: { congCung: (r) => tinh(r, 1, true), truCung: (r) => tinh(r, 1, false) },
  2: { congKhac: (r) => tinh(r, r.so(2, 4), true), truKhac: (r) => tinh(r, r.so(2, 4), false) },
  3: {
    voiSo: (r) => { const b = r.so(2, 9), a = r.so(1, b - 1), n = r.so(1, 4), cong = r.co(), t = cong ? n * b + a : n * b - a; return raSo(r, `Tính:\n${n} ${cong ? "+" : "−"} ${ps(a, b)} = ?`, gon(t, b), [[ps(cong ? n + a : Math.abs(n - a) || b + 1, b), `Viết ${n} thành phân số có mẫu ${b} trước.`]], [`Viết ${n} thành phân số: ${ps(n * b, b)}.`, `${ps(n * b, b)} ${cong ? "+" : "−"} ${ps(a, b)} = ${gon(t, b)}`]); },
    loiVan: (r) => { const b = r.so(4, 10), a = r.so(1, b - 2), c = r.so(1, b - a - 1), con = b - a - c, [de] = r.chon([[`Bạn ăn ${ps(a, b)} cái bánh, em ăn ${ps(c, b)} cái bánh đó. Còn lại mấy phần cái bánh?`], [`Ngày đầu đội sửa ${ps(a, b)} con đường, ngày sau sửa ${ps(c, b)} con đường. Còn lại mấy phần con đường chưa sửa?`], [`Trong vườn, ${ps(a, b)} diện tích trồng rau, ${ps(c, b)} diện tích trồng hoa. Còn lại mấy phần diện tích vườn?`], [`Buổi sáng cả nhà uống ${ps(a, b)} bình nước, buổi chiều uống ${ps(c, b)} bình nước đó. Còn lại mấy phần bình nước?`], [`Hôm qua Mai đọc ${ps(a, b)} quyển truyện, hôm nay đọc ${ps(c, b)} quyển truyện đó. Còn lại mấy phần quyển truyện chưa đọc?`], [`Lần đầu cô thợ cắt ${ps(a, b)} cuộn dây, lần sau cắt ${ps(c, b)} cuộn dây đó. Còn lại mấy phần cuộn dây?`]]); return raSo(r, de, gon(con, b), [[ps(a + c, b), "Đó là phần đã dùng. Con tìm phần còn lại."]], ["Coi cả phần ban đầu là 1. Tìm phần đã dùng trước.", `${ps(a, b)} + ${ps(c, b)} = ${ps(a + c, b)}`, `1 − ${ps(a + c, b)} = ${gon(con, b)}`]); },
    tim: (r) => { const b = r.so(3, 9), k = r.so(2, 3), d = b * k, a = r.so(1, b - 1), c = r.lap(() => r.so(1, d - 1), (x) => a * k + x !== d), t = a * k + c; return dien(`Điền phân số còn thiếu:\n? − ${ps(c, d)} = ${ps(a, b)}`, gon(t, d), ["Muốn tìm số bị trừ, lấy hiệu cộng số trừ.", `${ps(a, b)} + ${ps(c, d)} = ${ps(a * k, d)} + ${ps(c, d)} = ${gon(t, d)}`]); },
  },
});
