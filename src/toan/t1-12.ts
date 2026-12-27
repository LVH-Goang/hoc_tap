import { boSinh, chon, dungSai, noi, raSo, sapXep, type May } from "./cong-cu";

/** Số liền sau (hoặc liền trước) của một số trong khoảng [tu, den] */
const lienKe = (r: May, sau: boolean, tu: number, den: number) => {
  const n = r.so(tu, den), kq = sau ? n + 1 : n - 1;
  return raSo(r, `Số liền ${sau ? "sau" : "trước"} của ${n} là số nào?`, kq, [[sau ? n - 1 : n + 1, sau ? "Liền sau là thêm 1." : "Liền trước là bớt 1."], [n, "Đó là số đã cho rồi."], [sau ? n + 10 : n - 10, "Chỉ hơn kém nhau 1 đơn vị thôi."]],
    [sau ? "Số liền sau là số đếm ngay sau." : "Số liền trước là số đếm ngay trước.", sau ? `${n} thêm 1 là ${kq}.` : `${n} bớt 1 là ${kq}.`]);
};

/** Dãy đếm có một số bị thay bằng dấu hỏi */
const day = (r: May, d: number[], quyLuat: string, i: number) =>
  raSo(r, `Điền số còn thiếu:\n${d.map((x, k) => (k === i ? "?" : x)).join(", ")}`, d[i], [[d[i] + 1, "Con đếm lại cả dãy nhé."], [d[i] - 1, "Con đếm lại cả dãy nhé."], [d[i] + 10, "Con xem lại số chục nhé."]],
    ["Xem hai số đứng cạnh nhau hơn kém nhau bao nhiêu.", quyLuat, `Số còn thiếu là ${d[i]}.`]);
const lienTiep = (a: number, buoc: number) => [0, 1, 2, 3, 4].map((k) => a + k * buoc);

// Số liền trước, số liền sau, dãy số đến 100
export default boSinh("T1-12", 100, {
  1: {
    lienSau: (r) => lienKe(r, true, 1, 99),
    lienTruoc: (r) => lienKe(r, false, 2, 100),
    tiaSo: (r) => {
      const tu = r.so(0, 90), i = r.so(1, 8);
      return raSo(r, "Trên tia số, dấu hỏi ở chỗ số nào?", tu + i, [[tu + i + 1, "Con đếm lại từng vạch nhé."], [tu + i - 1, "Con đếm lại từng vạch nhé."]], ["Đếm thêm 1 ở mỗi vạch.", `Sau ${tu + i - 1} là ${tu + i}.`], { hinh: { loai: "tia-so", tu, buoc: 1, soVach: 10, danhDau: i } });
    },
  },
  2: {
    dayTien: (r) => day(r, lienTiep(r.so(5, 95), 1), "Dãy đếm thêm 1.", r.so(1, 4)),
    dayLui: (r) => day(r, lienTiep(r.so(10, 100), -1), "Dãy đếm bớt 1.", r.so(1, 4)),
    oGiua: (r) => {
      const n = r.so(2, 99);
      return raSo(r, `Số nào ở giữa ${n - 1} và ${n + 1}?`, n, [[n - 1, "Đó là số đã cho."], [n + 1, "Đó là số đã cho."], [n + 2, "Số cần tìm bé hơn số sau."]], ["Đếm từ số bé đến số lớn.", `Đếm: ${n - 1}, ${n}, ${n + 1}. Số ở giữa là ${n}.`]);
    },
    dungSai: (r) => {
      const n = r.so(11, 89), sau = r.co(), dung = r.co(), that = sau ? n + 1 : n - 1;
      const viet = dung ? that : r.chon([sau ? n - 1 : n + 1, sau ? n + 10 : n - 10]);
      return dungSai(`Số liền ${sau ? "sau" : "trước"} của ${n} là ${viet}. Đúng hay sai?`, dung, [sau ? "Liền sau là thêm 1." : "Liền trước là bớt 1.", `Số liền ${sau ? "sau" : "trước"} của ${n} là ${that}, nên câu này ${dung ? "đúng" : "sai"}.`]);
    },
  },
  3: {
    dayChuc: (r) => day(r, lienTiep(r.so(1, 6) * 10, 10), "Dãy đếm thêm 10.", r.so(0, 4)),
    noiLienSau: (r) => {
      const s = r.khac(3, 9, 98), cap = s.map((n) => [`Liền sau của ${n}`, `${n + 1}`] as const);
      return noi(r, "Nối cho đúng.", cap, ["Số liền sau thì thêm 1.", s.map((n) => `Sau ${n} là ${n + 1}`).join("; ") + "."]);
    },
    haiBuoc: (r) => {
      const n = r.so(5, 95), sau = r.co(), kq = sau ? n + 2 : n - 2;
      return raSo(r, `Con đang ở số ${n}. Con đếm ${sau ? "thêm" : "bớt"} hai lần, mỗi lần 1. Con đến số nào?`, kq, [[sau ? n + 1 : n - 1, "Con mới đếm một lần."], [sau ? n - 2 : n + 2, sau ? "Đếm thêm thì số lớn dần." : "Đếm bớt thì số bé dần."], [n, "Con chưa đếm."]],
        ["Mỗi lần đếm chỉ đi một số.", `Đếm: ${n}, ${sau ? n + 1 : n - 1}, ${kq}.`]);
    },
    xepLui: (r) => {
      const a = r.so(4, 100), d = [a, a - 1, a - 2, a - 3].map(String);
      return sapXep(r, "Chạm các số theo thứ tự đếm lùi, từ lớn đến bé.", d, ["Tìm số lớn nhất trước.", `Đếm bớt 1 ta được số tiếp theo: ${d.join(" > ")}.`]);
    },
    chonDay: (r) => {
      const a = r.so(10, 90), viet = (ds: number[]) => ds.join(", ");
      return chon(r, `Dãy số nào đếm thêm 1, bắt đầu từ ${a}?`, viet([a, a + 1, a + 2, a + 3]), [[viet([a, a - 1, a - 2, a - 3]), "Dãy này đếm bớt."], [viet([a, a + 2, a + 4, a + 6]), "Dãy này đếm cách một số."], [viet([a + 1, a + 2, a + 3, a + 4]), `Dãy này không bắt đầu từ ${a}.`]],
        ["Đếm thêm 1 thì mỗi số hơn số trước đúng 1 đơn vị.", `Dãy đúng là ${viet([a, a + 1, a + 2, a + 3])}.`]);
    },
  },
});
