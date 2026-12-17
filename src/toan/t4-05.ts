import { vs, type May, dien, raSo, boSinh } from "./cong-cu";

const bo = (r: May, n: number, tu: number, den: number) => r.lap(() => r.khac(n, tu, den), (x) => x.reduce((a, b) => a + b) % n === 0);
const G = "Cộng tất cả các số rồi chia cho số các số hạng.";
const tbc = (r: May, d: number[]) => { const t = d.reduce((a, b) => a + b), n = d.length; return raSo(r, `Tìm trung bình cộng của ${d.slice(0, -1).map(vs).join(", ")} và ${vs(d[n - 1])}.`, t / n, [[t, "Đó là tổng. Con chia tiếp nhé."], [n !== 2 && t % 2 === 0 ? t / 2 : t / n + 1, `Có ${n} số nên chia cho ${n}.`]], [G, `(${d.map(vs).join(" + ")}) : ${n} = ${vs(t)} : ${n} = ${vs(t / n)}`]); };
// Trung bình cộng của hai số trở lên
export default boSinh("T4-05", 100000, {
  1: { hai: (r) => tbc(r, bo(r, 2, 10, 99)), ba: (r) => tbc(r, bo(r, 3, 5, 60)) },
  2: {
    bon: (r) => tbc(r, bo(r, 4, 10, 120)), baLon: (r) => tbc(r, bo(r, 3, 100, 900)),
    loiVan: (r) => { const d = bo(r, 3, 20, 60), t = d[0] + d[1] + d[2], [de, dv] = r.chon([[`Ba lớp trồng được ${d[0]} cây, ${d[1]} cây và ${d[2]} cây. Trung bình mỗi lớp trồng bao nhiêu cây?`, "cây"], [`Ba ngày, cửa hàng bán ${d[0]} kg, ${d[1]} kg và ${d[2]} kg gạo. Trung bình mỗi ngày bán bao nhiêu gạo?`, "kg"], [`Ba ngày, Vy đọc ${d[0]} trang, ${d[1]} trang và ${d[2]} trang. Trung bình mỗi ngày Vy đọc bao nhiêu trang?`, "trang"], [`Ba chuyến xe chở ${d[0]} người, ${d[1]} người và ${d[2]} người. Trung bình mỗi chuyến chở bao nhiêu người?`, "người"], [`Ba bao ngô nặng ${d[0]} kg, ${d[1]} kg và ${d[2]} kg. Trung bình mỗi bao ngô nặng bao nhiêu?`, "kg"], [`Ba ngày, đàn gà đẻ được ${d[0]} quả, ${d[1]} quả và ${d[2]} quả trứng. Trung bình mỗi ngày đàn gà đẻ bao nhiêu quả trứng?`, "quả"]] as const); return raSo(r, de, t / 3, [[t, "Đó là tổng. Con chia cho 3 nữa."]], [G, `(${d.join(" + ")}) : 3 = ${t} : 3 = ${t / 3} (${dv})`], { donVi: dv }); },
  },
  3: {
    timSo: (r) => { const tb = r.so(20, 90), a = r.lap(() => r.so(tb - 15, tb + 15), (x) => x !== tb), b = tb * 2 - a; return dien(`Trung bình cộng của hai số là ${tb}. Số thứ nhất là ${a}. Số thứ hai là bao nhiêu?`, b, ["Tìm tổng hai số trước: trung bình cộng nhân 2.", `${tb} × 2 = ${tb * 2}`, `${tb * 2} − ${a} = ${b}`], { sai: [[Math.abs(tb - a), "Con tìm tổng hai số trước."], [tb * 2, "Đó là tổng của hai số."]] }); },
    timTong: (r) => { const n = r.so(3, 6), tb = r.so(15, 99); return raSo(r, `Trung bình cộng của ${n} số là ${tb}. Tổng của ${n} số đó là bao nhiêu?`, n * tb, [[n + tb, "Con làm phép nhân nhé."]], ["Tổng bằng trung bình cộng nhân với số các số hạng.", `${tb} × ${n} = ${n * tb}`]); },
    nhom: (r) => { const { m, n, tb, a, b } = r.lap(() => { const m = r.so(2, 4), n = r.so(2, 4), tb = r.so(30, 45), a = r.so(tb - 8, tb + 8); return { m, n, tb, a, b: (tb * (m + n) - a * m) / n }; }, (x) => x.m !== x.n && Number.isInteger(x.b) && x.b >= 20 && x.b <= 60 && x.a !== x.b); return raSo(r, `${m} xe đầu mỗi xe chở ${a} tạ hàng, ${n} xe sau mỗi xe chở ${b} tạ hàng. Trung bình mỗi xe chở bao nhiêu tạ hàng?`, tb, [[a + b, "Con tính tổng số hàng trước."], [Math.round((a + b) / 2), "Số xe ở hai nhóm cũng phải tính vào."]], ["Tìm tổng số hàng, rồi chia cho tổng số xe.", `${a} × ${m} + ${b} × ${n} = ${tb * (m + n)}`, `${tb * (m + n)} : ${m + n} = ${tb} (tạ)`], { donVi: "tạ" }); },
  },
});
