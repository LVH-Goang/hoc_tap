import { chon, raSo, sapXep, boSinh } from "./cong-cu";

const THU = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ nhật"];
const thg = (i: number) => THU[(i + 7) % 7];
/** Giữa câu viết "thứ Hai" nhưng vẫn viết hoa "Chủ nhật" */
const nho = (s: string) => s.replace(/^Thứ/, "thứ");
/** Giờ liền trước trên mặt đồng hồ, không bao giờ là 0 giờ */
const gioTruoc = (g: number) => ((g + 10) % 12) + 1;
const HOI_GIO = ["Đồng hồ chỉ mấy giờ?", "Bé nhìn lên đồng hồ. Bây giờ là mấy giờ?", "Chuông đồng hồ vừa reo. Lúc đó là mấy giờ?"];
// Giờ đúng và ngày trong tuần
export default boSinh("T1-08", 12, {
  1: {
    xemGio: (r) => { const g = r.so(1, 12); return raSo(r, r.chon(HOI_GIO), g, [[12, "Kim dài chỉ 12. Con đọc số ở kim ngắn màu đỏ nhé."], [g % 12 + 1, "Con nhìn kim ngắn màu đỏ chỉ đúng số nào."], [gioTruoc(g)], [(g % 12) + 2 > 12 ? 3 : (g % 12) + 2]], ["Kim dài chỉ 12 là giờ đúng. Đọc số ở kim ngắn màu đỏ.", `Kim ngắn chỉ ${g}: ${g} giờ.`], { donVi: "giờ", hinh: { loai: "dong-ho", gio: g, phut: 0 } }); },
    datGio: (r) => { const g = r.so(1, 11); return { dang: "dong-ho", de: `Chỉnh đồng hồ chỉ ${g} giờ.`, buocPhut: 60, dapAn: { gio: g, phut: 0 }, giaiThich: ["Giờ đúng thì kim dài chỉ 12. Kim ngắn màu đỏ chỉ số giờ.", `Kim ngắn chỉ số ${g}.`] }; },
  },
  2: {
    ngayMai: (r) => { const i = r.so(0, 6), mai = r.co(); return chon(r, `Hôm nay là ${nho(thg(i))}. ${mai ? "Ngày mai" : "Hôm qua"} là thứ mấy?`, thg(mai ? i + 1 : i - 1), [[thg(mai ? i - 1 : i + 1), mai ? "Đó là hôm qua rồi." : "Đó là ngày mai rồi."], [thg(i), "Đó là hôm nay."], [thg(i + 3)]], ["Đọc các ngày trong tuần theo thứ tự.", `${mai ? "Sau" : "Trước"} ${nho(thg(i))} là ${nho(thg(mai ? i + 1 : i - 1))}.`], { hinh: { loai: "tuan", chon: i } }); },
    gioViec: (r) => { const [v, g] = r.chon([["ngủ dậy buổi sáng", 6], ["đi học buổi sáng", 7], ["vào lớp buổi sáng", 8], ["ra chơi buổi sáng", 9], ["học vẽ buổi sáng", 10], ["ăn cơm trưa", 11], ["ngủ trưa dậy", 2], ["tập hát buổi chiều", 3], ["tan học buổi chiều", 4], ["tưới cây buổi chiều", 5], ["ăn cơm tối", 6], ["đi ngủ buổi tối", 9]] as const); return { dang: "dong-ho", de: `Bé ${v} lúc ${g} giờ. Chỉnh đồng hồ cho đúng.`, buocPhut: 60, dapAn: { gio: g, phut: 0 }, giaiThich: ["Kim dài chỉ 12, kim ngắn màu đỏ chỉ số giờ.", `Kim ngắn chỉ số ${g}.`] }; },
    xemGio: (r) => { const g = r.so(1, 12); return chon(r, r.chon(HOI_GIO), g, [[12, "Con đọc số ở kim ngắn màu đỏ nhé."], [g % 12 + 1], [gioTruoc(g)], [(g % 12) + 2 > 12 ? 3 : (g % 12) + 2]], ["Kim dài chỉ 12 là giờ đúng. Đọc số ở kim ngắn màu đỏ.", `Kim ngắn chỉ ${g}: ${g} giờ.`], { donVi: "giờ", hinh: { loai: "dong-ho", gio: g, phut: 0 } }); },
  },
  3: {
    xepNgay: (r) => { const i = r.so(0, 4), d = [0, 1, 2].map((k) => thg(i + k)); return sapXep(r, "Chạm các ngày theo thứ tự trong tuần.", d, ["Tuần bắt đầu từ thứ Hai, kết thúc là Chủ nhật.", `Đọc lần lượt các ngày trong tuần, ta gặp ${d.join(", rồi đến ")}.`, `Thứ tự đúng là: ${d.join("; ")}.`]); },
    themGio: (r) => { const g = r.so(1, 9), k = r.so(1, Math.min(3, 10 - g)); return raSo(r, `Bây giờ là ${g} giờ. ${k} giờ nữa là mấy giờ?`, g + k, [[k, "Con đếm tiếp từ giờ bây giờ nhé."], ...(g > k ? [[g - k, "Một lúc nữa là đếm thêm, không bớt."] as const] : [])], [`Từ ${g} đếm thêm ${k}.`, `${g} + ${k} = ${g + k}. Lúc đó là ${g + k} giờ.`], { donVi: "giờ", hinh: { loai: "dong-ho", gio: g, phut: 0 } }); },
    kimDai: (r) => { const g = r.so(1, 11), dai = r.co(); return chon(r, `Lúc ${g} giờ đúng, kim ${dai ? "dài" : "ngắn"} chỉ số mấy?`, dai ? 12 : g, [[dai ? g : 12, dai ? "Đó là kim ngắn." : "Đó là kim dài."], [6]], ["Con nghĩ đến mặt đồng hồ lúc giờ đúng. Kim ngắn chỉ giờ, kim dài chỉ phút.", "Giờ đúng thì kim dài luôn chỉ 12, kim ngắn chỉ số giờ.", `Kim ${dai ? "dài" : "ngắn"} chỉ số ${dai ? 12 : g}.`]); },
  },
});
