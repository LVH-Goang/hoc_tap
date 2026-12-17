import { type May, chon, raSo, sapXep, boSinh } from "./cong-cu";

const bd = (r: May) => { const [de, dv, ten] = r.chon([["Môn thể thao các bạn thích", "bạn", ["Bơi", "Cầu lông", "Bóng đá", "Cờ vua"]], ["Loại sách trong thư viện", "quyển", ["Truyện", "Khoa học", "Lịch sử", "Thơ"]], ["Các loại cây trong vườn", "cây", ["Cam", "Xoài", "Ổi", "Bưởi"]], ["Cách các bạn đến trường", "bạn", ["Đi bộ", "Xe đạp", "Bố mẹ đưa", "Xe buýt"]]] as const); const p = r.lap(() => { const a = r.so(2, 9) * 5, b = r.so(2, 7) * 5, c = r.so(2, 6) * 5; return [a, b, c, 100 - a - b - c]; }, (x) => x[3] >= 10 && new Set(x).size === 4); return { de, dv, ten, p, hinh: { loai: "bieu-do-quat" as const, muc: ten.map((t, i) => ({ ten: t, so: p[i] })) } }; };
// Biểu đồ hình quạt: đọc, nhận xét
export default boSinh("T5-13", 100000, {
  1: {
    doc: (r) => { const b = bd(r), i = r.so(0, 3); return raSo(r, `${b.de}. “${b.ten[i]}” chiếm bao nhiêu phần trăm?`, b.p[i], b.p.filter((_, k) => k !== i).slice(0, 2).map((x) => [x, "Con xem đúng màu trong chú thích nhé."]), ["Tìm màu trong chú thích, rồi đọc số trên phần hình quạt màu đó.", `“${b.ten[i]}” chiếm ${b.p[i]}%.`], { hinh: b.hinh, donVi: "%" }); },
    cucTri: (r) => { const b = bd(r), n = r.co(), k = b.p.indexOf(n ? Math.max(...b.p) : Math.min(...b.p)); return chon(r, `${b.de}. Phần nào chiếm ${n ? "nhiều" : "ít"} nhất?`, b.ten[k], b.ten.filter((_, i) => i !== k).map((x) => [x]), [`Tìm phần hình quạt ${n ? "to" : "nhỏ"} nhất.`, `“${b.ten[k]}” chiếm ${b.p[k]}%, ${n ? "nhiều" : "ít"} nhất.`], { hinh: b.hinh }); },
  },
  2: {
    tong: (r) => { const b = bd(r), [i, j] = r.lay([0, 1, 2, 3], 2); return raSo(r, `${b.de}. “${b.ten[i]}” và “${b.ten[j]}” chiếm tất cả bao nhiêu phần trăm?`, b.p[i] + b.p[j], [[Math.abs(b.p[i] - b.p[j]), "Hỏi tất cả thì làm phép cộng."], [100 - b.p[i] - b.p[j], "Đó là hai phần còn lại."]], ["Đọc số phần trăm của hai phần rồi cộng lại.", `${b.p[i]} + ${b.p[j]} = ${b.p[i] + b.p[j]}. Vậy là ${b.p[i] + b.p[j]}%.`], { hinh: b.hinh, donVi: "%" }); },
    soLuong: (r) => { const b = bd(r), i = r.so(0, 3), n = r.lap(() => r.so(2, 10) * 20, (x) => x !== 100); return raSo(r, `${b.de}. Có tất cả ${n} ${b.dv}. “${b.ten[i]}” có bao nhiêu ${b.dv}?`, (n * b.p[i]) / 100, [[b.p[i], "Đó là số phần trăm."], [n - (n * b.p[i]) / 100, "Đó là các phần còn lại."]], [`“${b.ten[i]}” chiếm ${b.p[i]}%. Tìm ${b.p[i]}% của ${n}.`, `${n} : 100 × ${b.p[i]} = ${(n * b.p[i]) / 100} (${b.dv})`], { hinh: b.hinh, donVi: b.dv }); },
  },
  3: {
    chenh: (r) => { const b = bd(r), [i, j] = b.p[0] > b.p[1] ? [0, 1] : [1, 0], n = r.lap(() => r.so(2, 10) * 20, (x) => x !== 100); return raSo(r, `${b.de}. Có tất cả ${n} ${b.dv}. “${b.ten[i]}” nhiều hơn “${b.ten[j]}” bao nhiêu ${b.dv}?`, (n * (b.p[i] - b.p[j])) / 100, [[b.p[i] - b.p[j], "Đó là số phần trăm chênh lệch."], [(n * b.p[i]) / 100, "Đó là số lượng của một phần. Con trừ tiếp nhé."], [(n * (b.p[i] + b.p[j])) / 100, "Hỏi nhiều hơn thì làm phép trừ."]], ["Tìm phần trăm chênh lệch trước.", `${b.p[i]} − ${b.p[j]} = ${b.p[i] - b.p[j]}, tức là ${b.p[i] - b.p[j]}%`, `${n} : 100 × ${b.p[i] - b.p[j]} = ${(n * (b.p[i] - b.p[j])) / 100} (${b.dv})`], { hinh: b.hinh, donVi: b.dv }); },
    xep: (r) => { const b = bd(r), d = b.ten.map((t, i) => [t, b.p[i]] as const).sort((x, y) => y[1] - x[1]); return sapXep(r, `${b.de}. Xếp từ phần lớn nhất đến phần bé nhất.`, d.map((x) => x[0]), ["So sánh số phần trăm của từng phần.", d.map((x) => `${x[0]}: ${x[1]}%`).join("; ")], b.hinh); },
  },
});
