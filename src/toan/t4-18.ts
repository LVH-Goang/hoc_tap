import { type May, boSinh, chon, dienDau, dungSai, noi, raSo, sapXep, vs, type Sai } from "./cong-cu";
import { giaiToan } from "./giai-toan";

const HE = [10, 100, 1000] as const;
const soKhong = (k: number) => String(k).length - 1;
const quyTacNhan = (k: number) => `Nhân một số tự nhiên với ${vs(k)}, con viết thêm ${soKhong(k)} chữ số 0 vào bên phải số đó.`;
const quyTacChia = (k: number) => `Chia một số tròn cho ${vs(k)}, con bỏ bớt ${soKhong(k)} chữ số 0 ở bên phải số đó.`;
const saiNhan = (a: number, k: number): Sai[] => [[a * k * 10, "Con viết thừa một chữ số 0."], [(a * k) / 10, "Con viết thiếu một chữ số 0."], [a + k, "Đây là phép nhân, không phải phép cộng."]];
const saiChia = (q: number, k: number): Sai[] => [[q * 10, "Con bỏ thiếu một chữ số 0."], [q / 10, "Con bỏ thừa một chữ số 0."], [q * k * k, "Con đã nhân, đề yêu cầu chia."]];

const hoiNhan = (r: May, a: number, k: number) => raSo(r, `Tính nhẩm:\n${vs(a)} × ${vs(k)} = ?`, a * k, saiNhan(a, k), [quyTacNhan(k), `${vs(a)} × ${vs(k)} = ${vs(a * k)}`]);
const hoiChia = (r: May, q: number, k: number) => raSo(r, `Tính nhẩm:\n${vs(q * k)} : ${vs(k)} = ?`, q, saiChia(q, k), [quyTacChia(k), `${vs(q * k)} : ${vs(k)} = ${vs(q)}`]);

/** Lời văn một bước: moi là 10, 100 hoặc 1 000 đơn vị trong một nhóm */
const NHAN = [
  { de: (n: string, k: string) => `Mỗi thùng có ${k} hộp sữa. Hỏi ${n} thùng như thế có bao nhiêu hộp sữa?`, dv: "hộp", k: [10] },
  { de: (n: string, k: string) => `Mỗi hộp có ${k} chiếc kẹp giấy. Hỏi ${n} hộp như thế có bao nhiêu chiếc kẹp giấy?`, dv: "chiếc", k: [100] },
  { de: (n: string, k: string) => `Mỗi xấp có ${k} tờ giấy. Hỏi ${n} xấp như thế có bao nhiêu tờ giấy?`, dv: "tờ", k: [100] },
  { de: (n: string, k: string) => `Mỗi bao gạo nặng ${k} kg. Hỏi ${n} bao như thế nặng bao nhiêu ki-lô-gam?`, dv: "kg", k: [10] },
  { de: (n: string, k: string) => `Mỗi bó có ${k} bông hoa. Hỏi ${n} bó như thế có bao nhiêu bông hoa?`, dv: "bông", k: [10] },
  { de: (n: string, k: string) => `Vườn ươm xếp mỗi luống ${k} cây giống. Hỏi ${n} luống như thế có bao nhiêu cây giống?`, dv: "cây", k: [100] },
  { de: (n: string, k: string) => `Mỗi thùng có ${k} chiếc khẩu trang. Hỏi ${n} thùng như thế có bao nhiêu chiếc khẩu trang?`, dv: "chiếc", k: [1000] },
] as const;
const CHIA = [
  { de: (t: string, k: string) => `Xếp đều ${t} quyển sách vào ${k} thùng. Hỏi mỗi thùng có bao nhiêu quyển sách?`, dv: "quyển", k: [10, 100] },
  { de: (t: string, k: string) => `Người ta đóng ${t} chiếc bánh vào các hộp, mỗi hộp ${k} chiếc. Hỏi đóng được bao nhiêu hộp?`, dv: "hộp", k: [10] },
  { de: (t: string, k: string) => `Chia đều ${t} kg thóc vào các bao, mỗi bao ${k} kg. Hỏi có bao nhiêu bao thóc?`, dv: "bao", k: [10, 100] },
  { de: (t: string, k: string) => `Nhà máy đóng ${t} viên bi vào các túi, mỗi túi ${k} viên. Hỏi đóng được bao nhiêu túi?`, dv: "túi", k: [10, 100] },
  { de: (t: string, k: string) => `Có ${t} lít nước mắm rót đều vào ${k} thùng. Hỏi mỗi thùng có bao nhiêu lít nước mắm?`, dv: "lít", k: [10, 100] },
  { de: (t: string, k: string) => `Một trại gà xếp ${t} quả trứng vào các khay, mỗi khay ${k} quả. Hỏi xếp được bao nhiêu khay?`, dv: "khay", k: [10] },
] as const;

const vanNhan = (r: May) => { const b = r.chon(NHAN), k = r.chon<number>(b.k), n = r.so(12, 450); return { de: b.de(vs(n), vs(k)), kq: n * k, dong: `${vs(k)} × ${vs(n)} = ${vs(n * k)} (${b.dv})`, dv: b.dv, sai: saiNhan(n, k), goi: quyTacNhan(k) }; };
const vanChia = (r: May) => { const b = r.chon(CHIA), k = r.chon<number>(b.k), q = r.so(12, 450); return { de: b.de(vs(q * k), vs(k)), kq: q, dong: `${vs(q * k)} : ${vs(k)} = ${vs(q)} (${b.dv})`, dv: b.dv, sai: saiChia(q, k), goi: quyTacChia(k) }; };

