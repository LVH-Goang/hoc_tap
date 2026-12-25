import { vs, type May, raSo, boSinh, haiTen } from "./cong-cu";
import { giaiToan } from "./giai-toan";

type BC = readonly [de: (t: string, u: string, a: number, b: number, c: number) => string, donVi: string, tu?: number, den?: number];
const GAP: BC[] = [
  [(t, u, a, b) => `${t} có ${a} nhãn vở. Số nhãn vở của ${u} gấp ${b} lần số nhãn vở của ${t}. Cả hai bạn có bao nhiêu nhãn vở?`, "nhãn vở", 8, 25],
  [(_, _2, a, b) => `Buổi sáng cửa hàng bán ${a} kg gạo. Buổi chiều bán gấp ${b} lần buổi sáng. Cả ngày bán bao nhiêu ki-lô-gam gạo?`, "kg", 15, 60],
  [(_, _2, a, b) => `Thùng nhỏ đựng ${a} lít nước. Thùng to đựng gấp ${b} lần thùng nhỏ. Cả hai thùng đựng bao nhiêu lít nước?`, "lít", 8, 30],
];
const HON: BC[] = [
  [(_, _2, a, b) => `Đội Một trồng ${a} cây. Đội Hai trồng nhiều hơn đội Một ${b} cây. Cả hai đội trồng bao nhiêu cây?`, "cây"],
  [(t, u, a, b) => `${t} xếp được ${a} ngôi sao. ${u} xếp nhiều hơn ${t} ${b} ngôi sao. Cả hai bạn xếp được bao nhiêu ngôi sao?`, "ngôi sao"],
  [(_, _2, a, b) => `Ngày đầu mẹ lái xe đi ${a} km. Ngày sau mẹ đi nhiều hơn ngày đầu ${b} km. Cả hai ngày mẹ đi bao nhiêu ki-lô-mét?`, "km"],
];
const CHIA: BC[] = [
  [(_, _2, a, b, c) => `Có ${a} chiếc bánh. Bà lấy ra ${b} chiếc, còn lại xếp đều vào ${c} hộp. Mỗi hộp có bao nhiêu chiếc?`, "chiếc"],
  [(_, _2, a, b, c) => `Cuộn dây dài ${a} m. Cô thợ điện cắt đi ${b} m, còn lại chia thành ${c} đoạn bằng nhau. Mỗi đoạn dài bao nhiêu mét?`, "m"],
  [(_, _2, a, b, c) => `Thư viện có ${a} quyển sách mới. Đã cho mượn ${b} quyển, còn lại xếp đều lên ${c} giá. Mỗi giá có bao nhiêu quyển?`, "quyển"],
];
const RUT: BC[] = [
  [(_, _2, a, b, c) => `${b} túi gạo như nhau nặng ${a} kg. ${c} túi gạo như thế nặng bao nhiêu ki-lô-gam?`, "kg"],
  [(_, _2, a, b, c) => `${b} hộp bút như nhau có ${a} chiếc bút. ${c} hộp như thế có bao nhiêu chiếc bút?`, "chiếc"],
  [(_, _2, a, b, c) => `${b} hàng ghế như nhau có ${a} chiếc ghế. ${c} hàng như thế có bao nhiêu chiếc ghế?`, "chiếc"],
];
const MUA: BC[] = [
  [(t, _, a, b, c) => `${t} mua ${a} quyển vở, mỗi quyển giá ${vs(b)} đồng, và đưa chú bán hàng ${vs(c)} đồng. Chú trả lại bao nhiêu tiền?`, "đồng"],
  [(t, _, a, b, c) => `Bố của ${t} mua ${a} bó rau, mỗi bó giá ${vs(b)} đồng, và đưa ${vs(c)} đồng. Bố được trả lại bao nhiêu tiền?`, "đồng"],
  [(t, _, a, b, c) => `Chị của ${t} mua ${a} cái bánh mì, mỗi cái giá ${vs(b)} đồng, và đưa cô bán hàng ${vs(c)} đồng. Cô trả lại bao nhiêu tiền?`, "đồng"],
];
const dung = (r: May, ds: BC[]) => { const [de, donVi, tu = 8, den = 60] = r.chon(ds), [t, u] = haiTen(r); return { donVi, tu, den, viet: (a: number, b: number, c = 0) => de(t, u, a, b, c) }; };
// Toán có lời văn, không quá hai bước tính
export default boSinh("T3-13", 100000, {
  1: {
    motBuoc: (r) => { const a = r.so(12, 90), b = r.so(2, 9), [de, dv] = r.chon([[`Mỗi thùng có ${a} gói bánh. ${b} thùng có bao nhiêu gói bánh?`, "gói"], [`Mỗi bao gạo nặng ${a} kg. ${b} bao như thế nặng bao nhiêu ki-lô-gam?`, "kg"], [`Mỗi ngày xe đi ${a} km. ${b} ngày xe đi bao nhiêu ki-lô-mét?`, "km"]] as const); return raSo(r, de, a * b, [[a + b, "Các phần đều bằng nhau, con làm phép nhân."]], ["Có mấy phần bằng nhau, mỗi phần có bao nhiêu?", `${a} được lấy ${b} lần, làm phép nhân.`, `${a} × ${b} = ${a * b} (${dv})`], { donVi: dv }); },
    giamLan: (r) => { const b = r.so(2, 9), k = r.so(5, 30), a = b * k, [t, u] = haiTen(r), [de, dv] = r.chon([[`Sợi dây đỏ dài ${a} cm, gấp ${b} lần sợi dây xanh. Sợi dây xanh dài bao nhiêu xăng-ti-mét?`, "cm"], [`${t} có ${a} viên bi, gấp ${b} lần số bi của ${u}. ${u} có bao nhiêu viên bi?`, "viên"]] as const); return raSo(r, de, k, [[a * b, "Số cần tìm bé hơn, con làm phép chia."], [a - b, "“Gấp mấy lần” thì không dùng phép trừ."]], ["Số cần tìm là số lớn hay số bé?", "Biết số lớn và số lần gấp. Muốn tìm số bé thì làm phép chia.", `${a} : ${b} = ${k} (${dv})`], { donVi: dv }); },
  },
  2: {
    gap: (r) => { const d = dung(r, GAP), a = r.so(d.tu, d.den), b = r.so(2, 5); return raSo(r, d.viet(a, b), a + a * b, [[a * b, "Đề hỏi cả hai. Con mới tính một bên."], [a + b, "Gấp mấy lần thì làm phép nhân."]], ["Đề hỏi cả hai. Con đã biết số của mỗi bên chưa?", "Tìm số của bên còn lại trước, rồi cộng cả hai.", `${a} × ${b} = ${a * b}`, `${a} + ${a * b} = ${a + a * b} (${d.donVi})`], { donVi: d.donVi }); },
    tuLuanGap: (r) => { const d = dung(r, GAP), a = r.so(d.tu, d.den), b = r.so(2, 5); return giaiToan(d.viet(a, b), a + a * b, "Tìm số của bên còn lại trước, rồi cộng cả hai.", [`${a} × ${b} = ${a * b}`, `${a} + ${a * b} = ${a + a * b} (${d.donVi})`], { donVi: d.donVi, ketQuaCan: [a * b] }); },
    hon: (r) => { const d = dung(r, HON), a = r.so(35, 180), b = r.so(6, 30); return raSo(r, d.viet(a, b), a + a + b, [[a + b, "Đề hỏi cả hai. Con mới tính một bên."], [a * 2 - b, "“Nhiều hơn” thì cộng thêm."]], ["Đề hỏi cả hai. Con đã biết số của mỗi bên chưa?", "Tìm số của bên còn lại trước, rồi cộng cả hai.", `${a} + ${b} = ${a + b}`, `${a} + ${a + b} = ${a * 2 + b} (${d.donVi})`], { donVi: d.donVi }); },
  },
  3: {
    tuLuanTraLai: (r) => { const d = dung(r, MUA), a = r.so(2, 5), b = r.so(5, 12) * 1000, c = r.lap(() => r.chon([20000, 50000, 100000]), (x) => x > a * b); return giaiToan(d.viet(a, b, c), c - a * b, "Tính tiền hàng trước, rồi lấy tiền đưa trừ tiền hàng.", [`${vs(b)} × ${a} = ${vs(a * b)} (đồng)`, `${vs(c)} − ${vs(a * b)} = ${vs(c - a * b)} (đồng)`], { donVi: "đồng", ketQuaCan: [a * b] }); },
    botChia: (r) => { const d = dung(r, CHIA), c = r.so(2, 9), k = r.so(8, 40), b = r.so(5, 60), a = c * k + b; return raSo(r, d.viet(a, b, c), k, [[a - b, "Con còn một bước chia đều nữa."], [k + 1]], ["Tìm phần còn lại trước, rồi chia đều.", `${a} − ${b} = ${a - b}`, `${a - b} : ${c} = ${k} (${d.donVi})`], { donVi: d.donVi }); },
    rutDonVi: (r) => { const d = dung(r, RUT), b = r.so(2, 6), k = r.so(4, 12), c = r.lap(() => r.so(2, 9), (x) => x !== b); return raSo(r, d.viet(b * k, b, c), k * c, [[k, "Đó mới là một phần. Con nhân tiếp nhé."], [b * k * c, "Con tìm một phần trước đã."]], [`Tìm số ${d.donVi === "kg" ? "ki-lô-gam" : "chiếc"} của một ${d.viet(0, 0, 0).split(" ")[1]} trước, bằng phép chia.`, `${b * k} : ${b} = ${k}`, `${k} × ${c} = ${k * c} (${d.donVi})`], { donVi: d.donVi }); },
    traLai: (r) => { const d = dung(r, MUA), a = r.so(2, 5), b = r.so(5, 12) * 1000, c = r.lap(() => r.chon([20000, 50000, 100000]), (x) => x > a * b); return raSo(r, d.viet(a, b, c), c - a * b, [[a * b, "Đó là tiền hàng. Con tìm tiền trả lại nhé."], [c - b, `Mua ${a} món chứ không phải một món.`]], ["Tính tiền hàng trước, rồi lấy tiền đưa trừ tiền hàng.", `${vs(b)} × ${a} = ${vs(a * b)}`, `${vs(c)} − ${vs(a * b)} = ${vs(c - a * b)} (đồng)`], { donVi: "đồng" }); },
  },
});
