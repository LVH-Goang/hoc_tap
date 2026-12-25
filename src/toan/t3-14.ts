import { type May, boSinh, chon, dungSai, noi, raSo, ten } from "./cong-cu";

const KHOI = { "lap-phuong": "khối lập phương", hop: "khối hộp chữ nhật" } as const;
type Khoi = keyof typeof KHOI;
const MA: Khoi[] = ["lap-phuong", "hop"];
const PHAN = [["mặt", 6], ["đỉnh", 8], ["cạnh", 12]] as const;
const CACH: Record<string, string> = {
  mặt: "Đếm từng cặp mặt: trên và dưới, trước và sau, trái và phải.",
  đỉnh: "Đếm các đỉnh ở mặt trên, rồi ở mặt dưới.",
  cạnh: "Đếm các cạnh ở mặt trên, ở mặt dưới, rồi các cạnh đứng.",
};
const KQ: Record<string, string> = { mặt: "2 + 2 + 2 = 6 (mặt)", đỉnh: "4 + 4 = 8 (đỉnh)", cạnh: "4 + 4 + 4 = 12 (cạnh)" };
const hinh1 = (k: Khoi) => ({ loai: "cac-hinh" as const, hinh: [k] });
/** Lựa chọn sai là số của hai phần kia */
const lan = (p: string) => PHAN.filter(([x]) => x !== p).map(([x, n]) => [n, `Đó là số ${x}. Đề hỏi số ${p}.`] as const);

/** Khối hộp có ba số đo khác nhau, hoặc đáy là hình vuông */
const hop = (r: May, dayVuong: boolean) => {
  const [a, b, c] = r.khac(3, 2, 9).sort((x, y) => y - x);
  const d = dayVuong ? [b, b, r.co() ? a : c] : [a, b, c];
  return { d, hinh: { loai: "hop" as const, dai: `${d[0]} cm`, rong: `${d[1]} cm`, cao: `${d[2]} cm` } };
};
/** Đồ thật gắn với đỉnh, mặt hoặc cạnh; n: số khối nhiều nhất cho hợp lý */
const LAM = [
  { p: 0, mot: "Mỗi hộp quà dạng khối lập phương được dán giấy màu, mỗi mặt một tờ.", hoi: (n: number) => `Dán ${n} hộp quà như thế cần bao nhiêu tờ giấy màu?`, dv: "tờ", nguoc: (n: number) => `Có ${n} tờ giấy màu thì dán được mấy hộp quà như thế?`, dvN: "hộp" },
  { p: 1, mot: "Để làm khung một khối lập phương, mỗi đỉnh cần gắn một viên đất nặn.", hoi: (n: number) => `Làm ${n} khung như thế cần bao nhiêu viên đất nặn?`, dv: "viên", nguoc: (n: number) => `Có ${n} viên đất nặn thì gắn đủ cho mấy khung như thế?`, dvN: "khung" },
  { p: 2, mot: "Để làm khung một khối lập phương, mỗi cạnh dùng một que tre.", hoi: (n: number) => `Làm ${n} khung như thế cần bao nhiêu que tre?`, dv: "que", nguoc: null, dvN: "" },
  { p: 1, mot: "Mỗi thùng gỗ dạng khối hộp chữ nhật được bọc một miếng sắt ở mỗi đỉnh.", hoi: (n: number) => `Bọc ${n} thùng như thế cần bao nhiêu miếng sắt?`, dv: "miếng", nguoc: (n: number) => `Có ${n} miếng sắt thì bọc được mấy thùng như thế?`, dvN: "thùng" },
  { p: 2, mot: "Lồng đèn có dạng khối hộp chữ nhật, mỗi cạnh được dán một dải lụa.", hoi: (n: number) => `Làm ${n} lồng đèn như thế cần bao nhiêu dải lụa?`, dv: "dải", nguoc: null, dvN: "" },
  { p: 0, mot: "Mỗi mặt của chiếc hộp dạng khối hộp chữ nhật được dán một nhãn.", hoi: (n: number) => `Dán ${n} hộp như thế cần bao nhiêu nhãn?`, dv: "nhãn", nguoc: (n: number) => `Có ${n} nhãn thì dán được mấy hộp như thế?`, dvN: "hộp" },
] as const;
const KHUNG = [
  (t: string, a: number) => `${t} uốn dây thép làm khung một khối lập phương cạnh ${a} cm.`,
  (t: string, a: number) => `${t} dán băng dính màu dọc theo tất cả các cạnh của chiếc hộp dạng khối lập phương cạnh ${a} cm.`,
  (t: string, a: number) => `${t} ghép ống hút thành khung một khối lập phương cạnh ${a} cm.`,
] as const;

