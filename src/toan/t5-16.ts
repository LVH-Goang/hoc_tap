import { type May, boSinh, chon, dungSai, noi, sapXep, ten, tp, vs } from "./cong-cu";

/**
 * Dãy phím phải ra đúng trên cả hai loại máy: máy tính theo thứ tự bấm và máy tự làm nhân chia trước.
 * Vì vậy cứ xong một phép tính là bấm = rồi mới bấm phép tính sau. Không ra lựa chọn chỉ đúng trên một loại máy.
 */
const LA_MAY = "Bấm = sau mỗi phép tính thì máy nào cũng cho kết quả đúng.";
/** Ba số khác nhau để đổi chỗ số thì kết quả đổi */
const baSo = (r: May) => { const [a, b] = r.khac(2, 21, 189), c = r.lap(() => r.so(3, 29), (x) => x !== a && x !== b); return { a, b, c }; };
/** Tính hai bước có kèm chuyện kể: dãy phím đúng và các dãy sai hay gặp */
const CHUYEN = [
  (r: May, t: string) => { const g = r.so(24, 36) * 1000 + 500, n = r.so(3, 6), h = r.so(12, 20) * 1000; return { de: `${t} mua ${n} hộp sữa giá ${vs(g)} đồng một hộp và một ổ bánh giá ${vs(h)} đồng. Muốn tìm số tiền phải trả, ${t} bấm máy tính thế nào?`, p: ["×", "+"], s: [g, n, h] }; },
  (r: May, t: string) => { const x = r.so(150, 200), y = r.so(105, 145), n = r.so(6, 9); return { de: `Mỗi ngày cửa hàng bán ${x} kg gạo tẻ và ${y} kg gạo nếp. Muốn tìm số gạo bán trong ${n} ngày, ${t} bấm máy tính thế nào?`, p: ["+", "×"], s: [x, y, n] }; },
  (r: May, t: string) => { const k = r.so(35, 48), n = r.so(18, 29), c = r.so(45, 95); return { de: `Trường xếp ${n} hàng ghế, mỗi hàng ${k} ghế, và thêm ${c} ghế ở hai bên. Muốn tìm tổng số ghế, ${t} bấm máy tính thế nào?`, p: ["×", "+"], s: [k, n, c] }; },
  (r: May, t: string) => { const n = r.so(12, 18), k = r.so(24, 39), da = r.so(100, 260); return { de: `Kho có ${vs(n * k + da)} kg thóc, đã chuyển đi ${da} kg, còn lại đóng đều vào ${n} bao. Muốn tìm số thóc trong mỗi bao, ${t} bấm máy tính thế nào?`, p: ["−", ":"], s: [n * k + da, da, n] }; },
  (r: May, t: string) => { const v = r.so(42, 58), h = r.so(3, 6), c = r.so(75, 140); return { de: `Ô tô đi ${h} giờ, mỗi giờ ${v} km, rồi đi thêm ${c} km nữa. Muốn tìm cả quãng đường, ${t} bấm máy tính thế nào?`, p: ["×", "+"], s: [v, h, c] }; },
  (r: May, t: string) => { const [x, y] = r.khac(2, 128, 235), n = r.so(12, 19); return { de: `Vườn có ${x} cây cam và ${y} cây bưởi. Trung bình mỗi cây bón ${n} kg phân. Muốn tìm tổng số phân cần bón, ${t} bấm máy tính thế nào?`, p: ["+", "×"], s: [x, y, n] }; },
] as const;
const day = (p: readonly string[], a: string, b: string, c: string) => `${a} ${p[0]} ${b} = ${p[1]} ${c} =`;
const DOI = "Con cần phép tính khác. Con đọc lại đề nhé.";

