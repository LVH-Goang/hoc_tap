import { type May, boSinh, chon, dienDau, dungSai, haiTen, noi, ps, raSo, ten, ucln, vs } from "./cong-cu";
import { giaiToan } from "./giai-toan";

/** Phân số tối giản bé hơn 1, tử từ 2 trở lên */
const phanSo = (r: May, max = 9) => r.lap(() => { const m = r.so(3, max); return [r.so(2, m - 1), m] as const; }, ([t, m]) => ucln(t, m) === 1);
/** Bối cảnh: đề, đơn vị, khoảng của số đã cho */
const BC = [
  { de: (_: string, n: string, p: string) => `Đội văn nghệ của trường có ${n} bạn, trong đó ${p} số bạn là nữ. Đội có bao nhiêu bạn nữ?`, dv: "bạn", tu: 20, den: 45 },
  { de: (_: string, n: string, p: string) => `Cuộn dây dài ${n} m. Bác thợ đã dùng ${p} cuộn dây. Bác đã dùng bao nhiêu mét dây?`, dv: "m", tu: 20, den: 90 },
  { de: (_: string, n: string, p: string) => `Vườn có ${n} cây ăn quả, trong đó ${p} số cây là cây cam. Vườn có bao nhiêu cây cam?`, dv: "cây", tu: 30, den: 150 },
  { de: (_: string, n: string, p: string) => `Quãng đường từ thành phố về quê dài ${n} km. Ô tô đã đi được ${p} quãng đường. Ô tô đã đi được bao nhiêu ki-lô-mét?`, dv: "km", tu: 60, den: 240 },
  { de: (t: string, n: string, p: string) => `Quyển truyện có ${n} trang. ${t} đã đọc ${p} số trang. ${t} đã đọc bao nhiêu trang?`, dv: "trang", tu: 40, den: 180 },
  { de: (_: string, n: string, p: string) => `Cửa hàng có ${n} kg gạo, đã bán ${p} số gạo đó. Cửa hàng đã bán bao nhiêu ki-lô-gam gạo?`, dv: "kg", tu: 60, den: 300 },
  { de: (_: string, n: string, p: string) => `Bể chứa được nhiều nhất ${n} lít nước. Lượng nước trong bể bằng ${p} sức chứa của bể. Trong bể có bao nhiêu lít nước?`, dv: "lít", tu: 200, den: 600 },
  { de: (t: string, n: string, p: string) => `${t} có ${n} chiếc tem, ${p} số tem đó là tem về các loài hoa. ${t} có bao nhiêu chiếc tem về các loài hoa?`, dv: "chiếc", tu: 24, den: 100 },
] as const;
const baiVan = (r: May, tuLon = true) => {
  const b = r.chon(BC), [t, m] = tuLon ? phanSo(r) : [1, r.so(3, 9)], k = r.so(Math.ceil(b.tu / m), Math.floor(b.den / m));
  return { de: b.de(ten(r), vs(k * m), ps(t, m)), dv: b.dv, t, m, k, n: k * m };
};
const sai = (t: number, m: number, k: number) => [[k, `Đó mới là ${ps(1, m)}. Con nhân tiếp với ${t}.`], [k * m - k * t, "Đó là phần còn lại, không phải phần được hỏi."], [k * m * t, `Con còn phải chia cho ${m}.`]] as const;
const buoc = (t: number, m: number, k: number, dv?: string) => { const d = dv ? ` (${dv})` : ""; return [`Chia ${vs(k * m)} thành ${m} phần bằng nhau, rồi lấy ${t} phần.`, `${vs(k * m)} : ${m} = ${vs(k)}${d}`, `${vs(k)} × ${t} = ${vs(k * t)}${d}`]; };
/** Lấy phân số của một số đo đã đổi ra đơn vị bé */
const DOI = [
  { ten: "giờ", n: 60, dv: "phút", doc: "phút", mau: [3, 4, 5, 6, 10, 12] }, { ten: "phút", n: 60, dv: "giây", doc: "giây", mau: [3, 4, 5, 6, 10, 12] }, { ten: "ngày", n: 24, dv: "giờ", doc: "giờ", mau: [3, 4, 6, 8] },
  { ten: "mét", n: 100, dv: "cm", doc: "xăng-ti-mét", mau: [4, 5, 10] }, { ten: "tạ", n: 100, dv: "kg", doc: "ki-lô-gam", mau: [4, 5, 10] }, { ten: "ki-lô-gam", n: 1000, dv: "g", doc: "gam", mau: [4, 5, 8, 10] }, { ten: "thế kỉ", n: 100, dv: "năm", doc: "năm", mau: [4, 5, 10] },
] as const;

