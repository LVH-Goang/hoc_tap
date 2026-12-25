import { type May, boSinh, chon, dungSai, noi, raSo, sapXep, ten, vs } from "./cong-cu";
import { giaiToan } from "./giai-toan";

/**
 * Bối cảnh rút về đơn vị. b phần có T = b × k; k là số ứng với một phần.
 * xuoi: hỏi c phần được bao nhiêu. nguoc: cho U = c × k, hỏi số phần. dvK: đơn vị của T, k, U; dvP: đơn vị của số phần.
 * cum: cách gọi đại lượng ứng với n phần, để không phải nói chung chung “giá trị của 1 hộp”; soK: tên đại lượng đó.
 */
const BC = [
  { xuoi: (b: string, T: string, c: string) => `${b} hộp bút chì màu như nhau có ${T} chiếc. ${c} hộp như thế có bao nhiêu chiếc bút chì màu?`, nguoc: (b: string, T: string, U: string) => `${b} hộp bút chì màu như nhau có ${T} chiếc. ${U} chiếc thì xếp đầy được mấy hộp như thế?`, dvK: "chiếc", dvP: "hộp", cum: (n: number) => `số bút chì màu trong ${n} hộp`, soK: "số bút chì màu", k: [6, 8, 10, 12, 18, 24] },
  { xuoi: (b: string, T: string, c: string) => `${b} can như nhau đựng đầy được ${T} lít nước mắm. ${c} can như thế đựng được bao nhiêu lít?`, nguoc: (b: string, T: string, U: string) => `${b} can như nhau đựng đầy được ${T} lít nước mắm. Muốn đựng ${U} lít nước mắm thì cần mấy can như thế?`, dvK: "lít", dvP: "can", cum: (n: number) => `số lít nước mắm trong ${n} can`, soK: "số lít nước mắm", k: [3, 5, 10, 15, 20] },
  { xuoi: (b: string, T: string, c: string) => `May ${b} bộ quần áo cùng cỡ hết ${T} m vải. May ${c} bộ như thế hết bao nhiêu mét vải?`, nguoc: (b: string, T: string, U: string) => `May ${b} bộ quần áo cùng cỡ hết ${T} m vải. Với ${U} m vải thì may được mấy bộ như thế?`, dvK: "m", dvP: "bộ", cum: (n: number) => `số mét vải để may ${n} bộ`, soK: "số mét vải", k: [2, 3, 4] },
  { xuoi: (b: string, T: string, c: string, t: string) => `${t} mua ${b} quyển vở cùng loại hết ${T} đồng. Mua ${c} quyển như thế hết bao nhiêu tiền?`, nguoc: (b: string, T: string, U: string, t: string) => `${t} mua ${b} quyển vở cùng loại hết ${T} đồng. Với ${U} đồng thì mua được mấy quyển như thế?`, dvK: "đồng", dvP: "quyển", cum: (n: number) => `giá tiền ${n} quyển vở`, soK: "số tiền", k: [7000, 8000, 9000, 10000, 12000, 15000] },
  { xuoi: (b: string, T: string, c: string) => `${b} xe tải chở được ${T} tấn hàng, các xe chở bằng nhau. ${c} xe như thế chở được bao nhiêu tấn hàng?`, nguoc: (b: string, T: string, U: string) => `${b} xe tải chở được ${T} tấn hàng, các xe chở bằng nhau. Muốn chở ${U} tấn hàng thì cần mấy xe như thế?`, dvK: "tấn", dvP: "xe", cum: (n: number) => `số tấn hàng ${n} xe chở được`, soK: "số tấn hàng", k: [3, 5, 8, 10, 15] },
  { xuoi: (b: string, T: string, c: string) => `Hội trường kê ${b} hàng ghế như nhau, có ${T} chiếc ghế. ${c} hàng như thế có bao nhiêu chiếc ghế?`, nguoc: (b: string, T: string, U: string) => `Hội trường kê ${b} hàng ghế như nhau, có ${T} chiếc ghế. ${U} chiếc ghế thì kê được mấy hàng như thế?`, dvK: "chiếc", dvP: "hàng", cum: (n: number) => `số ghế trong ${n} hàng`, soK: "số ghế", k: [10, 12, 14, 16, 18, 20] },
  { xuoi: (b: string, T: string, c: string) => `Vòi nước chảy đều vào bể, trong ${b} phút được ${T} lít. Trong ${c} phút vòi chảy được bao nhiêu lít nước?`, nguoc: (b: string, T: string, U: string) => `Vòi nước chảy đều vào bể, trong ${b} phút được ${T} lít. Muốn có ${U} lít nước thì vòi phải chảy trong mấy phút?`, dvK: "lít", dvP: "phút", cum: (n: number) => `số lít nước chảy trong ${n} phút`, soK: "số lít nước", k: [9, 12, 15, 18, 20, 25] },
  { xuoi: (b: string, T: string, c: string) => `Thu hoạch ${b} luống khoai như nhau được ${T} kg khoai. ${c} luống như thế thu được bao nhiêu ki-lô-gam khoai?`, nguoc: (b: string, T: string, U: string) => `Thu hoạch ${b} luống khoai như nhau được ${T} kg khoai. Muốn thu được ${U} kg khoai thì cần mấy luống như thế?`, dvK: "kg", dvP: "luống", cum: (n: number) => `số ki-lô-gam khoai thu được ở ${n} luống`, soK: "số ki-lô-gam khoai", k: [15, 20, 25, 30, 35, 40] },
] as const;
type Bai = { cho: string; deMot: string; deXuoi: string; deNguoc: string; b: number; c: number; k: number; T: number; U: number; dvK: string; dvP: string; cum: (n: number) => string; soK: string };
const bai = (r: May, [b0, b1]: [number, number], [c0, c1]: [number, number], nho = false, chiaGiaTri = false): Bai => {
  // Bước hai là chia cho giá trị một phần thì bỏ bài tiền: chia cho số tròn nghìn vượt phạm vi chia cho số có hai chữ số
  const x = r.chon(chiaGiaTri ? BC.filter((y) => y.dvK !== "đồng") : BC), b = r.so(b0, b1), c = r.lap(() => r.so(c0, c1), (y) => y !== b), k = r.chon<number>(nho ? x.k.slice(0, 3) : x.k), t = ten(r);
  const deMot = x.xuoi(vs(b), vs(b * k), "1", t);
  return { cho: deMot.slice(0, deMot.indexOf(". ") + 1), deMot, deXuoi: x.xuoi(vs(b), vs(b * k), vs(c), t), deNguoc: x.nguoc(vs(b), vs(b * k), vs(c * k), t), b, c, k, T: b * k, U: c * k, dvK: x.dvK, dvP: x.dvP, cum: x.cum, soK: x.soK };
};
const mot = (x: Bai) => `${vs(x.T)} : ${x.b} = ${vs(x.k)} (${x.dvK})`;
const xuoi = (x: Bai) => [mot(x), `${vs(x.k)} × ${x.c} = ${vs(x.U)} (${x.dvK})`];
const nguoc = (x: Bai) => [mot(x), `${vs(x.U)} : ${vs(x.k)} = ${x.c} (${x.dvP})`];
const cachNguoc = (x: Bai) => `Tìm ${x.cum(1)} trước, rồi lấy ${vs(x.U)} chia cho số đó.`;
const hoiXuoi = (r: May, x: Bai) => raSo(r, x.deXuoi, x.U, [[x.k, `Đó mới là ${x.cum(1)}. Con nhân tiếp nhé.`], [x.T * x.c, `Con tìm ${x.cum(1)} trước.`], [x.T + x.k, `Đó là ${x.cum(x.b + 1)}. Đề hỏi ${x.c} ${x.dvP}.`]], [`Tìm ${x.cum(1)} trước, rồi nhân với ${x.c}.`, ...xuoi(x)], { donVi: x.dvK });
const hoiNguoc = (r: May, x: Bai) => raSo(r, x.deNguoc, x.c, [[x.k, `Đó mới là ${x.cum(1)}. Con làm tiếp bước hai.`], [x.b, "Đó là số đã cho trong đề."], [x.c + 1, "Con thử nhân lại xem có đúng không."], [x.c - 1, "Con thử nhân lại xem có đúng không."]], [cachNguoc(x), ...nguoc(x)], { donVi: x.dvP });

