import { boSinh, chon, noi, raSo, vs, KT, ten, type May } from "./cong-cu";

const gp = (g: number, p: number) => (p ? `${g} giờ ${p} phút` : `${g} giờ`);
const sau = (g: number) => (g % 12) + 1;
const HOI = ["Đồng hồ chỉ mấy giờ?", "Con nhìn đồng hồ. Bây giờ là mấy giờ?", "Đồng hồ trong lớp đang chỉ mấy giờ?"];

/** Đọc giờ đến từng phút; chia5 để chọn các phút kim dài chỉ đúng số */
const xemGio = (r: May, chia5: boolean) => {
  const g = r.so(1, 12), p = chia5 ? r.so(1, 11) * 5 : r.lap(() => r.so(1, 59), (x) => x % 5 !== 0);
  return chon(r, r.chon(HOI), gp(g, p), [[gp(sau(g), p), "Kim ngắn chưa đến số giờ sau thì vẫn đọc giờ trước."], [gp(g, p % 5 === 0 ? p / 5 : p + 5 > 59 ? p - 5 : p + 5), "Con đếm lại số phút theo kim dài."], [gp(g, (p + 30) % 60), "Con xem lại kim dài nhé."], [gp(sau(g), (p + 1) % 60)]],
    ["Kim ngắn chỉ giờ. Kim dài chỉ phút, mỗi vạch nhỏ là 1 phút.", `Kim ngắn đã qua số ${g}, kim dài ở phút thứ ${p}: ${gp(g, p)}.`], { hinh: { loai: "dong-ho", gio: g, phut: p } });
};

const HANG = [
  ["quyển vở", 8000], ["cái thước kẻ", 5000], ["cây bút bi", 4000], ["hộp bút màu", 25000], ["quyển truyện", 18000], ["cái cặp nhỏ", 45000],
  ["hộp sữa", 7000], ["cái bánh mì", 15000], ["cục tẩy", 3000], ["hộp đất nặn", 22000], ["cái kéo", 12000], ["quả bóng nhựa", 30000],
] as const;
const haiMon = (r: May) => r.lay(HANG, 2);
const dong = (n: number) => `${vs(n)}${KT}đồng`;

const cong = (r: May) => {
  const [[m, a], [n, b]] = haiMon(r), t = ten(r);
  return raSo(r, `${t} mua một ${m} giá ${dong(a)} và một ${n} giá ${dong(b)}. ${t} phải trả tất cả bao nhiêu tiền?`, a + b, [[Math.abs(a - b), "Mua cả hai món thì cộng giá lại."], [a + b + 1000, "Con cộng lại hàng nghìn nhé."], [a + b - 1000, "Con cộng lại hàng nghìn nhé."]],
    ["Muốn biết tất cả hết bao nhiêu thì làm phép tính gì?", `${vs(a)} + ${vs(b)} = ${vs(a + b)} (đồng)`], { donVi: "đồng" });
};

