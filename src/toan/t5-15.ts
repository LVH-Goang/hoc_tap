import { type May, boSinh, chon, dungSai, noi, raSo } from "./cong-cu";

export type O = readonly [cot: number, hang: number];
const xep = (o: readonly O[]): O[] => { const c = Math.min(...o.map((x) => x[0])), h = Math.min(...o.map((x) => x[1])); return o.map(([x, y]): O => [x - c, y - h]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); };
/** Tám cách xoay, lật của một hình lưới */
const tamCach = (o: readonly O[]): O[][] => { const ra: O[][] = []; let k = [...o]; for (let i = 0; i < 4; i++) { k = k.map(([x, y]): O => [-y, x]); ra.push(xep(k), xep(k.map(([x, y]): O => [-x, y]))); } return ra; };
const khoa = (o: readonly O[]) => tamCach(o).map((x) => JSON.stringify(x)).sort()[0];
const QUANH = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/**
 * Gấp thử: lăn hình lập phương trên lưới, mỗi ô in ra mặt đang nằm dưới.
 * Mặt đánh số 0–5, hai mặt đối diện là 2k và 2k + 1. Đủ sáu mặt khác nhau thì gấp được.
 */
export function gap(o: readonly O[]): number[] {
  type Vi = { d: number; t: number; b: number; n: number; p: number; q: number }; // dưới, trên, bắc, nam, phải (đông), trái (tây)
  const co = new Map<string, Vi>([[String(o[0]), { d: 0, t: 1, b: 2, n: 3, p: 4, q: 5 }]]), cho: O[] = [o[0]], trong = new Set(o.map(String));
  while (cho.length) {
    const [x, y] = cho.shift()!, v = co.get(String([x, y]))!;
    for (const [dx, dy] of QUANH) {
      const k = String([x + dx, y + dy]);
      if (!trong.has(k) || co.has(k)) continue;
      co.set(k, dx === 1 ? { ...v, d: v.p, p: v.t, t: v.q, q: v.d } : dx === -1 ? { ...v, d: v.q, q: v.t, t: v.p, p: v.d } : dy === 1 ? { ...v, d: v.n, n: v.t, t: v.b, b: v.d } : { ...v, d: v.b, b: v.t, t: v.n, n: v.d });
      cho.push([x + dx, y + dy]);
    }
  }
  return o.map((x) => co.get(String(x))!.d);
}
/** Mọi hình gồm n ô vuông dính cạnh nhau, không kể xoay và lật */
function hinhLuoi(n: number): O[][] {
  let ds: O[][] = [[[0, 0]]];
  for (let i = 1; i < n; i++) {
    const m = new Map<string, O[]>();
    for (const h of ds) for (const [x, y] of h) for (const [dx, dy] of QUANH) if (!h.some((k) => k[0] === x + dx && k[1] === y + dy)) { const moi = [...h, [x + dx, y + dy] as const]; m.set(khoa(moi), xep(moi)); }
    ds = [...m.values()];
  }
  return ds;
}
let nho: { dung: O[][]; saiDe: O[][]; saiKho: O[][] } | undefined;
/** 35 hình sáu ô, chia theo kết quả gấp thử. saiDe: có khối 2 × 2 hoặc từ 5 ô thẳng hàng, nhìn ra ngay */
export function hinhSauO() {
  if (nho) return nho;
  const ds = hinhLuoi(6), coO = (h: O[], x: number, y: number) => h.some((k) => k[0] === x && k[1] === y);
  const de = (h: O[]) => h.some(([x, y]) => (coO(h, x + 1, y) && coO(h, x, y + 1) && coO(h, x + 1, y + 1)) || [1, 2, 3, 4].every((i) => coO(h, x + i, y)) || [1, 2, 3, 4].every((i) => coO(h, x, y + i)));
  const dung = ds.filter((h) => new Set(gap(h)).size === 6), sai = ds.filter((h) => new Set(gap(h)).size < 6);
  return (nho = { dung, saiDe: sai.filter(de), saiKho: sai.filter((h) => !de(h)) });
}
const xoay = (r: May, o: O[]) => r.chon(tamCach(o));
const ve = (o: O[]) => ({ loai: "khai-trien" as const, o: o.map(([x, y]): [number, number] => [x, y]) });
/** Ba cặp ô nằm trên hai mặt đối diện, đánh số từ 1 */
const capDoi = (o: O[]) => { const g = gap(o); return [0, 1, 2].map((k) => [g.indexOf(2 * k) + 1, g.indexOf(2 * k + 1) + 1].sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]); };
const chongNhau = (o: O[]) => { const g = gap(o), j = g.findIndex((x, i) => g.indexOf(x) < i); return [g.indexOf(g[j]) + 1, j + 1]; };
/** Số của bốn ô ghép thành hình vuông 2 × 2, nếu có */
const khoiBon = (o: O[]) => { const so = (x: number, y: number) => o.findIndex((k) => k[0] === x && k[1] === y) + 1; return o.map(([x, y]) => [so(x, y), so(x + 1, y), so(x, y + 1), so(x + 1, y + 1)]).find((k) => k.every((n) => n > 0)); };
/** Ô nối hai ô a và b (đánh số từ 1) theo đường ngắn nhất trên hình, gồm cả hai đầu */
const duongDi = (o: O[], a: number, b: number): number[] => {
  const cho = [[a - 1]];
  for (const d of cho) {
    const c = o[d[d.length - 1]];
    if (d[d.length - 1] === b - 1) return d.map((i) => i + 1);
    for (const [dx, dy] of QUANH) { const i = o.findIndex((k) => k[0] === c[0] + dx && k[1] === c[1] + dy); if (i >= 0 && !d.includes(i)) cho.push([...d, i]); }
  }
  throw new Error("hai ô không nối với nhau");
};
/** Hai ô cách nhau đúng một ô trong một dãy thẳng */
const thangDay = (o: O[], [a, b]: number[]) => duongDi(o, a, b).length === 3 && (o[a - 1][0] === o[b - 1][0] || o[a - 1][1] === o[b - 1][1]);
/** Vì sao ô a và ô b đối diện nhau: thẳng dãy; hoặc hai cặp kia đã rõ nên còn lại hai ô này; hoặc ở hai đầu một chữ Z */
export const viSaoDoi = (o: O[], a: number, b: number): string => {
  const [x, y] = capDoi(o).filter((c) => !c.includes(a)), d = duongDi(o, a, b);
  if (thangDay(o, [a, b])) return `Ô ${a} và ô ${b} ở cùng một dãy thẳng, cách nhau đúng một ô là ô ${d[1]}. Vậy ô ${a} đối diện ô ${b}.`;
  if (thangDay(o, x) && thangDay(o, y)) return `Ô ${x[0]} đối diện ô ${x[1]}, ô ${y[0]} đối diện ô ${y[1]} vì thẳng dãy và cách nhau đúng một ô. Còn lại ô ${a} và ô ${b}, nên hai ô này đối diện nhau.`;
  return `Các ô ${d.join(", ")} nối nhau thành hình chữ Z. Khi gấp, hai ô ở hai đầu chữ Z nằm đối diện nhau. Vậy ô ${a} đối diện ô ${b}.`;
};
const KHONG_GAP = "Con tưởng tượng giữ yên một ô làm đáy, rồi gấp các ô khác lên.";
const cauGap = (o: O[], dung: boolean) => {
  const [a, b] = dung ? [0, 0] : chongNhau(o), bon = khoiBon(o);
  return dungSai("Gấp hình này theo các nét đứt thì được một hình lập phương. Đúng hay sai?", dung, [KHONG_GAP, dung ? `Sáu ô thành ba cặp mặt đối diện: ${capDoi(o).map(([x, y]) => `${x} và ${y}`).join("; ")}. Không có ô nào chồng lên nhau, nên câu này đúng.` : bon ? `Bốn ô ${bon.join(", ")} ghép thành một hình vuông lớn. Mỗi góc của hình lập phương chỉ có ba mặt gặp nhau, không thể có bốn. Câu này sai.` : `Khi gấp, ô ${a} và ô ${b} cùng rơi vào một mặt nên có mặt bị hở. Câu này sai.`], ve(o));
};
const XEM_MANH = "Xem mỗi mảnh là hình gì, rồi nghĩ xem hình nào có những mặt như thế.";
const GOM = [["Hình lập phương", "6 hình vuông bằng nhau"], ["Hình hộp chữ nhật", "3 cặp hình chữ nhật bằng nhau"], ["Hình trụ", "1 hình chữ nhật và 2 hình tròn bằng nhau"]] as const;

