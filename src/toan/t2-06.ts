import { ketLuan } from "./buoc-tinh";
import { type May, dien, raSo, noi, dienDau, boSinh } from "./cong-cu";
import { vatDem } from "./boi-canh";

const bang = (r: May) => { const b = r.chon([2, 5]), k = r.so(1, 10); return [b * k, b, k]; };
// Bảng chia 2 và 5, chia hết
export default boSinh("T2-06", 50, {
  1: {
    chiaHinh: (r) => { const k = r.chon([2, 5]), a = r.so(1, 2) * k * (k === 2 ? r.so(1, 4) : 1), v = vatDem(r); return raSo(r, `Chia đều ${a} ${v.ten} cho ${k} bạn. Mỗi bạn được mấy ${v.ten}?`, a / k, [[a - k, "Chia đều là phép chia, không phải trừ."], [k, "Đó là số bạn."]], [`Chia ${a} thành ${k} phần bằng nhau.`, `${a} : ${k} = ${a / k}`], { hinh: { loai: "dem-vat", vat: v.ma, nhom: [a] } }); },
    chia: (r) => { const [a, b, k] = bang(r); return raSo(r, `Tính:\n${a} : ${b} = ?`, k, [[a - b, "Dấu : là phép chia."], [k + 1, "Con đọc lại bảng chia nhé."]], [`${b} nhân mấy bằng ${a}?`, `${a} : ${b} = ${k}`]); },
  },
  2: {
    chia: (r) => { const [a, b, k] = bang(r); return raSo(r, `Tính:\n${a} : ${b} = ?`, k, [[a - b, "Dấu : là phép chia."], [k + 1, "Con đọc lại bảng chia nhé."]], [`${b} nhân mấy bằng ${a}?`, `${a} : ${b} = ${k}`]); },
    noiPhep: (r) => { const ks = r.khac(3, 1, 10), cap = ks.map((k) => { const b = r.chon([2, 5]); return [`${b * k} : ${b}`, `${k}`] as const; }); return noi(r, "Nối phép tính với kết quả đúng.", cap, ["Nhớ lại bảng chia 2 và 5.", cap.map(([x, y]) => `${x} = ${y}`).join("; ")]); },
    nhanChia: (r) => { const [a, b, k] = bang(r); return dien(`Điền số còn thiếu:\n${b} × ? = ${a}`, k, ["Muốn tìm thừa số còn thiếu, con làm phép tính gì?", `Lấy ${a} chia cho ${b}.`, `${a} : ${b} = ${k}`]); },
  },
  3: {
    timBiChia: (r) => { const [a, b, k] = bang(r); return dien(`Điền số còn thiếu:\n? : ${b} = ${k}`, a, ["Muốn tìm số bị chia, con làm phép tính gì?", `Số đó chia thành ${b} phần bằng nhau, mỗi phần là ${k}. Lấy ${b} nhân ${k}.`, `${b} × ${k} = ${a}`], { sai: [[k + b, "Con làm phép nhân nhé."]] }); },
    doiSong: (r) => {
      const [a, b] = r.lap(() => bang(r), (x) => x[2] >= 2), [de, dv] = r.chon([[`Thầy chia đều ${a} quyển vở cho ${b} bạn. Mỗi bạn được mấy quyển?`, "quyển"], [`Bố cắm đều ${a} bông hoa vào ${b} lọ. Mỗi lọ có mấy bông?`, "bông"], [`Có ${a} cái bánh, mỗi đĩa xếp ${b} cái. Xếp được mấy đĩa?`, "đĩa"], [`Có ${a} bạn chơi trò chơi, mỗi nhóm ${b} bạn. Chia được mấy nhóm?`, "nhóm"], [`Mẹ trồng đều ${a} cây thành ${b} hàng. Mỗi hàng có mấy cây?`, "cây"], [`Rót ${a} lít nước vào các can, mỗi can ${b} lít. Cần mấy can?`, "can"]] as const);
      return raSo(r, de, a / b, [[a - b, "Các phần bằng nhau, con làm phép chia."]], ["Bài hỏi gộp các phần lại hay chia ra thành các phần?", "Chia thành các phần bằng nhau thì làm phép chia.", `${a} : ${b} = ${a / b} (${dv})`], { donVi: dv });
    },
    soSanh: (r) => { const [a, b, k] = bang(r), c = Math.max(0, k + r.so(-1, 1)); return dienDau(`${a} : ${b}`, `${c}`, k - c, ["Tính bên trái trước rồi so sánh.", `${a} : ${b} = ${k}. So sánh ${k} với ${c}.`, ketLuan(k, c, `${a} : ${b}`, `${c}`)]); },
  },
});
