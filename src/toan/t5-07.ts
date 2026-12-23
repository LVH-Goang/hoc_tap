import { vs, chon, raSo, boSinh } from "./cong-cu";

const LON = [100000, 200000, 500000, 1000000];

/** Tỉ lệ từ 1 : 1 000 trở xuống là bản vẽ, lớn hơn mới gọi là bản đồ */
const VUA = [2000, 5000, 10000], ten = (t: number) => (t <= 1000 ? "bản vẽ" : "bản đồ");
// Tỉ lệ bản đồ, trường hợp đơn giản
export default boSinh("T5-07", 100000000, {
  1: {
    yNghia: (r) => { const t = r.chon([...VUA, 20000, 25000, 50000, ...LON]); return raSo(r, `Bản đồ có tỉ lệ 1 : ${vs(t)}. 1 cm trên bản đồ ứng với bao nhiêu xăng-ti-mét ngoài thật?`, t, [[t / 10, "Con đọc lại tỉ lệ thật kĩ, chú ý các chữ số 0."], [1, "Ngoài thật dài hơn nhiều lần."]], ["Tỉ lệ bản đồ so sánh hai độ dài nào với nhau?", "Số sau dấu hai chấm cho biết ngoài thật dài gấp bao nhiêu lần.", `1 cm trên bản đồ ứng với ${vs(t)} cm ngoài thật.`], { donVi: "cm" }); },
    raMet: (r) => { const t = r.chon(VUA), n = r.so(2, 15); return raSo(r, `Bản đồ tỉ lệ 1 : ${vs(t)}. Đoạn đường trên bản đồ dài ${n} cm. Ngoài thật dài bao nhiêu mét?`, (n * t) / 100, [[n * t, "Con xem lại bài hỏi theo đơn vị nào."], [(n * t) / 1000, "1 m = 100 cm nhé."]], ["1 cm trên bản đồ ứng với độ dài nào ngoài thật? Chú ý đơn vị bài hỏi.", `Lấy ${n} nhân với ${vs(t)}, rồi đổi ra mét.`, `${n} × ${vs(t)} = ${vs(n * t)} (cm) = ${vs((n * t) / 100)} (m)`], { donVi: "m" }); },
  },
  2: {
    raKm: (r) => { const t = r.chon(LON), n = r.so(2, 15); return raSo(r, `Bản đồ tỉ lệ 1 : ${vs(t)}. Hai địa điểm cách nhau ${n} cm trên bản đồ. Ngoài thật, hai địa điểm cách nhau bao nhiêu ki-lô-mét?`, (n * t) / 100000, [[(n * t) / 10000, "1 km = 100 000 cm nhé."], [(n * t) / 100, "Đó là số mét."]], ["1 cm trên bản đồ ứng với độ dài nào ngoài thật? Chú ý đơn vị bài hỏi.", `Lấy ${n} nhân với ${vs(t)}, rồi đổi ra ki-lô-mét.`, `${n} × ${vs(t)} = ${vs(n * t)} (cm) = ${vs((n * t) / 100000)} (km)`], { donVi: "km" }); },
    veBanDo: (r) => { const t = r.chon([2000, 2500]), n = r.so(2, 7); return raSo(r, `Một sân dài ${vs((n * t) / 100)} m. Trên bản đồ tỉ lệ 1 : ${vs(t)}, sân dài bao nhiêu xăng-ti-mét?`, n, [[n * 10, "Con đổi lại đơn vị nhé."], [n * 100, "Độ dài trên bản đồ phải ngắn hơn độ dài thật rất nhiều lần."]], ["Trên bản đồ, độ dài ngắn đi bao nhiêu lần? Hai độ dài cần cùng đơn vị nào?", "Đổi ra xăng-ti-mét, rồi chia cho số tỉ lệ.", `${vs((n * t) / 100)} m = ${vs(n * t)} cm`, `${vs(n * t)} : ${vs(t)} = ${n} (cm)`], { donVi: "cm" }); },
  },
  3: {
    timTiLe: (r) => { const t = r.chon(VUA), n = r.so(2, 15), m = (n * t) / 100; return chon(r, `Đoạn đường dài ${vs(m)} m, vẽ trên bản đồ dài ${n} cm. Bản đồ có tỉ lệ nào?`, `1 : ${vs(t)}`, [[`1 : ${vs(t * 10)}`, "Con đổi lại mét ra xăng-ti-mét."], [`1 : ${vs(t / 10)}`, "Con đổi lại mét ra xăng-ti-mét."]], ["Muốn so sánh độ dài thật với độ dài trên bản đồ, hai độ dài đã cùng đơn vị chưa?", "Đổi độ dài thật ra xăng-ti-mét, rồi chia cho độ dài trên bản đồ.", `${vs(m)} m = ${vs(n * t)} cm; ${vs(n * t)} : ${n} = ${vs(t)}. Tỉ lệ là 1 : ${vs(t)}.`], { themGan: false }); },
    chuViThat: (r) => { const t = r.chon([500, 1000, 2000]), a = r.so(4, t === 2000 ? 6 : 9), b = r.so(2, a - 1); return raSo(r, `Trên ${ten(t)} tỉ lệ 1 : ${vs(t)}, sân trường hình chữ nhật có chiều dài ${a} cm, chiều rộng ${b} cm. Chu vi thật của sân là bao nhiêu mét?`, ((a + b) * 2 * t) / 100, [[(a + b) * 2, `Đó là chu vi trên ${ten(t)}.`], [((a + b) * t) / 100, "Con mới tính một nửa đường viền của sân."]], ["Đề hỏi chu vi thật. Các độ dài đề cho là trên hình vẽ hay ngoài thật?", `Tính chu vi trên ${ten(t)}, nhân với số tỉ lệ rồi đổi ra mét.`, `(${a} + ${b}) × 2 = ${(a + b) * 2} (cm)`, `${(a + b) * 2} × ${vs(t)} = ${vs((a + b) * 2 * t)} (cm) = ${vs(((a + b) * 2 * t) / 100)} (m)`], { donVi: "m" }); },
  },
});
