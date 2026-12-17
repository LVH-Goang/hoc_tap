import { vs, type May, chon, dien, raSo, boSinh } from "./cong-cu";

const bangSL = (r: May) => {
  const [dau, hang, cot, dv, tu, den, goi, lam, vat] = r.chon([
    ["Lớp", "Số cây", ["3A", "3B", "3C"], "cây", 12, 40, "lớp ", "trồng được", "cây"],
    ["Ngày", "Số vé", ["Thứ Sáu", "Thứ Bảy", "Chủ nhật"], "vé", 50, 300, "", "bán được", "vé"],
    ["Tổ", "Số quyển sách", ["Một", "Hai", "Ba"], "quyển", 15, 60, "tổ ", "góp được", "quyển sách"],
    ["Xe", "Số thùng hàng", ["Đỏ", "Xanh", "Trắng"], "thùng", 10, 80, "xe ", "chở được", "thùng hàng"],
  ] as const);
  const so = r.khac(3, tu, den);
  const viet = (i: number) => `${goi}${goi === "xe " ? cot[i].toLowerCase() : cot[i].replace(/^Thứ/, "thứ")}`;
  return { cot, dv, so, loai: dau.toLowerCase(), lam, vat, viet, hinh: { loai: "bang" as const, cot: [dau, hang], hang: cot.map((c, i) => [c, vs(so[i])]) } };
};
// Bảng số liệu và khả năng xảy ra
export default boSinh("T3-12", 1000, {
  1: {
    doc: (r) => { const b = bangSL(r), i = r.so(0, 2); return raSo(r, `Nhìn bảng: ${b.viet(i)} ${b.lam} bao nhiêu ${b.vat}?`, b.so[i], b.so.filter((_, k) => k !== i).map((x) => [x, "Con dóng đúng hàng nhé."]), [`Tìm hàng “${b.cot[i]}” rồi đọc số ở cột bên cạnh.`, `${b.cot[i]}: ${b.so[i]} ${b.dv}.`], { hinh: b.hinh }); },
    nhieuNhat: (r) => { const b = bangSL(r), nhieu = r.co(), k = b.so.indexOf(nhieu ? Math.max(...b.so) : Math.min(...b.so)); return chon(r, `Nhìn bảng: ${b.loai} nào ${b.lam} ${nhieu ? "nhiều" : "ít"} ${b.vat} nhất?`, b.cot[k], b.cot.filter((_, i) => i !== k).map((x) => [x]), ["So sánh các số trong bảng.", `${b.cot[k]}: ${b.so[k]} ${b.dv}, ${nhieu ? "nhiều" : "ít"} nhất.`], { hinh: b.hinh, themGan: false }); },
  },
  2: {
    tong: (r) => { const b = bangSL(r), k = b.so.reduce((x, y) => x + y); return raSo(r, `Nhìn bảng: cả ba ${b.loai} ${b.lam} tất cả bao nhiêu ${b.vat}?`, k, [[b.so[0] + b.so[1], "Con còn thiếu một hàng."], [k + 10]], ["Cộng số ở cả ba hàng.", `${b.so.join(" + ")} = ${k} (${b.dv})`], { hinh: b.hinh, donVi: b.dv }); },
    hieu: (r) => { const b = bangSL(r), [i, j] = b.so[0] > b.so[1] ? [0, 1] : [1, 0]; return raSo(r, `Nhìn bảng: ${b.viet(i)} ${b.lam} nhiều hơn ${b.viet(j)} bao nhiêu ${b.vat}?`, b.so[i] - b.so[j], [[b.so[i] + b.so[j], "Tìm phần hơn thì làm phép trừ."], [b.so[i], "Đó là số của một hàng."]], ["Lấy số lớn trừ số bé.", `${b.so[i]} − ${b.so[j]} = ${b.so[i] - b.so[j]} (${b.dv})`], { hinh: b.hinh, donVi: b.dv }); },
    dongXu: (r) => { const m = r.chon(["ngua", "sap"] as const); return raSo(r, "Đồng xu có một mặt N và một mặt S. Tung một lần thì có mấy khả năng xảy ra?", 2, [[1, "Đồng xu có hai mặt nhé."], [3, "Đồng xu chỉ có hai mặt."]], ["Nghĩ xem mặt nào có thể hiện lên.", "Có 2 khả năng: hiện mặt N hoặc hiện mặt S."], { hinh: { loai: "dong-xu", mat: m } }); },
  },
  3: {
    haiMau: (r) => { const a = r.so(1, 5), b = r.co(0.3) ? 0 : r.so(1, 5), mau = b ? 2 : 1; return raSo(r, "Nhắm mắt lấy một quả bóng trong hộp. Có mấy khả năng về màu của quả bóng lấy được?", mau, [[a + b, "Con đếm số màu, không đếm số quả."], [3 - mau, b ? "Trong hộp có nhiều hơn một màu." : "Trong hộp chỉ có một màu."], [3]], ["Đếm xem trong hộp có mấy màu.", b ? "Có 2 khả năng: bóng vàng hoặc bóng đỏ." : "Chỉ có 1 khả năng: bóng vàng."], { hinh: { loai: "hop-bong", vang: a, do: b } }); },
    khaNang: (r) => { const [cau, k, l] = r.chon([["hiện mặt N", "Có thể", "Mặt N hoặc mặt S đều có thể hiện."], ["hiện mặt N hoặc mặt S", "Chắc chắn", "Đồng xu chỉ có hai mặt N và S."], ["hiện cả hai mặt cùng lúc", "Không thể", "Mỗi lần chỉ hiện một mặt."]] as const); return chon(r, `Tung một đồng xu có mặt N và mặt S. Việc “${cau}” có thể, chắc chắn hay không thể xảy ra?`, k, ["Có thể", "Chắc chắn", "Không thể"].filter((x) => x !== k).map((x) => [x]), ["Nghĩ xem việc đó luôn xảy ra, có lúc xảy ra hay không bao giờ.", `${l} Vậy đáp án là “${k}”.`], { hinh: { loai: "dong-xu", mat: r.chon(["ngua", "sap"] as const) } }); },
    thieu: (r) => { const b = bangSL(r), k = b.so.reduce((x, y) => x + y), i = r.so(0, 2); return dien(`Cả ba ${b.loai} ${b.lam} ${k} ${b.vat}. Số ở hàng “${b.cot[i]}” bị che. Số đó là bao nhiêu?`, b.so[i], ["Lấy tổng trừ đi hai số đã biết.", `${k} − ${b.so.filter((_, x) => x !== i).join(" − ")} = ${b.so[i]} (${b.dv})`], { donVi: b.dv, hinh: { ...b.hinh, hang: b.hinh.hang.map((h, x) => (x === i ? [h[0], "?"] : h)) } }); },
  },
});
