import { type May, boSinh, chon, dien, dienDau, dungSai, noi, sapXep, tp, vs, type Sai } from "./cong-cu";
import { giaiToan } from "./giai-toan";

// Mọi số tính bằng phần triệu (số nguyên). Số trong đề và đáp án không quá ba chữ số sau dấu phẩy.
const M = 1000000;
const so = (v: number) => tp(v, 6);
/** 1: 0,1; 2: 0,01; 3: 0,001 */
const HE = [1, 2, 3] as const;
type K = (typeof HE)[number];
const he = (k: K) => ["0,1", "0,01", "0,001"][k - 1];
const muoi = (k: K) => 10 ** k;
const HANG = ["một", "hai", "ba"];

interface Phep { nhan: boolean; k: K; x: number; kq: number }
/** Một phép nhân hoặc chia nhẩm với 0,1; 0,01; 0,001 */
function phep(r: May, nhan = r.co(), k: K = r.chon(HE)): Phep {
  // nhân thì thừa số có nhiều nhất 3 − k chữ số thập phân; chia thì số bị chia có nhiều nhất 3
  const d = r.so(0, nhan ? 3 - k : 2);
  const m = r.lap(() => r.so(2, d === 0 ? (nhan ? 9000 : 90) : 999), (v) => d === 0 || v % 10 !== 0);
  const x = m * 10 ** (6 - d);
  return { nhan, k, x, kq: nhan ? x / muoi(k) : x * muoi(k) };
}
const viet = (p: Phep) => `${so(p.x)} ${p.nhan ? "×" : ":"} ${he(p.k)}`;
const quyTac = (p: { nhan: boolean; k: K }) => `${p.nhan ? "Nhân một số với" : "Chia một số cho"} ${he(p.k)}, con chuyển dấu phẩy sang ${p.nhan ? "trái" : "phải"} ${HANG[p.k - 1]} chữ số.`;
/** Lựa chọn sai do chuyển dấu phẩy nhầm chiều hay nhầm số hàng; chỉ giữ số không quá ba chữ số thập phân */
function saiDich(r: May, p: Phep): Sai[] {
  const nguoc = p.nhan ? p.x * muoi(p.k) : p.x / muoi(p.k);
  const ds: Sai[] = [[nguoc, `Con chuyển dấu phẩy nhầm chiều. ${p.nhan ? "Nhân với" : "Chia cho"} ${he(p.k)} thì số ${p.nhan ? "bé đi" : "lớn lên"}.`]];
  for (const v of r.xao([p.kq * 10, p.kq / 10, p.kq * 100, p.kq / 100])) ds.push([v, "Con đếm lại số chữ số cần chuyển dấu phẩy."]);
  return ds.filter(([v]) => typeof v === "number" && v % 1000 === 0 && v > 0).map(([v, l]) => [so(v as number), l] as const);
}
const hoiPhep = (r: May, p: Phep) => {
  const de = `Tính nhẩm:\n${viet(p)} = ?`, gt = [quyTac(p), `${viet(p)} = ${so(p.kq)}`], sai = saiDich(r, p);
  return r.co(0.45) ? chon(r, de, so(p.kq), sai, gt, { themGan: false }) : dien(de, so(p.kq), gt, { sai });
};
const cacPhep = (r: May, n: number) => r.lap(() => Array.from({ length: n }, () => phep(r)), (ds) => new Set(ds.map((p) => p.kq)).size === n);

