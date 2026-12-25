import { type May, raSo, boSinh, demNho, quenNho, truNguoc, haiTen } from "./cong-cu";
import { giaiToan } from "./giai-toan";

type BC = readonly [de: (t: string, u: string, a: number, b: number) => string, donVi: string];
const HON: BC[] = [
  [(t, u, a, b) => `${t} có ${a} viên bi. ${u} có nhiều hơn ${t} ${b} viên bi. ${u} có bao nhiêu viên bi?`, "viên bi"],
  [(t, u, a, b) => `Nhà ${t} nuôi ${a} con vịt. Nhà ${u} nuôi nhiều hơn nhà ${t} ${b} con vịt. Nhà ${u} nuôi bao nhiêu con vịt?`, "con"],
  [(t, u, a, b) => `${t} nhảy dây được ${a} cái. ${u} nhảy được nhiều hơn ${t} ${b} cái. ${u} nhảy được bao nhiêu cái?`, "cái"],
  [(_, _2, a, b) => `Thùng thứ nhất có ${a} lít dầu. Thùng thứ hai có nhiều hơn thùng thứ nhất ${b} lít. Thùng thứ hai có bao nhiêu lít dầu?`, "lít"],
  [(_, _2, a, b) => `Khối Ba trồng ${a} cây. Khối Bốn trồng nhiều hơn khối Ba ${b} cây. Khối Bốn trồng bao nhiêu cây?`, "cây"],
  [(t, u, a, b) => `${t} cân nặng ${a} kg. Bố của ${t} nặng hơn ${t} ${b} kg. Bố cân nặng bao nhiêu ki-lô-gam?`.replace("_", u), "kg"],
];
const KEM: BC[] = [
  [(t, u, a, b) => `${t} có ${a} nhãn vở. ${u} có ít hơn ${t} ${b} nhãn vở. ${u} có bao nhiêu nhãn vở?`, "nhãn vở"],
  [(_, _2, a, b) => `Buổi sáng cửa hàng bán ${a} kg gạo. Buổi chiều bán ít hơn buổi sáng ${b} kg. Buổi chiều bán bao nhiêu ki-lô-gam gạo?`, "kg"],
  [(t, _, a, b) => `Anh hái ${a} quả cam. ${t} hái ít hơn anh ${b} quả. ${t} hái được bao nhiêu quả cam?`, "quả"],
  [(_, _2, a, b) => `Sợi dây xanh dài ${a} cm. Sợi dây đỏ ngắn hơn sợi dây xanh ${b} cm. Sợi dây đỏ dài bao nhiêu xăng-ti-mét?`, "cm"],
  [(_, _2, a, b) => `Toa tàu thứ nhất có ${a} người. Toa thứ hai có ít hơn toa thứ nhất ${b} người. Toa thứ hai có bao nhiêu người?`, "người"],
  [(t, _, a, b) => `Bà năm nay ${a} tuổi. Mẹ của ${t} kém bà ${b} tuổi. Mẹ năm nay bao nhiêu tuổi?`, "tuổi"],
];
const NHAN: BC[] = [
  [(_, _2, a, b) => `Mỗi hộp có ${a} chiếc bánh. ${b} hộp như thế có bao nhiêu chiếc bánh?`, "chiếc"],
  [(_, _2, a, b) => `Mỗi bạn được ${a} chiếc bút. ${b} bạn có tất cả bao nhiêu chiếc bút?`, "chiếc"],
  [(_, _2, a, b) => `Mỗi túi đựng ${a} kg gạo. ${b} túi đựng bao nhiêu ki-lô-gam gạo?`, "kg"],
];
const CHIA: BC[] = [
  [(_, _2, a, b) => `Chia đều ${a} quyển truyện cho ${b} tổ. Mỗi tổ được mấy quyển?`, "quyển"],
  [(_, _2, a, b) => `Có ${a} quả trứng, xếp mỗi khay ${b} quả. Xếp được mấy khay?`, "khay"],
  [(_, _2, a, b) => `Cắt sợi dây dài ${a} m thành ${b} đoạn bằng nhau. Mỗi đoạn dài mấy mét?`, "m"],
];
const congTru = (r: May, ds: BC[], cong: boolean, luot: number) => {
  const [de, donVi] = r.chon(ds), [t, u] = haiTen(r), tuoi = donVi === "tuổi", nang = cong && donVi === "kg";
  const [a, b] = r.lap(() => [tuoi ? r.so(58, 75) : nang ? r.so(20, 32) : r.so(15, 80), tuoi ? r.so(24, 32) : nang ? r.so(28, 45) : r.so(5, 40)], ([x, y]) => (cong ? x !== y && x + y < 100 : x - y >= 5) && demNho(x, y, cong ? "+" : "−").luot === luot);
  const k = cong ? a + b : a - b;
  return raSo(r, de(t, u, a, b), k, [[cong ? a - b : a + b, cong ? "Số cần tìm lớn hơn, con làm phép cộng." : "Số cần tìm bé hơn, con làm phép trừ."], [cong ? quenNho(a, b) : truNguoc(a, b), "Con xem lại phép tính có nhớ."]], ["Số cần tìm lớn hơn hay bé hơn số đã biết?", cong ? "Số cần tìm lớn hơn nên con làm phép cộng." : "Số cần tìm bé hơn nên con làm phép trừ.", `${a} ${cong ? "+" : "−"} ${b} = ${k} (${donVi})`], { donVi });
};
/** Tự luận: nhiều hơn, cộng có nhớ một lượt (bỏ mẫu cân nặng của bố vì số liệu riêng) */
const tuLuanHon = (r: May) => {
  const [de, donVi] = r.chon(HON.filter((x) => x[1] !== "kg")), [t, u] = haiTen(r);
  const [a, b] = r.lap(() => [r.so(15, 80), r.so(5, 40)], ([x, y]) => x !== y && x + y < 100 && demNho(x, y, "+").luot === 1);
  return giaiToan(de(t, u, a, b), a + b, "Số cần tìm lớn hơn số đã biết nên con làm phép cộng.", [`${a} + ${b} = ${a + b} (${donVi})`], { donVi });
};
/** Cặp số cho bảng 2 và 5. Bỏ 2 và 2: 2 + 2 = 2 × 2, 4 − 2 = 4 : 2, chọn sai phép tính vẫn ra đúng */
const capNhanChia = (r: May) => r.lap(() => [r.chon([2, 5]), r.so(2, 10)] as const, ([b, k]) => b !== 2 || k !== 2);
/** Tự luận: một phép nhân hoặc chia trong bảng 2 và 5 */
const tuLuanNhanChia = (r: May) => {
  const nhan = r.co(), [b, k] = capNhanChia(r);
  if (nhan) { const [de, donVi] = r.chon(NHAN); return giaiToan(de("", "", b, k), b * k, "Mỗi phần đều bằng nhau nên con làm phép nhân.", [`${b} × ${k} = ${b * k} (${donVi})`], { donVi }); }
  const [de, donVi] = r.chon(CHIA);
  return giaiToan(de("", "", b * k, b), k, "Chia thành các phần bằng nhau nên con làm phép chia.", [`${b * k} : ${b} = ${k} (${donVi})`], { donVi });
};
// Toán có lời văn, một bước tính
export default boSinh("T2-11", 1000, {
  1: { hon: (r) => congTru(r, HON, true, 0), kem: (r) => congTru(r, KEM, false, 0) },
  2: { hon: (r) => congTru(r, HON, true, 1), kem: (r) => congTru(r, KEM, false, 1), tuLuanHon },
  3: {
    nhan: (r) => { const [de, donVi] = r.chon(NHAN), [a, b] = capNhanChia(r); return raSo(r, de("", "", a, b), a * b, [[a + b, "Mỗi phần đều bằng nhau, con làm phép nhân."]], ["Có mấy phần bằng nhau, mỗi phần có bao nhiêu?", `${a} được lấy ${b} lần, làm phép nhân.`, `${a} × ${b} = ${a * b} (${donVi})`], { donVi }); },
    chia: (r) => { const [de, donVi] = r.chon(CHIA), [b, k] = capNhanChia(r); return raSo(r, de("", "", b * k, b), k, [[b * k - b, "Các phần bằng nhau, con làm phép chia."]], ["Bài hỏi gộp các phần lại hay chia ra thành các phần?", "Chia thành các phần bằng nhau thì làm phép chia.", `${b * k} : ${b} = ${k} (${donVi})`], { donVi }); },
    tuLuanNhanChia,
    nghin: (r) => { const i = r.so(0, 2), [a, b] = r.lap(() => [r.so(210, 899), r.so(101, 650)], ([x, y]) => x - y > 50 && demNho(x, y, "−").luot === 1 && (i !== 0 || (y * 10 >= x * 4 && y * 10 <= x * 6))), [de, dv] = ([ [`Trường học có ${a} học sinh, trong đó có ${b} học sinh nam. Trường có bao nhiêu học sinh nữ?`, "học sinh"], [`Kho có ${a} bao gạo. Đã chuyển đi ${b} bao. Kho còn lại bao nhiêu bao gạo?`, "bao"], [`Quãng đường dài ${a} km. Xe đã đi ${b} km. Còn phải đi bao nhiêu ki-lô-mét nữa?`, "km"]] as const)[i]; return raSo(r, de, a - b, [[a + b, "Tìm phần còn lại thì làm phép trừ."], [truNguoc(a, b), "Con xem lại phép trừ có nhớ."]], ["Bài hỏi số tất cả hay hỏi một phần?", "Biết tất cả và biết một phần. Tìm phần kia thì làm phép trừ.", `${a} − ${b} = ${a - b} (${dv})`], { donVi: dv }); },
  },
});
