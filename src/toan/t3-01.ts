import { buocSoSanh } from "./buoc-tinh";
import { vs, type May, chon, dien, raSo, sapXep, dienDau, boSinh } from "./cong-cu";
import { docChu } from "./doc-so";

const HANG = ["đơn vị", "chục", "trăm", "nghìn", "chục nghìn"];
const n5 = (r: May) => r.chon([r.so(1000, 9999), r.so(10000, 99999)]);
const tron = (n: number, h: number) => Math.floor((n + h / 2) / h) * h;
const ganTron = (k: number, h: number) => [[k + h], [k - h]].filter(([x]) => x > 0) as [number][];
const giaiTron = (n: number, t: string, h: number, k: number) => {
  const c = Math.floor((n * 10) / h) % 10;
  return [`Nhìn chữ số ngay bên phải hàng ${t}. Bé hơn 5 thì giữ nguyên hàng ${t}, từ 5 trở lên thì thêm 1 vào hàng ${t}.`, `Chữ số đó là ${c}, ${c < 5 ? "bé hơn 5 nên giữ nguyên" : "từ 5 trở lên nên thêm 1"}. Các chữ số bên phải thành 0.`, `${vs(n)} làm tròn thành ${vs(k)}.`];
};
// Số đến 100 000: đọc, viết, so sánh, làm tròn
export default boSinh("T3-01", 100000, {
  1: {
    viet: (r) => { const n = r.chon([n5(r), r.so(1, 9) * 10000 + r.so(1, 99)]); return dien(`Viết số: “${docChu(n)}”.`, n, ["Viết lần lượt từ hàng lớn đến hàng bé. Hàng nào không có thì viết 0.", `Viết là ${vs(n)}.`]); },
    doc: (r) => { const n = n5(r), s = String(n), sai = [Number(s.slice(0, -2) + s[s.length - 1] + s[s.length - 2]), Number(s[1] === "0" ? `${s[0]}9${s.slice(2)}` : s[1] + s[0] + s.slice(2)), n + 1000, n - 1000].filter((x) => x !== n && x > 0 && x <= 100000); return chon(r, `Số ${vs(n)} đọc là gì?`, docChu(n), [...new Set(sai)].slice(0, 2).map((x) => [docChu(x), "Con đọc từng hàng từ trái sang phải."]), ["Tách thành phần nghìn và phần còn lại rồi đọc.", `${vs(n)}: ${docChu(n)}.`]); },
    hang: (r) => { const cs = r.lay([1, 2, 3, 4, 5, 6, 7, 8, 9], 5), n = Number(cs.join("")), i = r.so(0, 4); return chon(r, `Trong số ${vs(n)}, chữ số ${cs[4 - i]} thuộc hàng nào?`, `Hàng ${HANG[i]}`, HANG.filter((_, k) => k !== i).sort((a, b) => Math.abs(HANG.indexOf(a) - i) - Math.abs(HANG.indexOf(b) - i)).map((x) => [`Hàng ${x}`]), ["Từ phải sang trái: đơn vị, chục, trăm, nghìn, chục nghìn.", `Chữ số ${cs[4 - i]} thuộc hàng ${HANG[i]}.`]); },
  },
  2: {
    dau: (r) => { const a = n5(r), b = r.chon([a, a + r.so(1, 9) * 100, Math.max(1000, a - r.so(1, 9)), n5(r)].filter((x) => x <= 100000)); return dienDau(vs(a), vs(b), a - b, ["Con đếm số chữ số của hai số. Nếu cùng số chữ số thì so sánh từ hàng cao nhất.", ...buocSoSanh(a, b)]); },
    tron: (r) => { const [t, h] = r.chon([["chục", 10], ["trăm", 100]] as const), n = r.lap(() => r.so(1000, 99989), (x) => x % h !== 0), k = tron(n, h), duoi = Math.floor(n / h) * h; return raSo(r, `Làm tròn số ${vs(n)} đến hàng ${t}.`, k, [[k === duoi ? duoi + h : duoi, "Con nhìn chữ số ngay bên phải hàng làm tròn: từ 5 trở lên thì làm tròn lên."], [tron(n, h * 10), "Con làm tròn nhầm hàng rồi."], ...ganTron(k, h)], giaiTron(n, t, h, k)); },
    ghep: (r) => { const [a, b, c, d] = [r.so(1, 9), r.so(1, 9), r.so(1, 9), r.so(1, 9)], n = a * 10000 + b * 1000 + c * 100 + d; return raSo(r, `Số gồm ${a} chục nghìn, ${b} nghìn, ${c} trăm, ${d} đơn vị là số nào?`, n, [[a * 1000 + b * 100 + c * 10 + d, "Con quên viết 0 ở hàng chục."], [a * 10000 + b * 1000 + c * 100 + d * 10, "Con đặt nhầm hàng đơn vị."]], ["Hàng nào không có thì con viết gì?", "Hàng chục không có nên viết 0.", `Số đó là ${vs(n)}.`]); },
  },
  3: {
    xep: (r) => { const t = r.so(1, 9) * 10000, tang = r.co(), d = r.khac(4, t, t + 2999).sort((a, b) => (tang ? a - b : b - a)).map(vs); return sapXep(r, `Xếp các số theo thứ tự từ ${tang ? "bé đến lớn" : "lớn đến bé"}.`, d, ["So sánh lần lượt từ hàng chục nghìn đến hàng đơn vị.", `${d.join(tang ? " < " : " > ")}.`, `Thứ tự đúng là: ${d.join("; ")}.`]); },
    tronNghin: (r) => { const [t, h] = r.chon([["nghìn", 1000], ["chục nghìn", 10000]] as const), n = r.lap(() => r.so(10000, 94999), (x) => x % h !== 0), k = tron(n, h), duoi = Math.floor(n / h) * h; return raSo(r, `Làm tròn số ${vs(n)} đến hàng ${t}.`, k, [[k === duoi ? duoi + h : duoi, "Con nhìn chữ số ngay bên phải hàng làm tròn."], [tron(n, h / 10), "Con làm tròn nhầm hàng rồi."], ...ganTron(k, h)], giaiTron(n, t, h, k)); },
    tong: (r) => { const p = [r.so(1, 9) * 10000, r.so(1, 9) * 1000, r.so(1, 9) * 100, r.so(1, 9)], n = p.reduce((a, b) => a + b), i = r.so(0, 3); return dien(`Điền số còn thiếu:\n${vs(n)} = ${p.map((x, k) => (k === i ? "?" : vs(x))).join(" + ")}`, p[i], ["Tách số thành tổng các hàng.", `${vs(n)} = ${p.map(vs).join(" + ")}`]); },
  },
});
