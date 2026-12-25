import { KhongDoc, type Q, bang, chia, cong, lamTron, nhan, q, soSanh, tinh, tru } from "./dai-so";
import { PHIM } from "./kien-thuc";
import { type Giai, type May, can, chonMot, gt, mot, so, tach } from "./loi-giai";

/** Máy tính cầm tay (T5-16): tự bấm lại dãy phím trên hai loại máy. */
type Dau = "+" | "−" | "×" | ":";
const lam = (a: Q, p: Dau, b: Q): Q => (p === "+" ? cong(a, b) : p === "−" ? tru(a, b) : p === "×" ? nhan(a, b) : chia(a, b));
const laDau = (x: string): x is Dau => ["+", "−", "×", ":"].includes(x);
/** "91 : 7 =" → các lần bấm. Trong số chỉ có dấu cách không ngắt nên cắt bằng dấu cách thường. */
export function tachPhim(s: string): string[] {
  const ds = s.trim().split(" ");
  for (const x of ds) if (x !== "=" && !laDau(x)) gt(x);
  return ds;
}
/**
 * Số hiện trên màn hình sau khi bấm hết dãy phím.
 * uuTien = false: máy tính ngay theo thứ tự bấm. uuTien = true: máy đợi phím = rồi nhân chia trước, cộng trừ sau.
 * Dãy kết thúc mà chưa bấm = thì màn hình còn hiện số vừa bấm, chưa có kết quả.
 */
