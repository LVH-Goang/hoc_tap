import { chon, dien, raSo, dungSai, noi, boSinh } from "./cong-cu";

const TP = { tam: "Tâm", "ban-kinh": "Bán kính", "duong-kinh": "Đường kính" } as const;
// Góc vuông, trung điểm, tâm, bán kính, đường kính
export default boSinh("T3-09", 200, {
  1: {
    gocVuong: (r) => { const d = r.co(0.4) ? 90 : r.chon([30, 40, 45, 50, 60, 120, 130, 135, 140, 150]), v = d === 90; return chon(r, "Góc này là góc gì?", v ? "Góc vuông" : "Góc không vuông", [[v ? "Góc không vuông" : "Góc vuông", "So với góc của tờ giấy hoặc ê ke."]], ["Đặt góc vuông của ê ke vào để so.", v ? "Hai cạnh khít với ê ke: góc vuông." : "Hai cạnh không khít với ê ke: góc không vuông."], { hinh: { loai: "goc", do: d } }); },
    tenPhan: (r) => { const k = r.chon(["tam", "ban-kinh", "duong-kinh"] as const); return chon(r, "Phần tô đỏ trong hình tròn là gì?", TP[k], Object.values(TP).filter((x) => x !== TP[k]).map((x) => [x]), ["Tâm là điểm ở giữa. Bán kính đi từ tâm ra viền. Đường kính đi qua tâm, nối hai bên viền.", `Phần tô đỏ là ${TP[k].toLowerCase()}.`], { hinh: { loai: "ten-hinh-tron", danhDau: k } }); },
  },
  2: {
    doiBanKinh: (r) => { const b = r.so(2, 30), hoiD = r.co(), dv = r.chon(["cm", "dm", "m"]); return raSo(r, hoiD ? `Hình tròn có bán kính ${b} ${dv}. Đường kính dài bao nhiêu?` : `Hình tròn có đường kính ${b * 2} ${dv}. Bán kính dài bao nhiêu?`, hoiD ? b * 2 : b, [[hoiD ? b : b * 2, "Đường kính dài gấp 2 lần bán kính."], [hoiD ? b + 2 : b * 4, "Đường kính dài gấp 2 lần bán kính."]], ["Đường kính dài gấp 2 lần bán kính.", hoiD ? `${b} × 2 = ${b * 2} (${dv})` : `${b * 2} : 2 = ${b} (${dv})`], { donVi: dv, hinh: { loai: "hinh-tron", ghi: hoiD ? "r" : "d", so: `${hoiD ? b : b * 2} ${dv}` } }); },
    trungDiem: (r) => { const k = r.so(2, 15); return raSo(r, `M là trung điểm của đoạn thẳng AB. AB dài ${k * 2} cm. Đoạn AM dài bao nhiêu?`, k, [[k * 2, "AM chỉ là một nửa của AB."], [k * 4, "AM ngắn hơn AB nhé."]], ["Trung điểm chia đoạn thẳng thành hai phần bằng nhau.", `${k * 2} : 2 = ${k} (cm)`], { donVi: "cm", hinh: { loai: "trung-diem", dai: k * 2, donVi: "cm", tai: k } }); },
    demVuong: (r) => { const [h, n] = r.chon([["chu-nhat", 4], ["vuong", 4], ["tron", 0], ["tam-giac", 0]] as const); return raSo(r, "Hình này có mấy góc vuông?", n, [[2, "Con kiểm tra từng góc nhé."], [n === 4 ? 1 : 4, "Con kiểm tra từng góc nhé."]], ["Dùng ê ke kiểm tra từng góc.", n ? "Cả 4 góc đều vuông." : h === "tron" ? "Hình tròn không có góc nào." : "Cả 3 góc của hình này đều không vuông."], { hinh: { loai: "cac-hinh", hinh: [h] } }); },
  },
  3: {
    laTrungDiem: (r) => { const a = r.so(3, 9), dung = r.co(), b = dung ? a : a + r.so(1, 3); return dungSai(`Điểm M nằm giữa A và B, AM = ${a} cm, MB = ${b} cm. M là trung điểm của AB. Đúng hay sai?`, dung, ["M là trung điểm khi AM và MB dài bằng nhau.", `AM = ${a} cm, MB = ${b} cm, ${dung ? "bằng nhau nên đúng" : "không bằng nhau nên sai"}.`], { loai: "trung-diem", dai: a + b, donVi: "cm", tai: a }); },
    haiDoan: (r) => { const k = r.so(3, 20); return dien(`M là trung điểm của đoạn thẳng AB. AM dài ${k} cm. Đoạn AB dài bao nhiêu?`, k * 2, ["AB gồm hai đoạn bằng nhau là AM và MB.", `${k} × 2 = ${k * 2} (cm)`], { donVi: "cm", sai: [[k, "Đó mới là một nửa."]] }); },
    noiTen: (r) => noi(r, "Nối tên với cách hiểu đúng.", r.xao([["Tâm", "Điểm chính giữa hình tròn"], ["Bán kính", "Nối tâm với một điểm trên viền"], ["Đường kính", "Đi qua tâm, nối hai điểm trên viền"]] as const), ["Nhớ lại hình vẽ trong bài giảng.", "Đường kính đi qua tâm và dài gấp 2 lần bán kính."]),
    nuaHinh: (r) => { const b = r.so(15, 35); return raSo(r, `Một bánh xe hình tròn có đường kính ${b * 2} cm. Từ tâm ra đến viền bánh xe dài bao nhiêu xăng-ti-mét?`, b, [[b * 2, "Đó là đường kính."], [b * 4, "Từ tâm ra viền ngắn hơn đường kính."]], ["Từ tâm ra viền là bán kính, bằng một nửa đường kính.", `${b * 2} : 2 = ${b} (cm)`], { donVi: "cm" }); },
  },
});
