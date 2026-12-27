import { boSinh, chon, dungSai, noi, raSo, ten, haiTen, type May } from "./cong-cu";

/** số bé, số lần (bảng 2–9) */
const so = (r: May) => ({ a: r.so(2, 9), k: r.so(2, 9) });

const gap = (r: May, de: string, a: number, k: number, donVi?: string) =>
  raSo(r, de, a * k, [[a + k, "Gấp lên một số lần thì làm phép nhân, không phải cộng."], [a * (k - 1), "Con nhân thiếu một lần."], [a * (k + 1), "Con nhân thừa một lần."]],
    ["Gấp một số lên nhiều lần thì làm phép tính gì?", "Muốn gấp một số lên một số lần, lấy số đó nhân với số lần.", `${a} × ${k} = ${a * k}`], { donVi });
const giam = (r: May, de: string, a: number, k: number, donVi?: string) =>
  raSo(r, de, a, [[a * k - k, "Giảm đi một số lần thì làm phép chia, không phải trừ."], [a + 1, "Con xem lại bảng chia nhé."], [a * k * k, "Giảm đi thì số phải bé hơn."]],
    ["Giảm một số đi nhiều lần thì làm phép tính gì?", "Muốn giảm một số đi một số lần, lấy số đó chia cho số lần.", `${a * k} : ${k} = ${a}`], { donVi });
const soLan = (r: May, de: string, a: number, k: number) =>
  raSo(r, de, k, [[a * k - a, "Đó là phần hơn. Đề hỏi gấp mấy lần, con làm phép chia."], [k + 1, "Con xem lại bảng chia nhé."], [a === k ? k - 1 : a, "Con kiểm tra lại phép chia."]],
    ["Số lớn chứa được mấy lần số bé?", "Muốn biết số lớn gấp mấy lần số bé, lấy số lớn chia cho số bé.", `${a * k} : ${a} = ${k} (lần)`], { donVi: "lần" });

const GAP = [
  (t: string, a: number, k: number) => [`${t} có ${a} nhãn vở. Số nhãn vở của chị gấp ${k} lần số nhãn vở của ${t}. Chị có bao nhiêu nhãn vở?`, "nhãn vở"],
  (_: string, a: number, k: number) => [`Buổi sáng cửa hàng bán được ${a} kg đường. Buổi chiều bán được gấp ${k} lần buổi sáng. Buổi chiều bán được bao nhiêu ki-lô-gam đường?`, "kg"],
  (_: string, a: number, k: number) => [`Con ngỗng nặng ${a} kg. Con lợn nặng gấp ${k} lần con ngỗng. Con lợn nặng bao nhiêu ki-lô-gam?`, "kg"],
  (_: string, a: number, k: number) => [`Đoạn dây xanh dài ${a} m. Đoạn dây đỏ dài gấp ${k} lần đoạn dây xanh. Đoạn dây đỏ dài bao nhiêu mét?`, "m"],
  (t: string, a: number, k: number) => [`${t} hái được ${a} quả cam. Mẹ hái được gấp ${k} lần ${t}. Mẹ hái được bao nhiêu quả cam?`, "quả"],
  (_: string, a: number, k: number) => [`Lớp 3A trồng được ${a} cây. Lớp 5A trồng được gấp ${k} lần lớp 3A. Lớp 5A trồng được bao nhiêu cây?`, "cây"],
] as const;
const GIAM = [
  (t: string, s: number, k: number) => [`${t} có ${s} viên bi. Sau khi chơi, số bi giảm đi ${k} lần. ${t} còn lại bao nhiêu viên bi?`, "viên"],
  (_: string, s: number, k: number) => [`Tấm vải thứ nhất dài ${s} m. Độ dài tấm vải thứ hai bằng độ dài tấm thứ nhất giảm đi ${k} lần. Tấm thứ hai dài bao nhiêu mét?`, "m"],
  (_: string, s: number, k: number) => [`Đi bộ từ nhà đến trường hết ${s} phút. Đi xe đạp thì thời gian giảm đi ${k} lần. Đi xe đạp hết bao nhiêu phút?`, "phút"],
  (_: string, s: number, k: number) => [`Tuần trước thùng có ${s} quả trứng. Tuần này số trứng giảm đi ${k} lần. Tuần này thùng có bao nhiêu quả trứng?`, "quả"],
  (_: string, s: number, k: number) => [`Một bao gạo nặng ${s} kg. Sau khi dùng, số gạo giảm đi ${k} lần. Bao còn lại bao nhiêu ki-lô-gam gạo?`, "kg"],
  (_: string, s: number, k: number) => [`Kho có ${s} thùng sữa. Sau một tuần, số thùng sữa giảm đi ${k} lần. Kho còn bao nhiêu thùng sữa?`, "thùng"],
] as const;
const LAN = [
  (s: number, a: number) => `Bố ${s} tuổi, con ${a} tuổi. Tuổi bố gấp mấy lần tuổi con?`,
  (s: number, a: number) => `Sợi dây thứ nhất dài ${s} m, sợi dây thứ hai dài ${a} m. Sợi thứ nhất dài gấp mấy lần sợi thứ hai?`,
  (s: number, a: number) => `Vườn có ${s} cây cam và ${a} cây bưởi. Số cây cam gấp mấy lần số cây bưởi?`,
  (s: number, a: number) => `Con lợn nặng ${s} kg, con ngỗng nặng ${a} kg. Con lợn nặng gấp mấy lần con ngỗng?`,
  (s: number, a: number) => `Thùng to đựng ${s} lít nước, thùng nhỏ đựng ${a} lít nước. Thùng to đựng gấp mấy lần thùng nhỏ?`,
  (s: number, a: number) => `Hộp đỏ có ${s} chiếc bút, hộp xanh có ${a} chiếc bút. Số bút hộp đỏ gấp mấy lần hộp xanh?`,
] as const;

