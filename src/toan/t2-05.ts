import { type May, dien, raSo, noi, boSinh } from "./cong-cu";
import { vatDem } from "./boi-canh";

const bang = (r: May) => [r.chon([2, 5]), r.so(1, 10)];
// Bảng nhân 2 và 5
export default boSinh("T2-05", 50, {
  1: {
    nhom: (r) => { const a = r.chon([2, 5]), b = r.so(2, 4), v = vatDem(r); return raSo(r, `Mỗi nhóm có ${a} ${v.ten}. ${b} nhóm có bao nhiêu ${v.ten}?`, a * b, [[a + b, "Con đếm tất cả các hình nhé."], [a * b - a, "Con đếm thiếu một nhóm."]], [`Có mấy nhóm bằng nhau, mỗi nhóm có mấy? Con chọn phép tính nhé.`, `Có ${b} nhóm, mỗi nhóm ${a}. Lấy ${a} nhân ${b}.`, `${a} × ${b} = ${a * b}`], { hinh: { loai: "dem-vat", vat: v.ma, nhom: Array<number>(b).fill(a) } }); },
    nhan: (r) => { const [a, b] = bang(r); return raSo(r, `Tính:\n${a} × ${b} = ?`, a * b, [[a + b, "Dấu × là phép nhân, không phải cộng."], [a * b + a, "Con thừa một lần rồi."], [a * b - a, "Con thiếu một lần rồi."]], [`Đếm thêm ${a}, đếm ${b} lần.`, `${a} × ${b} = ${a * b}`]); },
  },
  2: {
    tong: (r) => { const a = r.chon([2, 5]), b = r.so(3, 6); return dien(`Điền số còn thiếu:\n${Array<number>(b).fill(a).join(" + ")} = ${a} × ?`, b, [`Đếm xem có mấy số ${a}.`, `Có ${b} số ${a}, viết là ${a} × ${b}.`], { sai: [[a * b, "Con đếm số lần, chưa cần tính kết quả."]] }); },
    nhan: (r) => { const [a, b] = bang(r); return raSo(r, `Tính:\n${a} × ${b} = ?`, a * b, [[a + b, "Dấu × là phép nhân."], [a * b + a, "Con thừa một lần rồi."], [a * b - a, "Con thiếu một lần rồi."]], [`Nhớ lại bảng nhân ${a}.`, `${a} × ${b} = ${a * b}`]); },
    noiPhep: (r) => { const b = r.khac(3, 2, 10), cap = b.map((x, i) => { const a = i === 1 ? 5 : 2; return [`${a} × ${x}`, `${a * x}`] as const; }); if (new Set(cap.map((c) => c[1])).size < 3) return noi(r, "Nối phép tính với kết quả đúng.", [["2 × 3", "6"], ["5 × 2", "10"], ["5 × 4", "20"]], ["Nhớ lại bảng nhân 2 và 5.", "2 × 3 = 6; 5 × 2 = 10; 5 × 4 = 20"]); return noi(r, "Nối phép tính với kết quả đúng.", cap, ["Nhớ lại bảng nhân 2 và 5.", cap.map(([x, y]) => `${x} = ${y}`).join("; ")]); },
  },
  3: {
    tim: (r) => { const [a, b] = bang(r); return dien(`Điền số còn thiếu:\n${a} × ? = ${a * b}`, b, [`Đọc bảng nhân ${a} đến khi được ${a * b}.`, `${a} × ${b} = ${a * b}`], { sai: [[a * b - a, "Con tìm số lần, không phải trừ."]] }); },
    doiSong: (r) => {
      const n = r.so(2, 10), [de, a, dv] = r.chon([[`Mỗi xe đạp có 2 bánh. ${n} xe đạp có bao nhiêu bánh?`, 2, "bánh"], [`Mỗi bàn tay có 5 ngón. ${n} bàn tay có bao nhiêu ngón?`, 5, "ngón"], [`Mỗi bàn học có 2 bạn ngồi. ${n} bàn có bao nhiêu bạn?`, 2, "bạn"], [`Mỗi túi có 5 quả cam. ${n} túi có bao nhiêu quả cam?`, 5, "quả"], [`Mỗi con gà có 2 chân. ${n} con gà có bao nhiêu chân?`, 2, "chân"], [`Mỗi bông hoa giấy có 5 cánh. ${n} bông có bao nhiêu cánh?`, 5, "cánh"]] as const);
      return raSo(r, de, a * n, [[a + n, "Mỗi cái đều có số lượng như nhau nên con làm phép nhân."]], ["Có mấy phần bằng nhau, mỗi phần có bao nhiêu?", `${a} được lấy ${n} lần, làm phép nhân.`, `${a} × ${n} = ${a * n} (${dv})`], { donVi: dv });
    },
    day: (r) => { const a = r.chon([2, 5]), s = r.so(1, 6), i = r.so(1, 3), d = [0, 1, 2, 3, 4].map((k) => a * (s + k)); return dien(`Điền số còn thiếu:\n${d.map((x, k) => (k === i ? "?" : x)).join(", ")}`, d[i], [`Dãy số đếm thêm ${a}.`, `${d[i - 1]} + ${a} = ${d[i]}`]); },
  },
});
