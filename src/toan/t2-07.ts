import { chon, dien, raSo, noi, boSinh } from "./cong-cu";

const T: Record<string, string> = { "tu-giac": "Hình tứ giác", "tam-giac": "Hình tam giác", tron: "Hình tròn", tru: "Khối trụ", cau: "Khối cầu", "lap-phuong": "Khối lập phương" };
const DD: Record<string, string> = { "tu-giac": "Hình có 4 cạnh là hình tứ giác.", "tam-giac": "Hình có 3 cạnh là hình tam giác.", tron: "Hình tròn không có cạnh thẳng nào.", tru: "Khối trụ có hai đáy tròn như lon nước.", cau: "Khối cầu tròn như quả bóng.", "lap-phuong": "Khối lập phương có các mặt là hình vuông." };
const thuong = (s: string) => s[0].toLowerCase() + s.slice(1);
// Hình học: điểm, đoạn thẳng, đường gấp khúc, tứ giác, khối trụ, khối cầu
export default boSinh("T2-07", 100, {
  1: {
    ten: (r) => { const phang = r.co(), n = phang ? ["tu-giac", "tam-giac", "tron"] : ["tru", "cau", "lap-phuong"], h = r.chon(n); return chon(r, `Đây là ${phang ? "hình" : "khối"} gì?`, T[h], n.filter((x) => x !== h).map((x) => [T[x], DD[x]]), [phang ? "Đếm số cạnh của hình." : "Khối này giống đồ vật nào quen thuộc?", DD[h]], { hinh: { loai: "cac-hinh", hinh: [h] } }); },
    demDoan: (r) => { const n = r.so(2, 4), doan = Array.from({ length: n }, () => r.so(2, 9)); return raSo(r, `Đường gấp khúc ${"ABCDE".slice(0, n + 1)} gồm mấy đoạn thẳng?`, n, [[n + 1, "Con vừa đếm số điểm. Hãy đếm số đoạn thẳng."]], ["Mỗi đoạn thẳng nối hai điểm liền nhau.", `Có ${n} đoạn thẳng.`], { hinh: { loai: "gap-khuc", doan, donVi: "cm" } }); },
  },
  2: {
    doDai: (r) => { const n = r.so(2, 3), doan = Array.from({ length: n }, () => r.so(2, 9)), k = doan.reduce((a, b) => a + b); return raSo(r, "Đường gấp khúc dài bao nhiêu?", k, [[k - doan[n - 1], "Con còn thiếu một đoạn."], [k + 10, "Con cộng lại nhé."]], ["Cộng độ dài tất cả các đoạn thẳng.", `${doan.join(" + ")} = ${k} (cm)`], { donVi: "cm", hinh: { loai: "gap-khuc", doan, donVi: "cm" } }); },
    dem: (r) => { const n = ["tu-giac", "tam-giac", "tron"], h = r.chon(n), k = r.so(1, 4), ds = r.xao([...Array<string>(k).fill(h), ...Array.from({ length: 6 - k }, () => r.chon(n.filter((x) => x !== h)))]); return raSo(r, `Có mấy ${thuong(T[h])}?`, k, [[6, "Con chỉ đếm đúng loại hình được hỏi."]], [DD[h], `Có ${k} ${thuong(T[h])}.`], { hinh: { loai: "cac-hinh", hinh: ds } }); },
    demKhoi: (r) => { const n = ["tru", "cau", "lap-phuong"], h = r.chon(n), k = r.so(1, 4), ds = r.xao([...Array<string>(k).fill(h), ...Array.from({ length: 6 - k }, () => r.chon(n.filter((x) => x !== h)))]); return raSo(r, `Có mấy ${thuong(T[h])}?`, k, [[6, "Con chỉ đếm đúng loại khối được hỏi."]], [DD[h], `Có ${k} ${thuong(T[h])}.`], { hinh: { loai: "cac-hinh", hinh: ds } }); },
  },
  3: {
    doVat: (r) => { const ds = [r.chon([["Quả bóng đá", "Khối cầu"], ["Viên bi", "Khối cầu"], ["Quả địa cầu", "Khối cầu"]] as const), r.chon([["Lon nước ngọt", "Khối trụ"], ["Hộp sữa bột", "Khối trụ"], ["Cuộn giấy", "Khối trụ"]] as const), r.chon([["Con xúc xắc", "Khối lập phương"], ["Khối ru-bích", "Khối lập phương"]] as const)]; return noi(r, "Nối đồ vật với khối giống nó.", r.xao(ds), ["Vật nào tròn như quả bóng? Vật nào có hai đáy tròn? Vật nào có các mặt vuông?", ds.map(([a, b]) => `${a}: ${thuong(b)}`).join("; ")]); },
    doanThieu: (r) => { const a = r.so(5, 30), b = r.so(5, 30), k = a + b; return dien(`Đường gấp khúc ABC dài ${k} cm. Đoạn AB dài ${a} cm. Đoạn BC dài bao nhiêu?`, b, ["Đường gấp khúc gồm đoạn AB và đoạn BC. Lấy độ dài cả đường gấp khúc trừ đi đoạn AB.", `${k} − ${a} = ${b} (cm)`], { donVi: "cm", sai: [[k + a, "Con làm phép trừ nhé."]] }); },
    bangNhau: (r) => { const a = r.chon([2, 5]), n = r.so(3, 4); return raSo(r, `Đường gấp khúc gồm ${n} đoạn thẳng, mỗi đoạn dài ${a} cm. Đường gấp khúc dài bao nhiêu?`, a * n, [[a + n, "Mỗi đoạn đều dài như nhau, con làm phép nhân."]], [`${a} được lấy ${n} lần.`, `${a} × ${n} = ${a * n} (cm)`], { donVi: "cm", hinh: { loai: "gap-khuc", doan: Array<number>(n).fill(a), donVi: "cm" } }); },
  },
});
