import { vs, type May, chon, dien, raSo, boSinh } from "./cong-cu";

const du = (r: May, tu: number, den: number) => { const b = r.so(2, 9), k = r.so(tu, den), d = r.so(1, b - 1); return { a: b * k + d, b, k, d }; };
/** Lời chia từng lượt, từ trái sang phải */
const buocChia = (a: number, b: number) => {
  const s = String(a), dau = Number(s[0]) >= b ? 1 : 2, ra: string[] = [];
  let x = Number(s.slice(0, dau));
  for (let i = dau; ; i++) {
    ra.push(`${x} chia ${b} được ${Math.floor(x / b)}, dư ${x % b}`);
    if (i >= s.length) return `${ra.join("; ")}.`;
    x = (x % b) * 10 + Number(s[i]);
    ra.push(`hạ ${s[i]} được ${x}`);
  }
};
const Ch = (r: May, tu: number, den: number) => { const b = r.so(2, 9), k = r.so(tu, den), a = b * k; return raSo(r, `Tính:\n${vs(a)} : ${b} = ?`, k, [[k * 10, "Con thừa chữ số 0 ở thương."], [k + 1, `Con thử lại bằng phép nhân với ${b}.`], [String(k).includes("0") ? Number(String(k).replace("0", "")) : k - 1, "Con kiểm tra lại từng lượt chia, chú ý chữ số 0."]], ["Chia từ trái sang phải, lấy từng chữ số của số bị chia.", buocChia(a, b), `${vs(a)} : ${b} = ${vs(k)}. Thử lại: ${vs(k)} × ${b} = ${vs(a)}.`]); };
// Chia cho số có một chữ số, chia hết và có dư
export default boSinh("T3-06", 100000, {
  1: {
    chia2: (r) => Ch(r, 11, 49),
    coDu: (r) => { const { a, b, k, d } = du(r, 2, 9); return chon(r, `Tính:\n${a} : ${b} = ?`, `${k} dư ${d}`, [[`${k - 1} dư ${d + b}`, "Số dư phải bé hơn số chia."], [`${k} dư ${d === 1 ? 2 : d - 1}`, "Con tính lại số dư nhé."], [`${k + 1} dư ${d}`, `Con thử lại bằng phép nhân với ${b}.`]], [`Tìm số lớn nhất nhân với ${b} mà không quá ${a}.`, `${b} × ${k} = ${b * k}, còn dư ${d}. Vậy ${a} : ${b} = ${k} dư ${d}.`]); },
  },
  2: {
    chia3: (r) => Ch(r, 101, 999), chiaLon: (r) => Ch(r, 1001, 9999),
    timDu: (r) => { const { a, b, k, d } = du(r, 11, 99); return raSo(r, `Phép chia ${a} : ${b} có số dư là bao nhiêu?`, d, [[0, "Phép chia này không hết."], [k, "Đó là thương. Con tìm số dư nhé."]], ["Chia xong, phần còn thừa là số dư. Số dư bé hơn số chia.", buocChia(a, b), `${a} : ${b} = ${k} dư ${d}.`]); },
  },
  3: {
    biChiaDu: (r) => { const { a, b, k, d } = du(r, 12, 199); return dien(`Một số chia cho ${b} được ${k}, dư ${d}. Số đó là bao nhiêu?`, a, ["Lấy thương nhân số chia rồi cộng số dư.", `${k} × ${b} = ${vs(k * b)}`, `${vs(k * b)} + ${d} = ${vs(a)}`], { sai: [[b * k, "Con quên cộng số dư."]] }); },
    thucTe: (r) => { const { a, b, k, d } = du(r, 4, 20), [de, dv] = r.chon([[`Có ${a} bạn đi thuyền, mỗi chiếc thuyền chở nhiều nhất ${b} bạn. Cần ít nhất mấy chiếc thuyền?`, "chiếc"], [`Có ${a} quyển sách, mỗi ngăn xếp nhiều nhất ${b} quyển. Cần ít nhất mấy ngăn?`, "ngăn"], [`Có ${a} lít nước mắm, mỗi can đựng nhiều nhất ${b} lít. Cần ít nhất mấy can?`, "can"], [`Có ${a} quả trứng, mỗi hộp đựng nhiều nhất ${b} quả. Cần ít nhất mấy hộp để đựng hết?`, "hộp"]] as const); return raSo(r, de, k + 1, [[k, `Còn dư ${d} nữa, phải thêm một cái.`]], ["Muốn chứa hết thì phần còn dư để ở đâu?", "Làm phép chia. Nếu còn dư thì cần thêm một.", ...(k > 9 ? [buocChia(a, b)] : []), `${a} : ${b} = ${k} dư ${d}`, `Còn dư ${d} nên phải thêm 1 ${dv} cho phần dư.`, `${k} + 1 = ${k + 1} (${dv})`], { donVi: dv }); },
    duLonNhat: (r) => { const b = r.so(3, 9); return raSo(r, `Trong phép chia cho ${b}, số dư lớn nhất có thể là bao nhiêu?`, b - 1, [[b, "Số dư phải bé hơn số chia."], [b + 1, "Số dư phải bé hơn số chia."]], ["Số dư luôn bé hơn số chia.", `Số lớn nhất bé hơn ${b} là ${b - 1}.`]); },
  },
});
