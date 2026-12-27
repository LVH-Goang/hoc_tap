import { type May, boSinh, chon, dien, dungSai, noi, sapXep, tp, type Sai } from "./cong-cu";
import { giaiToan } from "./giai-toan";

// Mọi số tính bằng phần vạn (số nguyên); số trong đề và đáp án không quá hai chữ số sau dấu phẩy.
const V = 10000;
const so = (v: number) => tp(v, 4);
type Phep = "+" | "−" | "×" | ":";
/** trai: số cần tìm đứng trước dấu phép tính. a: số đã biết trong vế trái, b: kết quả, x: số cần tìm */
interface Tim { phep: Phep; trai: boolean; a: number; b: number; x: number }

/** số thập phân có một hoặc hai chữ số sau dấu phẩy */
const thapPhan = (r: May, max = 60) => (r.co() ? r.lap(() => r.so(5, max * 10), (v) => v % 10 !== 0) * 1000 : r.lap(() => r.so(101, max * 100), (v) => v % 10 !== 0) * 100);
/** thừa số hoặc thương: số tự nhiên, hoặc có một chữ số thập phân */
const gon = (r: May) => r.chon([2, 3, 4, 5, 6, 8, 9, 1.5, 2.5, 3.5, 0.5, 1.2]) * V;

function tim(r: May, phep: Phep, trai = r.co()): Tim {
  if (phep === "+") { const x = thapPhan(r), a = thapPhan(r); return { phep, trai, a, b: x + a, x }; }
  if (phep === "−") {
    const [l, n] = r.lap(() => [thapPhan(r), thapPhan(r)] as const, ([p, q]) => p > q);
    return trai ? { phep, trai, a: n, b: l - n, x: l } : { phep, trai, a: l, b: l - n, x: n };
  }
  const k = gon(r), m = r.lap(() => r.so(2, 250), (v) => v % 10 !== 0) * (V / 10); // m có một chữ số thập phân
  const tich = (m * (k / 1000)) / 10;
  if (phep === "×") return { phep, trai, a: k, b: tich, x: m };
  return trai ? { phep, trai, a: k, b: m, x: tich } : { phep, trai, a: tich, b: k, x: m };
}
const viet = (t: Tim, x = "?") => (t.trai ? `${x} ${t.phep} ${so(t.a)} = ${so(t.b)}` : `${so(t.a)} ${t.phep} ${x} = ${so(t.b)}`);
/** phép tính để tìm ? */
function cach(t: Tim): [number, Phep, number] {
  if (t.phep === "+") return [t.b, "−", t.a];
  if (t.phep === "×") return [t.b, ":", t.a];
  if (t.phep === "−") return t.trai ? [t.b, "+", t.a] : [t.a, "−", t.b];
  return t.trai ? [t.b, "×", t.a] : [t.a, ":", t.b];
}
const vietCach = (c: readonly [number, Phep, number]) => `${so(c[0])} ${c[1]} ${so(c[2])}`;
function quyTac(t: Tim): string {
  if (t.phep === "+") return "Muốn tìm số hạng chưa biết, con lấy tổng trừ đi số hạng kia.";
  if (t.phep === "×") return "Muốn tìm thừa số chưa biết, con lấy tích chia cho thừa số kia.";
  if (t.phep === "−") return t.trai ? "Muốn tìm số bị trừ, con lấy hiệu cộng với số trừ." : "Muốn tìm số trừ, con lấy số bị trừ trừ đi hiệu.";
  return t.trai ? "Muốn tìm số bị chia, con lấy thương nhân với số chia." : "Muốn tìm số chia, con lấy số bị chia chia cho thương.";
}
const loiGiai = (t: Tim) => [quyTac(t), `${vietCach(cach(t))} = ${so(t.x)}`];
/** Lỗi chọn nhầm phép tính, đặt lệch dấu phẩy */
function saiTim(t: Tim): Sai[] {
  const ds: [number, string][] = [];
  if (t.phep === "+" || t.phep === "−") {
    ds.push([t.a + t.b, "Con xem lại: số cần tìm ở vị trí nào thì dùng phép cộng hay trừ?"], [Math.abs(t.a - t.b), "Con xem lại: số cần tìm ở vị trí nào thì dùng phép cộng hay trừ?"]);
  } else {
    ds.push([(t.a * t.b) / V, "Con xem lại: phép này nên nhân hay chia?"], [(t.b * V) / t.a, "Con chia nhầm thứ tự hoặc nhầm phép tính."]);
  }
  ds.push([t.x * 10, "Con đặt lại dấu phẩy nhé."], [t.x / 10, "Con đặt lại dấu phẩy nhé."], [t.x + V, "Con tính lại cẩn thận."]);
  return ds.filter(([v]) => Number.isInteger(v) && v > 0 && v % 100 === 0 && v !== t.x).map(([v, l]) => [so(v), l] as const);
}
const hoi = (r: May, t: Tim) => {
  const de = `Tìm số thích hợp thay cho dấu ?:\n${viet(t)}`, sai = saiTim(t);
  return r.co(0.45) ? chon(r, de, so(t.x), sai, loiGiai(t), { themGan: false }) : dien(de, so(t.x), loiGiai(t), { sai });
};
const PHEP = ["+", "−", "×", ":"] as const;
const cacTim = (r: May, n: number) => r.lap(() => r.lay(PHEP, n).map((p) => tim(r, p)), (ds) => new Set(ds.map((t) => t.x)).size === n);

