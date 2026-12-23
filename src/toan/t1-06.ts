import { type May, chon, raSo, dungSai, noi, boSinh } from "./cong-cu";

const PHANG = ["vuong", "tron", "tam-giac", "chu-nhat"], KHOI = ["lap-phuong", "hop"];
const T: Record<string, string> = { vuong: "hình vuông", tron: "hình tròn", "tam-giac": "hình tam giác", "chu-nhat": "hình chữ nhật", "lap-phuong": "khối lập phương", hop: "khối hộp chữ nhật" };
const hoa = (s: string) => s[0].toUpperCase() + s.slice(1);
const DD: Record<string, string> = { vuong: "Có 4 cạnh dài bằng nhau.", tron: "Tròn đều, không có góc.", "tam-giac": "Có 3 cạnh.", "chu-nhat": "Có 2 cạnh dài và 2 cạnh ngắn.", "lap-phuong": "Các mặt đều là hình vuông.", hop: "Khối dài như viên gạch." };
/** Hình vuông và hình chữ nhật không đặt chung một câu, vì hình vuông cũng là hình chữ nhật đặc biệt */
const XUNG: Record<string, string> = { vuong: "chu-nhat", "chu-nhat": "vuong" };
const coHinh = (r: May) => {
  const h = r.chon(PHANG), khac = PHANG.filter((x) => x !== h && x !== XUNG[h]), dung = r.co();
  const ds = r.xao([dung ? h : r.chon(khac), r.chon(khac), r.chon(khac)]);
  return dungSai(`Ở đây có ${T[h]}. Đúng hay sai?`, dung, [`Nhìn từng hình. ${T[h][0].toUpperCase() + T[h].slice(1)}: ${DD[h][0].toLowerCase() + DD[h].slice(1)}`, dung ? `Có ${T[h]}, nên câu này đúng.` : `Không có ${T[h]} nào, nên câu này sai.`], { loai: "cac-hinh", hinh: ds });
};
// Hình phẳng và khối
export default boSinh("T1-06", 10, {
  1: {
    ten: (r) => { const h = r.chon(PHANG); return chon(r, "Đây là hình gì?", hoa(T[h]), PHANG.filter((x) => x !== h && x !== XUNG[h]).map((x) => [hoa(T[x])]), ["Nhìn xem hình có mấy cạnh, cạnh dài hay ngắn.", `${DD[h]} Đây là ${T[h]}.`], { hinh: { loai: "cac-hinh", hinh: [h] } }); },
    coHinh,
    khoi: (r) => { const h = r.chon(KHOI); return chon(r, "Đây là khối gì?", hoa(T[h]), KHOI.filter((x) => x !== h).map((x) => [hoa(T[x])]), ["Nhìn các mặt của khối.", `${DD[h]} Đây là ${T[h]}.`], { hinh: { loai: "cac-hinh", hinh: [h] } }); },
  },
  2: {
    dem: (r) => {
      const h = r.chon(PHANG), khac = PHANG.filter((x) => x !== h && x !== XUNG[h]), n = r.so(1, 4), ds = r.xao([...Array<string>(n).fill(h), ...Array.from({ length: 6 - n }, () => r.chon(khac))]);
      return raSo(r, `Có mấy ${T[h]}?`, n, [[6, "Con chỉ đếm đúng loại hình được hỏi nhé."]], [`Tìm từng ${T[h]}. ${DD[h]}`, `Có ${n} ${T[h]}.`], { hinh: { loai: "cac-hinh", hinh: ds } });
    },
    demKhoi: (r) => { const h = r.chon(KHOI), o = h === "hop" ? r.chon(["tru", "cau"]) : "hop", n = r.so(1, 5), ds = r.xao([...Array<string>(n).fill(h), ...Array<string>(6 - n).fill(o)]); return raSo(r, `Có mấy ${T[h]}?`, n, [[6 - n, "Con đếm nhầm sang khối kia rồi."], [6, "Con chỉ đếm đúng loại khối được hỏi nhé."]], [`Tìm từng ${T[h]}. ${DD[h]}`, `Có ${n} ${T[h]}.`], { hinh: { loai: "cac-hinh", hinh: ds } }); },
  },
  3: {
    doVat: (r) => {
      const ds = r.lay([["Viên gạch", "Khối hộp chữ nhật"], ["Con xúc xắc", "Khối lập phương"], ["Mặt trống", "Hình tròn"], ["Khăn quàng đỏ", "Hình tam giác"]] as const, 3);
      return noi(r, "Nối đồ vật với hình giống nó.", ds, ["Nghĩ xem đồ vật đó tròn, có góc, hay là khối.", ds.map(([a, b]) => `${a}: ${b.toLowerCase()}`).join("; ")]);
    },
    canh: (r) => { const ba = r.co(); return chon(r, ba ? "Hình nào có 3 cạnh?" : "Hình nào không có cạnh thẳng?", ba ? "Hình tam giác" : "Hình tròn", [[ba ? "Hình tròn" : "Hình tam giác"], ["Hình vuông"], ["Hình chữ nhật"]], ["Nhớ lại từng hình rồi đếm số cạnh.", ba ? "Hình tam giác có 3 cạnh." : "Hình tròn cong đều, không có cạnh thẳng."], { hinh: { loai: "cac-hinh", hinh: r.xao(PHANG) } }); },
    demKhoiPhang: (r) => { const a = r.so(1, 3), b = r.so(1, 3), ds = r.xao([...Array<string>(a).fill("tron"), ...Array<string>(b).fill("tam-giac")]), dung = r.co(), v = dung ? a : a + 1; return dungSai(`Trong hình có ${v} hình tròn và ${b} hình tam giác. Đúng hay sai?`, dung, ["Đếm từng loại hình một.", `Có ${a} hình tròn, ${b} hình tam giác nên câu này ${dung ? "đúng" : "sai"}.`], { loai: "cac-hinh", hinh: ds }); },
  },
});
