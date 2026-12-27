import { boSinh, chon, dienDau, dungSai, noi, raSo, demNho, type May } from "./cong-cu";
import { ketLuan } from "./buoc-tinh";

const TEN_GOI = ["Số hạng", "Tổng", "Số bị trừ", "Số trừ", "Hiệu"] as const;
type TenGoi = (typeof TEN_GOI)[number];

/** Phép cộng trong phạm vi 100, nhớ không quá một lượt; hai số hạng khác nhau */
const cong = (r: May) => r.lap(() => { const a = r.so(11, 78), b = r.so(11, 78); return { a, b, c: a + b }; }, (x) => x.a !== x.b && x.c <= 100 && demNho(x.a, x.b, "+").luot <= 1);
/** Phép trừ trong phạm vi 100; ba số khác nhau, hiệu có hai chữ số */
const tru = (r: May) => r.lap(() => { const a = r.so(30, 99), b = r.so(11, 80); return { a, b, c: a - b }; }, (x) => x.c >= 11 && x.c !== x.b && demNho(x.a, x.b, "−").luot <= 1);

const hoiTen = (r: May, pt: string, so: number, dung: TenGoi, giai: string) =>
  chon(r, `Trong phép tính ${pt}, số ${so} gọi là gì?`, dung, r.lay(TEN_GOI.filter((t) => t !== dung), 3).map((t) => [t] as const),
    ["Nhớ tên các số trong phép cộng và phép trừ.", giai, `Số ${so} là ${dung.toLowerCase()}.`]);
const GIAI_CONG = "Phép cộng: số hạng + số hạng = tổng.";
const GIAI_TRU = "Phép trừ: số bị trừ − số trừ = hiệu.";

const tinhTong = (r: May, de: (a: number, b: number) => string) => {
  const { a, b, c } = cong(r);
  return raSo(r, de(a, b), c, [[Math.abs(a - b), "Tìm tổng thì làm phép cộng."], [c - 10, demNho(a, b, "+").luot ? "Con nhớ cộng thêm 1 chục vừa nhớ ở hàng đơn vị nhé." : "Con cộng lại hàng chục nhé."], [c + 10, "Con cộng lại hàng chục nhé."]],
    ["Tổng là kết quả của phép cộng.", `${a} + ${b} = ${c}`]);
};
const tinhHieu = (r: May, de: (a: number, b: number) => string) => {
  const { a, b, c } = tru(r);
  return raSo(r, de(a, b), c, [[a + b <= 100 ? a + b : b, "Tìm hiệu thì làm phép trừ."], [c + 10, demNho(a, b, "−").luot ? "Con nhớ trả 1 ở hàng chục nhé." : "Con trừ lại hàng chục nhé."], [c - 10, "Con trừ lại hàng chục nhé."]],
    ["Hiệu là kết quả của phép trừ.", `${a} − ${b} = ${c}`]);
};

// Số hạng, tổng, số bị trừ, số trừ, hiệu
export default boSinh("T2-13", 100, {
  1: {
    tenCong: (r) => { const { a, b, c } = cong(r), k = r.so(0, 2); return hoiTen(r, `${a} + ${b} = ${c}`, [a, b, c][k], k === 2 ? "Tổng" : "Số hạng", GIAI_CONG); },
    tenTru: (r) => { const { a, b, c } = tru(r), k = r.so(0, 2); return hoiTen(r, `${a} − ${b} = ${c}`, [a, b, c][k], (["Số bị trừ", "Số trừ", "Hiệu"] as const)[k], GIAI_TRU); },
    noiTen: (r) => {
      const { a, b, c } = tru(r);
      return noi(r, `Trong phép tính ${a} − ${b} = ${c}, nối mỗi số với tên gọi của nó.`, r.xao([[`${a}`, "Số bị trừ"], [`${b}`, "Số trừ"], [`${c}`, "Hiệu"]] as const), [GIAI_TRU, `${a} là số bị trừ, ${b} là số trừ, ${c} là hiệu.`]);
    },
  },
  2: {
    tongHaiSo: (r) => tinhTong(r, (a, b) => `Số hạng thứ nhất là ${a}, số hạng thứ hai là ${b}. Tổng là bao nhiêu?`),
    tongCua: (r) => tinhTong(r, (a, b) => `Tính tổng của ${a} và ${b}.`),
    hieuHaiSo: (r) => tinhHieu(r, (a, b) => `Số bị trừ là ${a}, số trừ là ${b}. Hiệu là bao nhiêu?`),
    hieuCua: (r) => tinhHieu(r, (a, b) => `Tính hiệu của ${a} và ${b}.`),
  },
  3: {
    chonPhep: (r) => {
      const { a, b, c } = tru(r);
      return chon(r, `Phép tính nào có số bị trừ là ${a}, số trừ là ${b}?`, `${a} − ${b}`, [[`${b} + ${c}`, "Đây là phép cộng."], [`${a} − ${c}`, `Phép này có số trừ là ${c}.`], [`${a} + ${b}`, "Đây là phép cộng."]],
        [GIAI_TRU, `Số bị trừ ${a} đứng trước dấu trừ, số trừ ${b} đứng sau: ${a} − ${b}.`]);
    },
    dungSai: (r) => {
      const { a, b, c } = tru(r), k = r.so(0, 2), ten = ["số bị trừ", "số trừ", "hiệu"], so = [a, b, c], dung = r.co();
      const viet = dung ? so[k] : so[(k + r.so(1, 2)) % 3];
      return dungSai(`Trong phép tính ${a} − ${b} = ${c}, ${ten[k]} là ${viet}. Đúng hay sai?`, dung, [GIAI_TRU, `Ở đây ${ten[k]} là ${so[k]}, nên câu này ${dung ? "đúng" : "sai"}.`]);
    },
    soSanh: (r) => {
      const x = cong(r), y = tru(r);
      return dienDau(`Tổng của ${x.a} và ${x.b}`, `Hiệu của ${y.a} và ${y.b}`, x.c - y.c, ["Tìm tổng bên trái và hiệu bên phải trước.", `${x.a} + ${x.b} = ${x.c}; ${y.a} − ${y.b} = ${y.c}.`, ketLuan(x.c, y.c, "tổng", "hiệu")]);
    },
    thanhPhan: (r) => {
      const { a, b, c } = tru(r), them = r.so(2, 9);
      return raSo(r, `Số bị trừ là ${a}, số trừ là ${b}. Lấy hiệu cộng thêm ${them} được bao nhiêu?`, c + them, [[c, "Con còn phải cộng thêm nữa."], [a + them, "Con phải tìm hiệu trước."], [c - them, "Đề bảo cộng thêm."]],
        ["Tìm hiệu trước rồi mới cộng.", `Hiệu: ${a} − ${b} = ${c}.`, `${c} + ${them} = ${c + them}`]);
    },
  },
});