/** Lời văn một bước; mỗi bối cảnh ứng với một dạng tìm số chưa biết */
const le = (r: May, tu: number, den: number) => r.lap(() => r.so(tu, den), (v) => v % 10 !== 0) * 1000; // một chữ số thập phân
const BC: readonly ((r: May) => { de: string; t: Tim; dv: string })[] = [
  (r) => { const x = le(r, 21, 90), a = le(r, 6, 19); return { de: `Sau khi cắt đi ${so(a)} m thì sợi dây còn lại ${so(x - a)} m. Hỏi lúc đầu sợi dây dài bao nhiêu mét?`, t: { phep: "−", trai: true, a, b: x - a, x }, dv: "m" }; },
  (r) => { const l = le(r, 101, 300), x = le(r, 11, 99); return { de: `Trong thùng có ${so(l)} lít dầu. Sau khi rót ra một số lít thì trong thùng còn ${so(l - x)} lít. Hỏi đã rót ra bao nhiêu lít dầu?`, t: { phep: "−", trai: false, a: l, b: l - x, x }, dv: "lít" }; },
  (r) => { const x = le(r, 11, 99), a = le(r, 6, 49); return { de: `Một rổ đang có một ít cam. Mẹ bỏ thêm ${so(a)} kg cam nữa thì rổ có tất cả ${so(x + a)} kg. Hỏi lúc đầu rổ có bao nhiêu ki-lô-gam cam?`, t: { phep: "+", trai: true, a, b: x + a, x }, dv: "kg" }; },
  (r) => { const a = le(r, 11, 49), x = le(r, 6, 39); return { de: `Buổi sáng Nam đi được ${so(a)} km. Sau khi đi tiếp buổi chiều, cả ngày Nam đi được ${so(a + x)} km. Hỏi buổi chiều Nam đi được bao nhiêu ki-lô-mét?`, t: { phep: "+", trai: false, a, b: a + x, x }, dv: "km" }; },
  (r) => { const k = r.so(3, 9), x = le(r, 11, 49); return { de: `Có ${k} can như nhau đựng tất cả ${so(k * x)} lít nước. Hỏi mỗi can đựng bao nhiêu lít nước?`, t: { phep: "×", trai: false, a: k * V, b: k * x, x }, dv: "lít" }; },
  (r) => { const k = r.so(3, 9), m = le(r, 11, 49); return { de: `Cắt một tấm vải thành ${k} mảnh bằng nhau thì mỗi mảnh dài ${so(m)} m. Hỏi lúc đầu tấm vải dài bao nhiêu mét?`, t: { phep: ":", trai: true, a: k * V, b: m, x: k * m }, dv: "m" }; },
  (r) => { const x = le(r, 11, 25), k = r.so(3, 9); return { de: `Chia đều ${so(k * x)} kg gạo vào các túi thì được ${k} túi. Hỏi mỗi túi có bao nhiêu ki-lô-gam gạo?`, t: { phep: ":", trai: false, a: k * x, b: k * V, x }, dv: "kg" }; },
];
const van = (r: May) => r.chon(BC)(r);

