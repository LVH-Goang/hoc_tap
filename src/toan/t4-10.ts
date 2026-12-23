import { chon, raSo, sapXep, boSinh } from "./cong-cu";

const loai = (d: number) => (d < 90 ? "Góc nhọn" : d === 90 ? "Góc vuông" : d < 180 ? "Góc tù" : "Góc bẹt");
const LG = ["Góc nhọn", "Góc vuông", "Góc tù", "Góc bẹt"], QT = "Góc nhọn bé hơn 90°, góc vuông bằng 90°, góc tù lớn hơn 90° và bé hơn 180°, góc bẹt bằng 180°.";
const D = { "vuong-goc": "Vuông góc", "song-song": "Song song", "cat-nhau": "Cắt nhau nhưng không vuông góc" } as const;
// Góc và đường thẳng
export default boSinh("T4-10", 360, {
  1: {
    tenGoc: (r) => { const d = r.chon([35, 50, 65, 90, 115, 130, 150, 180]); return chon(r, "Đây là góc gì?", loai(d), LG.filter((x) => x !== loai(d)).map((x) => [x]), ["So góc này với góc vuông của ê ke.", `Góc này ${d < 90 ? "bé hơn góc vuông" : d === 90 ? "khít với góc vuông của ê ke" : d < 180 ? "lớn hơn góc vuông" : "có hai cạnh thẳng hàng"}: ${loai(d).toLowerCase()}.`], { hinh: { loai: "goc", do: d } }); },
    haiDuong: (r) => { const k = r.chon(["vuong-goc", "song-song", "cat-nhau"] as const); return chon(r, "Hai đường thẳng này thế nào với nhau?", D[k], Object.values(D).filter((x) => x !== D[k]).map((x) => [x]), ["Vuông góc thì tạo góc vuông. Song song thì không bao giờ cắt nhau.", `Hai đường thẳng ${D[k].toLowerCase()}.`], { hinh: { loai: "hai-duong", kieu: k } }); },
  },
  2: {
    theoDo: (r) => { const d = r.lap(() => r.so(2, 18) * 10, (x) => x > 10); return chon(r, `Góc có số đo ${d}° là góc gì?`, loai(d), LG.filter((x) => x !== loai(d)).map((x) => [x]), [QT, `${d}° là ${loai(d).toLowerCase()}.`]); },
    gocVuong: (r) => { const bet = r.co(), t = bet ? 180 : 90, k = r.chon(bet ? [2, 3, 4, 5, 6, 9] : [2, 3, 5, 6, 9]); return raSo(r, `Một góc ${bet ? "bẹt" : "vuông"} được chia thành ${k} góc bằng nhau. Mỗi góc có số đo bao nhiêu độ?`, t / k, [[(bet ? 90 : 180) / k, `Góc ${bet ? "bẹt" : "vuông"} có số đo ${t}°.`], [t, "Đó là số đo của cả góc. Con chia tiếp nhé."], [t - k, "Chia thành các góc bằng nhau thì làm phép chia."]], [`Góc ${bet ? "bẹt" : "vuông"} có số đo ${t}°.`, `${t} : ${k} = ${t / k}`], { donVi: "độ" }); },
    cacCanh: (r) => { const ss = r.co(), i = r.so(0, 3), [c, k1, d, k2] = [0, 1, 2, 3].map((j) => ["AB", "BC", "CD", "AD"][(i + j) % 4]); return chon(r, `Trong hình chữ nhật ABCD, cạnh ${c} ${ss ? "song song" : "vuông góc"} với cạnh nào?`, ss ? `Cạnh ${d}` : `Cạnh ${k1} và cạnh ${k2}`, ss ? [[`Cạnh ${k1}`, "Hai cạnh này gặp nhau ở một đỉnh."], [`Cạnh ${k2}`, "Hai cạnh này gặp nhau ở một đỉnh."]] : [[`Cạnh ${d}`, "Hai cạnh này không gặp nhau."], [`Chỉ cạnh ${k1}`, "Con tìm thêm một cạnh nữa nhé."]], ["Vẽ hình chữ nhật rồi ghi tên các đỉnh A, B, C, D theo một vòng.", ss ? `${c} và ${d} là hai cạnh đối diện nên song song.` : `${c} vuông góc với hai cạnh kề là ${k1} và ${k2}.`]); },
  },
  3: {
    xepGoc: (r) => { const v = (x: number) => (x === 90 || x === 180 ? loai(x) : `Góc ${x}°`), d = [...r.lap(() => r.khac(2, 2, 17), (x) => !x.includes(9)).map((x) => x * 10), 90, 180].sort((a, b) => a - b); return sapXep(r, "Xếp các góc từ bé đến lớn.", d.map(v), ["Góc vuông có số đo 90°, góc bẹt có số đo 180°.", d.map(v).join("; ")]); },
    gocConLai: (r) => { const a = r.so(2, 8) * 10, bet = r.co(), t = bet ? 180 : 90; return raSo(r, `Một góc ${bet ? "bẹt" : "vuông"} được chia thành hai góc. Một góc có số đo ${a}°. Góc còn lại có số đo bao nhiêu độ?`, t - a, [[(bet ? 90 : 180) - a, `Góc ${bet ? "bẹt" : "vuông"} có số đo ${t}°.`], [a, "Hai góc này chưa chắc bằng nhau."]], [`Góc ${bet ? "bẹt" : "vuông"} có số đo ${t}°.`, `${t} − ${a} = ${t - a}`], { donVi: "độ" }); },
    dongHo: (r) => { const g = r.so(1, 11), d = Math.min(g, 12 - g) * 30; return chon(r, `Lúc ${g} giờ đúng, hai kim đồng hồ tạo thành góc gì?`, loai(d), LG.filter((x) => x !== loai(d)).map((x) => [x]), ["Nhìn hai kim như hai cạnh của góc.", d === 90 ? "Hai kim khít với góc vuông của ê ke." : d === 180 ? "Hai kim nằm trên một đường thẳng." : `Lúc 3 giờ hai kim tạo góc vuông. Lúc ${g} giờ hai kim mở ${d < 90 ? "hẹp hơn nên bé hơn" : "rộng hơn nên lớn hơn"} góc vuông${d > 90 ? ", nhưng chưa thẳng hàng" : ""}.`, `Lúc ${g} giờ, hai kim tạo thành ${loai(d).toLowerCase()}.`], { hinh: { loai: "dong-ho", gio: g, phut: 0 } }); },
  },
});
