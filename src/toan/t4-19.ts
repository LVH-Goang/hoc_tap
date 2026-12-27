import { type May, boSinh, chon, dien, dungSai, noi, sapXep, ten, vs, type Sai, type TuyChon } from "./cong-cu";

const TN = 100000; // một trăm nghìn
/** Làm tròn đến hàng trăm nghìn */
const tron = (n: number) => Math.floor((n + TN / 2) / TN) * TN;
const chuSo = (n: number) => Math.floor(n / 10000) % 10;
const cachTron = (n: number) => `${vs(n)}: chữ số hàng chục nghìn là ${chuSo(n)}, ${chuSo(n) >= 5 ? "làm tròn lên" : "làm tròn xuống"} thành ${vs(tron(n))}.`;
/** Số không tròn trăm nghìn trong đoạn [a, b] */
const soLe = (r: May, a: number, b: number) => r.lap(() => r.so(a, b), (x) => x % TN !== 0);
/** Lúc chọn, lúc điền. Lựa chọn sai chỉ lấy trong danh sách đã cho, để không lộ đáp án bằng số lẻ. */
const hoi = (r: May, de: string, dung: number, sai: readonly Sai[], giaiThich: string[], t: TuyChon = {}) =>
  r.co(0.45) ? chon(r, de, dung, sai, giaiThich, { ...t, themGan: false }) : dien(de, dung, giaiThich, { ...t, sai });
const saiUocLuong = (dung: number, chinhXac: number): Sai[] => [
  [chinhXac, "Đây là kết quả tính chính xác. Đề yêu cầu làm tròn rồi mới tính."],
  [dung + TN, "Con làm tròn lại từng số nhé."], [dung - TN, "Con làm tròn lại từng số nhé."], [dung + 10 * TN, "Con tính lại ở hàng triệu."],
];

/** a, b cho phép tính; phép trừ thì hai số cách nhau ít nhất 300 000 */
const haiSo = (r: May, tru: boolean, min = 1100000, max = 8900000) =>
  r.lap(() => [soLe(r, min, max), soLe(r, min, max)] as const, ([a, b]) => !tru || a - b >= 3 * TN);
const tinh = (a: number, b: number, tru: boolean) => (tru ? a - b : a + b);
const loiGiaiUoc = (a: number, b: number, tru: boolean) => [cachTron(a), cachTron(b), `${vs(tron(a))} ${tru ? "−" : "+"} ${vs(tron(b))} = ${vs(tinh(tron(a), tron(b), tru))}`];

const hoiUoc = (r: May, tru: boolean) => {
  const [a, b] = haiSo(r, tru), dung = tinh(tron(a), tron(b), tru);
  return hoi(r, `Làm tròn mỗi số đến hàng trăm nghìn rồi ước lượng ${tru ? "hiệu" : "tổng"}:\n${vs(a)} ${tru ? "−" : "+"} ${vs(b)}`, dung, saiUocLuong(dung, tinh(a, b, tru)), loiGiaiUoc(a, b, tru));
};

/** tru: false là gộp hai số, true là hỏi nhiều hơn bao nhiêu. min, max: cỡ số hợp với bối cảnh */
const BC = [
  { tru: false, min: 1100000, max: 4900000, dv: "chiếc", de: (a: string, b: string) => `Một xưởng may làm được ${a} chiếc khẩu trang trong tháng Một và ${b} chiếc trong tháng Hai.`, hoi: "cả hai tháng xưởng làm được khoảng bao nhiêu chiếc khẩu trang?" },
  { tru: false, min: 2100000, max: 8900000, dv: "đồng", de: (a: string, b: string) => `Đợt một, các trường trong huyện quyên góp được ${a} đồng. Đợt hai quyên góp được ${b} đồng.`, hoi: "cả hai đợt quyên góp được khoảng bao nhiêu tiền?" },
  { tru: false, min: 1100000, max: 4900000, dv: "quả", de: (a: string, b: string) => `Một trại gà thu được ${a} quả trứng trong năm ngoái và ${b} quả trứng trong năm nay.`, hoi: "cả hai năm trại thu được khoảng bao nhiêu quả trứng?" },
  { tru: false, min: 1100000, max: 4900000, dv: "quyển", de: (a: string, b: string) => `Một nhà in in được ${a} quyển vở đợt đầu và ${b} quyển vở đợt sau.`, hoi: "cả hai đợt nhà in in được khoảng bao nhiêu quyển vở?" },
  { tru: true, min: 1100000, max: 8900000, dv: "kg", de: (a: string, b: string) => `Một tỉnh thu hoạch được ${a} kg cà phê. Tỉnh bên cạnh thu hoạch được ${b} kg.`, hoi: "tỉnh thứ nhất thu được nhiều hơn khoảng bao nhiêu ki-lô-gam cà phê?" },
  { tru: true, min: 1100000, max: 8900000, dv: "người", de: (a: string, b: string) => `Thành phố thứ nhất có ${a} người. Thành phố thứ hai có ${b} người.`, hoi: "thành phố thứ nhất đông hơn khoảng bao nhiêu người?" },
  { tru: true, min: 1100000, max: 4900000, dv: "lít", de: (a: string, b: string) => `Một nhà máy sản xuất được ${a} lít sữa trong quý này và ${b} lít sữa trong quý trước.`, hoi: "quý này nhiều hơn quý trước khoảng bao nhiêu lít sữa?" },
] as const;
const van = (r: May) => {
  const x = r.chon(BC), [a, b] = haiSo(r, x.tru, x.min, x.max), kq = tinh(tron(a), tron(b), x.tru);
  return { de: `${x.de(vs(a), vs(b))} Làm tròn mỗi số đến hàng trăm nghìn rồi ước lượng xem ${x.hoi}`, a, b, kq, tru: x.tru, dv: x.dv };
};

