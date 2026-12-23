import { chon, raSo, sapXep, boSinh } from "./cong-cu";

// Độ dài, xăng-ti-mét
export default boSinh("T1-07", 30, {
  1: {
    doVat: (r) => { const n = r.so(3, 10); return raSo(r, "Bút chì dài mấy xăng-ti-mét?", n, [[n + 1, "Nhìn vạch ở đầu nhọn của bút chì."], [n - 1, "Nhìn vạch ở đầu nhọn của bút chì."]], ["Một đầu ở vạch 0. Đọc số ở đầu còn lại.", `Đầu kia ở vạch ${n}, bút chì dài ${n} cm.`], { donVi: "cm", hinh: { loai: "thuoc", dai: n, vat: "but-chi" } }); },
    doDoan: (r) => { const n = r.so(2, 10); return raSo(r, "Đoạn thẳng dài mấy xăng-ti-mét?", n, [[n + 1, "Đọc số ở đầu bên phải nhé."], [n - 1, "Đọc số ở đầu bên phải nhé."]], ["Một đầu ở vạch 0. Đọc số ở đầu còn lại.", `Đoạn thẳng dài ${n} cm.`], { donVi: "cm", hinh: { loai: "thuoc", dai: n, vat: "doan-thang" } }); },
  },
  2: {
    tinh: (r) => { const cong = r.co(), a = r.so(3, 9), b = r.so(1, cong ? 10 - a : a - 1), k = cong ? a + b : a - b; return raSo(r, `Tính:\n${a} cm ${cong ? "+" : "−"} ${b} cm = ? cm`, k, [[cong ? a - b : a + b, "Con nhìn lại dấu phép tính nhé."]], ["Tính như với số, rồi viết thêm cm.", `${a} cm ${cong ? "+" : "−"} ${b} cm = ${k} cm`]); },
    daiHon: (r) => { const [[x, a], [y, b]] = r.lap(() => r.lay([["Bút chì", 7, 18], ["Thước kẻ", 15, 20], ["Que tính", 8, 12], ["Sợi len", 5, 20], ["Dải giấy", 5, 20]] as const, 2).map(([t, tu, den]) => [t, r.so(tu, den)] as const), ([p, q]) => p[1] !== q[1]), dai = r.co(), k = dai === a > b ? x : y; return chon(r, `${x} dài ${a} cm. ${y} dài ${b} cm. Vật nào ${dai ? "dài" : "ngắn"} hơn?`, k, [[k === x ? y : x, `So sánh ${a} và ${b} nhé.`]], ["So sánh hai số đo.", `${Math.max(a, b)} cm dài hơn ${Math.min(a, b)} cm, nên ${k[0].toLowerCase() + k.slice(1)} ${dai ? "dài" : "ngắn"} hơn.`]); },
  },
  3: {
    doLech: (r) => { const tu = r.so(1, 3), n = r.so(3, 8); return raSo(r, "Bút chì dài mấy xăng-ti-mét?", n, [[tu + n, "Bút chì không bắt đầu từ vạch 0. Con đếm số khoảng nhé."], [n + 1, "Con đếm khoảng, không đếm vạch."]], ["Bút chì không bắt đầu từ vạch 0. Đếm số khoảng từ đầu này đến đầu kia.", `Từ vạch ${tu} đến vạch ${tu + n} có ${n} khoảng, dài ${n} cm.`], { donVi: "cm", hinh: { loai: "thuoc", dai: n, vat: "but-chi", tu } }); },
    noiLai: (r) => { const [a, b] = r.lap(() => [r.so(2, 15), r.so(2, 14)], ([x, y]) => (x % 10) + (y % 10) < 10); return raSo(r, `Sợi dây đỏ dài ${a} cm. Sợi dây xanh dài ${b} cm. Đặt hai sợi nối tiếp nhau thì dài tất cả bao nhiêu xăng-ti-mét?`, a + b, a === b ? [[a, "Nối lại thì dài thêm, con làm phép cộng."]] : [[Math.abs(a - b), "Nối lại thì dài thêm, con làm phép cộng."]], ["Nối hai sợi lại thì dài thêm hay ngắn đi?", "Nối lại là gộp hai độ dài, làm phép cộng.", `${a} + ${b} = ${a + b} (cm)`], { donVi: "cm" }); },
    xepDai: (r) => { const d = r.khac(3, 3, 30).sort((a, b) => a - b).map((x) => `${x} cm`); return sapXep(r, "Chạm các số đo theo thứ tự từ ngắn đến dài.", d, ["Số đo bé nhất là ngắn nhất.", `${d.join(" < ")}.`, `Thứ tự đúng là: ${d.join("; ")}.`]); },
  },
});