export function bamMay(phim: readonly string[], uuTien: boolean): Q {
  let man = q(0), bt: (Q | Dau)[] = [];
  const gon = (chi: (p: Dau) => boolean) => { for (let i = 1; i < bt.length - 1;) { const p = bt[i] as Dau; if (chi(p)) bt.splice(i - 1, 3, lam(bt[i - 1] as Q, p, bt[i + 1] as Q)); else i += 2; } };
  const tinhHet = () => { if (uuTien) gon((p) => p === "×" || p === ":"); gon(() => true); man = bt[0] as Q; };
  let vuaSo = false;
  for (const x of phim) {
    if (x === "=") {
      if (bt.length && !vuaSo) throw new Error("bấm = ngay sau phím phép tính");
      if (bt.length) tinhHet();
      bt = []; vuaSo = false;
    } else if (laDau(x)) {
      if (bt.length && !vuaSo) throw new Error("bấm hai phím phép tính liền nhau");
      if (!bt.length) bt = [man];
      else if (!uuTien) tinhHet();
      bt.push(x); vuaSo = false;
    } else {
      if (vuaSo) throw new Error("bấm hai số liền nhau");
      man = gt(x); bt = bt.length ? [...bt, man] : [man]; vuaSo = true;
    }
  }
  return man;
}
/** Dãy phím có ra số cần tìm không. Chỉ đúng trên một loại máy thì câu hỏi hỏng: bé dùng máy kia sẽ thấy khác. */
function raDung(phim: readonly string[], can: Q): boolean {
  const thu = (u: boolean) => { try { return bang(bamMay(phim, u), can); } catch (e) { if (e instanceof KhongDoc) throw e; return false; } };
  const a = thu(false), b = thu(true);
  if (a !== b) throw new Error(`dãy phím “${phim.join(" ")}” chỉ đúng trên máy ${a ? "tính theo thứ tự bấm" : "nhân chia trước"}`);
  return a;
}
/** Mọi cách xếp các thẻ, phải có đúng một cách làm ra kết quả */
function motCachXep(the: string[], dung: (x: string[]) => boolean): string[] {
  const ra: string[][] = [], di = (x: string[], con: string[]): void => { if (!con.length) { if (dung(x)) ra.push(x); return; } con.forEach((y, i) => di([...x, y], con.filter((_, j) => j !== i))); };
  di([], the);
  if (ra.length !== 1) throw new Error(`có ${ra.length} cách xếp đúng${ra.length ? `: ${ra.map((x) => x.join(" ")).join(" | ")}` : ""}`);
  return ra[0];
}
/** "Muốn tính (3 + 5) × 2, con bấm các phím theo thứ tự nào": chọn dãy phím ra đúng giá trị biểu thức */
const bamBieuThuc: Giai = (d, t) => { const [bt] = tach(d.de, /^Muốn tính (.+), con bấm các phím theo thứ tự nào(?: để máy nào cũng ra kết quả đúng)?\?$/), v = t`${bt}`; return chonMot(d, (x) => raDung(tachPhim(x), v)); };
/** Làm tròn đến hàng cao nhất: 398 → 400, 61 → 60 */
const tronDau = (n: Q) => lamTron(n, q(10n ** BigInt((n.t / n.m).toString().length - 1)));
/** Số gần kết quả thật nhất trong các lựa chọn, và phải đúng bằng số ước lượng */
const uoc = (p: Dau): Giai => (d, t) => {
  const [a, b] = tach(d.de, new RegExp(`tính ([\\d\\u00a0]+) \\${p} ([\\d\\u00a0]+)[,.] `)).map(gt), that = lam(a, p, b), x = t`${tronDau(a)} ${p} ${tronDau(b)}`;
  can(d, /ước lượng.+gần số nào nhất\?$/);
  const xa = (y: string) => { const z = tru(gt(y), that); return z.t < 0n ? q(-z.t, z.m) : z; }, chon = chonMot(d, (y) => d.luaChon.every((z) => z === y || soSanh(xa(y), xa(z)) < 0));
  if (!bang(gt(chon), x)) throw new Error(`ước lượng ra ${x.t} nhưng lựa chọn gần kết quả thật nhất là ${chon}`);
  return chon;
};
/** Chuyện kể hai bước: câu chữ → phép tính theo thứ tự số trong đề */
const CHUYEN: [RegExp, (t: May, s: Q[]) => Q][] = [
  [/mua \d+ hộp sữa giá .+ đồng một hộp và một ổ bánh giá .+ tìm số tiền phải trả/, (t, [n, g, h]) => t`${g} × ${n} + ${h}`],
  [/^Mỗi ngày .+ bán .+ và .+ tìm số gạo bán trong \d+ ngày/, (t, [x, y, n]) => t`(${x} + ${y}) × ${n}`],
  [/^Trường xếp \d+ hàng ghế, mỗi hàng \d+ ghế, và thêm \d+ ghế .+ tìm tổng số ghế/, (t, [n, k, c]) => t`${n} × ${k} + ${c}`],
  [/^Kho có .+ đã chuyển đi .+ còn lại đóng đều vào \d+ bao\. Muốn tìm số thóc trong mỗi bao/, (t, [a, b, n]) => t`(${a} − ${b}) : ${n}`],
  [/đi \d+ giờ, mỗi giờ \d+ km, rồi đi thêm \d+ km nữa\. Muốn tìm cả quãng đường/, (t, [h, v, c]) => t`${h} × ${v} + ${c}`],
  [/^Vườn có \d+ cây .+ và \d+ cây .+ mỗi cây bón \d+ kg phân\. Muốn tìm tổng số phân/, (t, [x, y, n]) => t`(${x} + ${y}) × ${n}`],
];

