import { boSinh, chon, dien, dungSai, noi, raSo, type May } from "./cong-cu";
import { vatDem } from "./boi-canh";

/** Một số từ 3 đến 10 và hai phần của nó, phần nào cũng từ 1 trở lên */
const tach = (r: May) => { const tong = r.so(3, 10), a = r.so(1, tong - 1); return { a, b: tong - a, tong }; };
const NHOM = [
  ["bông hoa", "cắm vào hai lọ", "Lọ thứ nhất", "Lọ thứ hai"],
  ["con cá", "thả vào hai bể", "Bể thứ nhất", "Bể thứ hai"],
  ["quả cam", "xếp vào hai đĩa", "Đĩa thứ nhất", "Đĩa thứ hai"],
  ["cái bánh", "xếp vào hai hộp", "Hộp thứ nhất", "Hộp thứ hai"],
  ["quyển sách", "xếp lên hai giá", "Giá thứ nhất", "Giá thứ hai"],
  ["viên bi", "bỏ vào hai túi", "Túi thứ nhất", "Túi thứ hai"],
  ["bạn", "ngồi vào hai bàn", "Bàn thứ nhất", "Bàn thứ hai"],
] as const;

// Tách và gộp số trong phạm vi 10
export default boSinh("T1-10", 10, {
  1: {
    gopHinh: (r) => {
      const { a, b, tong } = tach(r), v = vatDem(r);
      return raSo(r, `Gộp hai nhóm ${v.ten} lại được mấy ${v.ten}?`, tong, [[Math.max(a, b), "Con đếm cả hai nhóm nhé."], [tong - 1, "Con đếm lại, đừng bỏ sót nhé."], [tong + 1, "Mỗi hình con chỉ đếm một lần."]],
        ["Đếm hết nhóm trên rồi đếm tiếp nhóm dưới.", `Gộp ${a} và ${b} được ${tong}.`], { hinh: { loai: "dem-vat", vat: v.ma, nhom: [a, b] } });
    },
    gopSo: (r) => {
      const { a, b, tong } = tach(r);
      return raSo(r, `Gộp ${a} và ${b} được số nào?`, tong, [[Math.max(a, b), "Gộp là lấy cả hai phần."], [Math.abs(a - b), "Gộp là thêm vào, không bớt đi."], [tong - 1, "Con đếm thêm lại nhé."]],
        [`Bắt đầu từ ${a}, đếm thêm ${b}.`, `Gộp ${a} và ${b} được ${tong}.`]);
    },
    tachHinh: (r) => {
      const { a, b, tong } = tach(r), v = vatDem(r);
      return raSo(r, `Tách ${tong} ${v.ten} thành hai nhóm. Một nhóm có ${a} ${v.ten}. Nhóm kia có mấy ${v.ten}?`, b, [[tong, "Đó là cả hai nhóm."], [a, "Đó là số của nhóm đã biết."], [b + 1, "Con đếm lại nhóm còn lại nhé."]],
        [`Che đi ${a} hình rồi đếm những hình còn lại.`, `${tong} gồm ${a} và ${b}.`], { hinh: { loai: "dem-vat", vat: v.ma, nhom: [tong] } });
    },
  },
  2: {
    gom: (r) => {
      const { a, b, tong } = tach(r);
      return dien(`Điền số còn thiếu:\n${tong} gồm ${a} và ?`, b, [`${a} và thêm mấy nữa thì đủ ${tong}?`, `${tong} gồm ${a} và ${b}.`], { sai: [[tong + a <= 10 ? tong + a : tong, "Con tìm phần còn lại, không gộp thêm."]] });
    },
    chiaHai: (r) => {
      const { a, b, tong } = tach(r), [vat, lam, mot, hai] = r.chon(NHOM);
      return raSo(r, `Có ${tong} ${vat} ${lam}. ${mot} có ${a} ${vat}. ${hai} có mấy ${vat}?`, b, [[tong, "Đó là tất cả. Con tìm một phần thôi."], [a, `Đó là số của ${mot.toLowerCase()}.`], [b + 1, "Con đếm lại nhé."]],
        [`${tong} gồm ${a} và mấy?`, `${tong} gồm ${a} và ${b}.`, `${hai} có ${b} ${vat}.`]);
    },
    dungSai: (r) => {
      // 10 gồm 9 và 1 không có số sai nào giữ được tổng trong phạm vi 10
      const { a, b, tong } = r.lap(() => tach(r), (x) => x.tong < 10 || x.b > 1), dung = r.co();
      const viet = dung ? b : r.lap(() => b + r.chon([-1, 1]), (x) => x >= 1 && a + x <= 10);
      return dungSai(`${tong} gồm ${a} và ${viet}. Đúng hay sai?`, dung, [`Con thử gộp ${a} và ${viet} lại.`, `Gộp ${a} và ${viet} được ${a + viet}, nên câu này ${dung ? "đúng" : "sai"}.`]);
    },
  },
  3: {
    capSo: (r) => {
      const { a, b, tong } = tach(r);
      const sai = r.lap(() => [r.so(1, 9), r.so(1, 9), r.so(1, 9), r.so(1, 9), r.so(1, 9), r.so(1, 9)], (x) => {
        const t = [x[0] + x[1], x[2] + x[3], x[4] + x[5]];
        return t.every((s) => s !== tong && s <= 10) && new Set([0, 2, 4].map((i) => `${x[i]} và ${x[i + 1]}`)).size === 3;
      });
      return chon(r, `Hai số nào gộp lại được ${tong}?`, `${a} và ${b}`, [0, 2, 4].map((i) => [`${sai[i]} và ${sai[i + 1]}`, `Gộp hai số này được ${sai[i] + sai[i + 1]}.`] as const),
        ["Gộp từng cặp số rồi xem cặp nào đúng.", `Gộp ${a} và ${b} được ${tong}.`]);
    },
    noiGop: (r) => {
      const kq = r.khac(3, 3, 10);
      const cap = kq.map((k) => { const a = r.so(1, k - 1); return [`Gộp ${a} và ${k - a}`, `${k}`] as const; });
      return noi(r, "Nối mỗi cặp số với số gộp được.", cap, ["Gộp từng cặp số bên trái.", cap.map(([x, y]) => `${x} được ${y}`).join("; ") + "."]);
    },
    duMuoi: (r) => {
      const s = r.lay([1, 2, 3, 4, 6, 7, 8, 9], 8).filter((x, i, ds) => !ds.slice(0, i).includes(10 - x)).slice(0, 3);
      const cap = s.map((x) => [`${x}`, `${10 - x}`] as const);
      return noi(r, "Nối hai số gộp lại được 10.", cap, ["Đếm thêm từ số bên trái cho đến 10.", cap.map(([x, y]) => `10 gồm ${x} và ${y}`).join("; ") + "."]);
    },
    tachHaiLan: (r) => {
      const tong = r.so(5, 10), a = r.so(1, tong - 2), b = r.so(1, tong - a - 1), c = tong - a - b, [vat] = r.chon(NHOM);
      return raSo(r, `Có ${tong} ${vat} chia thành ba nhóm. Nhóm thứ nhất có ${a} ${vat}, nhóm thứ hai có ${b} ${vat}. Nhóm thứ ba có mấy ${vat}?`, c, [[tong - a, "Con còn phải bớt nhóm thứ hai nữa."], [a + b, "Đó là hai nhóm đã biết gộp lại."], [c + 1, "Con đếm lại nhé."]],
        ["Gộp hai nhóm đã biết trước.", `Gộp ${a} và ${b} được ${a + b}.`, `${tong} gồm ${a + b} và ${c}.`]);
    },
  },
});