// Tìm phân số của một số: một phép chia hết và một phép nhân
export default boSinh("T4-15", 100000, {
  1: {
    tinh: (r) => { const [t, m] = phanSo(r), k = r.so(2, 12); return raSo(r, `${ps(t, m)} của ${k * m} là bao nhiêu?`, k * t, sai(t, m, k), buoc(t, m, k)); },
    hinhThanh: (r) => { const [t, m] = phanSo(r, 8), k = r.so(2, 12); return raSo(r, `Cả thanh dài ${k * m} cm, chia thành ${m} phần bằng nhau. Phần tô màu dài bao nhiêu?`, k * t, sai(t, m, k), [`Phần tô màu là ${ps(t, m)} của cả thanh.`, `Mỗi phần dài: ${k * m} : ${m} = ${k} (cm)`, `${t} phần dài: ${k} × ${t} = ${k * t} (cm)`], { donVi: "cm", hinh: { loai: "phan-so", tu: t, mau: m, kieu: "thanh" } }); },
    motPhan: (r) => { const b = baiVan(r, false); return raSo(r, b.de, b.k, [[b.n - b.m, `Tìm ${ps(1, b.m)} thì chia cho ${b.m}, không trừ.`], [b.n - b.k, "Đó là phần còn lại."]], [`Tìm ${ps(1, b.m)} của ${vs(b.n)} là chia ${vs(b.n)} thành ${b.m} phần bằng nhau, lấy 1 phần.`, `${vs(b.n)} : ${b.m} = ${vs(b.k)} (${b.dv})`], { donVi: b.dv }); },
    phepTinh: (r) => { const [t, m] = phanSo(r), n = m * r.so(3, 15); return chon(r, `Muốn tìm ${ps(t, m)} của ${n}, con tính thế nào?`, `${n} : ${m} × ${t}`, [[`${n} : ${t} × ${m}`, "Con đổi chỗ tử số và mẫu số rồi."], [`${n} × ${m} × ${t}`, "Mẫu số cho biết chia thành mấy phần, nên chia cho mẫu số."], [`${n} : ${m} + ${t}`, `Lấy ${t} phần bằng nhau thì làm phép nhân.`]], [`Mẫu số ${m}: chia ${n} thành ${m} phần bằng nhau.`, `Tử số ${t}: lấy ${t} phần như thế.`, `Con tính ${n} : ${m} × ${t}.`]); },
  },
  2: {
    loiVan: (r) => { const b = baiVan(r); return raSo(r, b.de, b.k * b.t, sai(b.t, b.m, b.k), buoc(b.t, b.m, b.k, b.dv), { donVi: b.dv }); },
    tuLuan: (r) => { const b = baiVan(r); return giaiToan(b.de, b.k * b.t, `Chia thành ${b.m} phần bằng nhau, tìm một phần, rồi lấy ${b.t} phần.`, buoc(b.t, b.m, b.k, b.dv).slice(1), { donVi: b.dv }); },
    dungSaiCach: (r) => { const [t, m] = phanSo(r), k = r.so(2, 9) * t, n = k * m, dung = r.co(), x = ten(r); return dungSai(`${x} tìm ${ps(t, m)} của ${n} như sau: ${dung ? `${n} : ${m} × ${t} = ${k * t}` : `${n} : ${t} × ${m} = ${(n / t) * m}`}. ${x} làm đúng. Đúng hay sai?`, dung, ["Chia cho mẫu số để tìm một phần, rồi nhân với tử số.", `${n} : ${m} × ${t} = ${k * t}, nên câu này ${dung ? "đúng" : "sai"}.`]); },
    doiDonVi: (r) => { const d = r.chon(DOI), m = r.chon(d.mau), t = r.lap(() => r.so(2, m - 1), (x) => ucln(x, m) === 1), k = d.n / m; return raSo(r, `${ps(t, m)} ${d.ten} bằng bao nhiêu ${d.doc}?`, k * t, sai(t, m, k).slice(0, 2), [`1 ${d.ten} = ${vs(d.n)} ${d.dv}. Con tìm ${ps(t, m)} của ${vs(d.n)}.`, `${vs(d.n)} : ${m} = ${vs(k)} (${d.dv})`, `${vs(k)} × ${t} = ${vs(k * t)} (${d.dv})`], { donVi: d.dv }); },
  },
  3: {
    soSanh: (r) => {
      const mot = () => { const [t, m] = phanSo(r), k = r.so(2, 10); return { chu: `${ps(t, m)} của ${k * m}`, buoc: `${k * m} : ${m} × ${t} = ${k * t}`, kq: k * t }; };
      const bang = r.co(0.3), [a, b] = r.lap(() => [mot(), mot()], ([x, y]) => x.chu !== y.chu && (bang ? x.kq === y.kq : x.kq !== y.kq && Math.abs(x.kq - y.kq) <= 12));
      return dienDau(a.chu, b.chu, a.kq - b.kq, ["Tính từng bên rồi mới so sánh.", `${a.buoc}; ${b.buoc}`, `${a.kq} ${a.kq > b.kq ? ">" : a.kq < b.kq ? "<" : "="} ${b.kq}`]);
    },
    noiKetQua: (r) => { const n = r.chon([24, 36, 48, 60, 72, 120]), ds = r.lap(() => Array.from({ length: 3 }, () => phanSo(r)), (x) => x.every(([, m]) => n % m === 0) && new Set(x.map(([t, m]) => (n / m) * t)).size === 3); return noi(r, "Nối mỗi phần với giá trị đúng của nó.", ds.map(([t, m]) => [`${ps(t, m)} của ${n}`, String((n / m) * t)] as const), ["Chia cho mẫu số, rồi nhân với tử số.", ds.map(([t, m]) => `${n} : ${m} × ${t} = ${(n / m) * t}`).join("; ")]); },
    aiNhieuHon: (r) => {
      const [t, u] = haiTen(r), [vat, lam, dv] = r.chon([["nhãn vở", "tặng bạn", "nhãn vở"], ["trang sách phải đọc", "đọc xong", "trang"], ["quả trứng gà", "đem biếu bà", "quả"], ["chiếc tem", "dán vào sổ", "chiếc"]] as const);
      const mot = () => { const [a, m] = phanSo(r, 6), k = r.so(4, 9); return { n: k * m, p: ps(a, m), kq: k * a, tinh: `${k * m} : ${m} × ${a} = ${k * a}` }; };
      const bang = r.co(0.2), [a, b] = r.lap(() => [mot(), mot()], ([x, y]) => x.n !== y.n && x.p !== y.p && (bang ? x.kq === y.kq : x.kq !== y.kq));
      const ba = [t, u, "Hai bạn bằng nhau"], i = a.kq > b.kq ? 0 : a.kq < b.kq ? 1 : 2;
      return chon(r, `${t} có ${a.n} ${vat}, đã ${lam} ${a.p} số đó. ${u} có ${b.n} ${vat}, đã ${lam} ${b.p} số đó. Bạn nào đã ${lam} nhiều ${dv} hơn?`, ba[i], ba.filter((_, x) => x !== i).map((x) => [x, "Con tính phần của từng bạn rồi so sánh nhé."]), ["Tính phần của từng bạn trước.", `${t}: ${a.tinh}. ${u}: ${b.tinh}.`, i === 2 ? "Hai bạn bằng nhau." : `${Math.max(a.kq, b.kq)} > ${Math.min(a.kq, b.kq)}, vậy ${ba[i]} đã ${lam} nhiều ${dv} hơn.`]);
    },
    tuLuanLon: (r) => { const b = r.lap(() => baiVan(r), (x) => x.n >= 100 && x.t >= 3); return giaiToan(b.de, b.k * b.t, `Chia thành ${b.m} phần bằng nhau, tìm một phần, rồi lấy ${b.t} phần.`, buoc(b.t, b.m, b.k, b.dv).slice(1), { donVi: b.dv }); },
  },
});