// Bài toán rút về đơn vị: hai bước, chia hết
export default boSinh("T4-16", 1000000, {
  1: {
    buocDau: (r) => { const x = bai(r, [3, 9], [2, 9]), n = r.co(); return chon(r, `${n ? x.deNguoc : x.deXuoi} Bước đầu tiên con làm phép tính nào?`, `${vs(x.T)} : ${x.b}`, [[`${vs(x.T)} × ${x.b}`, "Muốn tìm một phần thì chia đều, không nhân."], n ? [`${vs(x.U)} : ${x.b}`, `Đề cho ${x.b} ${x.dvP} ứng với ${vs(x.T)} ${x.dvK}, không phải ${vs(x.U)} ${x.dvK}.`] : [`${x.b} × ${x.c}`, `Hai số này đều là số ${x.dvP}, chưa giúp tìm ${x.cum(1)}.`], [`${vs(x.T)} + ${x.b}`, "Hai số này khác đơn vị, không cộng được."]], [`Đầu tiên con tìm ${x.cum(1)}.`, `${x.b} ${x.dvP} ứng với ${vs(x.T)} ${x.dvK}, nên con tính ${vs(x.T)} : ${x.b}.`]); },
    xuoiNho: (r) => hoiXuoi(r, bai(r, [2, 5], [3, 9], true)),
    motPhan: (r) => { const x = bai(r, [3, 9], [2, 9]); return raSo(r, x.deMot, x.k, [[x.T * x.b, "Tìm một phần thì làm phép chia."], [x.T, `Đó là ${x.cum(x.b)}, đề đã cho rồi.`], [x.T - x.k, `Đó là ${x.cum(x.b - 1)}. Đề hỏi 1 ${x.dvP}.`]], [`Chia đều ${vs(x.T)} ${x.dvK} cho ${x.b} ${x.dvP}.`, mot(x)], { donVi: x.dvK }); },
  },
  2: {
    xuoi: (r) => hoiXuoi(r, bai(r, [3, 9], [2, 15])),
    nguocNho: (r) => hoiNguoc(r, bai(r, [2, 5], [3, 9], true, true)),
    tuLuanXuoi: (r) => { const x = bai(r, [3, 9], [2, 12]); return giaiToan(x.deXuoi, x.U, `Tìm ${x.cum(1)} trước bằng phép chia, rồi làm phép nhân.`, xuoi(x), { donVi: x.dvK, ketQuaCan: [x.k] }); },
    xepBuoc: (r) => { const x = bai(r, [3, 8], [2, 9]); return sapXep(r, `${x.deXuoi} Xếp các bước giải theo thứ tự.`, [`Tìm ${x.cum(1)}: ${vs(x.T)} : ${x.b} = ${vs(x.k)}`, `Tìm ${x.cum(x.c)}: ${vs(x.k)} × ${x.c} = ${vs(x.U)}`, `Viết đáp số: ${vs(x.U)} ${x.dvK}`], [`Phải biết ${x.cum(1)} rồi mới tính được ${x.cum(x.c)}.`, `Chia trước, nhân sau, cuối cùng viết đáp số ${vs(x.U)} ${x.dvK}.`]); },
  },
  3: {
    nguoc: (r) => hoiNguoc(r, bai(r, [3, 9], [4, 15], false, true)),
    tuLuanNguoc: (r) => { const x = bai(r, [3, 9], [4, 15], false, true); return giaiToan(x.deNguoc, x.c, cachNguoc(x), nguoc(x), { donVi: x.dvP, ketQuaCan: [x.k] }); },
    dungSaiCach: (r) => {
      const n = r.co(), x = r.lap(() => bai(r, [3, 9], [2, 12], false, n), (y) => y.b !== y.k), cach = r.chon([0, 0, 1, 2]), t = ten(r);
      const viet = n ? [`${vs(x.U)} : (${vs(x.T)} : ${x.b})`, `${vs(x.U)} × (${vs(x.T)} : ${x.b})`, `${vs(x.U)} : ${x.b}`][cach] : [`${vs(x.T)} : ${x.b} × ${x.c}`, `${vs(x.T)} × ${x.b} : ${x.c}`, `${vs(x.T)} × ${x.c}`][cach];
      return dungSai(`${n ? x.deNguoc : x.deXuoi} ${t} tính: ${viet}. Cách tính của ${t} đúng. Đúng hay sai?`, cach === 0, [`Bước một: tìm ${x.cum(1)}. ${mot(x)}`, `Bước hai: ${(n ? nguoc(x) : xuoi(x))[1]}`, cach === 0 ? "Cách tính đi đúng hai bước này nên câu này đúng." : "Cách tính không đi theo hai bước này nên câu này sai."]);
    },
    noiBang: (r) => { const x = bai(r, [3, 8], [2, 9]), c = r.lap(() => r.khac(3, 2, 12), (d) => !d.includes(x.b)).sort((p, q) => p - q); return noi(r, `${x.cho} Nối số ${x.dvP} với đúng ${x.soK}.`, c.map((y) => [`${y} ${x.dvP}`, `${vs(y * x.k)} ${x.dvK}`] as const), [mot(x), c.map((y) => `${vs(x.k)} × ${y} = ${vs(x.k * y)}`).join("; ")]); },
  },
});
