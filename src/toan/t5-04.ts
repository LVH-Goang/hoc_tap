import { boSo0, buocChia, buocNhan, nhamTron } from "./buoc-tinh";
import { vs, tp, type May, raSo, boSinh } from "./cong-cu";

const khac0 = (r: May, a: number, b: number) => r.lap(() => r.so(a, b), (x) => x % 10 !== 0);
const DEM = "Con đếm lại các chữ số ở phần thập phân của hai thừa số nhé.";
const N = (r: May, la: number, lb: number, maxA: number, maxB: number) => { const a = khac0(r, 11, maxA), b = khac0(r, 2, maxB), l = la + lb; return raSo(r, `Tính:\n${tp(a, la)} × ${tp(b, lb)} = ?`, tp(a * b, l), [[tp(a * b, l - 1), DEM], [tp(a * b, l + 1), DEM], [vs(a * b), "Con quên đặt dấu phẩy."]], ["Nhân như số tự nhiên, rồi đếm chữ số thập phân ở cả hai thừa số để đặt dấu phẩy.", ...buocNhan(a, b), `${vs(a)} × ${b} = ${vs(a * b)}. Dùng dấu phẩy tách ở tích ra ${l} chữ số, kể từ phải sang trái${String(a * b).length <= l ? ", thiếu thì viết thêm 0 ở bên trái" : ""}.`, `${tp(a, la)} × ${tp(b, lb)} = ${boSo0(a * b, l)}`]); };
// Nhân, chia số thập phân, gồm nhân, chia với 10, 100, 1000
export default boSinh("T5-04", 1000000, {
  1: {
    nhan10: (r) => { const a = khac0(r, 101, 9999), m = r.so(1, 3); return raSo(r, `Tính:\n${tp(a, 2)} × ${vs(10 ** m)} = ?`, m === 3 ? vs(a * 10) : tp(a, 2 - m), [[m === 1 ? vs(a) : tp(a, 1), "Con đếm lại số chữ số 0."], [tp(a, 2 + m), "Nhân thì dời dấu phẩy sang phải."]], [`Nhân với ${vs(10 ** m)} thì dời dấu phẩy sang phải ${m} chữ số${m === 3 ? ", thiếu chữ số thì viết thêm 0" : ""}.`, `${tp(a, 2)} × ${vs(10 ** m)} = ${m === 3 ? vs(a * 10) : tp(a, 2 - m)}`]); },
    chia10: (r) => { const a = khac0(r, 12, 9999), m = r.so(1, 3); return raSo(r, `Tính:\n${tp(a, 1)} : ${vs(10 ** m)} = ?`, tp(a, 1 + m), [[tp(a, m === 1 ? 3 : m), "Con đếm lại số chữ số 0."], [vs(a), "Chia thì dời dấu phẩy sang trái."]], [`Chia cho ${vs(10 ** m)} thì dời dấu phẩy sang trái ${m} chữ số.`, `${tp(a, 1)} : ${vs(10 ** m)} = ${tp(a, 1 + m)}`]); },
    nhanSo: (r) => N(r, 1, 0, 199, 9),
  },
  2: {
    nhanTP: (r) => N(r, 1, 1, 99, 99), nhanTP2: (r) => N(r, 2, 1, 499, 9),
    chiaSo: (r) => { const b = r.so(2, 9), k = khac0(r, 11, 499), l = r.so(1, 2); return raSo(r, `Tính:\n${tp(k * b, l)} : ${b} = ?`, tp(k, l), [[tp(k, l - 1), "Chia hết phần nguyên thì viết dấu phẩy vào thương."], [tp(k, l + 1), "Con kiểm tra lại vị trí dấu phẩy."]], ["Chia phần nguyên trước, viết dấu phẩy vào thương rồi chia tiếp phần thập phân.", ...buocChia(k * b, b, l), `${tp(k * b, l)} : ${b} = ${tp(k, l)}`]); },
  },
  3: {
    chiaTP: (r) => { const b = khac0(r, 2, 49), k = khac0(r, 11, 199); return raSo(r, `Tính:\n${tp(k * b, 2)} : ${tp(b, 1)} = ?`, tp(k, 1), [[tp(k, 2), "Con nhân cả hai số với 10 trước khi chia."], [vs(k), "Con kiểm tra lại vị trí dấu phẩy."]], ["Nhân cả số bị chia và số chia với 10 để số chia thành số tự nhiên.", `${tp(k * b, 2)} × 10 = ${tp(k * b, 1)}; ${tp(b, 1)} × 10 = ${b}.${b < 10 ? "" : ` ${nhamTron(b)}`}`, ...buocChia(k * b, b, 1), `${tp(k * b, 2)} : ${tp(b, 1)} = ${tp(k * b, 1)} : ${b} = ${tp(k, 1)}`]); },
    thuanTien: (r) => { const a = khac0(r, 12, 99), x = r.so(1, 9), k = r.chon([10, 100]), y = k === 10 ? 10 - x : 100 - x; return raSo(r, `Tính bằng cách thuận tiện:\n${tp(a, 1)} × ${x} + ${tp(a, 1)} × ${y} = ?`, k === 10 ? vs(a) : vs(a * 10), [[k === 10 ? tp(a, 1) : vs(a), "Con đếm lại số chữ số 0."]], [`Cả hai tích đều có thừa số ${tp(a, 1)}.`, `${tp(a, 1)} × (${x} + ${y}) = ${tp(a, 1)} × ${k} = ${k === 10 ? vs(a) : vs(a * 10)}`]); },
    loiVan: (r) => { const a = khac0(r, 12, 95), n = r.so(3, 9), [de, dv] = r.chon([[`Mỗi can đựng ${tp(a, 1)} lít nước. ${n} can như thế đựng bao nhiêu nước?`, "lít"], [`Mỗi túi đường nặng ${tp(a, 1)} kg. ${n} túi như thế nặng bao nhiêu?`, "kg"], [`Mỗi đoạn dây dài ${tp(a, 1)} m. ${n} đoạn như thế dài bao nhiêu?`, "m"], [`Mỗi ngày cô Tư đi ${tp(a, 1)} km. ${n} ngày như thế cô đi bao nhiêu ki-lô-mét?`, "km"], [`Mỗi thùng sơn nặng ${tp(a, 1)} kg. ${n} thùng như thế nặng bao nhiêu?`, "kg"], [`Mỗi vòng quanh hồ dài ${tp(a, 1)} km. ${n} vòng quanh hồ dài bao nhiêu?`, "km"]] as const); return raSo(r, de, tp(a * n, 1), [[vs(a * n), "Con quên đặt dấu phẩy."], [tp(a + n * 10, 1), "Các phần bằng nhau, con làm phép nhân."]], [`${tp(a, 1)} được lấy ${n} lần, làm phép nhân.`, ...buocNhan(a, n), `${tp(a, 1)} × ${n} = ${boSo0(a * n, 1)} (${dv})`], { donVi: dv }); },
  },
});
