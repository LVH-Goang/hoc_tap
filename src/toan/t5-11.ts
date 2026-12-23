import { ketLuan } from "./buoc-tinh";
import { vs, tp, dien, raSo, dienDau, boSinh } from "./cong-cu";

const DOI = [["km²", "ha", 100], ["ha", "m²", 10000], ["km²", "m²", 1000000], ["dm³", "cm³", 1000], ["m³", "dm³", 1000]] as const;
const so0 = (h: number) => String(h).length - 1;
// Đơn vị đo: km², ha; cm³, dm³, m³
export default boSinh("T5-11", 1000000000, {
  1: {
    doi: (r) => { const [a, b, h] = r.chon(DOI), n = r.so(2, 25); return raSo(r, `Điền số thích hợp:\n${n} ${a} = ? ${b}`, n * h, [[n * h / 10, `Con nhớ: 1 ${a} = ${vs(h)} ${b}.`], [n * h * 10, `Con nhớ: 1 ${a} = ${vs(h)} ${b}.`]], [`1 ${a} = ${vs(h)} ${b}.`, `${n} ${a} = ${vs(n * h)} ${b}`]); },
    lit: (r) => { const n = r.so(2, 60), dm = r.co(); return dm ? raSo(r, `Điền số thích hợp:\n${n} dm³ = ? lít`, n, [[n * 1000, "1 dm³ = 1 lít nhé."], [n * 10, "1 dm³ = 1 lít nhé."]], ["Một khối 1 dm³ chứa đúng 1 lít.", `${n} dm³ = ${n} lít`]) : raSo(r, `Điền số thích hợp:\n${n} cm³ = ? ml`, n, [[n * 1000, "1 cm³ = 1 ml nhé."], [n * 10, "1 cm³ = 1 ml nhé."]], ["Một khối 1 cm³ chứa đúng 1 ml.", `${n} cm³ = ${n} ml`]); },
  },
  2: {
    nguoc: (r) => { const [a, b, h] = r.chon(DOI), n = r.so(2, 40); return raSo(r, `Điền số thích hợp:\n${vs(n * h)} ${b} = ? ${a}`, n, [[n * 10, `Con nhớ: ${vs(h)} ${b} = 1 ${a}.`], [n * 100]], [`${vs(h)} ${b} = 1 ${a}.`, `${vs(n * h)} : ${vs(h)} = ${n}`]); },
    thapPhan: (r) => { const [a, b, h] = r.chon(DOI), n = r.lap(() => r.so(11, 95), (x) => x % 10 !== 0); return raSo(r, `Điền số thích hợp:\n${tp(n, 1)} ${a} = ? ${b}`, (n * h) / 10, [[n * h, "Con đặt lại dấu phẩy nhé."], [(n * h) / 100, `1 ${a} = ${vs(h)} ${b}.`]], [`1 ${a} = ${vs(h)} ${b}, dời dấu phẩy sang phải ${so0(h)} chữ số.`, `${tp(n, 1)} × ${vs(h)} = ${vs((n * h) / 10)}`]); },
  },
  3: {
    raTP: (r) => { const [a, b, h] = r.chon([DOI[0], DOI[3], DOI[4]]), n = r.lap(() => r.so(11, h * 3), (x) => x % 10 !== 0), l = so0(h); return raSo(r, `Viết dưới dạng số thập phân:\n${vs(n)} ${b} = ? ${a}`, tp(n, l), [[tp(n, l - 1), `Con nhớ: ${vs(h)} ${b} = 1 ${a}.`], [tp(n, l + 1), `Con nhớ: ${vs(h)} ${b} = 1 ${a}.`]], [`Chia cho ${vs(h)}: dời dấu phẩy sang trái ${l} chữ số.`, `${vs(n)} ${b} = ${tp(n, l)} ${a}`]); },
    soSanh: (r) => { const [a, b, h] = r.chon(DOI), n = r.so(11, 49), x = (n * h) / 10, y = r.chon([x, n * h, x / 10 >= 1 && x % 10 === 0 ? x / 10 : x + 1, x - 1]); return dienDau(`${tp(n, 1)} ${a}`, `${vs(y)} ${b}`, x - y, ["Đổi về cùng một đơn vị rồi mới so sánh.", `${tp(n, 1)} ${a} = ${vs(x)} ${b}. So sánh với ${vs(y)} ${b}.`, ketLuan(x, y, `${tp(n, 1)} ${a}`, `${vs(y)} ${b}`, `${vs(x)} ${b}`, `${vs(y)} ${b}`)]); },
    ghep: (r) => { const [a, b, h] = r.chon([DOI[0], DOI[3], DOI[4]]), n = r.so(1, 20), m = r.so(1, h - 1); return dien(`Điền số thích hợp:\n${n} ${a} ${m} ${b} = ? ${b}`, n * h + m, [`Đổi ${n} ${a} = ${vs(n * h)} ${b} trước.`, `${vs(n * h)} + ${m} = ${vs(n * h + m)} (${b})`], { sai: [[n + m, "Con đổi về cùng đơn vị rồi mới cộng."]] }); },
  },
});
