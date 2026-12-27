import { ketLuan } from "./buoc-tinh";
import { boSinh, chon, dien, dienDau, dungSai, noi, raSo, ten, type May } from "./cong-cu";

/** a, b là số chục; tổng không quá 9 chục */
const haiChuc = (r: May) => { const t = r.so(2, 9), a = r.so(1, t - 1); return { a, b: t - a, t }; };

const cong = (r: May) => {
  const { a, b, t } = haiChuc(r);
  return raSo(r, `Tính nhẩm:\n${a * 10} + ${b * 10} = ?`, t * 10, [[t, "Đó là số chục. Con viết thêm chữ số 0 nhé."], [Math.abs(a - b) * 10, "Dấu + là cộng thêm."], [(t + 1) * 10, "Con đếm lại số chục nhé."]],
    [`Nhẩm theo chục: ${a} chục cộng ${b} chục.`, `${a} chục + ${b} chục = ${t} chục`, `${a * 10} + ${b * 10} = ${t * 10}`]);
};
const tru = (r: May) => {
  const { a, b, t } = haiChuc(r);
  return raSo(r, `Tính nhẩm:\n${t * 10} − ${a * 10} = ?`, b * 10, [[b, "Đó là số chục. Con viết thêm chữ số 0 nhé."], [(t + a) * 10, "Dấu − là bớt đi."], [(b + 1) * 10, "Con đếm lùi lại nhé."]],
    [`Nhẩm theo chục: ${t} chục bớt ${a} chục.`, `${t} chục − ${a} chục = ${b} chục`, `${t * 10} − ${a * 10} = ${b * 10}`]);
};

const THEM = [["nhãn vở", "Mẹ cho thêm"], ["viên bi", "Bạn cho thêm"], ["que tính", "Cô giáo phát thêm"], ["con tem", "Bố tặng thêm"], ["hạt cườm", "Chị cho thêm"], ["tờ giấy màu", "Bà mua thêm"]] as const;
const BOT = [["Cửa hàng có", "quả bóng", "đã bán"], ["Trong thùng có", "quyển vở", "đã lấy ra"], ["Trên cây có", "quả cam", "đã hái"], ["Bác nông dân có", "quả trứng", "đã bán"], ["Trong hộp có", "cái kẹo", "đã chia"], ["Trên xe có", "bao gạo", "đã dỡ xuống"]] as const;

