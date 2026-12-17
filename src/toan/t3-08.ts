import { ps, type May, chon, dien, raSo, dungSai, boSinh } from "./cong-cu";
import { docChu } from "./doc-so";
import { vatDem } from "./boi-canh";

const hinh = (r: May, tu: number, mau: number) => ({ loai: "phan-so" as const, tu, mau, kieu: r.chon(["tron", "thanh"] as const) });
/** Mẫu số 4 đọc là “tư”: một phần tư */
const docMau = (m: number) => (m === 4 ? "tư" : docChu(m));
// Làm quen phân số: một phần mấy, qua hình
export default boSinh("T3-08", 100, {
  1: {
    to: (r) => { const m = r.so(2, 9); return chon(r, "Đã tô màu một phần mấy của hình?", ps(1, m), [[ps(1, m - 1 || 1), "Con đếm tất cả các phần, kể cả phần đã tô."], [ps(1, m + 1), "Con đếm lại số phần nhé."], [ps(1, m + 2)]].filter(([x]) => x !== "{1/1}") as [string, string?][], ["Đếm xem hình chia thành mấy phần bằng nhau.", `Hình chia ${m} phần, tô 1 phần: ${ps(1, m)}.`], { hinh: hinh(r, 1, m), themGan: false }); },
    dem: (r) => { const m = r.so(2, 9); return dien("Hình được chia thành mấy phần bằng nhau?", m, ["Đếm tất cả các phần, cả phần đã tô và chưa tô.", `Hình được chia thành ${m} phần bằng nhau.`], { hinh: hinh(r, 1, m), sai: [[m - 1, "Con đếm cả phần đã tô nữa nhé."], [1, "Đó là số phần đã tô."]] }); },
  },
  2: {
    cuaSo: (r) => { const m = r.so(2, 9), k = r.so(2, 9); return raSo(r, `${ps(1, m)} của ${m * k} là bao nhiêu?`, k, [[m * k - m, "Tìm một phần mấy thì làm phép chia."], [m, "Đó là số phần. Con chia tiếp nhé."]], [`Chia ${m * k} thành ${m} phần bằng nhau, lấy 1 phần.`, `${m * k} : ${m} = ${k}`]); },
    dungSai: (r) => { const m = r.so(2, 8), dung = r.co(), v = dung ? m : m + 1; return dungSai(`Đã tô màu ${ps(1, v)} hình. Đúng hay sai?`, dung, ["Đếm số phần bằng nhau của cả hình.", `Hình có ${m} phần, tô 1 phần là ${ps(1, m)}.`], hinh(r, 1, m)); },
    docPS: (r) => { const m = r.so(2, 9); return chon(r, `${ps(1, m)} đọc là gì?`, `Một phần ${docMau(m)}`, [[`Một phần ${docMau(m === 9 ? 8 : m + 1)}`], [`${docChu(m)[0].toUpperCase() + docChu(m).slice(1)} phần một`, "Đọc số ở trên trước."]], ["Đọc số ở trên, rồi “phần”, rồi số ở dưới.", `${ps(1, m)} đọc là một phần ${docMau(m)}.`]); },
  },
  3: {
    vatDem: (r) => { const m = r.so(2, 5), k = r.so(2, 4), v = vatDem(r); return raSo(r, `Lấy ${ps(1, m)} số ${v.ten} trong hình. Được mấy ${v.ten}?`, k, [[m, "Đó là số phần."], [m * k - k, "Đó là phần còn lại."]], [`Có ${m * k} ${v.ten}, chia thành ${m} phần bằng nhau.`, `${m * k} : ${m} = ${k}`], { hinh: { loai: "dem-vat", vat: v.ma, nhom: [m * k] } }); },
    lonHon: (r) => { const [a, b] = r.lay([2, 3, 4, 5, 6, 8], 2), [x, y] = [Math.min(a, b), Math.max(a, b)], tren = r.co(); return chon(r, "Hai thanh dài bằng nhau. Thanh nào được tô nhiều hơn?", tren ? "Thanh trên" : "Thanh dưới", [[tren ? "Thanh dưới" : "Thanh trên", "Chia càng nhiều phần thì mỗi phần càng nhỏ."]], ["Nhìn phần tô màu ở hai thanh.", `${ps(1, x)} thanh lớn hơn ${ps(1, y)} thanh, vì chia ít phần hơn thì mỗi phần to hơn.`], { hinh: { loai: "hai-phan-so", a: [1, tren ? x : y], b: [1, tren ? y : x] } }); },
    timCa: (r) => { const m = r.so(2, 9), k = r.so(2, 9); return dien(`${ps(1, m)} của một số là ${k}. Số đó là bao nhiêu?`, m * k, [`Số đó gồm ${m} phần bằng nhau, mỗi phần là ${k}.`, `${k} × ${m} = ${m * k}`], { sai: [[m + k, "Con làm phép nhân nhé."]], hinh: { loai: "phan-so", tu: 1, mau: m, kieu: "thanh" } }); },
  },
});
