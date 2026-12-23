import { ketLuan } from "./buoc-tinh";
import { vs, chon, dien, raSo, dienDau, boSinh, ten } from "./cong-cu";
import { docChu } from "./doc-so";

const DOI = [["cm", "mm", 10], ["m", "mm", 1000], ["kg", "g", 1000], ["lít", "ml", 1000]] as const;
const NGAY = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** Tháng 4 đọc là “tháng tư” */
const docThang = (t: number) => (t === 4 ? "tư" : docChu(t));
// Đơn vị đo: mm, g, ml, độ C, phút, tháng và năm
export default boSinh("T3-11", 100000, {
  1: {
    doi: (r) => { const [a, b, h] = r.chon(DOI), n = r.so(2, 9); return raSo(r, `Điền số thích hợp:\n${n} ${a} = ? ${b}`, n * h, [[h === 10 ? n * 100 : n * 100, `Con nhớ: 1 ${a} = ${vs(h)} ${b}.`], [n, "Hai đơn vị khác nhau nên phải đổi."]], [`1 ${a} = ${vs(h)} ${b}.`, `${n} ${a} = ${vs(n * h)} ${b}`]); },
    nhietKe: (r) => { const d = r.so(3, 9) * 5; return raSo(r, "Nhiệt kế chỉ bao nhiêu độ C?", d, [[d + 5, "Con nhìn đúng chỗ dừng của cột màu đỏ."], [d - 5, "Con nhìn đúng chỗ dừng của cột màu đỏ."], [d + 10]], ["Nhìn chỗ dừng của cột màu đỏ. Mỗi vạch là 5 độ.", `Nhiệt kế chỉ ${d} °C.`], { donVi: "°C", hinh: { loai: "nhiet-ke", do: d } }); },
    xemGio: (r) => { const g = r.so(1, 12), p = r.so(1, 11) * 5; const gp = (x: number, y: number) => `${x} giờ ${y} phút`; return chon(r, "Đồng hồ chỉ mấy giờ?", gp(g, p), [[gp(g, p / 5), "Kim dài chỉ mỗi số là 5 phút. Con nhân với 5."], [gp((g % 12) + 1, p), "Kim ngắn chưa tới số tiếp theo."], [gp(g, p === 55 ? 50 : p + 5)]], ["Kim ngắn màu đỏ chỉ giờ. Kim dài: mỗi số là 5 phút.", `Đồng hồ chỉ ${gp(g, p)}.`], { hinh: { loai: "dong-ho", gio: g, phut: p } }); },
  },
  2: {
    datGio: (r) => { const g = r.so(1, 12), p = r.so(1, 11) * 5; return { dang: "dong-ho", de: `Chỉnh đồng hồ chỉ ${g} giờ ${p} phút.`, buocPhut: 5, dapAn: { gio: g, phut: p }, giaiThich: ["Kim dài: mỗi số là 5 phút.", `${p} phút thì kim dài chỉ số ${p / 5}, kim ngắn ${p <= 15 ? `vừa qua số ${g}` : p < 45 ? `ở giữa số ${g} và số ${(g % 12) + 1}` : `gần tới số ${(g % 12) + 1}`}.`] }; },
    ngayThang: (r) => { const t = r.lap(() => r.so(1, 12), (x) => x !== 2), k = NGAY[t - 1]; return chon(r, `Tháng ${docThang(t)} có bao nhiêu ngày?`, k, [[k === 31 ? 30 : 31, "Con đếm tháng trên nắm tay: chỗ nhô lên có 31 ngày."], [28, "Chỉ tháng hai mới có 28 hoặc 29 ngày."]], ["Con đếm tháng trên nắm tay: chỗ nhô lên có 31 ngày, chỗ lõm có 30 ngày, riêng tháng hai ít hơn.", "Các tháng 4, 6, 9, 11 có 30 ngày. Tháng 2 có 28 hoặc 29 ngày. Các tháng khác có 31 ngày.", `Tháng ${docThang(t)} có ${k} ngày.`], { donVi: "ngày", themGan: false }); },
    ghep: (r) => { const [a, b, h] = r.chon(DOI), n = r.so(1, 9), m = h === 10 ? r.so(1, 9) : r.so(1, 9) * 100; return dien(`Điền số thích hợp:\n${n} ${a} ${m} ${b} = ? ${b}`, n * h + m, [`Đổi ${n} ${a} = ${vs(n * h)} ${b} trước.`, `${vs(n * h)} + ${m} = ${vs(n * h + m)} (${b})`], { sai: [[n + m, "Con đổi về cùng đơn vị rồi mới cộng."]] }); },
    doiThoiGian: (r) => { const n = r.so(2, 5), [a, b, h] = r.chon([["năm", "tháng", 12], ["giờ", "phút", 60], ["ngày", "giờ", 24]] as const); return raSo(r, `Điền số thích hợp:\n${n} ${a} = ? ${b}`, n * h, [[n * 10, `Con nhớ: 1 ${a} = ${h} ${b}.`], [n * 100, `Con nhớ: 1 ${a} = ${h} ${b}.`]], [`1 ${a} = ${h} ${b}.`, `${h} × ${n} = ${n * h} (${b})`]); },
  },
  3: {
    khoangGio: (r) => { const g = r.so(6, 10), p = r.so(1, 5) * 5, k = r.so(2, 6) * 5; return raSo(r, `Bạn ${ten(r)} bắt đầu học lúc ${g} giờ ${p} phút và học trong ${k} phút. Bạn học xong lúc ${g} giờ mấy phút?`, p + k, [[k, "Con cộng thêm số phút lúc bắt đầu."], [p, "Đó là lúc bắt đầu."]], ["Lấy số phút lúc bắt đầu cộng với thời gian học.", `${p} + ${k} = ${p + k}. Bạn học xong lúc ${g} giờ ${p + k} phút.`], { donVi: "phút" }); },
    soSanh: (r) => { const [a, b, h] = r.chon(DOI), n = r.so(1, 9), x = n * h, y = r.lap(() => r.chon([x, x + (h === 10 ? 1 : 10), x - (h === 10 ? 1 : 100), n * 100]), (k) => k > 0); return dienDau(`${n} ${a}`, `${vs(y)} ${b}`, x - y, ["Đổi về cùng một đơn vị rồi mới so sánh.", `${n} ${a} = ${vs(x)} ${b}. So sánh với ${vs(y)} ${b}.`, ketLuan(x, y, `${n} ${a}`, `${vs(y)} ${b}`, `${vs(x)} ${b}`, `${vs(y)} ${b}`)]); },
    nhietDo: (r) => { const a = r.so(18, 28), k = r.so(2, 9), n = r.co(); return raSo(r, `Buổi sáng nhiệt độ là ${a} °C. Buổi ${n ? "trưa tăng thêm" : "tối giảm đi"} ${k} °C. Nhiệt độ buổi ${n ? "trưa" : "tối"} là bao nhiêu?`, n ? a + k : a - k, [[n ? a - k : a + k, n ? "Tăng thêm thì làm phép cộng." : "Giảm đi thì làm phép trừ."]], [`Buổi ${n ? "trưa" : "tối"} nóng hơn hay mát hơn buổi sáng?`, n ? "Tăng thêm thì làm phép cộng." : "Giảm đi thì làm phép trừ.", `${a} ${n ? "+" : "−"} ${k} = ${n ? a + k : a - k} (°C)`], { donVi: "°C" }); },
    tongNang: (r) => { const a = r.so(2, 8) * 100, [t, v] = r.chon([["Túi", "đường"], ["Hộp", "sữa bột"], ["Túi", "đỗ xanh"], ["Rổ", "nấm"]] as const); return raSo(r, `${t} có ${a} g ${v}. Cần thêm bao nhiêu gam ${v} nữa để được 1 kg?`, 1000 - a, [[a, "Đó là số đã có."], [900 - a], [1200 - a]], [`1 kg = ${vs(1000)} g.`, `${vs(1000)} − ${a} = ${1000 - a} (g)`], { donVi: "g" }); },
  },
});
