import { vs, type May, chon, sapXep, dienDau, boSinh } from "./cong-cu";

const gan = (r: May, a: number) => r.chon([a, Math.floor(a / 100) * 100 + r.so(0, 99), Math.floor(a / 10) * 10 + r.so(0, 9), r.so(100, 999)]);
const loi = (a: number, b: number) => `${a} ${a > b ? "lớn hơn" : a < b ? "bé hơn" : "bằng"} ${b}.`;
// So sánh, xếp thứ tự đến 1000
export default boSinh("T2-02", 1000, {
  1: {
    dau: (r) => { const a = r.so(100, 999), b = r.chon([r.so(100, 999), r.so(10, 99), a]); return dienDau(`${a}`, `${b}`, a - b, ["Số có nhiều chữ số hơn thì lớn hơn. Nếu cùng có ba chữ số thì so sánh hàng trăm trước.", loi(a, b)]); },
    cucTri3: (r) => { const d = r.khac(3, 100, 999), lon = r.co(), k = lon ? Math.max(...d) : Math.min(...d); return chon(r, `Số nào ${lon ? "lớn" : "bé"} nhất?`, k, d.filter((x) => x !== k).map((x) => [x]), ["So sánh hàng trăm trước.", `${lon ? "Lớn" : "Bé"} nhất là ${k}.`], { themGan: false }); },
  },
  2: {
    dauGan: (r) => { const a = r.so(100, 999), b = gan(r, a); return dienDau(`${a}`, `${b}`, a - b, ["So sánh hàng trăm, rồi hàng chục, rồi hàng đơn vị.", loi(a, b)]); },
    xep3: (r) => { const t = r.so(1, 9) * 100, d = r.khac(3, t, t + 99).sort((a, b) => a - b).map(String); return sapXep(r, "Xếp các số theo thứ tự từ bé đến lớn.", d, ["Hàng trăm bằng nhau, con so sánh hàng chục, rồi đến hàng đơn vị.", `${d.join(" < ")}.`, `Thứ tự đúng là: ${d.join("; ")}.`]); },
    cucTri4: (r) => { const t = r.so(1, 9) * 100, d = r.khac(4, t, t + 99), lon = r.co(), k = lon ? Math.max(...d) : Math.min(...d); return chon(r, `Số nào ${lon ? "lớn" : "bé"} nhất?`, k, d.filter((x) => x !== k).map((x) => [x]), ["Hàng trăm bằng nhau, con so sánh hàng chục, rồi đến hàng đơn vị.", `${lon ? "Lớn" : "Bé"} nhất là ${k}.`], { themGan: false }); },
  },
  3: {
    // chữ số cần điền ở chỗ chấm; trong ba lựa chọn chỉ một số lớn hơn hàng chục bên trái
    xep4: (r) => { const tang = r.co(), d = r.khac(4, 100, 1000).sort((a, b) => (tang ? a - b : b - a)).map(vs); return sapXep(r, `Xếp các số theo thứ tự từ ${tang ? "bé đến lớn" : "lớn đến bé"}.`, d, [`Tìm số ${tang ? "bé" : "lớn"} nhất trước.`, `${d.join(tang ? " < " : " > ")}.`, `Thứ tự đúng là: ${d.join("; ")}.`]); },
    dauTong: (r) => { const t = r.so(1, 9), c = r.so(1, 9), d = r.so(1, 9), n = t * 100 + c * 10 + d, b = r.chon([n, t * 100 + d * 10 + c, n + 1, n - 1]); return dienDau(`${t * 100} + ${c * 10} + ${d}`, `${b}`, n - b, ["Gộp trăm, chục, đơn vị thành một số rồi so sánh.", `Bên trái là ${n}. ${loi(n, b)}`]); },
    chuSo: (r) => { const t = r.so(1, 9), c = r.so(1, 8), d = r.so(0, 9), be = r.co(), dung = be ? c + 1 : c - 1; return chon(r, `Chữ số nào điền vào chỗ chấm để được câu đúng?\n${t}${c}${d} ${be ? "<" : ">"} ${t}_${d}`.replace("_", "…"), dung, [[c, "Khi đó hai số bằng nhau."], [be ? c - 1 : c + 1, `Khi đó số bên phải ${be ? "bé" : "lớn"} hơn.`]], ["Hàng trăm và hàng đơn vị giống nhau, chỉ so sánh hàng chục.", `Hàng chục bên phải phải ${be ? "lớn" : "bé"} hơn ${c}, nên chọn ${dung}.`], { themGan: false }); },
  },
});
