import { chon, dungSai, sapXep, dienDau, boSinh } from "./cong-cu";
import { vatDem } from "./boi-canh";

// So sánh, xếp thứ tự đến 100, nhóm không quá 4 số
export default boSinh("T1-03", 100, {
  1: {
    dau: (r) => { const a = r.so(0, 20), b = r.chon([a, r.so(0, 20), r.so(0, 20)]); return dienDau(`${a}`, `${b}`, a - b, ["Số nào đếm sau thì lớn hơn. Miệng dấu mở về phía số lớn.", `${a} ${a > b ? "lớn hơn" : a < b ? "bé hơn" : "bằng"} ${b}.`]); },
    lonNhat3: (r) => { const d = r.khac(3, 1, 20), lon = r.co(), k = lon ? Math.max(...d) : Math.min(...d); return chon(r, `Số nào ${lon ? "lớn" : "bé"} nhất?`, k, d.filter((x) => x !== k).map((x) => [x]), ["So sánh từng cặp số.", `${lon ? "Lớn" : "Bé"} nhất là ${k}.`], { themGan: false }); },
    nhieuHon: (r) => {
      const [a, b] = r.khac(2, 2, 10), v = vatDem(r);
      return chon(r, `Nhóm nào có nhiều ${v.ten} hơn?`, a > b ? "Nhóm trên" : "Nhóm dưới", [[a > b ? "Nhóm dưới" : "Nhóm trên"]], ["Đếm số hình ở mỗi nhóm.", `Nhóm trên có ${a}, nhóm dưới có ${b}. ${Math.max(a, b)} lớn hơn ${Math.min(a, b)}.`], { hinh: { loai: "dem-vat", vat: v.ma, nhom: [a, b] } });
    },
  },
  2: {
    dau2: (r) => { const a = r.so(10, 99), b = r.chon([a, (a % 10) * 10 + Math.floor(a / 10), Math.floor(a / 10) * 10 + r.so(0, 9), r.so(10, 99)]); return dienDau(`${a}`, `${b}`, a - b, ["So sánh số chục trước. Nếu bằng nhau thì so sánh số đơn vị.", `${a} ${a > b ? "lớn hơn" : a < b ? "bé hơn" : "bằng"} ${b}.`]); },
    lonNhat4: (r) => { const d = r.khac(4, 10, 99), lon = r.co(), k = lon ? Math.max(...d) : Math.min(...d); return chon(r, `Số nào ${lon ? "lớn" : "bé"} nhất?`, k, d.filter((x) => x !== k).map((x) => [x]), ["So sánh số chục trước, rồi đến số đơn vị.", `${lon ? "Lớn" : "Bé"} nhất là ${k}.`], { themGan: false }); },
    xep3: (r) => { const d = r.khac(3, 1, 50).sort((a, b) => a - b).map(String); return sapXep(r, "Chạm các số theo thứ tự từ bé đến lớn.", d, ["Tìm số bé nhất trước.", `${d.join(" < ")}.`, `Thứ tự đúng là: ${d.join("; ")}.`]); },
  },
  3: {
    xep4: (r) => { const tang = r.co(), d = r.khac(4, 10, 100).sort((a, b) => (tang ? a - b : b - a)).map(String); return sapXep(r, `Chạm các số theo thứ tự từ ${tang ? "bé đến lớn" : "lớn đến bé"}.`, d, [`Tìm số ${tang ? "bé" : "lớn"} nhất trước.`, `${d.join(tang ? " < " : " > ")}.`, `Thứ tự đúng là: ${d.join("; ")}.`]); },
    giua: (r) => { const a = r.so(10, 90), k = a + 1; return chon(r, `Số nào lớn hơn ${a} và bé hơn ${a + 2}?`, k, [[a, "Số này bằng số đã cho, chưa lớn hơn."], [a + 2, "Số này bằng số đã cho, chưa bé hơn."], [a - 1]], [`Đếm tiếp sau ${a}.`, `Đếm: ${a}, ${k}, ${a + 2}. Số ở giữa là ${k}.`]); },
    dungSai: (r) => { const a = r.so(10, 99), b = r.lap(() => r.chon([(a % 10) * 10 + Math.floor(a / 10), r.so(10, 99)]), (x) => x !== a && x >= 10), lon = r.co(), dung = lon === a > b; return dungSai(`Đúng hay sai?\n${a} ${lon ? ">" : "<"} ${b}`, dung, ["So sánh số chục trước.", `${a} ${a > b ? "lớn hơn" : "bé hơn"} ${b}, nên câu này ${dung ? "đúng" : "sai"}.`]); },
  },
});
