import { type May, boSinh, chon, dien, dungSai, raSo, sapXep, ten } from "./cong-cu";

/** Các thí nghiệm làm được nhiều lần. ngan: chữ ghi lại từng kết quả; hang: tên hàng trong bảng; ra: tên sự kiện trong câu hỏi */
export const THU_NGHIEM = [
  { mo: (t: string) => `${t} tung nhiều lần một đồng xu có mặt N và mặt S`, lan: "tung", cot: "Mặt xuất hiện", ngan: ["N", "S"], hang: (x: string) => `Mặt ${x}`, ra: (x: string) => `mặt ${x} xuất hiện`, tu: 7, den: 14 },
  { mo: (t: string) => `${t} tung nhiều lần một con xúc xắc`, lan: "tung", cot: "Mặt xuất hiện", ngan: ["1", "2", "3", "4", "5", "6"], hang: (x: string) => `${x} chấm`, ra: (x: string) => `mặt ${x} chấm xuất hiện`, tu: 2, den: 9 },
  { mo: (t: string) => `Trong hộp có bóng đỏ, bóng xanh và bóng vàng. ${t} nhắm mắt lấy một quả, ghi màu rồi trả lại hộp, làm như thế nhiều lần`, lan: "lấy", cot: "Màu bóng", ngan: ["đỏ", "xanh", "vàng"], hang: (x: string) => `Màu ${x}`, ra: (x: string) => `lấy được bóng ${x}`, tu: 3, den: 12 },
  { mo: (t: string) => `${t} quay nhiều lần một vòng quay có bốn màu`, lan: "quay", cot: "Kim chỉ vào", ngan: ["đỏ", "xanh", "vàng", "trắng"], hang: (x: string) => `Màu ${x}`, ra: (x: string) => `kim chỉ vào màu ${x}`, tu: 3, den: 12 },
  { mo: (t: string) => `Trong túi có ba thẻ ghi số 1, 2, 3. ${t} rút một thẻ, ghi số rồi trả lại túi, làm như thế nhiều lần`, lan: "rút", cot: "Thẻ rút được", ngan: ["1", "2", "3"], hang: (x: string) => `Thẻ số ${x}`, ra: (x: string) => `rút được thẻ số ${x}`, tu: 3, den: 12 },
  { mo: (t: string) => `${t} tung nhiều lần một chiếc nắp chai`, lan: "tung", cot: "Nắp chai", ngan: ["ngửa", "úp"], hang: (x: string) => `Nằm ${x}`, ra: (x: string) => `nắp chai nằm ${x}`, tu: 6, den: 15 },
] as const;
export type ThuNghiem = (typeof THU_NGHIEM)[number];
/** Kết quả đã ghi thành bảng; số lần của các sự kiện khác nhau */
export const ketQua = (r: May, chi?: (x: ThuNghiem) => boolean) => {
  const g = r.chon(chi ? THU_NGHIEM.filter(chi) : THU_NGHIEM), ds: string[] = [...g.ngan], so = r.khac(ds.length, g.tu, g.den), t = ten(r), tong = so.reduce((a, b) => a + b, 0);
  return { g, ds, so, t, tong, mo: g.mo(t), hinh: { loai: "bang" as const, cot: [g.cot, "Số lần"], hang: ds.map((x, i) => [g.hang(x), String(so[i])]) } };
};
/** Ghi lần lượt từng kết quả, chưa thành bảng; nhiều nhất 4 sự kiện, 9 đến 14 lần */
const ghiDay = (r: May) => {
  const g = r.chon(THU_NGHIEM.filter((x) => x.ngan.length <= 4)), ds: string[] = [...g.ngan];
  const so = r.lap(() => ds.map(() => r.so(1, 8)), (x) => { const s = x.reduce((a, b) => a + b, 0); return s >= 9 && s <= 14 && new Set(x).size === x.length; });
  const day = r.xao(ds.flatMap((x, i) => Array<string>(so[i]).fill(x)));
  return { g, ds, so, tong: day.length, de: `${g.mo(ten(r))}. Kết quả lần lượt là: ${day.join(", ")}.` };
};
const hoa = (s: string) => s[0].toUpperCase() + s.slice(1);
const thuong = (s: string) => s[0].toLowerCase() + s.slice(1);
const xucXac = (x: ThuNghiem) => x.ngan.length === 6;

