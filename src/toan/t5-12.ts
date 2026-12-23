import { type May, raSo, boSinh } from "./cong-cu";
import { giaiToan } from "./giai-toan";

const XE = [["Ô tô", 40, 80], ["Xe máy", 30, 50], ["Người đi xe đạp", 10, 18], ["Tàu hoả", 50, 90]] as const;
const THU = "Con thử lại: vận tốc nhân thời gian phải bằng quãng đường.", THU2 = "Con thử lại: nhân số giờ với quãng đường của mỗi giờ.";
const xe = (r: May) => { const [x, a, b] = r.chon(XE); return { x, v: r.so(a, b) }; };
// Vận tốc, quãng đường, thời gian trong chuyển động đều
export default boSinh("T5-12", 100000, {
  1: {
    vanToc: (r) => { const { x, v } = xe(r), t = r.so(2, 5); return raSo(r, `${x} đi ${v * t} km trong ${t} giờ. Vận tốc là bao nhiêu?`, v, [[v * t - t, "Con làm phép chia nhé."], [v * t, "Đó là quãng đường."]], ["Vận tốc bằng quãng đường chia thời gian.", `${v * t} : ${t} = ${v} (km/giờ)`], { donVi: "km/giờ" }); },
    quangDuong: (r) => { const { x, v } = xe(r), t = r.so(2, 5); return raSo(r, `${x} đi với vận tốc ${v} km/giờ trong ${t} giờ. Quãng đường đi được là bao nhiêu?`, v * t, [[v + t, "Con làm phép nhân nhé."], [v, "Đó là quãng đường trong một giờ."]], ["Quãng đường bằng vận tốc nhân thời gian.", `${v} × ${t} = ${v * t} (km)`], { donVi: "km" }); },
    thoiGian: (r) => { const { x, v } = xe(r), t = r.so(2, 6); return raSo(r, `${x} đi quãng đường ${v * t} km với vận tốc ${v} km/giờ. Thời gian đi là bao nhiêu giờ?`, t, [[t + 1, THU], [t - 1, THU], [t + 2, THU], [v * t - v, "Con làm phép chia nhé."]], ["Thời gian bằng quãng đường chia vận tốc.", `${v * t} : ${v} = ${t} (giờ)`], { donVi: "giờ" }); },
  },
  2: {
    gioRuoi: (r) => { const v = r.so(15, 40) * 2, n = r.so(1, 3), k = (v * (2 * n + 1)) / 2; return raSo(r, `Xe đi với vận tốc ${v} km/giờ trong ${n} giờ 30 phút. Quãng đường đi được là bao nhiêu?`, k, [[v * n, "Con tính cả 30 phút nữa."], [v * n + 30, "30 phút phải đổi ra giờ."]], [`Đổi ${n} giờ 30 phút = ${n},5 giờ.`, `${v} × ${n},5 = ${k} (km)`], { donVi: "km" }); },
    chayBo: (r) => { const v = r.so(3, 5), t = r.so(2, 9) * 10; return raSo(r, `Một bạn chạy với vận tốc ${v} m/giây trong ${t} giây. Bạn chạy được bao nhiêu mét?`, v * t, [[v + t, "Con làm phép nhân nhé."], [t, "Con nhân với vận tốc nhé."]], ["Quãng đường bằng vận tốc nhân thời gian.", `${v} × ${t} = ${v * t} (m)`], { donVi: "m" }); },
    phut: (r) => { const p = r.chon([10, 12, 15, 20, 30]), c = 60 / p, k = r.so(Math.ceil(24 / c), Math.floor(56 / c)); return raSo(r, `Xe máy đi ${k} km trong ${p} phút. Vận tốc của xe máy là bao nhiêu ki-lô-mét trên giờ?`, k * c, [[k * p, "Con đổi phút ra giờ trước."], [k, "Đó là quãng đường trong ít phút, chưa phải một giờ."]], [`1 giờ = 60 phút, gấp ${c} lần ${p} phút.`, `${k} × ${c} = ${k * c} (km/giờ)`], { donVi: "km/giờ" }); },
  },
  3: {
    tuLuanVanToc: (r) => {
      const [vat, vTocs, t1s, t2s] = r.chon([["Một ô tô", [40, 45, 50, 60], [2, 3, 4], [5, 6, 7]], ["Một xe máy", [30, 36, 40, 45], [2, 3, 4], [5, 6]], ["Một người đi xe đạp", [12, 15, 18], [2, 3], [4, 5]]] as const);
      const v = r.chon(vTocs), t1 = r.chon(t1s), t2 = r.chon(t2s);
      return giaiToan(`${vat} đi quãng đường ${v * t1} km hết ${t1} giờ. Với vận tốc đó, ${vat.toLowerCase().replace("một ", "")} đi quãng đường ${v * t2} km hết bao nhiêu giờ?`, t2, "Tìm vận tốc trước, rồi lấy quãng đường chia cho vận tốc.", [`${v * t1} : ${t1} = ${v} (km một giờ)`, `${v * t2} : ${v} = ${t2} (giờ)`], { donVi: "giờ", ketQuaCan: [v] });
    },
    nguocChieu: (r) => { const a = r.so(30, 50), b = r.so(35, 60), t = r.so(2, 4); return raSo(r, `Hai xe ở hai nơi cách nhau ${(a + b) * t} km, đi ngược chiều để gặp nhau. Vận tốc hai xe là ${a} km/giờ và ${b} km/giờ. Sau bao nhiêu giờ hai xe gặp nhau?`, t, [[t + 1, THU2], [t - 1, THU2], [t + 2, THU2], [a + b, "Đó là quãng đường hai xe đi trong một giờ."]], ["Mỗi giờ hai xe gần nhau thêm bằng tổng hai vận tốc.", `${a} + ${b} = ${a + b} (km/giờ)`, `${(a + b) * t} : ${a + b} = ${t} (giờ)`], { donVi: "giờ" }); },
    cungChieu: (r) => { const a = r.so(10, 20), h = r.so(10, 25), b = a + h, t = r.so(2, 4); return raSo(r, `Xe máy đi với vận tốc ${b} km/giờ, đuổi theo xe đạp đang ở phía trước, cách ${h * t} km. Xe đạp đi với vận tốc ${a} km/giờ. Sau bao nhiêu giờ xe máy đuổi kịp xe đạp?`, t, [[t + 1, THU2], [t - 1, THU2], [t + 2, THU2], [a + b, "Hai xe đi cùng chiều nên con lấy hiệu hai vận tốc."], [h, "Đó là quãng đường xe máy gần thêm mỗi giờ."]], ["Mỗi giờ xe máy gần xe đạp thêm bằng hiệu hai vận tốc.", `${b} − ${a} = ${h} (km/giờ)`, `${h * t} : ${h} = ${t} (giờ)`], { donVi: "giờ" }); },
    gioDenNoi: (r) => { const { x, v } = xe(r), g = r.so(6, 9), t = r.so(2, 4); return raSo(r, `${x} xuất phát lúc ${g} giờ, đi với vận tốc ${v} km/giờ. Quãng đường dài ${v * t} km. Đến nơi lúc mấy giờ?`, g + t, [[t, "Đó là thời gian đi. Con cộng với giờ xuất phát."]], ["Tìm thời gian đi, rồi cộng với giờ xuất phát.", `${v * t} : ${v} = ${t} (giờ)`, `${g} + ${t} = ${g + t} (giờ)`], { donVi: "giờ" }); },
  },
});