// Cộng, trừ số tròn chục đến 90, tính nhẩm
export default boSinh("T1-11", 90, {
  1: {
    cong,
    tru,
    chuc: (r) => {
      const { a, b, t } = haiChuc(r), c = r.co();
      return raSo(r, c ? `${a} chục + ${b} chục = ? chục` : `${t} chục − ${a} chục = ? chục`, c ? t : b, [[(c ? t : b) * 10, "Đề hỏi mấy chục, con ghi số chục thôi."], [c ? Math.abs(a - b) : t + a <= 9 ? t + a : t, c ? "Dấu + là cộng thêm." : "Dấu − là bớt đi."]],
        ["Đếm theo từng chục, giống như đếm que tính bó chục.", c ? `${a} chục + ${b} chục = ${t} chục` : `${t} chục − ${a} chục = ${b} chục`]);
    },
  },
  2: {
    cong,
    tru,
    dungSai: (r) => {
      const { a, b, t } = haiChuc(r), dung = r.co(), c = r.co(), that = (c ? t : b) * 10;
      const viet = dung ? that : r.lap(() => that + r.chon([-10, 10]), (x) => x >= 0 && x <= 90);
      const pt = c ? `${a * 10} + ${b * 10}` : `${t * 10} − ${a * 10}`;
      return dungSai(`Phép tính này đúng hay sai?\n${pt} = ${viet}`, dung, ["Con nhẩm theo số chục rồi so.", `${pt} = ${that}, nên phép tính này ${dung ? "đúng" : "sai"}.`]);
    },
    noiPhep: (r) => {
      const kq = r.khac(3, 2, 8);
      const cap = kq.map((k) => {
        if (r.co()) { const a = r.so(1, k - 1); return [`${a * 10} + ${(k - a) * 10}`, `${k * 10}`] as const; }
        const b = r.so(1, 9 - k); return [`${(k + b) * 10} − ${b * 10}`, `${k * 10}`] as const;
      });
      return noi(r, "Nối phép tính với kết quả đúng.", cap, ["Nhẩm từng phép tính theo số chục.", cap.map(([x, y]) => `${x} = ${y}`).join("; ")]);
    },
  },
  3: {
    timSo: (r) => {
      const { a, b, t } = haiChuc(r), c = r.co();
      return dien(c ? `Điền số còn thiếu:\n${a * 10} + ? = ${t * 10}` : `Điền số còn thiếu:\n${t * 10} − ? = ${b * 10}`, c ? b * 10 : a * 10,
        [c ? `Từ ${a} chục cần thêm mấy chục để được ${t} chục?` : `Từ ${t} chục bớt mấy chục thì còn ${b} chục?`, c ? `${a * 10} + ${b * 10} = ${t * 10}, số còn thiếu là ${b * 10}.` : `${t * 10} − ${a * 10} = ${b * 10}, số còn thiếu là ${a * 10}.`], { sai: [[c ? b : a, "Đó là số chục. Con viết đủ số tròn chục."]] });
    },
    soSanh: (r) => {
      const { a, b, t } = haiChuc(r), c = Math.min(9, Math.max(1, t + r.so(-2, 2))) * 10;
      return dienDau(`${a * 10} + ${b * 10}`, `${c}`, t * 10 - c, ["Tính bên trái trước rồi mới so sánh.", `${a * 10} + ${b * 10} = ${t * 10}.`, ketLuan(t * 10, c, `${a * 10} + ${b * 10}`, `${c}`)]);
    },
    loiThem: (r) => {
      const { a, b, t } = haiChuc(r), [vat, cho] = r.chon(THEM), n = r.lap(() => ten(r), (x) => x !== "Chi" || !cho.startsWith("Chị"));
      return raSo(r, `${n} có ${a * 10} ${vat}. ${cho} ${b * 10} ${vat}. ${n} có tất cả bao nhiêu ${vat}?`, t * 10, [[Math.abs(a - b) * 10, "Được thêm thì làm phép cộng."], [a * 10, `Đó là số ${vat} lúc đầu.`], [(t + 1) * 10, "Con đếm lại số chục nhé."]],
        ["Được cho thêm thì số đó nhiều lên hay ít đi?", "Được thêm thì làm phép cộng.", `${a * 10} + ${b * 10} = ${t * 10} (${vat})`]);
    },
    loiBot: (r) => {
      const { a, b, t } = haiChuc(r), [dau, vat, lam] = r.chon(BOT);
      return raSo(r, `${dau} ${t * 10} ${vat}, ${lam} ${a * 10} ${vat}. Còn lại bao nhiêu ${vat}?`, b * 10, [[(t + a) * 10, "Bớt đi thì làm phép trừ."], [a * 10, `Đó là số ${vat} ${lam}.`], [(b + 1) * 10, "Con đếm lùi lại nhé."]],
        ["Bớt đi thì số đó nhiều lên hay ít đi?", "Tìm phần còn lại thì làm phép trừ.", `${t * 10} − ${a * 10} = ${b * 10} (${vat})`]);
    },
    chonPhep: (r) => {
      const { a, b, t } = haiChuc(r), kq = t * 10;
      // Ba lựa chọn sai khác giá trị nhau: hai tổng khác đáp án, khác b (giá trị của phép trừ), không quá 9 chục
      const [x, y] = r.lay([2, 3, 4, 5, 6, 7, 8, 9].filter((s) => s !== t && s !== b), 2).map((s) => { const c = r.so(1, s - 1); return [`${c * 10} + ${(s - c) * 10}`, s * 10] as const; });
      return chon(r, `Phép tính nào có kết quả là ${kq}?`, `${a * 10} + ${b * 10}`, [[x[0], `Phép này được ${x[1]}.`], [y[0], `Phép này được ${y[1]}.`], [`${kq} − ${a * 10}`, `Phép này được ${b * 10}.`]],
        ["Nhẩm từng phép tính theo số chục.", `${a * 10} + ${b * 10} = ${kq}`]);
    },
  },
});
