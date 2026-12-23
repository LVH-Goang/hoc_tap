import { ps, ucln, gon, type May, chon, dien, raSo, sapXep, dienDau, boSinh } from "./cong-cu";

const toiGian = (r: May, den = 9) => r.lap(() => { const m = r.so(2, den); return [r.so(1, m - 1), m]; }, ([a, b]) => ucln(a, b) === 1);
// Phân số: khái niệm, rút gọn, quy đồng, so sánh
export default boSinh("T4-07", 1000, {
  1: {
    to: (r) => { const m = r.so(3, 9), t = r.so(1, m - 1); return chon(r, "Phân số nào chỉ phần đã tô màu?", ps(t, m), ([[ps(m - t, m), "Đó là phần chưa tô."], [ps(t, m - t), "Mẫu số là tổng số phần bằng nhau."], [ps(m, t), "Tử số viết ở trên."], [ps(t, m + 1)]] as [string, string?][]).filter(([x]) => !x.endsWith("/1}") && x !== ps(t, m)), ["Mẫu số là tổng số phần bằng nhau, tử số là số phần đã tô.", `Hình có ${m} phần, tô ${t} phần: ${ps(t, m)}.`], { hinh: { loai: "phan-so", tu: t, mau: m, kieu: r.chon(["tron", "thanh"] as const) }, themGan: false }); },
    thuong: (r) => { const a = r.so(1, 9), b = r.lap(() => r.so(2, 9), (x) => x !== a); return chon(r, `Viết thương của phép chia ${a} : ${b} dưới dạng phân số.`, ps(a, b), [[ps(b, a), "Số bị chia là tử số, số chia là mẫu số."], [ps(a, a + b)], [ps(a + 1, b)]], ["Số bị chia là tử số, số chia là mẫu số.", `${a} : ${b} = ${ps(a, b)}`], { themGan: false }); },
    cungMau: (r) => { const m = r.so(3, 12), a = r.so(1, m), b = r.lap(() => r.so(1, m), (x) => x !== a); return dienDau(ps(a, m), ps(b, m), a - b, ["Hai phân số cùng mẫu: tử số lớn hơn thì phân số lớn hơn.", `Cùng mẫu ${m}, so sánh tử số ${a} và ${b}.`, `${a} ${a > b ? ">" : "<"} ${b} nên ${ps(a, m)} ${a > b ? ">" : "<"} ${ps(b, m)}.`]); },
  },
  2: {
    rutGon: (r) => { const [a, b] = toiGian(r, 11), k = r.so(2, 9); return dien(`Rút gọn phân số ${ps(a * k, b * k)} thành phân số tối giản.`, ps(a, b), ["Tìm số mà cả tử số và mẫu số cùng chia hết.", `${a * k} và ${b * k} cùng chia hết cho ${k}. Chia cả tử và mẫu cho số đó: ${ps(a * k, b * k)} = ${ps(a, b)}`], { toiGian: true }); },
    bangNhau: (r) => { const [a, b] = toiGian(r), k = r.so(2, 9), tu = r.co(); return raSo(r, `Điền số còn thiếu:\n${ps(a, b)} = ${tu ? `{?/${b * k}}` : `{${a * k}/?}`}`, tu ? a * k : b * k, [[tu ? a + b * k - b : b + a * k - a, "Nhân, không cộng cùng một số."], [tu ? a : b, "Mẫu hay tử thay đổi thì số kia cũng thay đổi."]], ["Nhân cả tử và mẫu với cùng một số thì được phân số bằng phân số đã cho.", `Nhân cả tử và mẫu với ${k}: ${ps(a, b)} = ${ps(a * k, b * k)}`]); },
    khacMau: (r) => { const [a, b] = toiGian(r), k = r.so(2, 5), c = r.so(1, b * k - 1); return dienDau(ps(a, b), ps(c, b * k), a * k - c, [`Quy đồng về mẫu ${b * k} rồi so sánh tử số.`, `${ps(a, b)} = ${ps(a * k, b * k)}. So sánh ${a * k} và ${c}.`, `${a * k} ${a * k > c ? ">" : a * k < c ? "<" : "="} ${c} nên ${ps(a, b)} ${a * k > c ? ">" : a * k < c ? "<" : "="} ${ps(c, b * k)}.`]); },
  },
  3: {
    quyDong: (r) => { const [a, b] = toiGian(r), k = r.so(3, 6), d = b * k, c = r.lap(() => a * k + r.so(-3, 3), (x) => x >= 1 && x < d), dao = r.co(), x = ps(a, b), y = ps(c, d), s = a * k - c; return dienDau(dao ? y : x, dao ? x : y, dao ? -s : s, [`${d} chia hết cho ${b} nên lấy ${d} làm mẫu số chung.`, `${d} : ${b} = ${k}, nên ${x} = ${ps(a * k, d)}. So sánh với ${y}.`, `${dao ? c : a * k} ${(dao ? -s : s) > 0 ? ">" : (dao ? -s : s) < 0 ? "<" : "="} ${dao ? a * k : c} nên ${dao ? y : x} ${(dao ? -s : s) > 0 ? ">" : (dao ? -s : s) < 0 ? "<" : "="} ${dao ? x : y}.`]); },
    xep: (r) => { const m = r.chon([12, 18, 20, 24]), t = r.lap(() => r.khac(3, 1, m - 1), (x) => x.some((y) => ucln(y, m) === 1)).sort((a, b) => a - b), d = t.map((x) => gon(x, m)); return sapXep(r, "Xếp các phân số từ bé đến lớn.", d, [`Quy đồng về mẫu ${m} rồi so sánh tử số.`, t.map((x, i) => (d[i] === ps(x, m) ? d[i] : `${d[i]} = ${ps(x, m)}`)).join("; "), `So sánh tử số: ${t.join(" < ")}.`, `Thứ tự đúng là: ${d.join("; ")}.`]); },
    voiMot: (r) => { const b = r.so(3, 9), a = r.chon([b, b + r.so(1, 5), b - r.so(1, b - 1)]); return dienDau(ps(a, b), "1", a - b, ["So sánh tử số với mẫu số.", `Tử số ${a} ${a > b ? "lớn hơn" : a < b ? "bé hơn" : "bằng"} mẫu số ${b} nên phân số ${a > b ? "lớn hơn" : a < b ? "bé hơn" : "bằng"} 1.`]); },
  },
});
