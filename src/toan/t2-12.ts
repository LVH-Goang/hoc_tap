import { type May, boSinh, chon, dien, dungSai, noi, raSo, sapXep, TEN } from "./cong-cu";
import { vatDem } from "./boi-canh";

/** Bối cảnh thu thập: câu mở đầu, các loại, cách gọi một loại trong câu hỏi, đầu cột của bảng */
const THU_THAP = [
  { mo: "Các bạn trong tổ ghi loại quả mình thích", loai: ["cam", "táo", "ổi", "xoài"], hoi: (x: string) => `bạn thích quả ${x}`, dv: "bạn", ten: "loại quả", cot: ["Loại quả", "Số bạn"] },
  { mo: "Nam ghi màu của từng chiếc xe đạp trong sân", loai: ["đỏ", "xanh", "vàng", "trắng"], hoi: (x: string) => `chiếc xe màu ${x}`, dv: "chiếc", ten: "màu", cot: ["Màu xe", "Số xe"] },
  { mo: "Mỗi nhà trong ngõ nuôi một loại con vật. Hoa ghi lại", loai: ["chó", "mèo", "gà", "thỏ"], hoi: (x: string) => `nhà nuôi ${x}`, dv: "nhà", ten: "con vật", cot: ["Con vật", "Số nhà"] },
  { mo: "Mỗi bạn chọn một môn thể thao. Cô giáo ghi lại", loai: ["bơi", "đá cầu", "bóng đá", "nhảy dây"], hoi: (x: string) => `bạn chọn môn ${x}`, dv: "bạn", ten: "môn", cot: ["Môn", "Số bạn"] },
  { mo: "Mai ghi thời tiết của từng ngày", loai: ["nắng", "mưa", "âm u"], hoi: (x: string) => `ngày ${x}`, dv: "ngày", ten: "kiểu thời tiết", cot: ["Thời tiết", "Số ngày"] },
  { mo: "Mỗi bạn mượn một quyển sách. Cô thủ thư ghi loại sách", loai: ["truyện tranh", "thơ", "khoa học"], hoi: (x: string) => `bạn mượn sách ${x}`, dv: "bạn", ten: "loại sách", cot: ["Loại sách", "Số bạn"] },
] as const;
const hoa = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Ghi lần lượt từng kết quả, ba loại, số lượng khác nhau */
const ghiChep = (r: May) => {
  const b = r.chon(THU_THAP), loai = r.lay<string>(b.loai, 3), so = r.lap(() => r.khac(3, 1, 6), (x) => x[0] + x[1] + x[2] >= 7 && x[0] + x[1] + x[2] <= 11);
  const day = r.xao(loai.flatMap((x, i) => Array<string>(so[i]).fill(x)));
  return { b, loai, so, tong: day.length, de: `${b.mo}: ${day.join(", ")}.` };
};
/** Bảng đã ghi xong, số lượng lớn hơn; nhom là số nhóm, không quá 4; dat: điều kiện của các số */
const bangGhi = (r: May, nhom: number, tu: number, den: number, dat: (so: number[]) => boolean = () => true) => {
  const b = r.chon(THU_THAP.filter((x) => x.loai.length >= nhom)), loai = r.lay<string>(b.loai, nhom), so = r.lap(() => r.khac(nhom, tu, den), dat);
  return { b, loai, so, hinh: { loai: "bang" as const, cot: [...b.cot], hang: loai.map((x, i) => [hoa(x), String(so[i])]) } };
};
/** Ba khung đồ vật, mỗi khung của một bạn */
const baKhung = (r: May) => {
  const v = vatDem(r), ten = r.lay(TEN.filter((t) => t.length <= 4 && t !== "Tú"), 3), so = r.khac(3, 2, 8);
  return { v, ten, so, de: `Mỗi khung vẽ số ${v.ten} của một bạn, từ trên xuống: ${ten.join(", ")}.`, hinh: { loai: "dem-vat" as const, vat: v.ma, nhom: so } };
};
/** Cộng cả dãy chỉ phải nhớ nhiều nhất một lần, dù cộng theo thứ tự nào */
const nhoMotLan = (so: number[]) => so.reduce((t, x) => t + (x % 10), 0) < 20;
const CACH_DEM = "Đếm đến đâu, con gạch nhẹ đến đó để không sót và không đếm hai lần.";
const HINH3 = [["tron", "Hình tròn"], ["vuong", "Hình vuông"], ["tam-giac", "Hình tam giác"]] as const;

