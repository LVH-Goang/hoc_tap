import { type May, chon, dien, raSo, dungSai, boSinh } from "./cong-cu";

const T: Record<string, string> = { "binh-hanh": "Hình bình hành", thoi: "Hình thoi", "tam-giac": "Hình tam giác", "chu-nhat": "Hình chữ nhật" };
const DD: Record<string, string> = { "binh-hanh": "Hình bình hành có hai cặp cạnh đối diện song song và bằng nhau.", thoi: "Hình thoi có bốn cạnh bằng nhau.", "tam-giac": "Hình tam giác chỉ có ba cạnh.", "chu-nhat": "Hình chữ nhật phải có bốn góc vuông." };
/** Đặc điểm đúng và sai, dùng cho câu chọn */
const DUNG = { thoi: ["Bốn cạnh bằng nhau", "Hai cặp cạnh đối diện song song"], "binh-hanh": ["Hai cặp cạnh đối diện song song", "Các cạnh đối diện bằng nhau"] };
const SAI = ["Chỉ có ba cạnh", "Chỉ có một cặp cạnh song song", "Không có cạnh nào song song", "Không có hai cạnh nào bằng nhau", "Chỉ có ba góc"];
const NHAN_XET: readonly (readonly [string, boolean, string])[] = [
  ["Hình thoi có hai cặp cạnh đối diện song song.", true, "Hai cặp cạnh đối diện của hình thoi song song với nhau."],
  ["Hình bình hành nào cũng có bốn cạnh bằng nhau.", false, "Hình bình hành chỉ chắc chắn có các cạnh đối diện bằng nhau."],
  ["Hình bình hành có các cạnh đối diện bằng nhau.", true, "Đó là đặc điểm của hình bình hành."],
  ["Hình thoi có bốn cạnh bằng nhau.", true, "Đó là đặc điểm của hình thoi."],
  ["Hình thoi nào cũng có bốn góc vuông.", false, "Hình thoi không bắt buộc có góc vuông."],
  ["Hình bình hành có hai cặp cạnh đối diện song song.", true, "Đó là đặc điểm của hình bình hành."],
  ["Hình bình hành chỉ có một cặp cạnh song song.", false, "Hình bình hành có hai cặp cạnh đối diện song song."],
  ["Hình bình hành nào cũng có bốn góc vuông.", false, "Hình bình hành không bắt buộc có góc vuông."],
  ["Hình thoi chỉ có hai cạnh bằng nhau.", false, "Cả bốn cạnh của hình thoi đều bằng nhau."],
  ["Hình thoi có các cạnh đối diện song song và bốn cạnh bằng nhau.", true, "Cả hai ý đều là đặc điểm của hình thoi."],
];
/** Đếm hình trong n hình */
const dem = (r: May, n: number) => { const h = r.chon(["binh-hanh", "thoi"]), o = ["tam-giac", "tron", "thang"], k = r.so(1, n - 2), ds = r.xao([...Array<string>(k).fill(h), ...Array.from({ length: n - k }, () => r.chon(o))]); return raSo(r, `Có mấy ${T[h].toLowerCase()}?`, k, [[k === 1 ? 3 : k - 1, "Con xem lại từng hình nhé."], [k + 1, "Con xem lại từng hình nhé."], [n, "Con chỉ đếm đúng loại hình được hỏi."]], [DD[h], `Có ${k} ${T[h].toLowerCase()}.`], { hinh: { loai: "cac-hinh", hinh: ds } }); };
// Hình bình hành, hình thoi
export default boSinh("T4-11", 1000, {
  1: {
    ten: (r) => { const h = r.chon(["binh-hanh", "binh-hanh", "thoi", "thoi", "tam-giac"]), o = h === "thoi" ? ["chu-nhat", "tam-giac"] : h === "tam-giac" ? ["binh-hanh", "thoi", "chu-nhat"] : ["thoi", "chu-nhat", "tam-giac"]; return chon(r, "Đây là hình gì?", T[h], o.map((x) => [T[x], DD[x]]), ["Xem các cạnh có bằng nhau không, có song song không.", DD[h]], { hinh: { loai: "cac-hinh", hinh: [h] } }); },
    dacDiem: (r) => { const h = r.chon(["thoi", "binh-hanh"] as const), d = r.chon(DUNG[h]); return chon(r, `${T[h]} có đặc điểm nào?`, d, r.lay(SAI, 3).map((x) => [x, "Con nhìn lại từng cạnh, từng góc trong hình nhé."]), ["Nhìn hình vẽ rồi xem từng cạnh, từng góc.", `${T[h]}: ${d.toLowerCase()}.`], { hinh: { loai: "cac-hinh", hinh: [h] } }); },
    dem: (r) => dem(r, 4),
  },
  2: {
    dem: (r) => dem(r, 6),
    canhThoi: (r) => { const a = r.so(3, 25); return raSo(r, `Hình thoi có một cạnh dài ${a} cm. Tổng độ dài bốn cạnh là bao nhiêu?`, a * 4, [[a * 2, "Hình thoi có bốn cạnh."], [a, "Đó là một cạnh."]], ["Hình thoi có bốn cạnh bằng nhau.", `${a} × 4 = ${a * 4} (cm)`], { donVi: "cm", hinh: { loai: "cac-hinh", hinh: ["thoi"] } }); },
    canhDoi: (r) => { const [a, b] = r.khac(2, 4, 40), ab = r.co(); return raSo(r, `Hình bình hành ABCD có AB = ${a} cm, BC = ${b} cm. Cạnh ${ab ? "CD" : "AD"} dài bao nhiêu?`, ab ? a : b, [[ab ? b : a, "Con tìm cạnh đối diện nhé."], [a + b, "Không cần cộng, chỉ cần tìm cạnh đối diện."]], ["Hình bình hành có các cạnh đối diện bằng nhau.", ab ? `CD đối diện AB nên dài ${a} cm.` : `AD đối diện BC nên dài ${b} cm.`], { donVi: "cm" }); },
  },
  3: {
    chuVi: (r) => { const a = r.so(5, 30), b = r.lap(() => r.so(3, 25), (x) => x !== a); return raSo(r, `Hình bình hành có hai cạnh liền nhau dài ${a} cm và ${b} cm. Tổng độ dài bốn cạnh là bao nhiêu?`, (a + b) * 2, [[a + b, "Còn hai cạnh nữa nhé."], [a * b, "Đề hỏi tổng độ dài các cạnh."]], ["Hình bình hành có mấy cạnh? Những cạnh nào bằng nhau?", `Các cạnh đối diện bằng nhau nên có hai cạnh ${a} cm và hai cạnh ${b} cm.`, `(${a} + ${b}) × 2 = ${(a + b) * 2} (cm)`], { donVi: "cm", hinh: { loai: "cac-hinh", hinh: ["binh-hanh"] } }); },
    tuChuVi: (r) => { const a = r.so(5, 40); return dien(`Hình thoi có tổng độ dài bốn cạnh là ${a * 4} cm. Mỗi cạnh dài bao nhiêu?`, a, ["Bốn cạnh bằng nhau nên chia tổng cho 4.", `${a * 4} : 4 = ${a} (cm)`], { donVi: "cm", sai: [[a * 2, "Hình thoi có bốn cạnh, con chia cho 4."]] }); },
    dungSai: (r) => { const [c, d, l] = r.chon(NHAN_XET); return dungSai(`${c} Đúng hay sai?`, d, ["Thử vẽ hình ra giấy rồi kiểm tra.", `${l} Câu này ${d ? "đúng" : "sai"}.`]); },
  },
});
