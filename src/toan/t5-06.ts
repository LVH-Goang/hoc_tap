import { vs, tp, ps, type May, raSo, boSinh } from "./cong-cu";
import { giaiToan } from "./giai-toan";

const PT = [5, 10, 15, 20, 25, 30, 40, 45, 50, 60, 75, 80];
const cap = (r: May) => { const p = r.chon(PT), b = r.lap(() => r.so(2, 80) * 5, (x) => (x * p) % 100 === 0); return { p, b, a: (b * p) / 100 }; };
// Tỉ số phần trăm
export default boSinh("T5-06", 1000000, {
  1: {
    viet: (r) => { const t = r.so(1, 99); return raSo(r, `Viết dưới dạng tỉ số phần trăm: ${ps(t, 100)} là bao nhiêu phần trăm?`, t, [[100 - t, "Con đọc tử số nhé."], [t * 10, "Mẫu số đã là 100 rồi."]], ["Phần trăm nghĩa là phần của bao nhiêu?", "Mẫu số là 100 thì tử số chính là số phần trăm.", `${ps(t, 100)} = ${t}%`], { donVi: "%" }); },
    tuTP: (r) => { const t = r.lap(() => r.so(1, 99), (x) => x % 10 !== 0); return raSo(r, `Số ${tp(t, 2)} viết thành bao nhiêu phần trăm?`, t, [[tp(t, 1), "Con nhân với 100 nhé."], [t * 10, "Con nhân với 100 nhé."]], ["Nhân với 100 rồi viết thêm dấu %.", `${tp(t, 2)} = ${t}%`], { donVi: "%" }); },
    muoi: (r) => { const b = r.so(2, 90) * 10, p = r.chon([10, 50]); return raSo(r, `${p}% của ${b} là bao nhiêu?`, (b * p) / 100, [...(b > p ? [[b - p, "Con tính phần trăm của số, không trừ số phần trăm."] as const] : []), [p === 10 ? b / 2 : b / 10, "Con xem lại số phần trăm."]], [p === 10 ? "10% là một phần mười, con chia cho 10." : "50% là một nửa, con chia cho 2.", `${b} : ${p === 10 ? 10 : 2} = ${(b * p) / 100}`]); },
  },
  2: {
    timTi: (r) => { const { p, b, a } = r.lap(() => cap(r), (x) => x.a > 0); return raSo(r, `Tìm tỉ số phần trăm của ${a} và ${b}.`, p, [[100 - p, "Đó là phần còn lại."], [a, "Con lấy số thứ nhất chia số thứ hai rồi nhân 100."]], ["Lấy số thứ nhất chia số thứ hai, nhân với 100.", `${a} : ${b} × 100 = ${p}. Vậy là ${p}%.`], { donVi: "%" }); },
    giaTri: (r) => { const { p, b, a } = cap(r); return raSo(r, `Tìm ${p}% của ${b}.`, a, [[b - a, "Đó là phần còn lại."], [(b * p) / 10, "Con chia cho 100 nhé."]], ["Lấy số đó chia cho 100 rồi nhân với số phần trăm.", `${b} : 100 × ${p} = ${a}`]); },
  },
  3: {
    tuLuanNam: (r) => {
      // Mỗi bối cảnh có khoảng số riêng; số phần trăm khác 50 để đáp số không trùng bước đầu
      const chonSo = (tu: number, den: number, buoc: number, pt: readonly number[]) => r.lap(() => ({ n: r.so(tu / buoc, den / buoc) * buoc, p: r.chon(pt) }), (y) => (y.n * y.p) % 100 === 0);
      const i = r.so(0, 3), { n, p } = [() => chonSo(20, 45, 1, [40, 45, 55, 60]), () => chonSo(100, 300, 10, [10, 15, 20, 25, 30, 35, 40]), () => chonSo(40, 180, 10, [20, 25, 30, 35, 40, 45, 60]), () => chonSo(40, 200, 10, [20, 25, 30, 35, 40, 45, 60])][i]();
      const x = (n * p) / 100;
      const [de, dv, v] = ([
        [`Lớp học có ${n} học sinh, trong đó ${p}% là học sinh nữ. Hỏi lớp học có bao nhiêu học sinh nam?`, "học sinh", "học sinh nữ"],
        [`Một trường có ${n} học sinh lớp Năm. Có ${p}% số học sinh tham gia câu lạc bộ cờ vua. Hỏi có bao nhiêu học sinh không tham gia câu lạc bộ cờ vua?`, "học sinh", "học sinh tham gia"],
        [`Một đàn có ${n} con gà và vịt, trong đó ${p}% là vịt. Hỏi đàn có bao nhiêu con gà?`, "con", "con vịt"],
        [`Vườn nhà bác Hai có ${n} cây ăn quả, trong đó ${p}% là cây cam. Hỏi vườn có bao nhiêu cây ăn quả khác?`, "cây", "cây cam"],
      ] as const)[i];
      return giaiToan(de, n - x, `Tìm ${p}% của ${n} trước, rồi lấy tất cả trừ đi.`, [`${n} : 100 × ${p} = ${x} (${v})`, `${n} − ${x} = ${n - x} (${dv})`], { donVi: dv });
    },
    giamGia: (r) => { const p = r.chon([10, 20, 25, 30, 50]), g = r.so(4, 40) * 20000, hoi = r.co(), v = r.chon(["đôi giày", "chiếc cặp", "bộ xếp hình", "chiếc áo khoác"]); return raSo(r, `Một ${v} giá ${vs(g)} đồng được giảm giá ${p}%. ${hoi ? "Sau khi giảm, giá còn" : "Số tiền được giảm là"} bao nhiêu?`, hoi ? g - (g * p) / 100 : (g * p) / 100, [[hoi ? (g * p) / 100 : g - (g * p) / 100, hoi ? "Đó là số tiền được giảm. Con trừ tiếp nhé." : "Đó là giá sau khi giảm."], [hoi ? g - p * 1000 : p * 1000, `${p}% là một phần của giá tiền, không phải ${p} nghìn đồng.`], [g + (g * p) / 100, "Giảm giá thì giá phải thấp hơn lúc đầu."]], [`Tìm ${p}% của ${vs(g)} trước.`, `${vs(g)} : 100 × ${p} = ${vs((g * p) / 100)} (đồng)`, ...(hoi ? [`${vs(g)} − ${vs((g * p) / 100)} = ${vs(g - (g * p) / 100)} (đồng)`] : ["Đó chính là số tiền được giảm."])], { donVi: "đồng" }); },
    lop: (r) => { const { p, b, a } = r.lap(() => cap(r), (x) => x.b >= 20 && x.a > 0), [de, dv] = r.chon([[`Trường có ${b} học sinh lớp Năm, trong đó ${a} bạn biết bơi. Số bạn biết bơi chiếm bao nhiêu phần trăm?`, "%"], [`Một vườn có ${b} cây, trong đó có ${a} cây ăn quả. Số cây ăn quả chiếm bao nhiêu phần trăm?`, "%"], [`Đội gieo ${b} hạt, có ${a} hạt nảy mầm. Số hạt nảy mầm chiếm bao nhiêu phần trăm?`, "%"]] as const); return raSo(r, de, p, [[100 - p, "Đó là phần còn lại."]], ["Lấy phần cần tìm chia cho tất cả, nhân với 100.", `${a} : ${b} × 100 = ${p}. Vậy là ${p}%.`], { donVi: dv }); },
    conLai: (r) => { const { p, b, a } = cap(r); const [de, dv] = r.chon([[`Cửa hàng có ${b} kg hoa quả, đã bán ${p}% số hoa quả đó. Cửa hàng còn lại bao nhiêu hoa quả?`, "kg"], [`Bể có ${b} lít nước, đã dùng ${p}% số nước đó. Bể còn lại bao nhiêu nước?`, "lít"], [`Cuộn dây dài ${b} m, đã cắt đi ${p}% cuộn dây. Cuộn dây còn lại dài bao nhiêu?`, "m"]] as const); return raSo(r, de, b - a, [[a, "Đó là phần đã bớt đi. Con tìm phần còn lại."]], ["Tìm phần đã bớt đi trước, rồi làm phép trừ.", `${b} : 100 × ${p} = ${a} (${dv})`, `${b} − ${a} = ${b - a} (${dv})`], { donVi: dv }); },
  },
});
