import { ghiSoDo } from "./buoc-tinh";
import { vs, ps, ucln, type May, chon, raSo, boSinh } from "./cong-cu";
import { giaiToan } from "./giai-toan";

const tiLe = (r: May) => r.lap(() => { const b = r.so(2, 7); return [r.so(1, b - 1), b]; }, ([a, b]) => ucln(a, b) === 1);
const giai = (r: May, de: string, a: number, b: number, k: number, tong: boolean, lon: boolean, donVi?: string, nhan: [string, string] = ["Số bé", "Số lớn"], vat?: string) => {
  const ten = (x: string) => (x.startsWith("Số") ? x.toLowerCase() : x), p = tong ? a + b : b - a, t = p * k, kq = (lon ? b : a) * k;
  return raSo(r, de, kq, [[(lon ? a : b) * k, `Con xem đề hỏi phần nào nhé.`], [k, "Đó là giá trị một phần. Con nhân tiếp."], [tong ? t - k : t + k]], [`Vẽ sơ đồ: ${ten(nhan[0])} ${a} phần, ${ten(nhan[1])} ${b} phần. ${tong ? "Tổng" : "Hiệu"} số phần: ${tong ? `${a} + ${b}` : `${b} − ${a}`} = ${p}.`, p === 1 ? `Một phần chính là hiệu: ${k}` : `Một phần: ${vs(t)} : ${p} = ${k}`, (lon ? b : a) === 1 ? `${nhan[0]} có 1 phần nên bằng ${vs(kq)}${donVi ? ` ${donVi}` : ""}.` : `${k} × ${lon ? b : a} = ${vs(kq)}${donVi ? ` (${donVi})` : ""}`], { donVi, hinh: { loai: "so-do", dong: [{ ten: nhan[0], phan: a }, { ten: nhan[1], phan: b }], ghi: ghiSoDo(tong ? "Tổng" : "Hiệu", t, donVi, vat) } });
};
/** Giá trị một phần, khác số phần để bước đầu không lộ đáp án */
const phan = (r: May, tu: number, den: number, p: number) => r.lap(() => r.so(tu, den), (x) => x !== p);
// Tỉ số; tìm hai số khi biết tổng và tỉ, hiệu và tỉ
export default boSinh("T5-05", 100000, {
  1: {
    tiSo: (r) => { const [a, b] = r.lap(() => [r.so(2, 20), r.so(2, 20)], ([x, y]) => x !== y && ucln(x, y) === 1), [x, y] = r.chon([["bạn nam", "bạn nữ"], ["con gà", "con vịt"], ["quả cam", "quả táo"]]); return chon(r, `Có ${a} ${x} và ${b} ${y}. Tỉ số của số ${x} và số ${y} là bao nhiêu?`, ps(a, b), [[ps(b, a), "Số nhắc trước là tử số."], [ps(a, a + b), "Đó là tỉ số với cả hai nhóm."]], ["Tỉ số của a và b là a : b. Số nhắc trước đứng trước.", `${a} : ${b} = ${ps(a, b)}`], { themGan: false }); },
    tongTi: (r) => { const b = r.so(2, 5), k = phan(r, 3, 15, b + 1), lon = r.co(); return giai(r, `Tổng hai số là ${(b + 1) * k}. Số lớn gấp ${b} lần số bé. Số ${lon ? "lớn" : "bé"} là bao nhiêu?`, 1, b, k, true, lon); },
  },
  2: {
    tongTi: (r) => { const [a, b] = tiLe(r), k = phan(r, 3, 25, a + b), lon = r.co(); return giai(r, `Tổng hai số là ${(a + b) * k}. Tỉ số của số bé và số lớn là ${ps(a, b)}. Số ${lon ? "lớn" : "bé"} là bao nhiêu?`, a, b, k, true, lon); },
    hieuTi: (r) => { const lon = r.co(), [a, b] = r.lap(() => tiLe(r), ([x, y]) => lon || y !== 2 * x), k = phan(r, 3, 25, b - a); return giai(r, `Hiệu hai số là ${(b - a) * k}. Tỉ số của số bé và số lớn là ${ps(a, b)}. Số ${lon ? "lớn" : "bé"} là bao nhiêu?`, a, b, k, false, lon); },
  },
  3: {
    tuLuanTongTi: (r) => {
      // gạo trong cửa hàng và nước trong bể: mỗi phần từ 40 đến 120, còn lại mỗi phần từ 4 đến 12
      const i = r.so(0, 3), [a, b] = tiLe(r), k = phan(r, 4, 12, a + b) * (i % 2 ? 10 : 1), lon = r.co(), t = (a + b) * k, f = ps(a, b), p = a + b;
      const [de, dv] = ([
        [`Đoàn tham quan có ${t} bạn. Số bạn nam bằng ${f} số bạn nữ. Có bao nhiêu bạn ${lon ? "nữ" : "nam"}?`, "bạn"],
        [`Một cửa hàng có ${vs(t)} kg gạo nếp và gạo tẻ. Số gạo nếp bằng ${f} số gạo tẻ. Cửa hàng có bao nhiêu ki-lô-gam gạo ${lon ? "tẻ" : "nếp"}?`, "kg"],
        [`Khu vườn có ${t} cây cam và cây chanh. Số cây cam bằng ${f} số cây chanh. Có bao nhiêu cây ${lon ? "chanh" : "cam"}?`, "cây"],
        [`Hai bể chứa ${vs(t)} lít nước. Lượng nước ở bể nhỏ bằng ${f} lượng nước ở bể to. Bể ${lon ? "to" : "nhỏ"} chứa bao nhiêu lít nước?`, "lít"],
      ] as const)[i];
      const kq = (lon ? b : a) * k;
      return giaiToan(de, kq, "Vẽ sơ đồ theo số phần, tìm giá trị một phần rồi tìm số cần hỏi.", [`${a} + ${b} = ${p} (phần)`, ...((lon ? b : a) === 1 ? [`${vs(t)} : ${p} = ${k} (${dv})`] : [`${vs(t)} : ${p} = ${k}`, `${k} × ${lon ? b : a} = ${vs(kq)} (${dv})`])], { donVi: dv, ketQuaCan: [k] });
    },
    tongVan: (r) => { const [a, b] = tiLe(r), k = phan(r, 4, 12, a + b), lon = r.co(), t = (a + b) * k, f = ps(a, b); const [de, dv, n, vat] = r.chon([[`Đoàn tham quan có ${t} bạn. Số bạn nam bằng ${f} số bạn nữ. Có bao nhiêu bạn ${lon ? "nữ" : "nam"}?`, "bạn", ["Nam", "Nữ"]], [`Hai kho chứa ${t} tấn thóc. Số thóc ở kho A bằng ${f} số thóc ở kho B. Kho ${lon ? "B" : "A"} chứa bao nhiêu thóc?`, "tấn", ["Kho A", "Kho B"], "thóc"], [`Khu vườn có ${t} cây cam và cây chanh. Số cây cam bằng ${f} số cây chanh. Có bao nhiêu cây ${lon ? "chanh" : "cam"}?`, "cây", ["Cam", "Chanh"]]] as [string, string, [string, string], string?][]); return giai(r, de, a, b, k, true, lon, dv, n, vat); },
    hieuVan: (r) => { const lon = r.co(), [a, b] = r.lap(() => tiLe(r), ([x, y]) => lon || y !== 2 * x), k = phan(r, 4, 12, b - a), h = (b - a) * k, f = ps(a, b); const [de, dv, n, vat] = r.chon([[`Cửa hàng bán gạo nếp ít hơn gạo tẻ ${h} kg. Số gạo nếp bằng ${f} số gạo tẻ. Cửa hàng bán bao nhiêu gạo ${lon ? "tẻ" : "nếp"}?`, "kg", ["Nếp", "Tẻ"], "gạo"], [`Sợi dây xanh ngắn hơn sợi dây đỏ ${h} m. Sợi dây xanh dài bằng ${f} sợi dây đỏ. Sợi dây ${lon ? "đỏ" : "xanh"} dài bao nhiêu?`, "m", ["Xanh", "Đỏ"], "dây"], [`Tổ Một thu ít hơn tổ Hai ${h} kg giấy vụn. Số giấy tổ Một thu bằng ${f} số giấy tổ Hai thu. Tổ ${lon ? "Hai" : "Một"} thu bao nhiêu giấy vụn?`, "kg", ["Tổ Một", "Tổ Hai"], "giấy"]] as [string, string, [string, string], string?][]); return giai(r, de, a, b, k, false, lon, dv, n, vat); },
  },
});