const soDo = (a: number, k: number, donVi: string) => ({ loai: "so-do" as const, dong: [{ ten: "Đoạn AB", phan: 1 }, { ten: "Đoạn CD", phan: k }], ghi: `Đoạn AB dài ${a} ${donVi}` });

// Gấp lên, giảm đi một số lần; số lớn gấp mấy lần số bé
export default boSinh("T3-16", 1000, {
  1: {
    gapSo: (r) => { const { a, k } = so(r); return gap(r, `Gấp ${a} lên ${k} lần được số nào?`, a, k); },
    giamSo: (r) => { const { a, k } = so(r); return giam(r, `Giảm ${a * k} đi ${k} lần được số nào?`, a, k); },
    soDo: (r) => { const a = r.so(2, 9), k = r.so(2, 4); return { ...gap(r, `Đoạn AB dài ${a} cm. Đoạn CD dài gấp ${k} lần đoạn AB. Đoạn CD dài bao nhiêu xăng-ti-mét?`, a, k, "cm"), hinh: soDo(a, k, "cm") }; },
  },
  2: {
    gapLoi: (r) => {
      // Không để tên "Chi" đứng cạnh chữ "chị", dễ đọc nhầm
      const { a, k } = so(r), t = r.lap(() => ten(r), (x) => x !== "Chi"), [de, dv] = r.chon(GAP)(t, a, k);
      return gap(r, de, a, k, dv);
    },
    giamLoi: (r) => {
      const i = r.so(0, GIAM.length - 1);
      // Đi bộ đến trường không quá 45 phút, đi xe đạp chỉ nhanh hơn 2 đến 3 lần
      const { a, k } = i === 2 ? r.lap(() => so(r), (x) => x.k <= 3 && x.a * x.k <= 45) : so(r), [de, dv] = GIAM[i](ten(r), a * k, k); return giam(r, de, a, k, dv); },
    soLanSo: (r) => { const { a, k } = so(r); return soLan(r, `Số ${a * k} gấp mấy lần số ${a}?`, a, k); },
    soLanLoi: (r) => {
      const i = r.so(0, LAN.length - 1);
      // Tuổi bố và con phải hợp lý ngoài đời
      const { a, k } = i === 0 ? r.lap(() => so(r), (x) => x.a * x.k >= 24 && x.a * x.k <= 50 && x.a * x.k - x.a >= 20) : so(r);
      return soLan(r, LAN[i](a * k, a), a, k);
    },
  },
  3: {
    themHayGap: (r) => {
      const { a, k } = r.lap(() => so(r), (x) => x.a > x.k && (x.a !== 4 || x.k !== 2)), nhieu = r.co();
      return chon(r, nhieu ? `Phép tính nào cho biết "gấp ${a} lên ${k} lần"?` : `Phép tính nào cho biết "thêm ${k} đơn vị vào ${a}"?`, nhieu ? `${a} × ${k}` : `${a} + ${k}`,
        [[nhieu ? `${a} + ${k}` : `${a} × ${k}`, nhieu ? "Đó là thêm vào, không phải gấp lên." : "Đó là gấp lên, không phải thêm vào."], [`${a} − ${k}`, "Phép này làm số bé đi."], [`${a} : ${k}`, "Phép này là giảm đi một số lần."]],
        ["Gấp lên và thêm vào là hai việc khác nhau.", nhieu ? `Gấp ${a} lên ${k} lần: ${a} × ${k}.` : `Thêm ${k} vào ${a}: ${a} + ${k}.`]);
    },
    dungSai: (r) => {
      const { a, k } = r.lap(() => so(r), (x) => x.k !== 2 || x.a > 2), g = r.co(), dung = r.co(), s = a * k;
      const viet = dung ? (g ? s : a) : g ? a + k : s - k;
      const cau2 = g ? `Gấp ${a} lên ${k} lần được ${viet}.` : `Giảm ${s} đi ${k} lần được ${viet}.`;
      return dungSai(`${cau2} Đúng hay sai?`, dung, [g ? "Gấp lên thì làm phép nhân." : "Giảm đi một số lần thì làm phép chia.", g ? `${a} × ${k} = ${s}.` : `${s} : ${k} = ${a}.`]);
    },
    timGoc: (r) => {
      const { a, k } = so(r), g = r.co();
      return g ? raSo(r, `Một số gấp lên ${k} lần thì được ${a * k}. Số đó là số nào?`, a, [[a * k * k, "Số ban đầu phải bé hơn kết quả."], [a * k - k, "Gấp lên là nhân, nên làm ngược lại bằng phép chia."]], ["Số ban đầu nhân với số lần thì ra kết quả. Con làm ngược lại.", `${a * k} : ${k} = ${a}`])
        : raSo(r, `Một số giảm đi ${k} lần thì được ${a}. Số đó là số nào?`, a * k, [[a + k, "Giảm đi một số lần là chia, nên làm ngược lại bằng phép nhân."], [a * (k - 1), "Con nhân thiếu một lần."]], ["Số ban đầu chia cho số lần thì ra kết quả. Con làm ngược lại.", `${a} × ${k} = ${a * k}`]);
    },
    haiBen: (r) => {
      const { a, k } = so(r), [x, y] = haiTen(r);
      return raSo(r, `${x} có ${a * k} que tính, ${y} có ${a} que tính. Số que tính của ${x} gấp mấy lần số que tính của ${y}?`, k, [[a * k - a, "Đó là số que tính nhiều hơn. Đề hỏi gấp mấy lần."], [k + 1, "Con xem lại bảng chia nhé."]], ["Lấy số lớn chia cho số bé.", `${a * k} : ${a} = ${k} (lần)`], { donVi: "lần" });
    },
    noiCau: (r) => {
      const kq = r.khac(3, 3, 9).map((x) => x * 2);
      const cap = kq.map((n) => { const k = r.so(2, 5); const g = n % 3 === 0 && r.co() ? 3 : 2; return r.co() ? [`Gấp ${n / g} lên ${g} lần`, `${n}`] as const : [`Giảm ${n * k} đi ${k} lần`, `${n}`] as const; });
      return noi(r, "Nối mỗi việc làm với kết quả đúng.", cap, ["Gấp lên thì nhân, giảm đi thì chia.", cap.map(([p, q]) => `${p} được ${q}`).join("; ") + "."]);
    },
  },
});