/** n phép tính nhân, chia nhẩm có kết quả khác nhau */
const cacPhep = (r: May, n: number) => r.lap(() => Array.from({ length: n }, () => {
  const k = r.chon(HE), q = r.so(2, 99) * r.chon([1, 1, 10]);
  return r.co() ? { bieuThuc: `${vs(q)} × ${vs(k)}`, kq: q * k } : { bieuThuc: `${vs(q * k)} : ${vs(k)}`, kq: q };
}), (ds) => new Set(ds.map((x) => x.kq)).size === n);

// Nhân, chia nhẩm với 10, 100, 1000: số tự nhiên, chia hết
export default boSinh("T4-18", 100000000, {
  1: {
    nhan: (r) => hoiNhan(r, r.so(12, 999), r.chon(HE)),
    chia: (r) => hoiChia(r, r.so(12, 999), r.chon(HE)),
    dungSai: (r) => {
      const k = r.chon(HE), q = r.so(12, 999), nhan = r.co(), dung = r.co(), kq = nhan ? q * k : q, ghi = dung ? kq : r.co() ? kq * 10 : nhan ? kq / 10 : kq + k;
      const phep = nhan ? `${vs(q)} × ${vs(k)}` : `${vs(q * k)} : ${vs(k)}`;
      return dungSai(`${phep} = ${vs(ghi)}. Đúng hay sai?`, dung, [nhan ? quyTacNhan(k) : quyTacChia(k), `${phep} = ${vs(kq)}`]);
    },
  },
  2: {
    timSo: (r) => {
      const k = r.chon(HE), q = r.so(12, 999), nhan = r.co();
      return raSo(r, nhan ? `Tìm số thích hợp:\n? × ${vs(k)} = ${vs(q * k)}` : `Tìm số thích hợp:\n? : ${vs(k)} = ${vs(q)}`, nhan ? q : q * k,
        nhan ? saiChia(q, k) : saiNhan(q, k),
        [nhan ? "Muốn tìm thừa số, con lấy tích chia cho thừa số kia." : "Muốn tìm số bị chia, con lấy thương nhân với số chia.", nhan ? `${vs(q * k)} : ${vs(k)} = ${vs(q)}` : `${vs(q)} × ${vs(k)} = ${vs(q * k)}`, `Số cần tìm là ${vs(nhan ? q : q * k)}.`]);
    },
    timHe: (r) => {
      const k = r.chon(HE), q = r.so(12, 999), nhan = r.co(), phep = nhan ? `${vs(q)} × ? = ${vs(q * k)}` : `${vs(q * k)} : ? = ${vs(q)}`;
      return chon(r, `Tìm số thích hợp:\n${phep}`, k, [10, 100, 1000, 10000].filter((x) => x !== k).map((x) => [x, "Con đếm xem hai số hơn kém nhau mấy chữ số 0."] as const),
        ["So số chữ số 0 của hai số đã biết.", `${phep.replace("?", vs(k))}`], { themGan: false });
    },
    noi: (r) => { const ds = cacPhep(r, 4); return noi(r, "Nối mỗi phép tính với kết quả của nó.", ds.map((x) => [x.bieuThuc, vs(x.kq)] as const), ["Nhân thì viết thêm chữ số 0, chia thì bỏ bớt chữ số 0.", ds.map((x) => `${x.bieuThuc} = ${vs(x.kq)}`).join("; ")]); },
    soSanh: (r) => {
      const a = r.so(12, 99), k = r.chon([100, 1000] as const), b = a * r.chon([10, 10, 1, 100]), l = r.chon([10, 100] as const);
      return dienDau(`${vs(a)} × ${vs(k)}`, `${vs(b)} × ${vs(l)}`, a * k - b * l, ["Tính nhẩm từng bên rồi so sánh.", `${vs(a * k)} ${a * k > b * l ? ">" : a * k < b * l ? "<" : "="} ${vs(b * l)}`]);
    },
  },
  3: {
    loiVanNhan: (r) => { const x = vanNhan(r); return raSo(r, x.de, x.kq, x.sai, [x.goi, x.dong], { donVi: x.dv }); },
    loiVanChia: (r) => { const x = vanChia(r); return raSo(r, x.de, x.kq, x.sai, [x.goi, x.dong], { donVi: x.dv }); },
    tuLuan: (r) => { const x = r.co() ? vanNhan(r) : vanChia(r); return giaiToan(x.de, x.kq, x.goi, [x.dong], { donVi: x.dv }); },
    haiBuoc: (r) => {
      const k = r.chon(HE), l = r.lap(() => r.chon(HE), (x) => x !== k), a = r.so(12, 999), b = a * k;
      const chiaDuoc = b % l === 0, kq = chiaDuoc ? b / l : b * l;
      const phep = `${vs(a)} × ${vs(k)} ${chiaDuoc ? ":" : "×"} ${vs(l)}`;
      return raSo(r, `Tính nhẩm:\n${phep} = ?`, kq, [[b, "Con còn một phép tính nữa."], [kq * 10, "Con đếm lại số chữ số 0."], [kq / 10, "Con đếm lại số chữ số 0."]],
        ["Tính lần lượt từ trái sang phải.", `${vs(a)} × ${vs(k)} = ${vs(b)}`, `${vs(b)} ${chiaDuoc ? ":" : "×"} ${vs(l)} = ${vs(kq)}`]);
    },
    xep: (r) => {
      const ds = cacPhep(r, 4).sort((a, b) => a.kq - b.kq), tang = r.co(), kq = tang ? ds : [...ds].reverse();
      return sapXep(r, `Xếp các phép tính theo kết quả từ ${tang ? "bé đến lớn" : "lớn đến bé"}.`, kq.map((x) => x.bieuThuc), ["Tính nhẩm kết quả của từng phép tính rồi so sánh.", kq.map((x) => `${x.bieuThuc} = ${vs(x.kq)}`).join("; ")]);
    },
  },
});
