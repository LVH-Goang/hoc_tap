import { vs, type May, chon, raSo, sapXep, boSinh } from "./cong-cu";

const bd = (r: May) => { const [ten, donVi, cot, b, t, d] = r.chon([["Số cây các lớp trồng được", "cây", ["4A", "4B", "4C", "4D"], 5, 4, 12], ["Số sách thư viện cho mượn từ thứ Hai đến thứ Năm", "quyển", ["Hai", "Ba", "Tư", "Năm"], 10, 2, 12], ["Số gạo bán được từ tháng 1 (T1) đến tháng 4 (T4)", "kg", ["T1", "T2", "T3", "T4"], 50, 2, 12], ["Số bạn chọn từng môn", "bạn", ["Bơi", "Cờ", "Vẽ", "Hát"], 1, 5, 20]] as const); const so = r.khac(4, t, d).map((x) => x * b); return { ten, donVi, cot, so, hinh: { loai: "bieu-do-cot" as const, ten, donVi, muc: cot.map((c, i) => ({ ten: c, so: so[i] })) } }; };
// Biểu đồ cột: đọc, nhận xét
export default boSinh("T4-13", 10000, {
  1: {
    doc: (r) => { const b = bd(r), i = r.so(0, 3); return raSo(r, `${b.ten}. Cột “${b.cot[i]}” chỉ bao nhiêu ${b.donVi}?`, b.so[i], b.so.filter((_, k) => k !== i).map((x) => [x, "Con dóng đúng cột nhé."]), [`Tìm cột “${b.cot[i]}” ở hàng dưới rồi đọc số trên đỉnh cột.`, `Cột “${b.cot[i]}” chỉ ${b.so[i]} ${b.donVi}.`], { hinh: b.hinh, donVi: b.donVi }); },
    cucTri: (r) => { const b = bd(r), cao = r.co(), k = b.so.indexOf(cao ? Math.max(...b.so) : Math.min(...b.so)); return chon(r, `${b.ten}. Cột nào ${cao ? "cao" : "thấp"} nhất?`, b.cot[k], b.cot.filter((_, i) => i !== k).map((x) => [x]), ["So sánh chiều cao các cột.", `Cột “${b.cot[k]}” ${cao ? "cao" : "thấp"} nhất: ${b.so[k]} ${b.donVi}.`], { hinh: b.hinh, themGan: false }); },
  },
  2: {
    hieu: (r) => { const b = bd(r), [i, j] = b.so[0] > b.so[1] ? [0, 1] : [1, 0]; return raSo(r, `${b.ten}. Cột “${b.cot[i]}” hơn cột “${b.cot[j]}” bao nhiêu ${b.donVi}?`, b.so[i] - b.so[j], [[b.so[i] + b.so[j], "Tìm phần hơn thì làm phép trừ."], [b.so[i], "Đó là số của một cột."], [b.so[j], "Đó là số của một cột."]], ["Đọc số ở hai cột rồi lấy số lớn trừ số bé.", `${b.so[i]} − ${b.so[j]} = ${b.so[i] - b.so[j]} (${b.donVi})`], { hinh: b.hinh, donVi: b.donVi }); },
    tong: (r) => { const b = bd(r), k = b.so.reduce((x, y) => x + y); return raSo(r, `${b.ten}. Cả bốn cột có tất cả bao nhiêu ${b.donVi}?`, k, [[k - b.so[3], "Con còn thiếu một cột."], [k - b.so[0], "Con còn thiếu một cột."], [k - b.so[1], "Con còn thiếu một cột."]], ["Đọc số ở từng cột rồi cộng lại.", `${b.so.join(" + ")} = ${vs(k)} (${b.donVi})`], { hinh: b.hinh, donVi: b.donVi }); },
  },
  3: {
    trungBinh: (r) => { const b = r.lap(() => bd(r), (x) => x.so.reduce((p, q) => p + q) % 4 === 0), k = b.so.reduce((x, y) => x + y); return raSo(r, `${b.ten}. Trung bình mỗi cột là bao nhiêu ${b.donVi}?`, k / 4, [[k, "Đó là tổng. Con chia cho 4 nữa."]], ["Cộng cả bốn cột rồi chia cho 4.", `(${b.so.join(" + ")}) : 4 = ${vs(k)} : 4 = ${k / 4} (${b.donVi})`], { hinh: b.hinh, donVi: b.donVi }); },
    demHon: (r) => { const b = bd(r), s = [...b.so].sort((x, y) => x - y), m = s[r.so(0, 2)], k = b.so.filter((x) => x > m).length; return raSo(r, `${b.ten}. Có mấy cột chỉ số lớn hơn ${m} ${b.donVi}?`, k, [[k + 1, "Cột bằng đúng số đó thì không tính."], ...[1, 2, 3, 4].filter((x) => x !== k && x !== k + 1).map((x) => [x, "Con so lại từng cột nhé."] as const)], [`So từng cột với ${m}. Cột bằng ${m} thì không tính.`, `Có ${k} cột chỉ số lớn hơn ${m}.`], { hinh: b.hinh }); },
    xep: (r) => { const b = bd(r), d = b.cot.map((c, i) => [c, b.so[i]] as const).sort((x, y) => y[1] - x[1]); return sapXep(r, `${b.ten}. Xếp các cột từ cao đến thấp.`, d.map((x) => x[0]), ["Tìm cột cao nhất trước.", d.map((x) => `${x[0]}: ${x[1]}`).join("; ")], b.hinh); },
  },
});
