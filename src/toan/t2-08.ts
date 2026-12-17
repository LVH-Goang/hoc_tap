import { vs, chon, dien, raSo, sapXep, dienDau, boSinh, demNho, quenNho, truNguoc } from "./cong-cu";

const DOI = [["m", "dm", 10], ["m", "cm", 100], ["dm", "cm", 10], ["km", "m", 1000]] as const;
// Đơn vị đo: dm, m, km, kg, lít
export default boSinh("T2-08", 1000, {
  1: {
    doi: (r) => { const [a, b, h] = r.chon(DOI), n = h === 1000 ? 1 : r.so(2, h === 100 ? 9 : 10); return raSo(r, `Điền số thích hợp:\n${n} ${a} = ? ${b}`, n * h, [[n, "Hai đơn vị khác nhau nên số đo phải đổi."], [h === 10 ? n * 100 : n * 10, `Con nhớ: 1 ${a} = ${vs(h)} ${b}.`], [h === 1000 ? 100 : n]], [h === 1000 ? "“Ki-lô” nghĩa là một nghìn. Một ki-lô-mét là một nghìn mét." : `1 ${a} = ${vs(h)} ${b}.`, `${n} ${a} = ${vs(n * h)} ${b}`]); },
    tinh: (r) => { const dv = r.chon(["kg", "lít", "m", "km", "dm"]), [a, b] = r.lap(() => [r.so(5, 60), r.so(3, 39)], ([x, y]) => x > y && x + y <= 100 && demNho(x, y, "+").luot <= 1 && demNho(x, y, "−").luot <= 1), cong = r.co(), k = cong ? a + b : a - b; return raSo(r, `Tính:\n${a} ${dv} ${cong ? "+" : "−"} ${b} ${dv} = ? ${dv}`, k, [[cong ? quenNho(a, b) : truNguoc(a, b), "Con xem lại phép tính có nhớ."], [cong ? a - b : a + b, "Con nhìn lại dấu phép tính."]], ["Tính như với số, rồi viết đơn vị.", `${a} ${dv} ${cong ? "+" : "−"} ${b} ${dv} = ${k} ${dv}`]); },
  },
  2: {
    donVi: (r) => { const [v, dv, sai] = r.chon([["Quả dưa hấu nặng khoảng 3", "kg", ["lít", "m"]], ["Can nước đựng khoảng 10", "lít", ["m", "km"]], ["Cái bảng lớp dài khoảng 3", "m", ["cm", "km"]], ["Bút chì mới dài khoảng 2", "dm", ["m", "km"]], ["Quãng đường từ nhà đến tỉnh bên dài khoảng 60", "km", ["m", "dm"]], ["Bao gạo nặng khoảng 25", "kg", ["m", "lít"]], ["Ngón tay em bé rộng khoảng 1", "cm", ["m", "kg"]]] as const); return chon(r, `Chọn đơn vị phù hợp: ${v} …`, dv, sai.map((x) => [x, "Con hình dung vật thật xem có hợp không."]), ["Cân nặng dùng kg, chất lỏng dùng lít, độ dài dùng cm, dm, m, km.", `${v} ${dv}.`]); },
    doiNguoc: (r) => { const [a, b, h] = r.chon(DOI.slice(0, 3)), n = r.so(2, 9); return raSo(r, `Điền số thích hợp:\n${n * h} ${b} = ? ${a}`, n, [[n * 10, `Con nhớ: ${h} ${b} = 1 ${a}.`], [n * h]], [`${h} ${b} = 1 ${a}.`, `${n * h} ${b} = ${n} ${a}`]); },
    soSanh: (r) => { const [a, b, h] = r.chon([["m", "cm", 100], ["dm", "cm", 10], ["m", "dm", 10]] as const), n = r.so(1, 9), x = n * h, y = r.lap(() => r.chon([x, x + r.so(1, 9), x - r.so(1, 9)]), (k) => k > 0 && k <= 1000); return dienDau(`${n} ${a}`, `${y} ${b}`, x - y, ["Đổi về cùng một đơn vị rồi mới so sánh.", `${n} ${a} = ${x} ${b}. So sánh ${x} với ${y}.`]); },
  },
  3: {
    ghep: (r) => { const [a, b, h] = r.chon([["m", "cm", 100], ["dm", "cm", 10], ["m", "dm", 10]] as const), n = r.so(1, 9), m = r.so(1, h === 100 ? 99 : 9); return dien(`Điền số thích hợp:\n${n} ${a} ${m} ${b} = ? ${b}`, n * h + m, [`Đổi ${n} ${a} = ${n * h} ${b} trước.`, `${n * h} + ${m} = ${n * h + m} (${b})`], { sai: [[n + m, "Con đổi về cùng đơn vị rồi mới cộng."], [n * 10 + m, `Con nhớ: 1 ${a} = ${h} ${b}.`]] }); },
    loiVan: (r) => { const [a, b] = r.lap(() => [r.so(21, 60), r.so(5, 39)], ([x, y]) => x - y >= 5 && demNho(x, y, "−").luot <= 1), [de, dv] = r.chon([[`Bao gạo nặng ${a} kg. Nhà đã ăn ${b} kg. Bao gạo còn lại bao nhiêu ki-lô-gam?`, "kg"], [`Thùng có ${a} lít nước. Đã dùng ${b} lít. Thùng còn lại bao nhiêu lít nước?`, "lít"], [`Cuộn vải dài ${a} m. Chú thợ may cắt đi ${b} m. Cuộn vải còn lại dài bao nhiêu mét?`, "m"]] as const); return raSo(r, de, a - b, [[a + b, "Bớt đi thì làm phép trừ."], [truNguoc(a, b), "Con xem lại phép trừ có nhớ."]], ["Dùng bớt đi thì số còn lại nhiều hơn hay ít hơn lúc đầu?", "Tìm phần còn lại thì làm phép trừ.", `${a} − ${b} = ${a - b} (${dv})`], { donVi: dv }); },
    xep: (r) => { const n = r.so(2, 8), d = [`${n * 10 - r.so(1, 9)} cm`, `${n} dm`, `${n * 10 + r.so(1, 9)} cm`]; return sapXep(r, "Xếp các độ dài theo thứ tự từ bé đến lớn.", d, [`Đổi ${n} dm = ${n * 10} cm rồi so sánh.`, d.join("; ")]); },
  },
});
