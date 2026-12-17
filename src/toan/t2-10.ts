import { type May, chon, raSo, boSinh, TEN } from "./cong-cu";
import { vatDem } from "./boi-canh";

const bd = (r: May, moi = 1) => { const ds = r.lay(TEN.filter((t) => t.length <= 4), 3), so = r.khac(3, 1, 6), v = vatDem(r); const muc = ds.map((x, i) => ({ ten: x, so: so[i] })); return { v, muc, hinh: { loai: "bieu-do-tranh" as const, vat: v.ma, moi, muc } }; };
const KN = ["Có thể", "Chắc chắn", "Không thể"];
const kn = (r: May, de: string, i: number, vang: number, do_: number) => chon(r, `Nhắm mắt lấy một quả bóng trong hộp. Việc “${de}” có thể, chắc chắn hay không thể xảy ra?`, KN[i], KN.filter((_, k) => k !== i).map((x) => [x]), ["Nhìn xem trong hộp có những màu nào.", `${vang && do_ ? `Hộp có bóng vàng và bóng đỏ${de.includes("xanh") ? ", không có bóng xanh" : ""}` : `Hộp chỉ có bóng ${vang ? "vàng" : "đỏ"}`}, nên việc đó ${KN[i].toLowerCase()} xảy ra.`], { hinh: { loai: "hop-bong", vang, do: do_ } });
// Biểu đồ tranh và khả năng xảy ra
export default boSinh("T2-10", 100, {
  1: {
    doc: (r) => { const { v, muc, hinh } = bd(r), m = r.chon(muc); return raSo(r, `${m.ten} có mấy ${v.ten}?`, m.so, muc.filter((x) => x !== m).map((x) => [x.so, "Con nhìn đúng hàng của bạn được hỏi nhé."]), [`Tìm hàng có tên ${m.ten} rồi đếm.`, `${m.ten} có ${m.so} ${v.ten}.`], { hinh }); },
    nhieuNhat: (r) => { const { v, muc, hinh } = bd(r), nhieu = r.co(), k = [...muc].sort((a, b) => (nhieu ? b.so - a.so : a.so - b.so))[0]; return chon(r, `Bạn nào có ${nhieu ? "nhiều" : "ít"} ${v.ten} nhất?`, k.ten, muc.filter((x) => x !== k).map((x) => [x.ten]), [`Tìm hàng ${nhieu ? "dài" : "ngắn"} nhất.`, `${k.ten} có ${k.so} ${v.ten}, ${nhieu ? "nhiều" : "ít"} nhất.`], { hinh }); },
  },
  2: {
    hon: (r) => { const { v, muc, hinh } = bd(r), [a, b] = [...muc].sort((x, y) => y.so - x.so); return raSo(r, `${a.ten} có nhiều hơn ${b.ten} mấy ${v.ten}?`, a.so - b.so, [[a.so, "Đó là số của một bạn. Con tìm phần hơn nhé."], [a.so + b.so, "Tìm phần hơn thì làm phép trừ."]], ["Đếm hai hàng rồi lấy số lớn trừ số bé.", `${a.so} − ${b.so} = ${a.so - b.so}`], { hinh }); },
    tong: (r) => { const { v, muc, hinh } = bd(r), k = muc.reduce((s, x) => s + x.so, 0); return raSo(r, `Cả ba bạn có tất cả bao nhiêu ${v.ten}?`, k, [[k - muc[0].so, "Con còn thiếu một bạn."], [3, "Đó là số bạn."]], ["Đếm hoặc cộng cả ba hàng.", `${muc.map((m) => m.so).join(" + ")} = ${k}`], { hinh }); },
    khaNang: (r) => { const i = r.so(0, 2), do_ = r.co(), a = r.so(2, 6); const [vang, d] = i === 0 ? [r.so(1, 4), r.so(1, 4)] : (i === 1) === do_ ? [0, a] : [a, 0]; return kn(r, `lấy được bóng ${do_ ? "đỏ" : "vàng"}`, i, vang, d); },
  },
  3: {
    moiHinh: (r) => { const moi = r.chon([2, 5]), { v, muc, hinh } = bd(r, moi), m = r.chon(muc); return raSo(r, `Mỗi hình là ${moi} ${v.ten}. ${m.ten} có bao nhiêu ${v.ten}?`, m.so * moi, [[m.so, `Mỗi hình là ${moi}, con nhân thêm nhé.`], [m.so + moi, "Con làm phép nhân nhé."]], [`Đếm số hình rồi nhân với ${moi}.`, `${moi} × ${m.so} = ${m.so * moi}`], { hinh }); },
    khaNang: (r) => { const i = r.so(0, 2), a = r.so(2, 5), b = r.so(1, 4); return i === 0 ? kn(r, "lấy được bóng vàng", 0, a, b) : i === 1 ? kn(r, "lấy được bóng vàng hoặc bóng đỏ", 1, a, b) : kn(r, "lấy được bóng xanh", 2, a, b); },
  },
});
