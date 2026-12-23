import { type May, dien, raSo, noi, dienDau, boSinh } from "./cong-cu";

const nhan = (r: May, tu = 2) => [r.so(tu, 9), r.so(tu === 2 ? 1 : 3, 10)];
const N = (r: May, tu: number) => { const [a, b] = nhan(r, tu); return raSo(r, `Tính:\n${a} × ${b} = ?`, a * b, [[a + b, "Dấu × là phép nhân, không phải cộng."], [a * (b + 1), "Con thừa một lần rồi."], [a * (b - 1), "Con thiếu một lần rồi."]], b > 1 ? [`${a} × ${b} là ${a} × ${b - 1} thêm mấy?`, `${a} × ${b - 1} = ${a * (b - 1)}, thêm ${a} nữa.`, `${a} × ${b} = ${a * b}`] : ["Số nào nhân với 1 thì được kết quả thế nào?", "Số nào nhân với 1 cũng bằng chính nó.", `${a} × ${b} = ${a * b}`]); };
const Ch = (r: May, tu: number) => { const [a, b] = nhan(r, tu); return raSo(r, `Tính:\n${a * b} : ${a} = ?`, b, [[b + 1, `Con thử lại: ${a} × ${b + 1} = ${a * (b + 1)}.`], [b - 1, "Con đọc lại bảng nhân nhé."], [a * b - a, "Dấu : là phép chia."]], [`${a} nhân mấy bằng ${a * b}?`, `${a * b} : ${a} = ${b}`]); };
// Bảng nhân, bảng chia từ 2 đến 9
export default boSinh("T3-04", 90, {
  1: { nhan: (r) => N(r, 2), chia: (r) => Ch(r, 2) },
  2: {
    nhanLon: (r) => N(r, 5), chiaLon: (r) => Ch(r, 5),
    noiPhep: (r) => { const cap = r.lap(() => Array.from({ length: 4 }, () => { const [a, b] = nhan(r, 3); return r.co() ? [`${a} × ${b}`, `${a * b}`] as const : [`${a * b} : ${a}`, `${b}`] as const; }), (c) => new Set(c.map((x) => x[1])).size === 4); return noi(r, "Nối phép tính với kết quả đúng.", cap, ["Nhớ lại bảng nhân và bảng chia.", cap.map(([x, y]) => `${x} = ${y}`).join("; ")]); },
  },
  3: {
    timThua: (r) => { const [a, b] = nhan(r, 3), dau = r.co(); return dien(`Điền số còn thiếu:\n${dau ? `? × ${a}` : `${a} × ?`} = ${a * b}`, b, ["Muốn tìm thừa số chưa biết, con làm phép tính gì?", `Lấy ${a * b} chia cho ${a}.`, `${a * b} : ${a} = ${b}`], { sai: [[a * b - a, "Con làm phép chia nhé."]] }); },
    timChia: (r) => { const [a, b] = nhan(r, 3), biChia = r.co(); return biChia ? dien(`Điền số còn thiếu:\n? : ${a} = ${b}`, a * b, ["Muốn tìm số bị chia, lấy thương nhân với số chia.", `${b} × ${a} = ${a * b}`], { sai: [[a + b, "Con làm phép nhân nhé."]] }) : dien(`Điền số còn thiếu:\n${a * b} : ? = ${b}`, a, ["Muốn tìm số chia, lấy số bị chia chia cho thương.", `${a * b} : ${b} = ${a}`]); },
    soSanh: (r) => { const [a, b] = nhan(r, 3), [c, d] = r.lap(() => r.chon([[b, a], nhan(r, 3), [a, Math.min(10, b + 1)]]), ([x, y]) => x !== a || y !== b); return dienDau(`${a} × ${b}`, `${c} × ${d}`, a * b - c * d, ["Tính cả hai bên rồi so sánh.", `${a} × ${b} = ${a * b}; ${c} × ${d} = ${c * d}`]); },
  },
});
