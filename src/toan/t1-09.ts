import { type May, chon, raSo, boSinh, demNho, ten } from "./cong-cu";
import { giaiToan } from "./giai-toan";

type BC = readonly [de: (t: string, a: number, b: number) => string, donVi: string, toiDa: number, toiThieu?: number];
const THEM: BC[] = [
  [(t, a, b) => `${t} có ${a} nhãn vở. Ông cho thêm ${b} nhãn vở. ${t} có tất cả bao nhiêu nhãn vở?`, "nhãn vở", 60],
  [(_, a, b) => `Mẹ trồng ${a} cây cam và ${b} cây bưởi. Mẹ trồng tất cả bao nhiêu cây?`, "cây", 60],
  [(_, a, b) => `Đàn gà có ${a} con gà nâu và ${b} con gà trắng. Đàn gà có tất cả bao nhiêu con?`, "con", 60],
  [(_, a, b) => `Trên xe buýt có ${a} người. Có thêm ${b} người lên xe. Trên xe có tất cả bao nhiêu người?`, "người", 45],
  [(t, a, b) => `Hôm qua ${t} đọc ${a} trang sách. Hôm nay ${t} đọc ${b} trang. Cả hai ngày đọc bao nhiêu trang?`, "trang", 60],
  [(t, a, b) => `${t} gấp ${a} chiếc thuyền giấy. Bạn của ${t} gấp ${b} chiếc. Cả hai bạn gấp được bao nhiêu chiếc?`, "chiếc", 50],
  [(_, a, b) => `Buổi sáng chú Tư bán ${a} quả trứng. Buổi chiều chú bán ${b} quả. Cả ngày chú bán bao nhiêu quả?`, "quả", 99],
];
const BOT: BC[] = [
  [(t, a, b) => `${t} có ${a} quả bóng bay. Có ${b} quả bay mất. ${t} còn lại bao nhiêu quả?`, "quả", 30],
  [(_, a, b) => `Trong rổ có ${a} quả cam. Chị lấy ra ${b} quả. Trong rổ còn lại bao nhiêu quả?`, "quả", 60],
  [(_, a, b) => `Trên cây có ${a} con chim. Có ${b} con bay đi. Trên cây còn lại bao nhiêu con?`, "con", 50],
  [(_, a, b) => `Ở sân có ${a} bạn chơi. Có ${b} bạn về lớp. Ở sân còn lại bao nhiêu bạn?`, "bạn", 60],
  [(t, a, b) => `Quyển truyện có ${a} trang. ${t} đã đọc ${b} trang. Còn bao nhiêu trang chưa đọc?`, "trang", 99, 20],
  [(_, a, b) => `Bố mua ${a} quả trứng. Bố đã dùng ${b} quả để nấu ăn. Còn lại bao nhiêu quả trứng?`, "quả", 40],
  [(t, a, b) => `${t} có ${a} que tính. ${t} cho bạn ${b} que. ${t} còn lại bao nhiêu que tính?`, "que tính", 60],
];
const PHAN: BC[] = [
  [(_, a, b) => `Lớp học có ${a} bạn, trong đó có ${b} bạn nữ. Lớp có bao nhiêu bạn nam?`, "bạn", 39],
  [(t, a, b) => `Nhà ${t} nuôi ${a} con gà và vịt, trong đó có ${b} con gà. Có bao nhiêu con vịt?`, "con", 99],
  [(_, a, b) => `Thầy giáo có ${a} chiếc bút xanh và đỏ, trong đó có ${b} chiếc bút xanh. Có bao nhiêu chiếc bút đỏ?`, "chiếc", 50],
  [(_, a, b) => `Vườn có ${a} bông hoa hồng và hoa cúc, trong đó có ${b} bông hoa hồng. Có bao nhiêu bông hoa cúc?`, "bông", 60],
  [(_, a, b) => `Đoàn tham quan có ${a} người, trong đó có ${b} người lớn. Có bao nhiêu trẻ em?`, "trẻ em", 60],
  [(t, a, b) => `${t} có ${a} viên bi xanh và vàng, trong đó có ${b} viên bi xanh. Có bao nhiêu viên bi vàng?`, "viên", 60],
];
const lam = (r: May, ds: BC[], cong: boolean, den: number, tu = 2) => {
  const [de, donVi, gh, tt = 0] = r.chon(ds.filter((x) => (x[3] ?? 0) <= den)), max = Math.min(den, gh), phan = ds === PHAN, it = phan ? 5 : 1, con = phan ? 5 : 2;
  const [a, b] = r.lap(() => [r.so(Math.max(tu, tt), max), r.so(it, max)], ([x, y]) => (cong ? x + y <= max && demNho(x, y, "+").luot === 0 : x - y >= con && demNho(x, y, "−").luot === 0));
  const k = cong ? a + b : a - b;
  return raSo(r, de(ten(r), a, b), k, [...(cong && a === b ? [] : [[cong ? Math.abs(a - b) : a + b, cong ? "Gộp lại thì làm phép cộng nhé." : phan ? "Số tìm được là một phần, phải bé hơn số tất cả." : "Bớt đi thì làm phép trừ nhé."] as const]), [a, "Con dùng cả hai số trong bài nhé."]],
    [phan ? "Bài hỏi số tất cả hay hỏi một phần?" : cong ? "Bài hỏi gộp lại hay bớt đi?" : "Số lượng tăng lên hay bớt đi?",
      cong ? "Gộp cả hai số lại thì làm phép cộng." : phan ? "Biết tất cả và biết một phần. Tìm phần kia thì làm phép trừ." : "Tìm phần còn lại thì làm phép trừ.", `${a} ${cong ? "+" : "−"} ${b} = ${k} (${donVi})`], { donVi });
};
/** Tự luận: viết một phép cộng hoặc trừ không nhớ trong phạm vi 60, rồi đáp số */
const tuLuan = (r: May, cong: boolean) => {
  const [de, donVi, gh, tt = 0] = r.chon((cong ? THEM : BOT).filter((x) => (x[3] ?? 0) <= 60)), max = Math.min(60, gh);
  const [a, b] = r.lap(() => [r.so(Math.max(10, tt), max), r.so(2, max)], ([x, y]) => (cong ? x + y <= max && demNho(x, y, "+").luot === 0 : x - y >= 2 && demNho(x, y, "−").luot === 0));
  const k = cong ? a + b : a - b;
  return giaiToan(de(ten(r), a, b), k, cong ? "Gộp hai số lại thì làm phép cộng." : "Bớt đi thì làm phép trừ.", [`${a} ${cong ? "+" : "−"} ${b} = ${k} (${donVi})`], { donVi });
};
// Toán có lời văn: một phép cộng hoặc trừ, không nhớ
export default boSinh("T1-09", 100, {
  1: { them: (r) => lam(r, THEM, true, 10), bot: (r) => lam(r, BOT, false, 10) },
  2: { them: (r) => lam(r, THEM, true, 60, 10), bot: (r) => lam(r, BOT, false, 60, 11), tuLuanCong: (r) => tuLuan(r, true), tuLuanTru: (r) => tuLuan(r, false) },
  3: {
    phan: (r) => lam(r, PHAN, false, 99, 20),
    chonPhep: (r) => {
      const cong = r.co(), [de, , gh, tt = 0] = r.chon(cong ? THEM : BOT);
      // số đầu lớn hơn số sau để phép trừ ở lựa chọn sai vẫn làm được
      const [a, b] = r.lap(() => [r.so(Math.max(11, tt), gh), r.so(2, gh)], ([x, y]) => (cong ? x > y && x + y <= gh && demNho(x, y, "+").luot === 0 : x > y && demNho(x, y, "−").luot === 0) && demNho(y, y, "+").luot === 0 && x !== 3 * y);
      return chon(r, `${de(ten(r), a, b)} Chọn phép tính đúng.`, cong ? `${a} + ${b}` : `${a} − ${b}`, [[cong ? `${a} − ${b}` : `${a} + ${b}`, cong ? "Gộp lại thì làm phép cộng." : "Bớt đi thì làm phép trừ."], [`${b} + ${b}`, "Con dùng cả hai số trong bài nhé."]], [cong ? "Bài hỏi gộp lại hay bớt đi?" : "Trong bài, số lượng tăng lên hay bớt đi?", cong ? `Gộp lại nên chọn ${a} + ${b}.` : `Bớt đi nên chọn ${a} − ${b}.`]);
    },
  },
});
