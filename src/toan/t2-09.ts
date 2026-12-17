import { KT, vs, chon, dien, raSo, noi, boSinh, ten } from "./cong-cu";

const gioPhut = (g: number, p: number) => (p ? `${g} giờ ${p} phút` : `${g} giờ`);
const THU = ["thứ Hai", "thứ Ba", "thứ Tư", "thứ Năm", "thứ Sáu", "thứ Bảy", "Chủ nhật"];
// Giờ, ngày và tiền Việt Nam
export default boSinh("T2-09", 1000, {
  1: {
    xemGio: (r) => { const g = r.so(1, 12), p = r.chon([15, 30]); return chon(r, "Đồng hồ chỉ mấy giờ?", gioPhut(g, p), [[gioPhut(g, p === 15 ? 30 : 15), "Kim dài chỉ số 3 là 15 phút, chỉ số 6 là 30 phút."], [gioPhut((g % 12) + 1, p), "Kim ngắn đã qua số nào thì đọc giờ đó."], [gioPhut(g, 0), "Con xem kim dài nữa nhé."]], ["Kim ngắn màu đỏ chỉ giờ. Kim dài chỉ số 3 là 15 phút, số 6 là 30 phút.", `Đồng hồ chỉ ${gioPhut(g, p)}.`], { hinh: { loai: "dong-ho", gio: g, phut: p } }); },
    doiThoiGian: (r) => { const [de, k, s, goiY] = r.chon([["1 ngày = ? giờ", 24, 12, "Kim ngắn quay một vòng là 12 giờ. Một ngày kim ngắn quay hai vòng."], ["1 giờ = ? phút", 60, 100, "Một giờ, kim dài đi qua 12 số, mỗi số là 5 phút."], ["1 tuần = ? ngày", 7, 5, "Con đếm từ thứ Hai đến Chủ nhật."]] as const); return raSo(r, `Điền số thích hợp:\n${de}`, k, [[s, goiY], [30], [10]], [goiY, de.replace("?", String(k))]); },
    tien: (r) => { const to = Array.from({ length: r.so(2, 3) }, () => r.chon([100, 200, 200])), k = to.reduce((a, b) => a + b); return raSo(r, "Có tất cả bao nhiêu tiền?", k, [[to.length * 100, "Con xem số ghi trên từng tờ nhé."], [k + 100], [k - 100], [k + 200]], ["Cộng số tiền ghi trên các tờ.", `${to.join(" + ")} = ${k} (đồng)`], { donVi: "đồng", hinh: { loai: "tien", to } }); },
  },
  2: {
    datGio: (r) => { const g = r.so(1, 12), p = r.chon([15, 30]); return { dang: "dong-ho", de: `Chỉnh đồng hồ chỉ ${g} giờ ${p} phút.`, buocPhut: 15, dapAn: { gio: g, phut: p }, giaiThich: [`Kim dài chỉ số ${p / 5} là ${p} phút.`, `Kim ngắn ${p === 30 ? `ở chính giữa số ${g} và số ${(g % 12) + 1}` : `vừa qua số ${g}`}, kim dài chỉ số ${p / 5}.`] }; },
    chieu: (r) => { const g = r.so(13, 18); return raSo(r, `${g} giờ còn gọi là mấy giờ chiều?`, g - 12, [[g - 10, "Con bớt đi 12 nhé."], [g - 11], [g === 13 ? 4 : g - 13]], ["Sau 12 giờ trưa, lấy số giờ trừ 12.", `${g} − 12 = ${g - 12}. Đó là ${g - 12} giờ chiều.`], { donVi: "giờ" }); },
    tien: (r) => { const to = r.lap(() => Array.from({ length: r.so(2, 4) }, () => r.chon([100, 200, 500])), (x) => x.reduce((a, b) => a + b) <= 1000), k = to.reduce((a, b) => a + b); return raSo(r, "Có tất cả bao nhiêu tiền?", k, [[k - to[0], "Con còn thiếu một tờ."], [k + 100], ...(k > 300 ? [[k - 200] as const] : []), [k + 200], [k - 100], ...(k > 400 ? [[k - 300] as const] : [])], ["Cộng số tiền ghi trên các tờ.", `${to.join(" + ")} = ${vs(k)} (đồng)`], { donVi: "đồng", hinh: { loai: "tien", to } }); },
  },
  3: {
    tuanSau: (r) => { const n = r.so(1, 21), t = r.chon(THU); return raSo(r, `Hôm nay là ${t}, ngày ${n}. ${t[0].toUpperCase() + t.slice(1)} tuần sau là ngày mấy?`, n + 7, [[n + 1, "Đó là ngày mai."], [n + 6, "Một tuần có 7 ngày."]], ["Một tuần có 7 ngày, nên con cộng thêm 7.", `${n} + 7 = ${n + 7}. Đó là ngày ${n + 7}.`]); },
    doiTien: (r) => { const [a, b] = r.chon([[1000, 500], [500, 200], [1000, 200], [500, 100]]); return dien(`Điền số thích hợp:\n${vs(a)} đồng = ${b} đồng + ? đồng`, a - b, ["Tìm số tiền còn thiếu bằng phép trừ.", `${vs(a)} − ${b} = ${a - b} (đồng)`]); },
    traLai: (r) => { const g = r.so(1, 9) * 100, t = ten(r); return raSo(r, `Chơi bán hàng: ${t} mua cục tẩy giá ${g} đồng và đưa tờ 1${KT}000 đồng. Người bán trả lại bao nhiêu tiền?`, 1000 - g, [[1000 - g + 100, "Con trừ lại nhé."], [g, "Đó là giá cục tẩy."], ...(g < 900 ? [[900 - g] as const] : []), [1200 - g], [1300 - g]], ["Tiền trả lại bằng tiền đưa trừ tiền hàng.", `${vs(1000)} − ${g} = ${1000 - g} (đồng)`], { donVi: "đồng" }); },
    noiGio: (r) => { const g = r.khac(3, 13, 21), cap = g.map((x) => [`${x} giờ`, `${x - 12} giờ ${x < 19 ? "chiều" : "tối"}`] as const); return noi(r, "Nối hai cách gọi của cùng một giờ.", cap, ["Sau 12 giờ trưa, lấy số giờ trừ 12.", cap.map((c) => c.join(" là ")).join("; ")]); },
  },
});
