import { type May, chon, raSo, dungSai, noi, sapXep, boSinh } from "./cong-cu";

const LM = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX"];
const QT = "I là 1, V là 5, X là 10. Chữ giống nhau đứng liền thì cộng. Chữ bé đứng trước thì trừ đi, đứng sau thì cộng vào.";
/** Tách số La Mã thành phép tính: XVIII = 10 + 5 + 1 + 1 + 1 */
const tach = (n: number) => {
  const gt = [...LM[n]].map((c) => (c === "I" ? 1 : c === "V" ? 5 : 10));
  if (gt.length === 1) return `${LM[n]} là ${n}.`;
  return `${LM[n]} = ${gt.map((v, i) => (v < (gt[i + 1] ?? 0) ? `${gt[i + 1]} − ${v}` : i && gt[i - 1] < v ? "" : `${v}`)).filter(Boolean).join(" + ")} = ${n}.`;
};
const canh = (r: May, n: number) => r.lay([n - 1, n + 1, n + 2, n - 2, n === 4 ? 6 : n === 6 ? 4 : n === 9 ? 11 : n === 11 ? 9 : n + 5].filter((x) => x >= 1 && x <= 20 && x !== n), 3);
// Số La Mã đến 20
export default boSinh("T3-02", 20, {
  1: {
    doc: (r) => { const n = r.so(1, 12); return raSo(r, `Số La Mã ${LM[n]} là số nào?`, n, canh(r, n).map((x) => [x, QT]), [QT, tach(n)]); },
    viet: (r) => { const n = r.so(1, 12); return chon(r, `Số ${n} viết bằng số La Mã là gì?`, LM[n], canh(r, n).map((x) => [LM[x], `${LM[x]} là ${x}.`]), [QT, tach(n), `${n} viết là ${LM[n]}.`]); },
  },
  2: {
    docLon: (r) => { const n = r.so(9, 20); return raSo(r, `Số La Mã ${LM[n]} là số nào?`, n, canh(r, n).map((x) => [x, QT]), [QT, tach(n)]); },
    vietLon: (r) => { const n = r.so(9, 20); return chon(r, `Số ${n} viết bằng số La Mã là gì?`, LM[n], canh(r, n).map((x) => [LM[x], `${LM[x]} là ${x}.`]), [QT, tach(n), `${n} viết là ${LM[n]}.`]); },
    noiLM: (r) => { const d = r.khac(4, 1, 20); return noi(r, "Nối số La Mã với số đúng.", d.map((n) => [LM[n], `${n}`] as const), [QT, d.map((n) => `${LM[n]} là ${n}`).join("; ")]); },
  },
  3: {
    xepLM: (r) => { const d = r.khac(4, 1, 20).sort((a, b) => a - b); return sapXep(r, "Xếp các số La Mã từ bé đến lớn.", d.map((n) => LM[n]), ["Đổi từng số ra số thường rồi so sánh.", d.map((n) => `${LM[n]} là ${n}`).join("; "), `${d.join(" < ")}, nên thứ tự đúng là: ${d.map((n) => LM[n]).join("; ")}.`]); },
    tinhLM: (r) => { const a = r.so(1, 12), b = r.so(1, 20 - a), k = a + b; return chon(r, `Kết quả của ${LM[a]} + ${LM[b]} viết bằng số La Mã là gì?`, LM[k], canh(r, k).map((x) => [LM[x], `${LM[x]} là ${x}.`]), ["Đổi ra số thường, tính rồi viết lại bằng số La Mã.", `${a} + ${b} = ${k}, viết là ${LM[k]}.`]); },
    dungSai: (r) => { const [n, sai] = r.chon([[4, "IIII"], [9, "VIIII"], [14, "XIIII"], [19, "XVIIII"], [5, "IIIII"]] as const), dung = r.co(); return dungSai(`Số ${n} viết bằng số La Mã là ${dung ? LM[n] : sai}. Đúng hay sai?`, dung, ["Không viết một chữ I quá ba lần liền nhau.", `${n} viết là ${LM[n]}.`]); },
  },
});