/** Mỗi vật nặng (dài, chứa) đúng 0,1; 0,01 hoặc 0,001 đơn vị */
const BC = [
  { k: 1, dv: "kg", vat: "gói", nhan: (n: string) => `Mỗi gói bánh nặng 0,1 kg. Hỏi ${n} gói như thế nặng bao nhiêu ki-lô-gam?`, chia: (t: string) => `Người ta chia ${t} kg bánh vào các gói, mỗi gói 0,1 kg. Hỏi chia được bao nhiêu gói?` },
  { k: 1, dv: "lít", vat: "chai", nhan: (n: string) => `Mỗi chai nhỏ đựng 0,1 lít mật ong. Hỏi ${n} chai như thế đựng bao nhiêu lít mật ong?`, chia: (t: string) => `Có ${t} lít mật ong rót đầy vào các chai nhỏ, mỗi chai 0,1 lít. Hỏi rót được bao nhiêu chai?` },
  { k: 1, dv: "m", vat: "đoạn", nhan: (n: string) => `Mỗi đoạn ruy băng dài 0,1 m. Hỏi ${n} đoạn như thế dài tất cả bao nhiêu mét?`, chia: (t: string) => `Cắt ${t} m ruy băng thành các đoạn, mỗi đoạn dài 0,1 m. Hỏi cắt được bao nhiêu đoạn?` },
  { k: 2, dv: "kg", vat: "gói", nhan: (n: string) => `Mỗi gói hạt giống nặng 0,01 kg. Hỏi ${n} gói như thế nặng bao nhiêu ki-lô-gam?`, chia: (t: string) => `Đóng ${t} kg hạt giống vào các gói, mỗi gói 0,01 kg. Hỏi đóng được bao nhiêu gói?` },
  { k: 2, dv: "kg", vat: "cái", nhan: (n: string) => `Mỗi cái kẹo nặng 0,01 kg. Hỏi ${n} cái kẹo như thế nặng bao nhiêu ki-lô-gam?`, chia: (t: string) => `Một túi có ${t} kg kẹo, mỗi cái kẹo nặng 0,01 kg. Hỏi túi có bao nhiêu cái kẹo?` },
  { k: 3, dv: "kg", vat: "cái", nhan: (n: string) => `Mỗi cái kẹp giấy nặng 0,001 kg. Hỏi ${n} cái kẹp giấy như thế nặng bao nhiêu ki-lô-gam?`, chia: (t: string) => `Một hộp đựng ${t} kg kẹp giấy, mỗi cái nặng 0,001 kg. Hỏi hộp có bao nhiêu cái kẹp giấy?` },
  { k: 1, dv: "mm", vat: "tờ", nhan: (n: string) => `Mỗi tờ giấy dày 0,1 mm. Hỏi một xấp ${n} tờ giấy như thế dày bao nhiêu mi-li-mét?`, chia: (t: string) => `Một xấp giấy dày ${t} mm, mỗi tờ dày 0,1 mm. Hỏi xấp giấy có bao nhiêu tờ?` },
] as const;
const van = (r: May, nhan: boolean) => {
  const b = r.chon(BC), k = b.k as K, n = r.lap(() => r.so(12, 480), (v) => v % 10 !== 0), tong = (n * M) / muoi(k);
  return nhan
    ? { de: b.nhan(vs(n)), kq: so(tong), dv: b.dv as string, goi: quyTac({ nhan, k }), dong: `${vs(n)} × ${he(k)} = ${so(tong)} (${b.dv})`, sai: saiDich(r, { nhan, k, x: n * M, kq: tong }) }
    : { de: b.chia(so(tong)), kq: vs(n), dv: b.vat as string, goi: quyTac({ nhan, k }), dong: `${so(tong)} : ${he(k)} = ${vs(n)} (${b.vat})`, sai: saiDich(r, { nhan, k, x: tong, kq: n * M }) };
};
const hoiVan = (r: May, nhan: boolean) => {
  const x = van(r, nhan), gt = [x.goi, x.dong];
  return r.co(0.45) ? chon(r, x.de, x.kq, x.sai, gt, { donVi: x.dv, themGan: false }) : dien(x.de, x.kq, gt, { donVi: x.dv, sai: x.sai });
};

