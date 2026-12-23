import { buocSoSanh } from "./buoc-tinh";
import { vs, type May, chon, dien, raSo, sapXep, dienDau, boSinh } from "./cong-cu";
import { docChu } from "./doc-so";

const HANG = ["đơn vị", "chục", "trăm", "nghìn", "chục nghìn", "trăm nghìn", "triệu", "chục triệu", "trăm triệu"];
const so = (r: May) => r.chon([r.so(100001, 999999), r.so(1000001, 9999999), r.so(10000001, 999999999)]);
const tron = (n: number, h: number) => Math.floor((n + h / 2) / h) * h;
// Số đến lớp triệu: đọc, viết, so sánh, làm tròn, chẵn lẻ
export default boSinh("T4-01", 999999999, {
  1: {
    viet: (r) => { const n = r.chon([r.so(1, 99) * 1000000 + r.so(1, 99) * 1000 + r.so(1, 99), r.so(1, 9) * 1000000 + r.so(1, 999999), r.so(100001, 999999)]); return dien(`Viết số: “${docChu(n)}”.`, n, ["Viết theo từng lớp: triệu, nghìn, đơn vị. Mỗi lớp sau phải đủ ba chữ số.", `Viết là ${vs(n)}`]); },
    doc: (r) => { const n = so(r), s = String(n), sai = [...new Set([Number(s.slice(0, -2) + s[s.length - 1] + s[s.length - 2]), n + 1000, n - 1000, n + 10])].filter((x) => x !== n && x > 0 && x <= 999999999); return chon(r, `Số ${vs(n)} đọc là gì?`, docChu(n), sai.slice(0, 3).map((x) => [docChu(x), "Con đọc từng lớp từ trái sang phải."]), ["Tách số thành lớp triệu, lớp nghìn, lớp đơn vị rồi đọc từ trái sang phải.", `${vs(n)}: ${docChu(n)}.`], { themGan: false }); },
    chanLe: (r) => { const chan = r.co(), n = r.so(1000, 49999) * 2 + (chan ? 0 : 1), sai: number[] = []; while (sai.length < 3) { const x = r.so(1000, 49999) * 2 + (chan ? 1 : 0); if (!sai.includes(x)) sai.push(x); } return chon(r, `Số nào là số ${chan ? "chẵn" : "lẻ"}?`, n, sai.map((x) => [x, "Con nhìn chữ số tận cùng nhé."]), ["Số chẵn có chữ số tận cùng là 0, 2, 4, 6, 8. Số lẻ có chữ số tận cùng là 1, 3, 5, 7, 9.", `${vs(n)} có chữ số tận cùng là ${n % 10} nên là số ${chan ? "chẵn" : "lẻ"}.`], { themGan: false }); },
    hang: (r) => { const cs = r.lay([1, 2, 3, 4, 5, 6, 7, 8, 9], 8), n = Number(cs.join("")), i = r.so(2, 7); return chon(r, `Trong số ${vs(n)}, chữ số ${cs[7 - i]} thuộc hàng nào?`, `Hàng ${HANG[i]}`, [[`Hàng ${HANG[i - 1]}`, "Con đếm lại từ hàng đơn vị nhé."], [`Hàng ${HANG[i + 1]}`, "Con đếm lại từ hàng đơn vị nhé."], [`Hàng ${HANG[i - 2]}`]], ["Đếm từ phải sang trái, ba hàng là một lớp.", `Chữ số ${cs[7 - i]} thuộc hàng ${HANG[i]}.`]); },
  },
  2: {
    giaTri: (r) => { const cs = r.lay([1, 2, 3, 4, 5, 6, 7, 8, 9], 7), n = Number(cs.join("")), i = r.so(2, 6), g = cs[6 - i] * 10 ** i; return raSo(r, `Giá trị của chữ số ${cs[6 - i]} trong số ${vs(n)} là bao nhiêu?`, g, [[cs[6 - i], "Giá trị còn tuỳ vào hàng của chữ số."], [g / 10, "Con đếm lại hàng nhé."], [g * 10, "Con đếm lại hàng nhé."]], ["Con đếm hàng từ phải sang trái: đơn vị, chục, trăm…", `Chữ số ${cs[6 - i]} đứng ở hàng ${HANG[i]}.`, `Giá trị là ${vs(g)}.`]); },
    dau: (r) => { const a = so(r), b = r.chon([a, a + r.so(1, 9) * 1000, a - r.so(1, 99), so(r)].filter((x) => x <= 999999999)); return dienDau(vs(a), vs(b), a - b, ["Con đếm số chữ số của hai số. Nếu số chữ số bằng nhau thì so sánh từng hàng, từ hàng cao nhất.", ...buocSoSanh(a, b)]); },
    tron: (r) => { const [t, h] = r.chon([["nghìn", 1000], ["chục nghìn", 10000], ["trăm nghìn", 100000]] as const), n = r.lap(() => r.so(1000000, 9899999), (x) => x % h !== 0), k = tron(n, h), d = Math.floor(n / h) * h; return raSo(r, `Làm tròn số ${vs(n)} đến hàng ${t}.`, k, [[k === d ? d + h : d, "Con nhìn chữ số ngay bên phải hàng làm tròn."], [tron(n, h / 10), "Con làm tròn nhầm hàng rồi."]], [`Nhìn chữ số bên phải hàng ${t}: bé hơn 5 thì giữ nguyên, từ 5 trở lên thì tăng 1. Các chữ số sau đó đổi thành 0.`, `Chữ số ngay bên phải hàng ${t} là ${Math.floor((n * 10) / h) % 10}, ${Math.floor((n * 10) / h) % 10 < 5 ? "bé hơn 5 nên giữ nguyên" : "từ 5 trở lên nên tăng 1"}.`, `${vs(n)} làm tròn thành ${vs(k)}.`]); },
  },
  3: {
    xep: (r) => { const t = r.so(1, 9) * 1000000, tang = r.co(), d = r.khac(4, t, t + 299999).sort((a, b) => (tang ? a - b : b - a)).map(vs); return sapXep(r, `Xếp các số theo thứ tự từ ${tang ? "bé đến lớn" : "lớn đến bé"}.`, d, ["So sánh lần lượt từ hàng cao nhất.", d.join("; ")]); },
    tong: (r) => { const p = [r.so(1, 9) * 1000000, r.so(1, 9) * 100000, r.so(1, 9) * 1000, r.so(1, 9) * 10], n = p.reduce((a, b) => a + b), i = r.so(0, 3); return dien(`Điền số còn thiếu:\n${vs(n)} = ${p.map((x, k) => (k === i ? "?" : vs(x))).join(" + ")}`, p[i], ["Tách số thành tổng giá trị các hàng.", `${vs(n)} = ${p.map(vs).join(" + ")}`]); },
    chanLienTiep: (r) => { const chan = r.co(), n = r.so(500, 49999) * 2 + (chan ? 0 : 1); return raSo(r, `Số ${chan ? "chẵn" : "lẻ"} liền sau số ${chan ? "chẵn" : "lẻ"} ${vs(n)} là số nào?`, n + 2, [[n + 1, `Số này là số ${chan ? "lẻ" : "chẵn"}.`], [n - 2, "Đó là số liền trước."]], ["Hai số chẵn (hoặc lẻ) liên tiếp hơn kém nhau 2 đơn vị.", `${vs(n)} + 2 = ${vs(n + 2)}`]); },
  },
});