// Máy tính cầm tay: chọn đúng thứ tự phím, ước lượng để kiểm tra kết quả
export default boSinh("T5-16", 10000000, {
  1: {
    motPhep: (r) => {
      const ph = r.chon(["−", ":"]), b = r.so(12, 48), q = r.lap(() => r.so(13, 99), (x) => x !== b), a = ph === ":" ? b * q : b + q * 7, x = tp(ph === ":" ? a : a * 10 + 5, ph === ":" ? 0 : 1);
      return chon(r, `Muốn tính ${x} ${ph} ${b}, con bấm các phím theo thứ tự nào?`, `${x} ${ph} ${b} =`, [[`${b} ${ph} ${x} =`, `Con đổi chỗ hai số rồi. Phép ${ph === ":" ? "chia" : "trừ"} không đổi chỗ được.`], [`${x} ${ph === ":" ? "×" : "+"} ${b} =`, "Con bấm nhầm phím phép tính."], [`= ${x} ${ph} ${b}`, "Phím = bấm sau cùng để hiện kết quả."]], ["Bấm số thứ nhất, phím phép tính, số thứ hai, rồi phím =.", `Con bấm: ${x} ${ph} ${b} =`]);
    },
    xepPhim: (r) => { const ph = r.chon(["−", ":"]), b = r.so(12, 48), q = r.lap(() => r.so(13, 99), (x) => x !== b), a = ph === ":" ? b * q : b + q * 7; return sapXep(r, `Xếp các phím theo thứ tự bấm để tính ${vs(a)} ${ph} ${b}.`, [vs(a), ph, String(b), "="], ["Bấm đúng thứ tự như đọc phép tính, từ trái sang phải.", "Phím = bấm sau cùng để máy hiện kết quả."]); },
    chucNang: (r) => { const ds = r.lay([["Phím ON", "Bật máy"], ["Phím C hoặc AC", "Xoá để tính lại từ đầu"], ["Phím =", "Hiện kết quả"], ["Phím có một gạch ngang và hai chấm", "Làm phép chia"], ["Phím dấu chấm", "Viết dấu phẩy của số thập phân"]] as const, 4); return noi(r, "Nối mỗi phím trên máy tính cầm tay với việc nó làm.", ds, ["Phím trên máy có kí hiệu hơi khác trong vở: phép chia có thêm gạch ngang giữa hai chấm, dấu phẩy ghi là dấu chấm.", ds.map(([a, b]) => `${a}: ${b[0].toLowerCase()}${b.slice(1)}`).join("; ") + "."]); },
    uocTong: (r) => {
      const tru = r.co(), x = r.so(5, 9) * 100, y = r.so(2, 4) * 100, a = x + r.chon([-4, -3, -2, 2, 3, 4]), b = y + r.chon([-4, -3, -2, 2, 3, 4]), k = tru ? x - y : x + y;
      return chon(r, `Trước khi bấm máy tính ${a} ${tru ? "−" : "+"} ${b}, con ước lượng kết quả. Kết quả gần số nào nhất?`, k, [[tru ? x + y : x - y, `Đề là phép ${tru ? "trừ" : "cộng"}.`], [k * 10, "Con thừa một chữ số 0 rồi."], [k + 300, "Con làm tròn từng số đến hàng trăm rồi tính lại."]], ["Làm tròn mỗi số đến hàng trăm.", `${a} gần ${x}, ${b} gần ${y}.`, `${x} ${tru ? "−" : "+"} ${y} = ${vs(k)}`], { themGan: false });
    },
  },
  2: {
    ngoac: (r) => {
      const tru = r.co(), { a, b, c } = r.lap(() => baSo(r), (n) => !tru || Math.min(n.a, n.b) * n.c - Math.max(n.a, n.b) !== Math.abs(n.a - n.b) * n.c), [x, y] = tru ? [Math.max(a, b), Math.min(a, b)] : [a, b], p = tru ? "−" : "+";
      return chon(r, `Muốn tính (${x} ${p} ${y}) × ${c}, con bấm các phím theo thứ tự nào?`, `${x} ${p} ${y} = × ${c} =`, [[`${y} × ${c} = ${p} ${x} =`, "Phép tính trong ngoặc phải làm trước."], [`${x} × ${c} = ${p} ${y} =`, "Phép tính trong ngoặc phải làm trước."], [`${x} ${p} ${c} = × ${y} =`, "Con đổi chỗ hai số rồi."]], [`Làm trong ngoặc trước: ${x} ${p} ${y}, rồi bấm =.`, `Kết quả đang hiện trên máy, con bấm tiếp × ${c} rồi =.`, LA_MAY]);
    },
    nhanTruoc: (r) => { const { a, b, c } = baSo(r); return chon(r, `Muốn tính ${a} + ${b} × ${c}, con bấm các phím theo thứ tự nào để máy nào cũng ra kết quả đúng?`, `${b} × ${c} = + ${a} =`, [[`${a} + ${b} = × ${c} =`, "Bấm như thế là cộng trước. Phải nhân trước."], [`${a} × ${b} = + ${c} =`, "Con nhầm hai số cần nhân."], [`${a} × ${c} = + ${b} =`, "Con nhầm hai số cần nhân."]], [`Nhân trước, cộng sau: bấm ${b} × ${c} rồi =.`, `Kết quả đang hiện trên máy, con bấm tiếp + ${a} rồi =.`, LA_MAY]); },
    xepHaiBuoc: (r) => { const { a, b, c } = baSo(r), k = r.co(), dau = k ? `Bấm ${a} + ${b}` : `Bấm ${b} × ${c}`, cuoi = k ? `Bấm × ${c}` : `Bấm + ${a}`; return sapXep(r, `Xếp các việc theo thứ tự để tính ${k ? `(${a} + ${b}) × ${c}` : `${a} + ${b} × ${c}`} trên máy tính cầm tay.`, [dau, "Bấm = lần thứ nhất", cuoi, "Bấm = lần thứ hai"], [k ? "Trong ngoặc làm trước, nhân sau." : "Nhân trước, cộng sau.", `${dau}, bấm =, ${cuoi.toLowerCase()}, rồi bấm =. ${LA_MAY}`]); },
    uocTich: (r) => { const x = r.so(2, 9) * 100, y = r.so(2, 9) * 10, a = x + r.chon([-3, -2, -1, 1, 2, 3]), b = y + r.chon([-1, 1]), k = x * y; return chon(r, `Con dùng máy tính để tính ${a} × ${b}. Trước đó, con ước lượng. Tích gần số nào nhất?`, k, [[k / 10, "Con thiếu một chữ số 0 rồi."], [k * 10, "Con thừa một chữ số 0 rồi."], [x + y, "Đề là phép nhân, không phải phép cộng."]], [`${a} gần ${x}, ${b} gần ${y}.`, `${x} × ${y} = ${vs(k)}`], { themGan: false }); },
    hopLi: (r) => {
      const x = r.so(2, 9) * 10, y = r.so(2, 9), a = x * 10 + r.chon([-2, -1, 1, 2]), b = y * 10 + r.chon([-1, 1]), n = a * b, loai = r.chon([0, 0, 1, 2]), t = ten(r), hien = tp(n, [2, 1, 3][loai]);
      return dungSai(`${t} dùng máy tính để tính ${tp(a, 1)} × ${tp(b, 1)}. Màn hình hiện ${hien}. Ước lượng cho thấy kết quả này hợp lý. Đúng hay sai?`, loai === 0, [`${tp(a, 1)} gần ${x}, ${tp(b, 1)} gần ${y}, nên tích gần ${x} × ${y} = ${x * y}.`, loai === 0 ? `${hien} gần ${x * y} nên kết quả hợp lý. Câu này đúng.` : `${hien} ${loai === 1 ? "lớn hơn" : "bé hơn"} ${x * y} rất nhiều. ${t} đã bấm sai dấu phẩy. Câu này sai.`]);
    },
  },
  3: {
    tiSoPhanTram: (r) => { const p = r.lap(() => r.so(12, 88), (x) => x % 10 !== 0), b = r.chon([200, 300, 400, 600, 800]), a = (b * p) / 100; return chon(r, `Muốn tìm tỉ số phần trăm của ${a} và ${b}, con bấm các phím theo thứ tự nào? (Kết quả trên màn hình là số viết trước kí hiệu %.)`, `${a} : ${b} = × 100 =`, [[`${b} : ${a} = × 100 =`, "Con đổi chỗ hai số rồi. Số thứ nhất chia cho số thứ hai."], [`${a} × ${b} = : 100 =`, "Đó là cách tìm phần trăm của một số."], [`${a} : ${b} = : 100 =`, "Muốn viết thành số phần trăm thì nhân với 100."]], ["Chia số thứ nhất cho số thứ hai, rồi nhân với 100.", `Màn hình hiện ${p}, con viết ${p}%.`]); },
    phanTramCua: (r) => { const p = r.lap(() => r.so(12, 88), (x) => x % 10 !== 0), a = r.lap(() => r.so(12, 96) * 10, (x) => x !== 100); return chon(r, `Muốn tìm ${p}% của ${a}, con bấm các phím theo thứ tự nào?`, `${a} × ${p} = : 100 =`, [[`${a} : ${p} = × 100 =`, "Đó là cách tìm một số khi biết phần trăm của nó."], [`${a} × ${p} = × 100 =`, "Phần trăm là chia cho 100."], [`${a} − ${p} = : 100 =`, "Con cần phép nhân, không phải phép trừ."]], [`${p}% của ${a} là ${a} × ${p} : 100.`, `Màn hình hiện ${tp(a * p, 2)}.`, LA_MAY]); },
    chuyenKe: (r) => {
      const c = r.chon(CHUYEN)(r, ten(r)), [x, y, z] = c.s.map((n) => vs(n)), [p, q] = c.p, doi = { "+": "×", "×": "+", "−": "+", ":": "×" } as Record<string, string>;
      // Làm phép thứ hai trước: có = ở giữa nên sai trên cả hai loại máy
      return chon(r, c.de, day([p, q], x, y, z), [[day([q, p], x, z, y), "Con làm sai thứ tự. Con xem lại phải tính gì trước."], [day([doi[p], q], x, y, z), DOI], [day([p, doi[q]], x, y, z), DOI], [day([doi[p], doi[q]], x, y, z), DOI]], [`Bước một: ${x} ${p} ${y}, bấm =.`, `Bước hai: lấy kết quả đang hiện, bấm ${q} ${z}, rồi bấm =.`, LA_MAY]);
    },
    bamNham: (r) => {
      const b = r.so(4, 9), q = r.lap(() => r.so(12, 60), (x) => x !== b), a = b * q, kq: Record<string, number> = { "+": a + b, "−": a - b, "×": a * b, ":": q }, dung = r.chon(["+", "−", "×", ":"]), nham = r.lap(() => r.chon(["+", "−", "×", ":"]), (x) => x !== dung), t = ten(r);
      return chon(r, `${t} muốn tính ${a} ${dung} ${b} nhưng màn hình hiện ${vs(kq[nham])}. ${t} chỉ bấm nhầm phím phép tính. ${t} đã bấm phím nào?`, `Phím ${nham}`, ["+", "−", "×", ":"].filter((x) => x !== nham).map((x) => [`Phím ${x}`, x === dung ? `Nếu bấm phím ${x} thì màn hình phải hiện ${vs(kq[x])}.` : `Bấm phím ${x} thì màn hình hiện ${vs(kq[x])}, không phải ${vs(kq[nham])}.`]), [`Thử từng phép tính với ${a} và ${b}, xem phép nào ra ${vs(kq[nham])}.`, `${a} ${nham} ${b} = ${vs(kq[nham])}, vậy ${t} đã bấm phím ${nham}.`]);
    },
    thuLai: (r) => { const b = r.so(12, 48), q = r.lap(() => r.so(21, 98), (x) => x !== b), a = b * q; return chon(r, `Máy tính cho kết quả ${vs(a)} : ${b} = ${q}. Muốn thử lại bằng phép nhân, con bấm các phím nào và phải thấy số nào?`, `${q} × ${b} = và thấy ${vs(a)}`, [[`${vs(a)} × ${b} = và thấy ${q}`, "Lấy thương nhân với số chia, không lấy số bị chia."], [`${q} × ${b} = và thấy ${b}`, "Nhân lại thì phải được số bị chia."], [`${vs(a)} × ${q} = và thấy ${b}`, "Lấy thương nhân với số chia, không lấy số bị chia."]], ["Thương nhân với số chia thì bằng số bị chia.", `${q} × ${b} = ${vs(a)}`]); },
  },
});