// Xem đồng hồ đến từng phút; cộng, trừ tiền Việt Nam đến 100 000 đồng
export default boSinh("T3-17", 100000, {
  1: {
    gioNam: (r) => xemGio(r, true),
    gioPhut: (r) => xemGio(r, false),
    demTien: (r) => {
      const to = r.lap(() => Array.from({ length: r.so(2, 4) }, () => r.chon([1000, 2000, 5000, 10000, 20000, 50000])), (x) => x.reduce((a, b) => a + b) <= 100000), k = to.reduce((a, b) => a + b);
      return raSo(r, "Có tất cả bao nhiêu tiền?", k, [[k - to[0], "Con còn thiếu một tờ."], [k + to[0], "Con đếm một tờ hai lần."], [k + 1000], [k + 5000]], ["Cộng số tiền ghi trên các tờ.", `${to.map(vs).join(" + ")} = ${vs(k)} (đồng)`], { donVi: "đồng", hinh: { loai: "tien", to } });
    },
  },
  2: {
    gioPhut: (r) => xemGio(r, false),
    datGio: (r) => { const g = r.so(1, 12), p = r.so(1, 11) * 5; return { dang: "dong-ho", de: `Chỉnh đồng hồ chỉ ${gp(g, p)}.`, buocPhut: 5, dapAn: { gio: g, phut: p }, giaiThich: ["Kim dài đi một số trên mặt đồng hồ là 5 phút.", `Kim dài chỉ số ${p / 5} là ${p} phút. Kim ngắn đã qua số ${g}.`] }; },
    gioKem: (r) => {
      const g = r.so(1, 12), k = r.so(1, 4) * 5, p = 60 - k, kem = (h: number, m: number) => `${h} giờ kém ${m} phút`;
      return chon(r, `${gp(g, p)} còn gọi là mấy giờ kém mấy phút?`, kem(sau(g), k), [[kem(g, k), "Sắp đến giờ nào thì đọc giờ đó."], [kem(sau(g), p), "Phút kém là số phút còn thiếu để đủ giờ."], [kem(g, p)]],
        ["Còn bao nhiêu phút nữa thì đến giờ đúng tiếp theo?", `60 − ${p} = ${k}. Đó là ${kem(sau(g), k)}.`]);
    },
    mua: cong,
    traLai: (r) => {
      const [vat, gia] = r.chon(HANG), to = r.chon([20000, 50000, 100000].filter((x) => x > gia)), t = ten(r);
      return raSo(r, `${t} mua một ${vat} giá ${dong(gia)} và đưa cho cô bán hàng ${dong(to)}. Cô trả lại ${t} bao nhiêu tiền?`, to - gia, [[to + gia, "Tiền trả lại phải ít hơn tiền đã đưa."], [to - gia + 1000, "Con trừ lại hàng nghìn nhé."], [gia, "Đó là giá món hàng."], [to - gia - 1000]],
        ["Tiền trả lại bằng tiền đưa trừ tiền hàng.", `${vs(to)} − ${vs(gia)} = ${vs(to - gia)} (đồng)`], { donVi: "đồng" });
    },
  },
  3: {
    phutSau: (r) => {
      const g = r.so(1, 12), p = r.so(1, 40), k = r.so(5, 59 - p);
      return chon(r, `Bây giờ là ${gp(g, p)}. ${k} phút nữa là mấy giờ?`, gp(g, p + k), [[gp(sau(g), p + k), "Chưa qua giờ mới đâu con."], [gp(g, Math.abs(p - k)), "Một lúc nữa thì cộng thêm phút."], [gp(g, k), "Con phải cộng thêm số phút đang có."], [gp(g, p + k > 49 ? p + k - 10 : p + k + 10)]],
        ["Giờ giữ nguyên, con cộng số phút.", `${p} + ${k} = ${p + k} (phút). Lúc đó là ${gp(g, p + k)}.`], { hinh: { loai: "dong-ho", gio: g, phut: p } });
    },
    baoLau: (r) => {
      const g = r.so(1, 11), p = r.so(1, 35), k = r.so(10, 59 - p), viec = r.chon(["vẽ tranh", "tưới rau", "đọc truyện", "quét sân", "tập đàn", "gấp quần áo"]), t = ten(r);
      return raSo(r, `${t} bắt đầu ${viec} lúc ${gp(g, p)} và làm xong lúc ${gp(g, p + k)}. ${t} làm việc đó trong bao nhiêu phút?`, k, [[p + k, "Đó là số phút lúc làm xong. Con trừ đi số phút lúc bắt đầu."], [k + 10, "Con trừ lại nhé."], [k > 10 ? k - 10 : k + 1]],
        ["Hai thời điểm cùng một giờ, con so số phút.", `${p + k} − ${p} = ${k} (phút)`], { donVi: "phút" });
    },
    muaTraLai: (r) => {
      const [[m, a], [n, b]] = r.lap(() => haiMon(r), ([x, y]) => x[1] + y[1] < 100000), t = ten(r), to = a + b < 50000 ? 50000 : 100000;
      return raSo(r, `${t} mua một ${m} giá ${dong(a)} và một ${n} giá ${dong(b)}. ${t} đưa ${dong(to)}. ${t} được trả lại bao nhiêu tiền?`, to - a - b, [[a + b, "Đó là tiền mua hàng. Con tính tiếp tiền trả lại."], [to - a, "Con còn phải trừ tiền món thứ hai."], [to - b, "Con còn phải trừ tiền món thứ nhất."]],
        ["Tính tiền cả hai món trước.", `${vs(a)} + ${vs(b)} = ${vs(a + b)} (đồng)`, `${vs(to)} − ${vs(a + b)} = ${vs(to - a - b)} (đồng)`], { donVi: "đồng" });
    },
    conThieu: (r) => {
      const [vat, gia] = r.chon(HANG.filter((x) => x[1] >= 12000)), co = r.so(2, gia / 1000 - 1) * 1000, t = ten(r);
      return raSo(r, `${t} có ${dong(co)}. ${t} muốn mua một ${vat} giá ${dong(gia)}. ${t} còn thiếu bao nhiêu tiền?`, gia - co, [[gia + co, "Phần còn thiếu phải bé hơn giá món hàng."], [co, "Đó là số tiền đã có."], [gia - co + 1000, "Con trừ lại nhé."]],
        ["Lấy giá món hàng trừ số tiền đã có.", `${vs(gia)} − ${vs(co)} = ${vs(gia - co)} (đồng)`], { donVi: "đồng" });
    },
    noiGio: (r) => {
      const g = r.khac(3, 1, 11), cap = g.map((h) => { const k = r.so(1, 5) * 5; return [`${h} giờ ${60 - k} phút`, `${h + 1} giờ kém ${k} phút`] as const; });
      return noi(r, "Nối hai cách đọc của cùng một giờ.", cap, ["Số phút kém là số phút còn thiếu để đến giờ sau.", cap.map(([a, b]) => `${a} là ${b}`).join("; ") + "."]);
    },
  },
});
