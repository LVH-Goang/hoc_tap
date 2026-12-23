import { boSinh, chon, dien, dienDau, noi, raSo, sapXep, tp, vs, type May } from "./cong-cu";
import { docThapPhan } from "./doc-so";

/** số có đúng `le` chữ số sau dấu phẩy, chữ số cuối khác 0 */
const soLe = (r: May, le: number, tu = 1, den = 99) => r.lap(() => r.so(tu * 10 ** le, den * 10 ** le), (x) => x % 10 !== 0);
const HANG = ["phần mười", "phần trăm", "phần nghìn"];

// Số thập phân: đọc, viết, so sánh, làm tròn
export default boSinh("T5-02", 100000, {
  1: {
    viet: (r) => {
      const le = r.so(1, 2), n = soLe(r, le, 0, 99), dung = tp(n, le);
      return dien(`Viết số thập phân: “${docThapPhan(n, le)}”.`, dung, ["Phần đứng trước chữ “phẩy” là phần nguyên, phần đứng sau là phần thập phân.", `Viết là ${dung}`], { sai: [[String(n), "Con nhớ đặt dấu phẩy nhé."]] });
    },
    hang: (r) => {
      const cs = r.lay([1, 2, 3, 4, 5, 6, 7, 8, 9], 5), n = Number(cs.join("")), i = r.so(0, 2);
      return chon(r, `Trong số ${tp(n, 3)}, chữ số ${cs[2 + i]} thuộc hàng nào?`, `Hàng ${HANG[i]}`,
        [[`Hàng ${HANG[(i + 1) % 3]}`], [`Hàng ${HANG[(i + 2) % 3]}`], [i === 0 ? "Hàng đơn vị" : "Hàng chục", "Chữ số này đứng sau dấu phẩy nên thuộc phần thập phân."]],
        ["Sau dấu phẩy lần lượt là hàng phần mười, phần trăm, phần nghìn.", `Chữ số ${cs[2 + i]} đứng thứ ${["nhất", "hai", "ba"][i]} sau dấu phẩy: hàng ${HANG[i]}.`]);
    },
    tuPhanSo: (r) => {
      const le = r.so(1, 3), m = 10 ** le, t = r.lap(() => r.so(1, m * 3), (x) => x % 10 !== 0), dung = tp(t, le);
      return raSo(r, `Viết dưới dạng số thập phân:\n{${t}/${m}} = ?`, dung, [[tp(t, le + 1), "Con đếm số chữ số 0 ở mẫu số nhé."], [tp(t, Math.max(le - 1, 0)), "Mẫu có mấy chữ số 0 thì phần thập phân có bấy nhiêu chữ số."]],
        [`Mẫu số ${vs(m)} có ${le} chữ số 0, nên phần thập phân có ${le} chữ số.`, `{${t}/${m}} = ${dung}`]);
    },
  },
  2: {
    soSanh: (r) => {
      const ng = r.so(0, 40);
      const a = ng * 100 + r.so(1, 99), b = r.chon([a, ng * 100 + r.so(1, 9) * 10, ng * 100 + r.so(1, 99), (ng + 1) * 100 + r.so(1, 99)]);
      const sa = tp(a, 2), sb = a === b && a % 10 === 0 ? `${sa}0` : tp(b, 2);
      return dienDau(sa, sb, a - b, ["So sánh phần nguyên trước. Nếu bằng nhau, so sánh từ hàng phần mười trở đi.", `${sa} ${a > b ? ">" : a < b ? "<" : "="} ${sb}`]);
    },
    lamTron: (r) => {
      const n = r.lap(() => r.so(101, 9999), (x) => x % 10 !== 0 && x % 100 < 95 && x % 100 > 10), xuong = Math.floor(n / 10), kq = n % 10 >= 5 ? xuong + 1 : xuong;
      return raSo(r, `Làm tròn số ${tp(n, 2)} đến hàng phần mười.`, tp(kq, 1),
        [[tp(kq === xuong ? xuong + 1 : xuong, 1), "Con xem chữ số hàng phần trăm: từ 5 trở lên thì làm tròn lên."], [tp(Math.round(n / 100), 0), "Con vừa làm tròn đến số tự nhiên."]],
        ["Làm tròn đến hàng phần mười thì con cần nhìn chữ số ở hàng nào?", `Chữ số hàng phần trăm là ${n % 10}. ${n % 10 >= 5 ? "Từ 5 trở lên thì làm tròn lên." : "Bé hơn 5 thì làm tròn xuống."}`, `${tp(n, 2)} làm tròn thành ${tp(kq, 1)}`]);
    },
    bangNhau: (r) => {
      const n = soLe(r, 1, 1, 60), s = tp(n, 1), ng = Math.floor(n / 10), le = n % 10;
      return chon(r, `Số nào bằng ${s}?`, `${s}0`, [[`${ng},0${le}`, "Thêm chữ số 0 vào giữa làm số thay đổi."], [tp(n, 2), "Dấu phẩy đã bị dời chỗ."], [`${ng}0,${le}`, "Phần nguyên đã thay đổi."]],
        ["Thêm chữ số 0 vào tận cùng bên phải phần thập phân thì số không đổi.", `${s} = ${s}0`], { themGan: false });
    },
  },
  3: {
    xep: (r) => {
      const ng = r.so(1, 20);
      const ds = r.lap(() => r.khac(4, ng * 100 + 1, ng * 100 + 199), (x) => new Set(x).size === 4).sort((a, b) => a - b);
      const tang = r.co(), kq = (tang ? ds : [...ds].reverse()).map((x) => tp(x, 2));
      return sapXep(r, `Xếp các số theo thứ tự từ ${tang ? "bé đến lớn" : "lớn đến bé"}.`, kq, ["So sánh phần nguyên, rồi đến hàng phần mười, hàng phần trăm.", kq.join("; ")]);
    },
    lamTronNguyen: (r) => {
      const n = r.lap(() => r.so(201, 9999), (x) => x % 10 !== 0), dv = Math.floor(n / 100), pm = Math.floor(n / 10) % 10, kq = pm >= 5 ? dv + 1 : dv;
      return raSo(r, `Làm tròn số ${tp(n, 2)} đến số tự nhiên gần nhất.`, kq,
        [[kq === dv ? dv + 1 : dv, "Con xem chữ số hàng phần mười nhé."], [tp(Math.round(n / 10), 1), "Con vừa làm tròn đến hàng phần mười."]],
        ["Làm tròn đến số tự nhiên thì con cần nhìn chữ số ở hàng nào?", `Nhìn chữ số hàng phần mười: ${pm}. ${pm >= 5 ? "Từ 5 trở lên thì làm tròn lên." : "Bé hơn 5 thì làm tròn xuống."}`, `${tp(n, 2)} làm tròn thành ${kq}`]);
    },
    noiPhanSo: (r) => {
      const t = r.so(1, 9), cap = [[`{${t}/10}`, tp(t, 1)], [`{${t}/100}`, tp(t, 2)], [`{${t}/1000}`, tp(t, 3)]] as const;
      return noi(r, "Nối phân số với số thập phân bằng nó.", r.xao(cap), ["Mẫu số có mấy chữ số 0 thì phần thập phân có bấy nhiêu chữ số.", cap.map(([a, b]) => `${a} = ${b}`).join("; ")]);
    },
    giua: (r) => {
      const a = r.so(1, 30), b = a + 1, dung = `${a},${r.so(1, 9)}`;
      return chon(r, `Số nào lớn hơn ${a} và bé hơn ${b}?`, dung, [[`${b},${r.so(1, 9)}`, "Số này có phần nguyên đã vượt quá."], [`0,${a}${r.so(1, 9)}`, "Số này có phần nguyên là 0."], [`${a + 10},5`, "Số này lớn quá rồi."]],
        [`Số cần tìm có phần nguyên là ${a} và có thêm phần thập phân.`, `${a} < ${dung} < ${b}`], { themGan: false });
    },
  },
});