// Khối lập phương, khối hộp chữ nhật: đỉnh, cạnh, mặt
export default boSinh("T3-14", 1000, {
  1: {
    demPhan: (r) => { const k = r.chon(MA), [p, n] = r.chon(PHAN); return raSo(r, `${KHOI[k][0].toUpperCase()}${KHOI[k].slice(1)} có mấy ${p}?`, n, lan(p), [CACH[p], KQ[p]], { hinh: hinh1(k) }); },
    noiPhan: (r) => { const k = r.chon(MA); return noi(r, `Nối tên từng phần của ${KHOI[k]} với số lượng đúng.`, r.xao(PHAN).map(([p, n]) => [`Số ${p}`, String(n)] as const), ["Đỉnh là chỗ nhọn, cạnh là đường nối hai đỉnh, mặt là phần phẳng.", PHAN.map(([p, n]) => `${n} ${p}`).join(", ") + "."], hinh1(k)); },
    matHinhGi: (r) => { const k = r.chon(MA), lp = k === "lap-phuong"; return chon(r, lp ? "Các mặt của khối lập phương đều là hình gì?" : "Bao diêm có dạng khối hộp chữ nhật. Các mặt của nó là hình gì?", lp ? "Hình vuông" : "Hình chữ nhật", [["Hình tròn", "Mặt của khối này không cong, có bốn cạnh."], ["Hình tam giác", "Mỗi mặt có bốn cạnh, không phải ba cạnh."]], ["Đặt một mặt của khối lên giấy rồi vẽ theo viền, con được hình có bốn cạnh.", lp ? "Bốn cạnh dài bằng nhau nên đó là hình vuông." : "Hình đó có hai cạnh dài, hai cạnh ngắn nên là hình chữ nhật."], { hinh: hinh1(k) }); },
  },
  2: {
    canhBang: (r) => {
      const v = r.co(), { d, hinh } = hop(r, v), i = r.so(0, 2), so = d[i], n = d.filter((x) => x === so).length * 4;
      return raSo(r, `Khối hộp chữ nhật trong hình có mấy cạnh dài ${so} cm?`, n, [[12, "Đó là tất cả các cạnh. Con chỉ đếm cạnh có số đo được hỏi."], [n === 4 ? 8 : 4, n === 4 ? "Con chỉ đếm các cạnh có đúng số đo đó." : `Có hai kích thước cùng là ${so} cm.`], [1, "Hình chỉ ghi số đo một lần, nhưng còn những cạnh khác bằng nó."]], ["Mỗi kích thước (dài, rộng, cao) có 4 cạnh bằng nhau.", n === 4 ? `Chỉ một kích thước là ${so} cm nên có 4 cạnh.` : `Có hai kích thước là ${so} cm: 4 × 2 = 8 (cạnh)`], { hinh });
    },
    khuat: (r) => { const k = r.chon(MA), thay = r.co(); return raSo(r, thay ? `Nhìn ${KHOI[k]} trong hình, con thấy được mấy mặt?` : `Nhìn ${KHOI[k]} trong hình, có mấy mặt bị khuất, không nhìn thấy?`, 3, [[6, "Đó là tất cả các mặt."], [2, "Con xem lại: có mặt trước, mặt trên và mặt bên."], [4, "Con đếm lại các mặt nhìn thấy nhé."]], ["Nhìn thấy mặt trước, mặt trên và một mặt bên.", thay ? "Con thấy 3 mặt." : "Khối có 6 mặt: 6 − 3 = 3 (mặt)"], { hinh: hinh1(k) }); },
    nhieuKhoi: (r) => { const l = r.chon(LAM), n = r.so(2, 6), [p, m] = PHAN[l.p]; return raSo(r, `${l.mot} ${l.hoi(n)}`, n * m, [[m, "Đó mới là một khối."], ...lan(p).map(([x]) => [x * n, `Con nhớ lại: một khối có mấy ${p}?`] as const)], [`Một khối có ${m} ${p}.`, `${m} × ${n} = ${m * n} (${l.dv})`], { donVi: l.dv }); },
    demKhoi: (r) => { const n = r.so(1, 4), ds = r.xao([...Array<string>(n).fill("lap-phuong"), ...Array.from({ length: 6 - n }, () => r.chon(["hop", "tru", "cau"]))]); return raSo(r, "Trong hình có mấy khối mà tất cả các mặt đều là hình vuông?", n, [[6, "Con chỉ đếm khối có các mặt đều là hình vuông."], [n + ds.filter((x) => x === "hop").length, "Khối hộp chữ nhật trong hình có mặt là hình chữ nhật dài."]], ["Khối có tất cả các mặt là hình vuông là khối lập phương.", `Có ${n} khối lập phương.`], { hinh: { loai: "cac-hinh", hinh: ds } }); },
    dungSaiPhan: (r) => {
      const [cau, dung, vi] = r.chon([
        ["Khối lập phương và khối hộp chữ nhật có số đỉnh bằng nhau", true, "Mỗi khối đều có 8 đỉnh."],
        ["Khối hộp chữ nhật có nhiều cạnh hơn khối lập phương", false, "Mỗi khối đều có 12 cạnh, số cạnh bằng nhau."],
        ["Khối lập phương có tất cả các cạnh dài bằng nhau", true, "Các mặt là hình vuông bằng nhau nên 12 cạnh dài bằng nhau."],
        ["Mỗi đỉnh của khối lập phương là chỗ gặp nhau của 3 cạnh", true, "Từ một đỉnh có 3 cạnh đi ra."],
        ["Khối lập phương có số đỉnh nhiều hơn số cạnh", false, "Có 8 đỉnh và 12 cạnh, 8 < 12."],
        ["Khối hộp chữ nhật có 4 mặt", false, "Có 6 mặt. Con đừng quên mặt trên và mặt dưới."],
        ["Số mặt của khối hộp chữ nhật ít hơn số đỉnh của nó", true, "Có 6 mặt và 8 đỉnh, 6 < 8."],
        ["Mỗi mặt của khối lập phương có 8 đỉnh", false, "Mỗi mặt là hình vuông nên có 4 đỉnh. Cả khối mới có 8 đỉnh."],
      ] as const);
      return dungSai(`${cau}. Đúng hay sai?`, dung, ["Nhớ lại: mỗi khối có 6 mặt, 8 đỉnh, 12 cạnh.", `${vi} Câu này ${dung ? "đúng" : "sai"}.`]);
    },
  },
  3: {
    khungDay: (r) => { const a = r.so(3, 9), t = ten(r); return raSo(r, `${r.chon(KHUNG)(t, a)} Tổng độ dài các cạnh là bao nhiêu?`, a * 12, [[a * 6, "6 là số mặt. Khối lập phương có 12 cạnh."], [a * 8, "8 là số đỉnh. Khối lập phương có 12 cạnh."], [a * 4, "Con mới tính các cạnh của một mặt."]], ["Khối lập phương có 12 cạnh dài bằng nhau, chia thành 3 nhóm, mỗi nhóm 4 cạnh.", `Một nhóm 4 cạnh dài: ${a} × 4 = ${a * 4} (cm)`, `Cả 3 nhóm dài: ${a * 4} × 3 = ${a * 12} (cm)`], { donVi: "cm", hinh: hinh1("lap-phuong") }); },
    timSoKhoi: (r) => { const l = r.lap(() => r.chon(LAM), (x) => x.nguoc !== null), k = r.so(2, 9), [p, m] = PHAN[l.p]; return raSo(r, `${l.mot} ${l.nguoc!(k * m)}`, k, [[k * m - m, "Con làm phép chia nhé."], [k + 1, "Con thử nhân lại xem có đủ không."], [k - 1, "Con thử nhân lại xem có còn thừa không."]], [`Một khối có ${m} ${p}.`, `${k * m} : ${m} = ${k} (${l.dvN})`], { donVi: l.dvN }); },
    matCuaHop: (r) => {
      const { d: [a, b, c], hinh } = hop(r, false), vi = (x: number, y: number) => `${Math.max(x, y)} cm và ${Math.min(x, y)} cm`;
      const [ten_, x, y, vi_] = r.chon([["Mặt dưới", a, b, "chiều dài và chiều rộng"], ["Mặt trước", a, c, "chiều dài và chiều cao"], ["Mặt bên phải", b, c, "chiều rộng và chiều cao"]] as const);
      return chon(r, `Khối hộp chữ nhật có chiều dài ${a} cm, chiều rộng ${b} cm, chiều cao ${c} cm. ${ten_} là hình chữ nhật có chiều dài và chiều rộng là bao nhiêu?`, vi(x, y), [vi(a, b), vi(a, c), vi(b, c)].filter((s) => s !== vi(x, y)).map((s) => [s, "Con chỉ vào mặt đó trên hình rồi đọc lại hai số đo."]), [`${ten_} có hai cạnh là ${vi_} của khối.`, `Hai cạnh đó dài ${vi(x, y)}.`], { hinh });
    },
  },
});
