import { ketLuan } from "./buoc-tinh";
import { boSinh, dien, dienDau, dungSai, noi, raSo, type May } from "./cong-cu";
import { vatDem } from "./boi-canh";

const haiSo = (r: May) => { const tong = r.so(3, 10), a = r.so(1, tong - 1); return { a, b: tong - a, tong }; };

// Cộng, trừ trong phạm vi 10, có hình minh hoạ
export default boSinh("T1-04", 10, {
  1: {
    gop: (r) => {
      const { a, b, tong } = haiSo(r), v = vatDem(r);
      return raSo(r, `Có tất cả mấy ${v.ten}?`, tong, [[Math.max(a, b), "Con đếm cả hai nhóm nhé."], [tong - 1, "Con đếm lại, đừng bỏ sót nhé."], [tong + 1, "Con chỉ vào từng hình, đếm mỗi hình một lần."]],
        ["Đếm hết nhóm thứ nhất rồi đếm tiếp sang nhóm thứ hai.", `${a} + ${b} = ${tong}`], { hinh: { loai: "dem-vat", vat: v.ma, nhom: [a, b] } });
    },
    bot: (r) => {
      const { a, b, tong } = haiSo(r), v = vatDem(r);
      return raSo(r, `Gạch đi ${a} ${v.ten}. Còn lại mấy ${v.ten}?`, b, [[tong, "Những hình bị gạch thì không đếm nữa."], [a, "Đó là số hình bị gạch. Con đếm hình còn lại nhé."]],
        ["Đếm những hình không bị gạch.", `${tong} − ${a} = ${b}`], { hinh: { loai: "dem-vat", vat: v.ma, nhom: [tong], gach: a } });
    },
    cong: (r) => {
      const { a, b, tong } = haiSo(r), v = vatDem(r);
      return raSo(r, `Tính:\n${a} + ${b} = ?`, tong, [[Math.abs(a - b), "Dấu + là gộp lại. Con cộng nhé."], [tong - 1, "Con đếm lại từng hình nhé."]],
        ["Dấu + nghĩa là gộp hai nhóm lại rồi đếm.", `${a} + ${b} = ${tong}`], { hinh: { loai: "dem-vat", vat: v.ma, nhom: [a, b] } });
    },
  },
  2: {
    cong: (r) => {
      const { a, b, tong } = haiSo(r), v = vatDem(r);
      return raSo(r, `Tính:\n${a} + ${b} = ?`, tong, [[Math.abs(a - b), "Dấu + là gộp lại. Con cộng nhé."], [tong - 1, "Con đếm thêm từ số lớn nhé."]],
        [`Bắt đầu từ ${Math.max(a, b)}, đếm thêm ${Math.min(a, b)}.`, `${a} + ${b} = ${tong}`], { hinh: { loai: "dem-vat", vat: v.ma, nhom: [a, b] } });
    },
    tru: (r) => {
      const { a, b, tong } = haiSo(r), v = vatDem(r);
      return raSo(r, `Tính:\n${tong} − ${a} = ?`, b, [[tong, "Dấu − là bớt đi nhé."], [b + 1, "Con đếm lùi lại từng bước nhé."]],
        ["Dấu − nghĩa là bớt đi. Gạch bớt rồi đếm phần còn lại.", `${tong} − ${a} = ${b}`], { hinh: { loai: "dem-vat", vat: v.ma, nhom: [tong], gach: a } });
    },
    dungSai: (r) => {
      const { a, b, tong } = haiSo(r), dung = r.co(), cong = r.co();
      const that = cong ? tong : b, viet = dung ? that : r.lap(() => that + r.chon([-1, 1]), (x) => x >= 0 && x <= 10);
      const pt = cong ? `${a} + ${b}` : `${tong} − ${a}`;
      return dungSai(`Phép tính này đúng hay sai?\n${pt} = ${viet}`, dung, ["Con tự tính lại rồi so với kết quả.", `${pt} = ${that}, nên phép tính này ${dung ? "đúng" : "sai"}.`]);
    },
  },
  3: {
    timSo: (r) => {
      const { a, b, tong } = haiSo(r);
      return dien(`Điền số còn thiếu:\n${a} + ? = ${tong}`, b, [`Từ ${a} đếm thêm cho đến ${tong}.`, `${a} + ${b} = ${tong}, số còn thiếu là ${b}.`], { sai: [[tong, "Con tìm số thêm vào, không phải kết quả."]] });
    },
    timSoBot: (r) => {
      const { a, b, tong } = haiSo(r);
      return dien(`Điền số còn thiếu:\n${tong} − ? = ${b}`, a, [`Từ ${tong} bớt đi mấy để còn ${b}?`, `${tong} − ${a} = ${b}, số còn thiếu là ${a}.`]);
    },
    soSanh: (r) => {
      const { a, b, tong } = haiSo(r), c = Math.min(10, Math.max(0, tong + r.so(-2, 2)));
      return dienDau(`${a} + ${b}`, `${c}`, tong - c, ["Tính kết quả bên trái trước rồi mới so sánh.", `${a} + ${b} = ${tong}. So sánh ${tong} với ${c}.`, ketLuan(tong, c, `${a} + ${b}`, `${c}`)]);
    },
    noiPhep: (r) => {
      const kq = r.khac(3, 2, 9);
      const cap = kq.map((k) => {
        if (r.co()) { const a = r.so(1, k - 1); return [`${a} + ${k - a}`, `${k}`] as const; }
        const b = r.so(1, 10 - k); return [`${k + b} − ${b}`, `${k}`] as const;
      });
      return noi(r, "Nối phép tính với kết quả đúng.", cap, ["Tính từng phép tính bên trái.", cap.map(([x, y]) => `${x} = ${y}`).join("; ")]);
    },
  },
});