// Nhân nhẩm, chia nhẩm với 0,1; 0,01; 0,001
export default boSinh("T5-19", 1000000, {
  1: {
    nhan: (r) => hoiPhep(r, phep(r, true)),
    chia: (r) => hoiPhep(r, phep(r, false)),
    dungSai: (r) => {
      const p = phep(r), dung = r.co();
      const sai = saiDich(r, p)[0][0] as string;
      return dungSai(`${viet(p)} = ${dung ? so(p.kq) : sai}. Đúng hay sai?`, dung, [quyTac(p), `${viet(p)} = ${so(p.kq)}`]);
    },
  },
  2: {
    cungKetQua: (r) => {
      const p = phep(r), x = so(p.x), m = vs(muoi(p.k)), dau = p.nhan ? ":" : "×", dung = `${x} ${dau} ${m}`;
      // ba lựa chọn sai khác giá trị nhau: sai dấu, và đúng dấu nhưng sai số 10, 100, 1 000
      const khac = HE.filter((k) => k !== p.k).map((k) => [`${x} ${dau} ${vs(muoi(k))}`, "Con đếm lại số chữ số thập phân của số đó."] as const);
      return chon(r, `Phép tính nào có cùng kết quả với ${viet(p)}?`, dung,
        [[`${x} ${p.nhan ? "×" : ":"} ${m}`, `${p.nhan ? "Nhân với" : "Chia cho"} ${he(p.k)} không giống ${p.nhan ? "nhân với" : "chia cho"} ${m}.`], ...khac],
        [`Nghĩ xem ${p.nhan ? "nhân với" : "chia cho"} ${he(p.k)} thì dấu phẩy chuyển sang phía nào.`, `${p.nhan ? "Nhân với" : "Chia cho"} ${he(p.k)} cũng là ${p.nhan ? "chia cho" : "nhân với"} ${m}.`, `${viet(p)} = ${dung} = ${so(p.kq)}`], { themGan: false });
    },
    timSo: (r) => {
      const p = phep(r), de = `Tìm số thích hợp:\n${so(p.x)} ${p.nhan ? "×" : ":"} ? = ${so(p.kq)}`;
      return chon(r, de, he(p.k), [...HE.filter((k) => k !== p.k).map((k) => [he(k), "Con đếm xem dấu phẩy đã chuyển mấy chữ số."] as const), [vs(muoi(p.k)), "Con xem số đã bé đi hay lớn lên."]],
        [`Dấu phẩy chuyển sang ${p.nhan ? "trái" : "phải"} ${HANG[p.k - 1]} chữ số.`, `${viet(p)} = ${so(p.kq)}`], { themGan: false });
    },
    noi: (r) => { const ds = cacPhep(r, 4); return noi(r, "Nối mỗi phép tính với kết quả của nó.", ds.map((p) => [viet(p), so(p.kq)] as const), ["Nhân với 0,1; 0,01; 0,001 thì chuyển dấu phẩy sang trái, chia thì chuyển sang phải.", ds.map((p) => `${viet(p)} = ${so(p.kq)}`).join("; ")]); },
    soSanh: (r) => {
      const p = phep(r), x = so(p.x), m = muoi(p.k);
      // "x : 1 000" chỉ dùng khi kết quả không quá ba chữ số thập phân
      const kieu = r.chon(p.nhan || p.x % (m * 1000) === 0 ? [0, 1, 2] : [0, 2]);
      const phai = kieu === 0 ? { chu: `${x} ${p.nhan ? ":" : "×"} ${vs(m)}`, v: p.kq } : kieu === 1 ? { chu: `${x} ${p.nhan ? "×" : ":"} ${vs(m)}`, v: p.nhan ? p.x * m : p.x / m } : { chu: x, v: p.x };
      const s = p.kq - phai.v;
      return dienDau(viet(p), phai.chu, s, [quyTac(p), `${so(p.kq)} ${s > 0 ? ">" : s < 0 ? "<" : "="} ${so(phai.v)}`]);
    },
  },
  3: {
    loiVanNhan: (r) => hoiVan(r, true),
    loiVanChia: (r) => hoiVan(r, false),
    tuLuan: (r) => { const x = van(r, r.co()); return giaiToan(x.de, x.kq, x.goi, [x.dong], { donVi: x.dv }); },
    haiBuoc: (r) => {
      const [p, q] = r.lap(() => [phep(r), phep(r)] as const, ([a, b]) => a.kq > b.kq);
      const cong = r.co(), kq = cong ? p.kq + q.kq : p.kq - q.kq, de = `Tính:\n${viet(p)} ${cong ? "+" : "−"} ${viet(q)} = ?`;
      const gt = ["Tính nhẩm phép nhân, chia trước rồi mới cộng, trừ.", `${viet(p)} = ${so(p.kq)}; ${viet(q)} = ${so(q.kq)}`, `${so(p.kq)} ${cong ? "+" : "−"} ${so(q.kq)} = ${so(kq)}`];
      const sai: Sai[] = [[so(cong ? p.kq - q.kq : p.kq + q.kq), "Con xem lại dấu cộng hay dấu trừ."], [so(kq * 10), "Con đặt dấu phẩy lại nhé."], ...(kq % 10000 === 0 ? [[so(kq / 10), "Con đặt dấu phẩy lại nhé."] as const] : [])];
      return r.co(0.45) ? chon(r, de, so(kq), sai, gt) : dien(de, so(kq), gt, { sai });
    },
    xep: (r) => {
      const ds = cacPhep(r, 4).sort((a, b) => a.kq - b.kq), tang = r.co(), kq = tang ? ds : [...ds].reverse();
      return sapXep(r, `Xếp các phép tính theo kết quả từ ${tang ? "bé đến lớn" : "lớn đến bé"}.`, kq.map(viet), ["Tính nhẩm kết quả của từng phép tính rồi so sánh.", kq.map((p) => `${viet(p)} = ${so(p.kq)}`).join("; ")]);
    },
  },
});