// Làm tròn đến hàng trăm nghìn rồi ước lượng tổng, hiệu
export default boSinh("T4-19", 100000000, {
  1: {
    lamTron: (r) => {
      const n = soLe(r, 150000, 9899999), kq = tron(n), khac = kq > n ? kq - TN : kq + TN;
      return hoi(r, `Làm tròn số ${vs(n)} đến hàng trăm nghìn.`, kq,
        [[khac, "Con xem chữ số hàng chục nghìn: từ 5 trở lên thì làm tròn lên."], [Math.floor((n + 5000) / 10000) * 10000, "Con vừa làm tròn đến hàng chục nghìn."], [Math.floor((n + 500000) / 1000000) * 1000000, "Con vừa làm tròn đến hàng triệu."], [kq + 2 * TN], [kq + 10 * TN]],
        ["Làm tròn đến hàng trăm nghìn thì con nhìn chữ số hàng chục nghìn.", cachTron(n)]);
    },
    dungSai: (r) => {
      const n = soLe(r, 150000, 9899999), kq = tron(n), dung = r.co(), ghi = dung ? kq : kq > n ? kq - TN : kq + TN;
      return dungSai(`Làm tròn số ${vs(n)} đến hàng trăm nghìn được ${vs(ghi)}. Đúng hay sai?`, dung, ["Làm tròn đến hàng trăm nghìn thì con nhìn chữ số hàng chục nghìn.", cachTron(n)]);
    },
    noi: (r) => {
      const ds = r.lap(() => r.khac(4, 150000, 9899999), (x) => x.every((n) => n % TN !== 0) && new Set(x.map(tron)).size === 4);
      return noi(r, "Nối mỗi số với số làm tròn đến hàng trăm nghìn của nó.", ds.map((n) => [vs(n), vs(tron(n))] as const), ["Nhìn chữ số hàng chục nghìn: từ 5 trở lên thì làm tròn lên.", ds.map((n) => `${vs(n)} làm tròn thành ${vs(tron(n))}`).join("; ")]);
    },
  },
  2: {
    uocTong: (r) => hoiUoc(r, false),
    uocHieu: (r) => hoiUoc(r, true),
    kiemUoc: (r) => {
      const tru = r.co(), [a, b] = haiSo(r, tru), kq = tinh(tron(a), tron(b), tru), dung = r.co(), ghi = dung ? kq : kq + r.chon(kq > TN * 10 ? [TN, -TN, 10 * TN, -10 * TN] : [TN, 10 * TN]), t = ten(r);
      return dungSai(`${t} làm tròn mỗi số đến hàng trăm nghìn rồi ước lượng ${vs(a)} ${tru ? "−" : "+"} ${vs(b)} được ${vs(ghi)}. ${t} làm đúng hay sai?`, dung, loiGiaiUoc(a, b, tru));
    },
  },
  3: {
    loiVan: (r) => {
      const x = van(r);
      return hoi(r, x.de, x.kq, saiUocLuong(x.kq, tinh(x.a, x.b, x.tru)), loiGiaiUoc(x.a, x.b, x.tru), { donVi: x.dv });
    },
    // Không ra tự luận: máy chấm đòi phép tính dùng số trong đề, mà bài ước lượng tính bằng số đã làm tròn
    loiVanDungSai: (r) => {
      const x = van(r), dung = r.co(), ghi = dung ? x.kq : x.kq + r.chon(x.kq > TN * 10 ? [TN, -TN, 10 * TN, -10 * TN] : [TN, 10 * TN]), t = ten(r);
      return dungSai(`${x.de} ${t} trả lời: khoảng ${vs(ghi)} ${x.dv}. ${t} trả lời đúng hay sai?`, dung, loiGiaiUoc(x.a, x.b, x.tru));
    },
    chonKetQua: (r) => {
      const tru = r.co(), [a, b] = haiSo(r, tru, 2100000, 8900000), s = tinh(a, b, tru);
      const sai = r.xao([-20, -10, 10, 20, 30].map((d) => s + d * TN).filter((x) => x > 0)).map((x) => [x, "Con ước lượng lại: kết quả này lệch xa số ước lượng."] as const);
      return chon(r, `Không đặt tính, hãy ước lượng đến hàng trăm nghìn rồi chọn kết quả đúng:\n${vs(a)} ${tru ? "−" : "+"} ${vs(b)} = ?`, s, sai,
        [...loiGiaiUoc(a, b, tru), `Trong các lựa chọn, chỉ có ${vs(s)} gần số ước lượng ${vs(tinh(tron(a), tron(b), tru))}.`], { themGan: false });
    },
    xep: (r) => {
      const ds = r.lap(() => Array.from({ length: 3 }, () => { const tru = r.co(), [a, b] = haiSo(r, tru); return { bieuThuc: `${vs(a)} ${tru ? "−" : "+"} ${vs(b)}`, uoc: tinh(tron(a), tron(b), tru) }; }),
        (x) => [...x].sort((p, q) => p.uoc - q.uoc).every((v, i, s) => !i || v.uoc - s[i - 1].uoc >= 5 * TN)).sort((p, q) => p.uoc - q.uoc);
      return sapXep(r, "Ước lượng đến hàng trăm nghìn rồi xếp các phép tính theo kết quả từ bé đến lớn.", ds.map((x) => x.bieuThuc), ["Làm tròn từng số, tính nhẩm rồi so sánh các kết quả ước lượng.", ds.map((x) => `${x.bieuThuc} được khoảng ${vs(x.uoc)}`).join("; ")]);
    },
  },
});