// Số lần xuất hiện của một sự kiện: đọc và lập bảng, đếm và so sánh số lần
export default boSinh("T4-17", 1000, {
  1: {
    docBang: (r) => { const k = ketQua(r), i = r.so(0, k.ds.length - 1); return raSo(r, `${k.mo} rồi ghi kết quả vào bảng. Có bao nhiêu lần ${k.g.ra(k.ds[i])}?`, k.so[i], [...k.so.filter((_, x) => x !== i).slice(0, 2).map((x) => [x, "Con dóng đúng hàng nhé."] as const), [k.tong, "Đó là tổng số lần. Đề chỉ hỏi một sự kiện."]], [`Tìm hàng “${k.g.hang(k.ds[i])}” trong bảng.`, `Có ${k.so[i]} lần ${k.g.ra(k.ds[i])}.`], { hinh: k.hinh, donVi: "lần" }); },
    demDay: (r) => { const k = ghiDay(r), i = r.so(0, k.ds.length - 1); return raSo(r, `${k.de} Có bao nhiêu lần ${k.g.ra(k.ds[i])}?`, k.so[i], [[k.so[(i + 1) % k.ds.length], `Đó là số lần ${k.g.ra(k.ds[(i + 1) % k.ds.length])}.`], [k.tong, "Đó là tổng số lần. Đề chỉ hỏi một sự kiện."], [k.so[i] - 1, "Con đếm sót một lần rồi."]], ["Đếm đến đâu, con gạch nhẹ đến đó để không sót.", `“${k.ds[i]}” được ghi ${k.so[i]} lần, vậy có ${k.so[i]} lần ${k.g.ra(k.ds[i])}.`], { donVi: "lần" }); },
    nhieuNhat: (r) => { const k = ketQua(r, (x) => x.ngan.length > 2), nhieu = r.co(), i = k.so.indexOf(nhieu ? Math.max(...k.so) : Math.min(...k.so)); return chon(r, `${k.mo} rồi ghi kết quả vào bảng. Sự kiện nào xảy ra ${nhieu ? "nhiều" : "ít"} lần nhất?`, hoa(k.g.ra(k.ds[i])), k.ds.filter((_, x) => x !== i).slice(0, 3).map((x) => [hoa(k.g.ra(x)), "Con so sánh lại các số trong bảng nhé."]), [`So sánh các số ở cột “Số lần”: ${k.so.join(", ")}.`, `${hoa(k.g.ra(k.ds[i]))} ${k.so[i]} lần, ${nhieu ? "nhiều" : "ít"} nhất.`], { hinh: k.hinh }); },
  },
  2: {
    lapBang: (r) => { const k = ghiDay(r), i = r.so(0, k.ds.length - 1); return dien(`${k.de} Số cần ghi vào ô có dấu ? trong bảng là số nào?`, k.so[i], [`Ô có dấu ? nằm ở hàng “${k.g.hang(k.ds[i])}”.`, `Đếm trong dãy kết quả: “${k.ds[i]}” có ${k.so[i]} lần.`, `Kiểm tra: ${k.so.join(" + ")} = ${k.tong}, đúng bằng số kết quả đã ghi.`], { hinh: { loai: "bang", cot: [k.g.cot, "Số lần"], hang: k.ds.map((x, y) => [k.g.hang(x), y === i ? "?" : String(k.so[y])]) }, sai: [[k.tong, "Đó là tổng số lần."], [k.so[i] - 1, "Con đếm sót một lần rồi."], [k.so[i] + 1, "Con đếm thừa một lần rồi."]] }); },
    tongLan: (r) => { const k = ketQua(r); return raSo(r, `${k.mo} rồi ghi kết quả vào bảng. Tổng số lần ${k.g.lan} là bao nhiêu?`, k.tong, [[k.tong - k.so[k.so.length - 1], "Con còn thiếu hàng cuối."], [k.ds.length, "Đó là số hàng của bảng. Con cộng số lần ở các hàng."], [Math.max(...k.so), "Đó mới là một hàng."]], [`Mỗi lần ${k.g.lan} được ghi vào đúng một hàng, nên con cộng tất cả các hàng.`, `${k.so.join(" + ")} = ${k.tong} (lần)`], { hinh: k.hinh, donVi: "lần" }); },
    honKem: (r) => { const k = ketQua(r), [i, j] = r.lap(() => r.khac(2, 0, k.ds.length - 1), ([x, y]) => k.so[x] > k.so[y]); return raSo(r, `${k.mo} rồi ghi kết quả vào bảng. Số lần ${k.g.ra(k.ds[i])} nhiều hơn số lần ${k.g.ra(k.ds[j])} là bao nhiêu?`, k.so[i] - k.so[j], [[k.so[i] + k.so[j], "Tìm phần hơn thì làm phép trừ."], [k.so[i], "Đó là số lần của một sự kiện."]], [`Đọc hai hàng “${k.g.hang(k.ds[i])}” và “${k.g.hang(k.ds[j])}”.`, `${k.so[i]} − ${k.so[j]} = ${k.so[i] - k.so[j]} (lần)`], { hinh: k.hinh, donVi: "lần" }); },
    dungSaiBang: (r) => { const k = ketQua(r), [i, j] = r.khac(2, 0, k.ds.length - 1), dung = k.so[i] > k.so[j]; return dungSai(`${k.mo} rồi ghi kết quả vào bảng. Số lần ${k.g.ra(k.ds[i])} nhiều hơn số lần ${k.g.ra(k.ds[j])}. Đúng hay sai?`, dung, [`${k.g.hang(k.ds[i])}: ${k.so[i]} lần; ${thuong(k.g.hang(k.ds[j]))}: ${k.so[j]} lần.`, `${k.so[i]} ${dung ? ">" : "<"} ${k.so[j]} nên câu này ${dung ? "đúng" : "sai"}.`], k.hinh); },
  },
  3: {
    conLai: (r) => { const k = ketQua(r, (x) => x.ngan.length <= 4), i = r.so(0, k.ds.length - 1), con = k.so.filter((_, x) => x !== i); return dien(`${k.mo}, tất cả ${k.tong} lần. Trong bảng, số lần ${k.g.ra(k.ds[i])} bị che. Số đó là bao nhiêu?`, k.so[i], ["Mỗi lần chỉ ghi vào một hàng, nên các hàng cộng lại bằng tổng số lần.", `${k.tong} − ${con.join(" − ")} = ${k.so[i]} (lần)`], { donVi: "lần", hinh: { ...k.hinh, hang: k.hinh.hang.map((h, x) => (x === i ? [h[0], "?"] : h)) }, sai: [[k.tong, "Đó là tổng số lần."], [k.tong - con[0], "Con còn phải trừ hàng khác nữa."], [con.reduce((a, b) => a + b, 0), "Đó là tổng các hàng đã biết."]] }); },
    gopXucXac: (r) => {
      const k = ketQua(r, xucXac), [cau, ds] = r.chon([["số chấm là số chẵn", [2, 4, 6]], ["số chấm là số lẻ", [1, 3, 5]], ["số chấm lớn hơn 4", [5, 6]], ["số chấm bé hơn 3", [1, 2]], ["số chấm lớn hơn 3", [4, 5, 6]]] as const), so = ds.map((x) => k.so[x - 1]), kq = so.reduce((a, b) => a + b, 0);
      return raSo(r, `${k.mo} rồi ghi kết quả vào bảng. Có bao nhiêu lần xuất hiện mặt có ${cau}?`, kq, [[ds.length, "Đó là số mặt. Con cộng số lần của các mặt đó."], [k.tong - kq, "Đó là số lần của các mặt còn lại."], [k.tong, "Đó là tổng số lần tung."]], [`Các mặt có ${cau}: ${ds.join(", ")} chấm.`, `${so.join(" + ")} = ${kq} (lần)`], { hinh: k.hinh, donVi: "lần" });
    },
    gopHaiBan: (r) => {
      const [t, u] = r.lay(["An", "Chi", "Minh", "Lan", "Nam", "Páo", "Mỷ", "Vy"], 2), g = r.chon(THU_NGHIEM.filter((x) => x.ngan.length <= 3 && !x.mo("").startsWith("Trong"))), ds: string[] = [...g.ngan], a = r.khac(ds.length, g.tu, g.den), b = r.khac(ds.length, g.tu, g.den), i = r.so(0, ds.length - 1), j = (i + 1) % ds.length;
      return raSo(r, `${g.mo(`${t} và ${u} cùng`)}. Bảng ghi số lần của từng bạn. Cả hai bạn có bao nhiêu lần ${g.ra(ds[i])}?`, a[i] + b[i], [[a[i], `Đó mới là số lần của ${t}.`], [b[i], `Đó mới là số lần của ${u}.`], [a[i] + a[j], `Con cộng theo hàng “${g.hang(ds[i])}”, không cộng theo cột.`]], [`Đọc hàng “${g.hang(ds[i])}”: ${t} ${a[i]} lần, ${u} ${b[i]} lần.`, `${a[i]} + ${b[i]} = ${a[i] + b[i]} (lần)`], { donVi: "lần", hinh: { loai: "bang", cot: [g.cot, t, u], hang: ds.map((x, y) => [g.hang(x), String(a[y]), String(b[y])]) } });
    },
    xepSuKien: (r) => { const k = ketQua(r, (x) => x.ngan.length === 3 || x.ngan.length === 4), d = k.ds.map((x, i) => [k.g.hang(x), k.so[i]] as const).sort((a, b) => b[1] - a[1]); return sapXep(r, `${k.mo} rồi ghi kết quả vào bảng. Xếp theo số lần, từ nhiều đến ít.`, d.map((x) => x[0]), ["Tìm số lớn nhất ở cột “Số lần” trước.", `${d.map(([x, n]) => `${x}: ${n} lần`).join("; ")}.`], k.hinh); },
  },
});
