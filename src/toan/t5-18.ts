import { boSinh, chon, dien, dungSai, noi, ps, raSo, ten, ucln, gon } from "./cong-cu";
import { THU_NGHIEM, ketQua, type ThuNghiem } from "./t4-17";

const itHang = (x: ThuNghiem) => x.ngan.length <= 4;
const haiKetQua = (x: ThuNghiem) => x.ngan.length === 2;
/** "tỉ số của số lần mặt N xuất hiện và tổng số lần tung" */
const tiSo = (g: ThuNghiem, x: string) => `tỉ số của số lần ${g.ra(x)} và tổng số lần ${g.lan}`;
const hoa = (s: string) => s[0].toUpperCase() + s.slice(1);
const saiPS = (a: number, tong: number, g: ThuNghiem) => [[ps(a, tong - a), `Mẫu số là tổng số lần ${g.lan}, không phải số lần còn lại.`], [ps(tong, a), `Con viết ngược rồi. Tổng số lần ${g.lan} viết ở mẫu số.`], [ps(tong - a, tong), "Tử số phải là số lần của sự kiện được hỏi."]] as const;

// Tỉ số mô tả số lần lặp lại của một sự kiện so với tổng số lần thử. Không gọi là xác suất
export default boSinh("T5-18", 1000, {
  1: {
    vietTiSo: (r) => { const k = ketQua(r, haiKetQua), i = r.so(0, 1), a = k.so[i]; return raSo(r, `${k.mo}. Trong ${k.tong} lần ${k.g.lan} có ${a} lần ${k.g.ra(k.ds[i])}. ${hoa(tiSo(k.g, k.ds[i]))} là phân số nào?`, ps(a, k.tong), saiPS(a, k.tong, k.g), [`Tử số là số lần ${k.g.ra(k.ds[i])}: ${a}.`, `Mẫu số là tổng số lần ${k.g.lan}: ${k.tong}. Tỉ số là ${ps(a, k.tong)}.`]); },
    tuBang: (r) => { const k = ketQua(r, itHang), i = r.so(0, k.ds.length - 1), a = k.so[i]; return raSo(r, `${k.mo}, tất cả ${k.tong} lần. Nhìn bảng: ${tiSo(k.g, k.ds[i])} là phân số nào?`, ps(a, k.tong), saiPS(a, k.tong, k.g), [`Hàng “${k.g.hang(k.ds[i])}” ghi ${a} lần, đó là tử số.`, `Tổng số lần ${k.g.lan} là ${k.tong}, đó là mẫu số. Tỉ số là ${ps(a, k.tong)}.`], { hinh: k.hinh }); },
    yNghia: (r) => { const k = ketQua(r, haiKetQua), i = r.so(0, 1), a = k.so[i], tu = r.co(); return chon(r, `${k.mo}. ${hoa(tiSo(k.g, k.ds[i]))} là ${ps(a, k.tong)}. Số ${tu ? a : k.tong} cho biết điều gì?`, tu ? `Số lần ${k.g.ra(k.ds[i])}` : `Tổng số lần ${k.g.lan}`, [[tu ? `Tổng số lần ${k.g.lan}` : `Số lần ${k.g.ra(k.ds[i])}`, "Con xem lại số đó là tử số hay mẫu số."], [`Số lần ${k.g.ra(k.ds[1 - i])}`, "Số này không viết trong phân số."]], [`Số ${tu ? a : k.tong} là ${tu ? "tử số" : "mẫu số"}.`, tu ? `Tử số là số lần ${k.g.ra(k.ds[i])}.` : `Mẫu số là tổng số lần ${k.g.lan}.`]); },
  },
  2: {
    tinhTong: (r) => { const k = ketQua(r, itHang), i = r.so(0, k.ds.length - 1), a = k.so[i]; return raSo(r, `${k.mo} rồi ghi kết quả vào bảng. ${hoa(tiSo(k.g, k.ds[i]))} là phân số nào?`, ps(a, k.tong), saiPS(a, k.tong, k.g), [`Tìm tổng số lần ${k.g.lan}: ${k.so.join(" + ")} = ${k.tong} (lần)`, `Số lần ${k.g.ra(k.ds[i])} là ${a}. Tỉ số là ${ps(a, k.tong)}.`], { hinh: k.hinh }); },
    toiGian: (r) => { const g = r.chon(THU_NGHIEM), tong = r.chon([20, 24, 30, 36, 40, 50]), it = g.ngan.length === 2 ? [0.3, 0.7] : g.ngan.length === 6 ? [0.08, 0.3] : [0.15, 0.5], a = r.lap(() => r.so(Math.ceil(tong * it[0]), Math.floor(tong * it[1])), (x) => ucln(x, tong) > 1), x = r.chon<string>(g.ngan), u = ucln(a, tong); return dien(`${g.mo(ten(r))}. Trong ${tong} lần ${g.lan} có ${a} lần ${g.ra(x)}. Viết ${tiSo(g, x)} thành phân số tối giản.`, gon(a, tong), [`Tỉ số là ${ps(a, tong)}.`, `Chia cả tử số và mẫu số cho ${u}: ${ps(a, tong)} = ${gon(a, tong)}`], { toiGian: true }); },
    suKienKia: (r) => { const k = ketQua(r, haiKetQua), i = r.so(0, 1), a = k.so[i], b = k.tong - a, y = k.ds[1 - i]; return raSo(r, `${k.mo}. Trong ${k.tong} lần ${k.g.lan} có ${a} lần ${k.g.ra(k.ds[i])}, còn lại là ${k.g.ra(y)}. ${hoa(tiSo(k.g, y))} là phân số nào?`, ps(b, k.tong), [[ps(a, k.tong), `Đó là tỉ số của sự kiện ${k.g.ra(k.ds[i])}.`], [ps(b, a), `Mẫu số là tổng số lần ${k.g.lan}.`], [ps(k.tong, b), "Con viết ngược rồi."]], [`Số lần ${k.g.ra(y)}: ${k.tong} − ${a} = ${b} (lần)`, `Tỉ số là ${ps(b, k.tong)}.`]); },
    dungSaiTiSo: (r) => { const k = ketQua(r, itHang), i = r.so(0, k.ds.length - 1), a = k.so[i], dung = r.co(), v = dung ? ps(a, k.tong) : r.chon([ps(a, k.tong - a), ps(k.tong, a)]); return dungSai(`${k.mo} rồi ghi kết quả vào bảng. ${hoa(tiSo(k.g, k.ds[i]))} là ${v}. Đúng hay sai?`, dung, [`Tổng số lần ${k.g.lan}: ${k.so.join(" + ")} = ${k.tong} (lần)`, `Có ${a} lần ${k.g.ra(k.ds[i])} nên tỉ số là ${ps(a, k.tong)}. Câu này ${dung ? "đúng" : "sai"}.`], k.hinh); },
  },
  3: {
    timSoLan: (r) => { const g = r.chon(THU_NGHIEM.filter(itHang)), [t, m] = r.chon(g.ngan.length === 2 ? [[2, 5], [3, 5], [4, 9], [5, 9], [3, 7], [4, 7]] : [[1, 4], [2, 5], [1, 5], [3, 10], [2, 7]]), k = r.so(3, 8), x = r.chon<string>(g.ngan); return raSo(r, `${g.mo(ten(r))}, tất cả ${m * k} lần. ${hoa(tiSo(g, x))} là ${ps(t, m)}. Có bao nhiêu lần ${g.ra(x)}?`, t * k, [[t, `${ps(t, m)} là phân số đã rút gọn. Con tìm ${ps(t, m)} của ${m * k}.`], [(m - t) * k, "Đó là số lần còn lại."], [k, `Đó mới là ${ps(1, m)} của tổng số lần.`]], [`Tìm ${ps(t, m)} của ${m * k}.`, `${m * k} : ${m} × ${t} = ${t * k} (lần)`], { donVi: "lần" }); },
    noiTiSo: (r) => { const k = ketQua(r, (x) => x.ngan.length === 3); return noi(r, `${k.mo} rồi ghi kết quả vào bảng. Nối mỗi sự kiện với tỉ số của số lần nó xảy ra và tổng số lần ${k.g.lan}.`, k.ds.map((x, i) => [hoa(k.g.ra(x)), ps(k.so[i], k.tong)] as const), [`Tổng số lần ${k.g.lan}: ${k.so.join(" + ")} = ${k.tong} (lần)`, `Mẫu số của cả ba tỉ số là ${k.tong}, tử số lấy ở từng hàng.`], k.hinh); },
    gopXucXac: (r) => {
      const k = ketQua(r, (x) => x.ngan.length === 6), [cau, ds] = r.chon([["số chấm là số chẵn", [2, 4, 6]], ["số chấm là số lẻ", [1, 3, 5]], ["số chấm lớn hơn 4", [5, 6]], ["số chấm bé hơn 3", [1, 2]]] as const), so = ds.map((x) => k.so[x - 1]), a = so.reduce((x, y) => x + y, 0);
      return raSo(r, `${k.mo} rồi ghi kết quả vào bảng. Tỉ số của số lần xuất hiện mặt có ${cau} và tổng số lần tung là phân số nào?`, ps(a, k.tong), [[ps(ds.length, 6), "Con cộng số lần tung, không đếm số mặt."], ...saiPS(a, k.tong, k.g)], [`Số lần xuất hiện mặt có ${cau}: ${so.join(" + ")} = ${a} (lần)`, `Tổng số lần tung: ${k.so.join(" + ")} = ${k.tong} (lần)`, `Tỉ số là ${ps(a, k.tong)}.`], { hinh: k.hinh });
    },
    soSanhHaiBan: (r) => {
      const g = r.chon(THU_NGHIEM.filter((x) => x.ngan.length === 2)), x = r.chon<string>(g.ngan), [t, u] = r.lay(["An", "Chi", "Minh", "Lan", "Nam", "Páo", "Mỷ", "Vy"], 2), m = r.chon([10, 12, 15, 20]), h = r.chon([2, 3]), n = m * h;
      const a = r.so(Math.ceil(m * 0.3), Math.floor(m * 0.7)), b = r.lap(() => r.so(Math.ceil(n * 0.3), Math.floor(n * 0.7)), (y) => y !== a * h && y > a), i = a * h > b ? 0 : 1, ba = [t, u];
      return chon(r, `${g.mo(`${t} và ${u} cùng`)}. ${t} ${g.lan} ${m} lần, có ${a} lần ${g.ra(x)}. ${u} ${g.lan} ${n} lần, có ${b} lần ${g.ra(x)}. Bạn nào có ${tiSo(g, x)} lớn hơn?`, ba[i], [[ba[1 - i], i ? "Con quy đồng hai phân số rồi so sánh lại nhé." : `Số lần nhiều hơn chưa chắc tỉ số lớn hơn, vì ${u} ${g.lan} nhiều lần hơn.`], ["Hai tỉ số bằng nhau", "Con quy đồng hai phân số rồi so sánh lại nhé."]], [`Tỉ số của ${t} là ${ps(a, m)}, của ${u} là ${ps(b, n)}.`, `Quy đồng: ${ps(a, m)} = ${ps(a * h, n)}`, `${ps(a * h, n)} ${i ? "<" : ">"} ${ps(b, n)}, vậy ${ba[i]} có tỉ số lớn hơn.`]);
    },
  },
});
