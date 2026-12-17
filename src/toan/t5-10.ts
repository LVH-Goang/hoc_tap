import { vs, type May, dien, raSo, boSinh } from "./cong-cu";

const kt = (r: May, max = 12) => { const a = r.so(4, max), b = r.so(2, a - 1), c = r.so(2, max); return { a, b, c, hinh: { loai: "hop" as const, dai: `${a} cm`, rong: `${b} cm`, cao: `${c} cm` } }; };
const de = (a: number, b: number, c: number) => `Hình hộp chữ nhật có chiều dài ${a} cm, chiều rộng ${b} cm, chiều cao ${c} cm.`;
// Hình hộp chữ nhật, hình lập phương: diện tích xung quanh, toàn phần, thể tích
export default boSinh("T5-10", 1000000, {
  1: {
    theTich: (r) => { const { a, b, c, hinh } = kt(r, 10); return raSo(r, `${de(a, b, c)} Thể tích là bao nhiêu?`, a * b * c, [[(a + b) * 2 * c, "Đó là diện tích xung quanh."], [a + b + c, "Thể tích thì nhân ba kích thước."]], ["Thể tích bằng chiều dài nhân chiều rộng nhân chiều cao.", `${a} × ${b} × ${c} = ${vs(a * b * c)} (cm³)`], { donVi: "cm³", hinh }); },
    theTichLP: (r) => { const a = r.so(2, 10); return raSo(r, `Hình lập phương có cạnh ${a} cm. Thể tích là bao nhiêu?`, a ** 3, [[a * a * 6, "Đó là diện tích toàn phần."], [a * 3, "Cạnh nhân cạnh nhân cạnh, không phải nhân 3."]], ["Thể tích bằng cạnh nhân cạnh nhân cạnh.", `${a} × ${a} × ${a} = ${vs(a ** 3)} (cm³)`], { donVi: "cm³", hinh: { loai: "cac-hinh", hinh: ["lap-phuong"] } }); },
  },
  2: {
    xungQuanh: (r) => { const { a, b, c, hinh } = kt(r), k = (a + b) * 2 * c; return raSo(r, `${de(a, b, c)} Diện tích xung quanh là bao nhiêu?`, k, [[a * b * c, "Đó là thể tích."], [(a + b) * c, "Chu vi đáy phải nhân 2."], [k + 2 * a * b, "Đó là diện tích toàn phần."]], ["Diện tích xung quanh bằng chu vi đáy nhân chiều cao.", `(${a} + ${b}) × 2 × ${c} = ${k} (cm²)`], { donVi: "cm²", hinh }); },
    toanPhan: (r) => { const { a, b, c, hinh } = kt(r), x = (a + b) * 2 * c, k = x + 2 * a * b; return raSo(r, `${de(a, b, c)} Diện tích toàn phần là bao nhiêu?`, k, [[x, "Đó là diện tích xung quanh. Con cộng hai đáy nữa."], [x + a * b, "Hình hộp có hai đáy."]], ["Diện tích toàn phần bằng diện tích xung quanh cộng hai đáy.", `(${a} + ${b}) × 2 × ${c} = ${x} (cm²)`, `${x} + ${a} × ${b} × 2 = ${k} (cm²)`], { donVi: "cm²", hinh }); },
    lapPhuong: (r) => { const a = r.so(2, 15), tp6 = r.co(), n = tp6 ? 6 : 4; return raSo(r, `Hình lập phương có cạnh ${a} cm. Diện tích ${tp6 ? "toàn phần" : "xung quanh"} là bao nhiêu?`, a * a * n, [[a * a * (tp6 ? 4 : 6), tp6 ? "Toàn phần gồm 6 mặt." : "Xung quanh gồm 4 mặt."], [a ** 3, "Đó là thể tích."]], [`Diện tích ${tp6 ? "toàn phần gồm 6" : "xung quanh gồm 4"} mặt vuông bằng nhau.`, `${a} × ${a} × ${n} = ${vs(a * a * n)} (cm²)`], { donVi: "cm²", hinh: { loai: "cac-hinh", hinh: ["lap-phuong"] } }); },
  },
  3: {
    beNuoc: (r) => { const b = r.so(3, 6), a = r.so(b + 1, Math.min(10, b * 2 + 1)), c = r.so(3, Math.min(6, Math.floor(b * 1.5))); return raSo(r, `Bể cá hình hộp chữ nhật có chiều dài ${a} dm, chiều rộng ${b} dm, chiều cao ${c} dm. Bể chứa được nhiều nhất bao nhiêu lít nước?`, a * b * c, [[a * b, "Con nhân thêm chiều cao."], [a * b * c * 10, "1 dm³ = 1 lít nhé."]], ["Tính thể tích. 1 dm³ chứa được 1 lít nước.", `${a} × ${b} × ${c} = ${vs(a * b * c)} (dm³)`, `${vs(a * b * c)} dm³ = ${vs(a * b * c)} lít`], { donVi: "lít" }); },
    timCao: (r) => { const { a, b, c } = kt(r, 10); return dien(`Hình hộp chữ nhật có thể tích ${vs(a * b * c)} cm³, chiều dài ${a} cm, chiều rộng ${b} cm. Chiều cao là bao nhiêu?`, c, ["Chiều cao bằng thể tích chia cho diện tích đáy.", `${a} × ${b} = ${a * b} (cm²)`, `${vs(a * b * c)} : ${a * b} = ${c} (cm)`], { donVi: "cm", sai: [[b * c, "Con chia tiếp cho chiều rộng nhé."]] }); },
    hopKhongNap: (r) => { const { a, b, c } = kt(r), x = (a + b) * 2 * c; return raSo(r, `Một hộp bìa không có nắp, hình hộp chữ nhật, dài ${a} cm, rộng ${b} cm, cao ${c} cm. Diện tích bìa làm hộp là bao nhiêu? (Không tính mép dán)`, x + a * b, [[x + 2 * a * b, "Hộp không có nắp nên chỉ có một đáy."], [x, "Con cộng thêm đáy hộp."]], ["Hộp không nắp gồm bốn mặt xung quanh và một đáy.", `(${a} + ${b}) × 2 × ${c} = ${x} (cm²)`, `${x} + ${a} × ${b} = ${x + a * b} (cm²)`], { donVi: "cm²" }); },
  },
});