// Thu thập, phân loại, kiểm đếm số liệu: không quá 4 nhóm
export default boSinh("T2-12", 100, {
  1: {
    demDanhSach: (r) => { const g = ghiChep(r), i = r.so(0, 2); return raSo(r, `${g.de} Có mấy ${g.b.hoi(g.loai[i])}?`, g.so[i], [[g.so[(i + 1) % 3], `Con đang đếm “${g.loai[(i + 1) % 3]}”. Đề hỏi “${g.loai[i]}”.`], [g.tong, "Đó là tất cả. Con chỉ đếm loại được hỏi."], [g.so[i] > 1 ? g.so[i] - 1 : g.so[i] + 1, "Con đếm lại từng chữ nhé."]], [`Tìm từng chữ “${g.loai[i]}” trong phần ghi chép.`, CACH_DEM, `Có ${g.so[i]} ${g.b.hoi(g.loai[i])}.`]); },
    demKhung: (r) => { const k = baKhung(r), i = r.so(0, 2); return raSo(r, `${k.de} ${k.ten[i]} có mấy ${k.v.ten}?`, k.so[i], k.so.filter((_, x) => x !== i).map((x) => [x, "Con nhìn đúng khung của bạn được hỏi nhé."]), [`${k.ten[i]} đứng thứ ${["nhất", "hai", "ba"][i]}, nên con đếm khung thứ ${["nhất", "hai", "ba"][i]}.`, `${k.ten[i]} có ${k.so[i]} ${k.v.ten}.`], { hinh: k.hinh }); },
    docBang: (r) => { const g = bangGhi(r, 3, 4, 20), i = r.so(0, 2); return raSo(r, `Nhìn bảng: có bao nhiêu ${g.b.hoi(g.loai[i])}?`, g.so[i], g.so.filter((_, x) => x !== i).map((x) => [x, "Con dóng đúng hàng nhé."]), [`Tìm hàng “${hoa(g.loai[i])}” trong bảng.`, `Số ở hàng đó là ${g.so[i]}.`], { hinh: g.hinh }); },
  },
  2: {
    ghiBang: (r) => { const g = ghiChep(r), i = r.so(0, 2); return dien(`${g.de} Số cần ghi vào ô có dấu ? trong bảng là số nào?`, g.so[i], [`Ô có dấu ? nằm ở hàng “${hoa(g.loai[i])}”.`, `Đếm các chữ “${g.loai[i]}” trong phần ghi chép. ${CACH_DEM}`, `Có ${g.so[i]} ${g.b.hoi(g.loai[i])}, ghi số ${g.so[i]}.`], { hinh: { loai: "bang", cot: [...g.b.cot], hang: g.loai.map((x, k) => [hoa(x), k === i ? "?" : String(g.so[k])]) }, sai: [[g.tong, "Đó là tất cả. Con chỉ đếm một loại."], [g.so[i] - 1, "Con đếm sót rồi."], [g.so[i] + 1, "Con đếm thừa rồi."]] }); },
    phanLoai: (r) => { const so = r.lap(() => r.khac(3, 1, 6), (x) => x[0] + x[1] + x[2] === 9), ds = r.xao(HINH3.flatMap(([ma], i) => Array<string>(so[i]).fill(ma))); return noi(r, "Phân loại các hình rồi đếm. Nối mỗi loại hình với số lượng đúng.", HINH3.map(([, t], i) => [t, `${so[i]} hình`] as const), ["Đếm xong một loại rồi mới sang loại khác.", `${HINH3.map(([, t], i) => `${t}: ${so[i]}`).join("; ")}.`, `Kiểm tra: ${so.join(" + ")} = 9, đúng bằng số hình có tất cả.`], { loai: "cac-hinh", hinh: ds }); },
    nhieuNhat: (r) => { const g = ghiChep(r), nhieu = r.co(), k = g.so.indexOf(nhieu ? Math.max(...g.so) : Math.min(...g.so)); return chon(r, `${g.de} ${hoa(g.b.ten)} nào được ghi ${nhieu ? "nhiều" : "ít"} lần nhất?`, hoa(g.loai[k]), g.loai.filter((_, i) => i !== k).map((x) => [hoa(x), "Con đếm lại từng loại rồi so sánh nhé."]), ["Đếm từng loại, rồi so sánh các số.", `${g.loai.map((x, i) => `${hoa(x)}: ${g.so[i]}`).join("; ")}.`, `“${hoa(g.loai[k])}” được ghi ${nhieu ? "nhiều" : "ít"} nhất.`]); },
    kiemTraGhi: (r) => { const k = baKhung(r), dung = r.co(), i = r.so(0, 2), ghi = k.so.map((x, y) => (!dung && y === i ? x + (r.co() ? 1 : -1) : x)); return dungSai(`${k.de} Tú ghi lại: ${k.ten.map((t, y) => `${t} ${ghi[y]}`).join(", ")}. Tú ghi đúng cả ba số. Đúng hay sai?`, dung, ["Đếm từng khung rồi so với số Tú ghi.", `Đếm được: ${k.ten.map((t, y) => `${t} ${k.so[y]}`).join(", ")}.`, dung ? "Cả ba số đều khớp nên câu này đúng." : `Số của ${k.ten[i]} phải là ${k.so[i]} nên câu này sai.`], k.hinh); },
  },
  3: {
    chonGhi: (r) => {
      const v = vatDem(r), ten = r.lay(TEN.filter((t) => t.length <= 4), 3), so = r.khac(3, 2, 6), viet = (x: number[]) => ten.map((t, i) => `${t} ${x[i]}`).join(", ");
      return chon(r, `Nhìn biểu đồ tranh về số ${v.ten} của ba bạn. Cách ghi nào đúng?`, viet(so), [[viet([so[1], so[0], so[2]]), "Con xem lại số của hai bạn đầu."], [viet([so[0], so[2], so[1]]), "Con xem lại số của hai bạn cuối."], [viet([so[0], so[1], so[2] + 1]), "Con đếm lại hàng cuối."]], ["Đếm số hình ở từng hàng, nhớ nhìn tên bạn ở đầu hàng.", `Đếm được: ${viet(so)}.`], { hinh: { loai: "bieu-do-tranh", vat: v.ma, moi: 1, muc: ten.map((t, i) => ({ ten: t, so: so[i] })) } });
    },
    xepLoai: (r) => { const g = ghiChep(r), d = g.loai.map((x, i) => [hoa(x), g.so[i]] as const).sort((a, b) => b[1] - a[1]); return sapXep(r, `${g.de} Xếp theo số lần được ghi, từ nhiều đến ít.`, d.map((x) => x[0]), ["Đếm từng loại trước, rồi mới xếp.", `${d.map(([x, n]) => `${x}: ${n}`).join("; ")}.`]); },
    tongBang: (r) => { const g = bangGhi(r, 3, 4, 15, nhoMotLan), k = g.so[0] + g.so[1] + g.so[2]; return raSo(r, `Nhìn bảng: có tất cả bao nhiêu ${g.b.dv}${g.b.dv === "chiếc" ? " xe" : ""} được ghi?`, k, [[g.so[0] + g.so[1], "Con còn thiếu hàng cuối."], [3, "Đó là số loại. Con cộng các số trong bảng."]], ["Cộng số ở tất cả các hàng.", `${g.so.join(" + ")} = ${k}`], { hinh: g.hinh }); },
    honKem: (r) => { const g = bangGhi(r, 3, 5, 20), [i, j] = g.so[0] > g.so[1] ? [0, 1] : [1, 0]; return raSo(r, `Nhìn bảng: số ${g.b.hoi(g.loai[i])} nhiều hơn số ${g.b.hoi(g.loai[j])} là bao nhiêu?`, g.so[i] - g.so[j], [[g.so[i] + g.so[j], "Tìm phần hơn thì làm phép trừ."], [g.so[i], "Đó là số của một hàng."]], [`Đọc số ở hàng “${hoa(g.loai[i])}” và hàng “${hoa(g.loai[j])}”.`, `${g.so[i]} − ${g.so[j]} = ${g.so[i] - g.so[j]}`], { hinh: g.hinh }); },
  },
});