// Tìm thành phần chưa biết với số thập phân, một bước tính
export default boSinh("T5-21", 1000000, {
  1: {
    cong: (r) => hoi(r, tim(r, "+")),
    tru: (r) => hoi(r, tim(r, "−")),
    chonCach: (r) => {
      const t = tim(r, r.chon(PHEP)), dung = cach(t), [p, d, q] = dung;
      const giaTri = ([a, f, b]: readonly [number, Phep, number]) => (f === "+" ? a + b : f === "−" ? a - b : f === "×" ? (a * b) / V : (a * V) / b);
      // Cộng, nhân đổi chỗ vẫn đúng nên không lấy làm lựa chọn sai; phép trừ luôn viết số lớn trước để không ra số âm
      const lon = Math.max(p, q), be = Math.min(p, q);
      const ds: Record<Phep, [number, Phep, number][]> = {
        "+": [[lon, "−", be], [p, "×", q], [lon, ":", be]],
        "−": [[p, "+", q], [p, "×", q], [p, ":", q]],
        "×": [[p, ":", q], [q, ":", p], [p, "+", q]],
        ":": [[p, "×", q], [q, ":", p], [p, "+", q]],
      };
      // lựa chọn sai nào cũng dương và khác giá trị nhau
      const co = new Set([giaTri(dung)]);
      const sai = ds[d].filter((c) => giaTri(c) > 0 && !co.has(giaTri(c)) && !!co.add(giaTri(c))).map((c) => [vietCach(c), quyTac(t)] as const);
      return chon(r, `Để tìm số thay cho dấu ? trong ${viet(t)}, con làm phép tính nào?`, vietCach(dung), sai, [quyTac(t), `? = ${vietCach(dung)}`], { themGan: false });
    },
  },
  2: {
    nhan: (r) => hoi(r, tim(r, "×")),
    chia: (r) => hoi(r, tim(r, ":")),
    noi: (r) => { const ds = cacTim(r, 4); return noi(r, "Nối mỗi phép tính với số thay cho dấu ?.", ds.map((t) => [viet(t), so(t.x)] as const), ["Xác định số cần tìm là thành phần nào rồi mới chọn phép tính.", ds.map((t) => `${vietCach(cach(t))} = ${so(t.x)}`).join("; ")]); },
    dungSai: (r) => {
      const t = tim(r, r.chon(PHEP)), dung = r.co(), sai = saiTim(t)[0][0] as string;
      return dungSai(`Trong ${viet(t)}, số thay cho dấu ? là ${dung ? so(t.x) : sai}. Đúng hay sai?`, dung, loiGiai(t));
    },
  },
  3: {
    loiVan: (r) => {
      const x = van(r), gt = loiGiai(x.t), sai = saiTim(x.t);
      return r.co(0.45) ? chon(r, x.de, so(x.t.x), sai, gt, { donVi: x.dv, themGan: false }) : dien(x.de, so(x.t.x), gt, { donVi: x.dv, sai });
    },
    tuLuan: (r) => {
      const x = van(r);
      return giaiToan(x.de, so(x.t.x), "Xác định số cần tìm là thành phần nào của phép tính trong đề rồi chọn phép tính ngược lại.", [`${vietCach(cach(x.t))} = ${so(x.t.x)} (${x.dv})`], { donVi: x.dv });
    },
    xep: (r) => {
      const ds = cacTim(r, 3).sort((a, b) => a.x - b.x), tang = r.co(), kq = tang ? ds : [...ds].reverse();
      return sapXep(r, `Tìm số thay cho dấu ? rồi xếp các phép tính theo số đó từ ${tang ? "bé đến lớn" : "lớn đến bé"}.`, kq.map((t) => viet(t)), ["Tìm số chưa biết của từng phép tính rồi so sánh.", kq.map((t) => `${viet(t)} có ? = ${so(t.x)}`).join("; ")]);
    },
  },
});