// Hình khai triển của hình lập phương, hình hộp chữ nhật, hình trụ: chỉ nhận biết
export default boSinh("T5-15", 1000, {
  1: {
    tenHinh: (r) => {
      const k = r.so(0, 2), hoi = "Gấp lại thì được hình nào?";
      if (k === 0) return chon(r, `Hình khai triển này gồm 6 hình vuông bằng nhau. ${hoi}`, "Hình lập phương", [["Hình trụ", "Hình trụ có hai đáy là hình tròn."], ["Hình cầu", "Hình cầu cong đều, không gấp được từ các hình vuông."]], ["Đếm số mặt và xem mỗi mặt là hình gì.", "Có 6 mặt là hình vuông bằng nhau nên gấp được hình lập phương."], { hinh: ve(xoay(r, r.chon(hinhSauO().dung))) });
      if (k === 1) return chon(r, `Hình khai triển này gồm 1 hình chữ nhật và 2 hình tròn bằng nhau. ${hoi}`, "Hình trụ", [["Hình lập phương", "Hình lập phương không có mặt nào là hình tròn."], ["Hình hộp chữ nhật", "Hình hộp chữ nhật không có mặt nào là hình tròn."], ["Hình cầu", "Hình cầu không có đáy phẳng."]], [XEM_MANH, "Hai hình tròn bằng nhau là hai đáy. Hình chữ nhật cuộn lại thành mặt xung quanh, nên được hình trụ."], { hinh: { loai: "khai-trien-tru", duongKinh: 4, cao: r.so(3, 7) } });
      const [dai, rong, cao] = r.chon([[8, 5, 3], [7, 5, 3], [9, 4, 6], [6, 4, 2], [8, 3, 5], [7, 3, 5]]);
      return chon(r, `Hình khai triển này gồm 3 cặp hình chữ nhật, các cặp có kích thước khác nhau. ${hoi}`, "Hình hộp chữ nhật", [["Hình lập phương", "Hình lập phương có 6 mặt bằng nhau."], ["Hình trụ", "Hình trụ có hai đáy là hình tròn."], ["Hình cầu", "Hình cầu không có mặt phẳng."]], [XEM_MANH, "Ba cặp hình chữ nhật là 6 mặt, hai mặt đối diện bằng nhau, nên gấp được hình hộp chữ nhật."], { hinh: { loai: "khai-trien-hop", dai, rong, cao } });
    },
    demManh: (r) => { const [a, kq, b, vi] = r.chon([["Hình khai triển của hình lập phương có mấy hình vuông?", 6, [[4, "Con đếm cả mặt trên và mặt dưới nhé."], [8, "Đó là số đỉnh."], [12, "Đó là số cạnh."]], "Hình lập phương có 6 mặt là hình vuông: 4 mặt xung quanh và 2 đáy."], ["Hình khai triển của hình trụ có mấy hình tròn?", 2, [[1, "Hình trụ có hai đáy."], [3, "Hình trụ chỉ có hai đáy."]], "Hai hình tròn là hai đáy của hình trụ."], ["Hình khai triển của hình trụ có mấy hình chữ nhật?", 1, [[2, "Mặt xung quanh trải ra chỉ thành một hình."], [4, "Đó là số mặt xung quanh của hình hộp chữ nhật."]], "Mặt xung quanh trải ra thành 1 hình chữ nhật."], ["Hình khai triển của hình hộp chữ nhật có tất cả mấy hình chữ nhật?", 6, [[4, "Con đếm cả hai đáy nhé."], [8, "Đó là số đỉnh."], [12, "Đó là số cạnh."]], "Có 4 mặt xung quanh và 2 đáy, tất cả là 6 mặt."]] as const); return raSo(r, a, kq, b, ["Tưởng tượng cắt hình ra rồi trải phẳng. Con chỉ đếm loại mảnh đề hỏi.", vi]); },
    demTru: (r) => { const n = r.so(1, 4), ds = r.xao([...Array<string>(n).fill("tru"), ...Array.from({ length: 6 - n }, () => r.chon(["hop", "lap-phuong", "cau"]))]); return raSo(r, "Có mấy hình trụ trong các hình này?", n, [[6, "Con chỉ đếm hình trụ."], [n + ds.filter((x) => x === "cau").length, "Hình cầu tròn đều, không có hai đáy phẳng."]], ["Hình trụ có hai đáy là hai hình tròn bằng nhau.", `Có ${n} hình trụ.`], { hinh: { loai: "cac-hinh", hinh: ds } }); },
  },
  2: {
    gapDe: (r) => { const h = hinhSauO(), dung = r.co(); return cauGap(xoay(r, r.chon(dung ? h.dung : h.saiDe)), dung); },
    noiKhaiTrien: (r) => { const nguoc = r.co(); return noi(r, nguoc ? "Nối các mảnh của hình khai triển với hình gấp được." : "Nối mỗi hình với các mảnh trong hình khai triển của nó.", r.xao(GOM).map(([a, b]) => (nguoc ? [b, a] : [a, b])), ["Nghĩ xem mỗi hình có những mặt nào.", GOM.map(([a, b]) => `${a}: ${b}`).join("; ") + "."]); },
    dungSaiTru: (r) => {
      const [cau, dung, vi] = r.chon([
        ["Hai đáy của hình trụ là hai hình tròn bằng nhau", true, "Hai đáy trên và dưới là hai hình tròn bằng nhau."],
        ["Hình trụ có hai đáy là hình vuông", false, "Hai đáy của hình trụ là hình tròn."],
        ["Hình khai triển của hình trụ có ba hình tròn", false, "Hình trụ chỉ có hai đáy nên có 2 hình tròn."],
        ["Mặt xung quanh của hình trụ là mặt cong", true, "Hình trụ lăn được là nhờ mặt xung quanh cong."],
        ["Cắt dọc rồi trải phẳng mặt xung quanh của hình trụ thì được hình chữ nhật", true, "Giống như bóc nhãn quanh một lon nước rồi trải phẳng ra."],
        ["Hình trụ có 8 đỉnh giống như hình hộp chữ nhật", false, "Hình trụ có đáy tròn nên không có đỉnh."],
        ["Hai đáy của hình trụ có thể là hai hình tròn to nhỏ khác nhau", false, "Hai đáy của hình trụ luôn bằng nhau."],
        ["Hình khai triển của hình trụ có một hình chữ nhật", true, "Hình chữ nhật đó là mặt xung quanh trải phẳng."],
      ] as const);
      return dungSai(`${cau}. Đúng hay sai?`, dung, ["Con nhớ lại một lon nước ngọt: hai đáy và phần quanh thân.", `${vi} Câu này ${dung ? "đúng" : "sai"}.`], { loai: "cac-hinh", hinh: ["tru"] });
    },
    // Hỏi hình hộp chữ nhật thì không đưa đồ vật hình lập phương làm lựa chọn sai: hình lập phương cũng là một hình hộp chữ nhật.
    // Hỏi hình lập phương thì không đưa thùng các-tông: có thùng là hình lập phương thật.
    doVat: (r) => {
      const HINH = [["Hình trụ", ["Lon nước ngọt", "Hộp sữa bột tròn", "Ống nước thẳng", "Khúc gỗ tròn thẳng"], "có hai đáy là hai hình tròn bằng nhau"], ["Hình lập phương", ["Con xúc xắc", "Khối ru-bích"], "có 6 mặt là hình vuông bằng nhau"], ["Hình hộp chữ nhật", ["Viên gạch xây", "Bao diêm", "Thùng các-tông"], "có 6 mặt là hình chữ nhật"], ["Hình cầu", ["Quả bóng đá", "Viên bi"], "tròn đều, không có mặt phẳng"]] as const;
      const i = r.chon([0, 0, 0, 1, 2]), vat = r.chon<string>(HINH[i][1]);
      return chon(r, `Đồ vật nào có dạng ${HINH[i][0].toLowerCase()}?`, vat, HINH.filter((_, k) => k !== i && !(i === 2 && k === 1)).map(([t, ds]) => [r.chon<string>(i === 1 ? ds.filter((x) => x !== "Thùng các-tông") : ds), `Đồ vật này có dạng ${t.toLowerCase()}.`]), [`${HINH[i][0]} ${HINH[i][2]}.`, `${vat} có dạng ${HINH[i][0].toLowerCase()}.`]);
    },
  },
  3: {
    gapKho: (r) => { const h = hinhSauO(), dung = r.co(); return cauGap(xoay(r, r.chon(dung ? h.dung : h.saiKho)), dung); },
    matDoiDien: (r) => {
      const o = xoay(r, r.chon(hinhSauO().dung)), [a, b] = r.xao(r.chon(capDoi(o)));
      const canh = o.map((x, i) => [i + 1, Math.abs(x[0] - o[a - 1][0]) + Math.abs(x[1] - o[a - 1][1])] as const).filter(([i, d]) => d === 1 && i !== b).map(([i]) => i);
      const khac = r.xao([1, 2, 3, 4, 5, 6].filter((x) => x !== a && x !== b && !canh.includes(x)));
      return chon(r, `Gấp hình này thành hình lập phương. Mặt đối diện với ô ${a} là ô nào?`, `Ô ${b}`, [...canh.map((x) => [`Ô ${x}`, `Ô ${x} dính liền ô ${a} nên là hai mặt cạnh nhau.`] as const), ...khac.map((x) => [`Ô ${x}`, "Con thử gấp lại trên giấy kẻ ô nhé."] as const)], ["Hai mặt đối diện không có cạnh chung. Trong một dãy thẳng, hai ô cách nhau đúng một ô thì đối diện nhau.", viSaoDoi(o, a, b)], { hinh: ve(o) });
    },
    matHop: (r) => {
      const [a, b, c] = r.khac(3, 2, 12).sort((x, y) => y - x), viet = (x: number, y: number) => `${Math.max(x, y)} cm và ${Math.min(x, y)} cm`;
      const [mat, dung, vi] = r.chon([["mặt đáy", viet(a, b), "chiều dài và chiều rộng"], ["mặt trước", viet(a, c), "chiều dài và chiều cao"], ["mặt bên phải", viet(b, c), "chiều rộng và chiều cao"]] as const);
      return chon(r, `Hình hộp chữ nhật có chiều dài ${a} cm, chiều rộng ${b} cm, chiều cao ${c} cm. Trong hình khai triển của nó, mảnh là ${mat} có chiều dài và chiều rộng là bao nhiêu?`, dung, [viet(a, b), viet(a, c), viet(b, c)].filter((x) => x !== dung).map((x) => [x, "Đó là mảnh của một mặt khác. Con chỉ lại vào hình nhé."]), [`${mat[0].toUpperCase()}${mat.slice(1)} có hai cạnh là ${vi} của hình hộp.`, `Hai cạnh đó dài ${dung}.`], { hinh: { loai: "hop", dai: `${a} cm`, rong: `${b} cm`, cao: `${c} cm` } });
    },
  },
});
