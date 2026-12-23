import { vs, tp, raSo, boSinh } from "./cong-cu";

const nua = (n: number) => tp(n * 5, 1);
const G = "Chu vi bằng đường kính nhân 3,14.";
// Chu vi hình tròn, dùng 3,14
export default boSinh("T5-09", 100000, {
  1: {
    tuD: (r) => { const d = r.so(2, 30), v = r.chon(["cm", "dm", "m"]); return raSo(r, `Hình tròn có đường kính ${d} ${v}. Chu vi là bao nhiêu? (Dùng 3,14)`, tp(d * 314, 2), [[tp(d * 2 * 314, 2), "Đề đã cho đường kính, không nhân 2 nữa."], [tp(d * 157, 2), "Con dùng đường kính, không chia 2."]], ["Đề cho bán kính hay đường kính? Con nhớ lại công thức chu vi.", G, `${d} × 3,14 = ${tp(d * 314, 2)} (${v})`], { donVi: v, hinh: { loai: "hinh-tron", ghi: "d", so: `${d} ${v}` } }); },
    tuR: (r) => { const b = r.so(2, 20), v = r.chon(["cm", "dm", "m"]); return raSo(r, `Hình tròn có bán kính ${b} ${v}. Chu vi là bao nhiêu? (Dùng 3,14)`, tp(b * 628, 2), [[tp(b * 314, 2), "Số này mới bằng nửa chu vi. Con xem đề cho bán kính hay đường kính."], [tp(b * b * 314, 2), "Đó là diện tích."]], ["Đề cho bán kính hay đường kính? Con nhớ lại công thức chu vi.", "Chu vi bằng bán kính nhân 2 rồi nhân 3,14.", `${b} × 2 × 3,14 = ${tp(b * 628, 2)} (${v})`], { donVi: v, hinh: { loai: "hinh-tron", ghi: "r", so: `${b} ${v}` } }); },
  },
  2: {
    tuDTP: (r) => { const d = r.lap(() => r.so(11, 99), (x) => x % 10 !== 0); return raSo(r, `Hình tròn có đường kính ${tp(d, 1)} dm. Chu vi là bao nhiêu? (Dùng 3,14)`, tp(d * 314, 3), [[tp(d * 314, 2), "Con đếm lại số chữ số thập phân."], [tp(d * 628, 3), "Đề đã cho đường kính, không nhân 2 nữa."]], ["Đề cho bán kính hay đường kính? Con nhớ lại công thức chu vi.", G, `${tp(d, 1)} × 3,14 = ${tp(d * 314, 3)} (dm)`], { donVi: "dm", hinh: { loai: "hinh-tron", ghi: "d", so: `${tp(d, 1)} dm` } }); },
    timD: (r) => { const d = r.so(2, 30); return raSo(r, `Hình tròn có chu vi ${tp(d * 314, 2)} cm. Đường kính là bao nhiêu? (Dùng 3,14)`, d, [[nua(d), "Đó là bán kính."], [d * 2, "Con thử tính chu vi với đường kính đó xem có đúng như đề không."]], ["Chu vi được tính từ đường kính thế nào? Con thử nghĩ ngược lại.", "Đường kính bằng chu vi chia cho 3,14.", `${tp(d * 314, 2)} : 3,14 = ${d} (cm)`], { donVi: "cm" }); },
  },
  3: {
    banhXe: (r) => { const d = r.so(4, 7) * 10, n = r.chon([10, 50, 100]); return raSo(r, `Bánh xe có đường kính ${d} cm. Bánh xe lăn ${n} vòng thì đi được bao nhiêu xăng-ti-mét? (Dùng 3,14)`, (d * 314 * n) / 100, [[tp(d * 314, 2), "Đó mới là một vòng. Đề hỏi nhiều vòng."], [(d * 314 * n) / 50, "Đề đã cho đường kính."]], ["Bánh xe lăn đúng một vòng thì đi được đoạn dài bằng gì của bánh xe?", "Một vòng lăn dài bằng chu vi bánh xe.", `${d} × 3,14 = ${tp(d * 314, 2)} (cm)`, `${tp(d * 314, 2)} × ${n} = ${vs((d * 314 * n) / 100)} (cm)`], { donVi: "cm" }); },
    hang: (r) => { const b = r.so(3, 12); return raSo(r, `Bồn hoa hình tròn có bán kính ${b} m. Các bác làm vườn rào hai vòng dây quanh bồn. Cần bao nhiêu mét dây? (Dùng 3,14)`, tp(b * 1256, 2), [[tp(b * 628, 2), "Đó là một vòng dây. Đề cần hai vòng."], [tp(b * b * 314, 2), "Rào quanh thì cần chu vi, không phải diện tích."]], ["Dây rào chạy theo đường nào của bồn hoa?", "Tính chu vi bồn hoa rồi nhân với số vòng dây.", `${b} × 2 × 3,14 = ${tp(b * 628, 2)} (m)`, `${tp(b * 628, 2)} × 2 = ${tp(b * 1256, 2)} (m)`], { donVi: "m" }); },
    nuaTron: (r) => { const d = r.so(2, 20) * 2; return raSo(r, `Một nửa hình tròn có đường kính ${d} cm. Chu vi của nửa hình tròn, gồm cả đường kính, là bao nhiêu? (Dùng 3,14)`, tp(d * 157 + d * 100, 2), [[tp(d * 157, 2), "Đường viền của hình này còn thiếu một đoạn."], [tp(d * 314, 2), "Đó là chu vi cả hình tròn."]], ["Con hình dung đi một vòng quanh nửa hình tròn: đi qua những đoạn nào?", "Chu vi gồm nửa đường tròn và đường kính.", `${d} × 3,14 : 2 = ${tp(d * 157, 2)} (cm)`, `${tp(d * 157, 2)} + ${d} = ${tp(d * 257, 2)} (cm)`], { donVi: "cm" }); },
  },
});