export const T5_16: Record<string, Giai> = {
  motPhep: bamBieuThuc, ngoac: bamBieuThuc, nhanTruoc: bamBieuThuc,
  xepPhim: (d, t) => { const [bt] = tach(d.de, /^Xếp các phím theo thứ tự bấm để tính (.+)\.$/), v = t`${bt}`; return motCachXep(d.luaChon, (x) => raDung(x, v)); },
  chucNang: (d) => {
    can(d, /^Nối mỗi phím trên máy tính cầm tay với việc nó làm/);
    return d.veTrai.map((v) => { const k = PHIM.find((x) => x[0] === v); if (!k) throw new KhongDoc(`chưa biết “${v}”, thêm vào kien-thuc.ts`); const ds = d.luaChon.filter((x) => k[1].test(x)); if (ds.length !== 1) throw new KhongDoc(`“${v}” khớp ${ds.length} việc`); return ds[0]; });
  },
  uocTong: (d, t) => uoc(mot(d, /\d \+ \d/, /\d − \d/) ? "+" : "−")(d, t),
  uocTich: uoc("×"),
  // Phím = chỉ bấm khi vừa nhập xong một phép tính. Bấm = lúc chưa có gì, hoặc hai lần = liền nhau (có máy làm lại phép vừa rồi), đều không phải cách đúng.
  xepHaiBuoc: (d, t) => {
    const [bt] = tach(d.de, /^Xếp các việc theo thứ tự để tính (.+) trên máy tính cầm tay\.$/), v = t`${bt}`;
    return motCachXep(d.luaChon, (x) => {
      if (x.indexOf("Bấm = lần thứ nhất") > x.indexOf("Bấm = lần thứ hai")) return false;
      const phim = x.flatMap((y) => tachPhim(tach(y, /^Bấm (.+?)(?: lần thứ (?:nhất|hai))?$/)[0]));
      const thua = phim.some((y, i) => y === "=" && !phim.slice(phim.lastIndexOf("=", i - 1) + 1, i).some(laDau));
      return !thua && phim[0] !== "=" && raDung(phim, v);
    });
  },
  // Hợp lí: lệch số ước lượng không quá một phần năm. Sai dấu phẩy thì lệch từ 5 lần trở lên; ở giữa là câu không rõ.
  hopLi: (d, t) => {
    const [a, b, h] = tach(d.de, /để tính ([\d,\u00a0]+) × ([\d,\u00a0]+)\. Màn hình hiện ([\d,\u00a0]+)\. Ước lượng cho thấy kết quả này hợp lý\. Đúng hay sai\?$/).map(gt);
    const u = t`${tronDau(a)} × ${tronDau(b)}`, ti = chia(h, u);
    if (soSanh(ti, q(4, 5)) >= 0 && soSanh(ti, q(6, 5)) <= 0) { if (!bang(h, nhan(a, b))) throw new Error("số trên màn hình gần đúng nhưng không phải tích thật"); return true; }
    if (soSanh(ti, q(1, 5)) > 0 && soSanh(ti, q(5)) < 0) throw new Error("số trên màn hình không rõ hợp lí hay không");
    return false;
  },
  tiSoPhanTram: (d, t) => { can(d, /^Muốn tìm tỉ số phần trăm của .+ và .+ con bấm các phím theo thứ tự nào\? \(Kết quả trên màn hình là số viết trước kí hiệu %\.\)$/); const [a, b] = so(d, 2), v = t`${a} : ${b} × 100`; return chonMot(d, (x) => raDung(tachPhim(x), v)); },
  phanTramCua: (d, t) => { const [p, a] = tach(d.de, /^Muốn tìm (\d+)% của (.+), con bấm các phím theo thứ tự nào\?$/), v = t`${a} × ${p} : 100`; return chonMot(d, (x) => raDung(tachPhim(x), v)); },
  chuyenKe: (d, t) => {
    can(d, / bấm máy tính thế nào\?$/);
    const k = CHUYEN.filter((x) => x[0].test(d.de));
    if (k.length !== 1) throw new KhongDoc(`đề khớp ${k.length} chuyện máy biết`);
    const v = k[0][1](t, so(d, 3));
    return chonMot(d, (x) => raDung(tachPhim(x), v));
  },
  bamNham: (d) => {
    const [a, p, b, h] = tach(d.de, /muốn tính ([\d\u00a0]+) ([+−×:]) ([\d\u00a0]+) nhưng màn hình hiện ([\d\u00a0]+)\. .+ chỉ bấm nhầm phím phép tính\. .+ đã bấm phím nào\?$/);
    if (bang(lam(gt(a), p as Dau, gt(b)), gt(h))) throw new Error("màn hình hiện đúng kết quả, không có gì nhầm");
    return chonMot(d, (x) => bang(lam(gt(a), tach(x, /^Phím ([+−×:])$/)[0] as Dau, gt(b)), gt(h)));
  },
  // thử lại phép chia: thương × số chia phải ra số bị chia
  thuLai: (d) => {
    const [a, b, c] = tach(d.de, /^Máy tính cho kết quả ([\d\u00a0]+) : (\d+) = (\d+)\. Muốn thử lại bằng phép nhân, con bấm các phím nào và phải thấy số nào\?$/).map(gt);
    if (!bang(nhan(b, c), a)) throw new Error("phép chia trong đề sai");
    return chonMot(d, (x) => { const [p, th] = tach(x, /^(.+ =) và thấy ([\d\u00a0]+)$/), v = gt(th); return raDung(tachPhim(p), v) && bang(v, a) && tinh(p.replace(" =", "")).v.t === a.t; });
  },
};
