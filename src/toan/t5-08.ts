import { tp, dien, raSo, boSinh } from "./cong-cu";

const nua = (n: number) => tp(n * 5, 1);
// Diện tích tam giác, hình thang, hình tròn
export default boSinh("T5-08", 1000000, {
  1: {
    tamGiac: (r) => { const a = r.so(4, 20), h = r.so(3, 15), d = r.chon(["cm", "dm", "m"]); return raSo(r, `Hình tam giác có đáy ${a} ${d}, chiều cao ${h} ${d}. Diện tích là bao nhiêu?`, nua(a * h), [[a * h, "Con quên chia cho 2."], [a + h, "Đáy nhân chiều cao, không cộng."]], ["Diện tích tam giác bằng đáy nhân chiều cao rồi chia 2.", `${a} × ${h} : 2 = ${nua(a * h)} (${d}²)`], { donVi: `${d}²`, hinh: { loai: "tam-giac", day: `${a} ${d}`, cao: `${h} ${d}` } }); },
    thang: (r) => { const b = r.so(3, 12), a = r.so(b + 2, 20), h = r.so(2, 12); return raSo(r, `Hình thang có đáy lớn ${a} cm, đáy bé ${b} cm, chiều cao ${h} cm. Diện tích là bao nhiêu?`, nua((a + b) * h), [[(a + b) * h, "Con quên chia cho 2."], [nua(a * h), "Con cộng hai đáy trước nhé."]], ["Cộng hai đáy, nhân chiều cao, rồi chia 2.", `(${a} + ${b}) × ${h} : 2 = ${nua((a + b) * h)} (cm²)`], { donVi: "cm²", hinh: { loai: "hinh-thang", lon: `${a} cm`, be: `${b} cm`, cao: `${h} cm` } }); },
  },
  2: {
    tron: (r) => { const b = r.so(2, 10); return raSo(r, `Hình tròn có bán kính ${b} cm. Diện tích là bao nhiêu? (Dùng 3,14)`, tp(b * b * 314, 2), [[tp(b * 2 * 314, 2), "Đó là chu vi. Diện tích là bán kính nhân bán kính nhân 3,14."], [tp(b * 314, 2), "Bán kính phải nhân với chính nó."]], ["Lấy bán kính nhân bán kính rồi nhân 3,14.", `${b} × ${b} × 3,14 = ${tp(b * b * 314, 2)} (cm²)`], { donVi: "cm²", hinh: { loai: "hinh-tron", ghi: "r", so: `${b} cm` } }); },
    tamGiacTP: (r) => { const a = r.lap(() => r.so(15, 99), (x) => x % 10 !== 0), h = r.so(2, 12); return raSo(r, `Hình tam giác có đáy ${tp(a, 1)} m, chiều cao ${h} m. Diện tích là bao nhiêu?`, tp(a * h * 5, 2), [[tp(a * h, 1), "Con quên chia cho 2."]], ["Đáy nhân chiều cao rồi chia 2.", `${tp(a, 1)} × ${h} : 2 = ${tp(a * h * 5, 2)} (m²)`], { donVi: "m²", hinh: { loai: "tam-giac", day: `${tp(a, 1)} m`, cao: `${h} m` } }); },
    tronD: (r) => { const b = r.so(2, 10); return raSo(r, `Hình tròn có đường kính ${b * 2} cm. Diện tích là bao nhiêu? (Dùng 3,14)`, tp(b * b * 314, 2), [[tp(4 * b * b * 314, 2), "Con tìm bán kính trước nhé."], [tp(b * 2 * 314, 2), "Đó là chu vi."]], ["Lấy đường kính chia 2 để có bán kính.", `${b * 2} : 2 = ${b} (cm)`, `${b} × ${b} × 3,14 = ${tp(b * b * 314, 2)} (cm²)`], { donVi: "cm²", hinh: { loai: "hinh-tron", ghi: "d", so: `${b * 2} cm` } }); },
  },
  3: {
    timCao: (r) => { const a = r.so(4, 20), h = r.so(3, 15), s = a * h; return dien(`Hình tam giác có diện tích ${nua(s)} cm², đáy ${a} cm. Chiều cao là bao nhiêu?`, h, ["Chiều cao bằng diện tích nhân 2 rồi chia cho đáy.", `${nua(s)} × 2 : ${a} = ${h} (cm)`], { donVi: "cm", sai: [[nua(h), "Con nhân 2 trước khi chia nhé."]] }); },
    conLai: (r) => { const b = r.so(2, 5), w = r.so(b * 2 + 1, 15), d = r.so(w + 1, 20), s = d * w * 100 - b * b * 314; return raSo(r, `Mảnh vườn hình chữ nhật dài ${d} m, rộng ${w} m. Giữa vườn có ao hình tròn bán kính ${b} m. Diện tích phần đất còn lại là bao nhiêu? (Dùng 3,14)`, tp(s, 2), [[d * w, "Con trừ đi diện tích ao nhé."], [tp(b * b * 314, 2), "Đó là diện tích ao."]], ["Tính diện tích vườn và diện tích ao, rồi trừ.", `${d} × ${w} = ${d * w} (m²); ${b} × ${b} × 3,14 = ${tp(b * b * 314, 2)} (m²)`, `${d * w} − ${tp(b * b * 314, 2)} = ${tp(s, 2)} (m²)`], { donVi: "m²" }); },
    thangVan: (r) => { const b = r.so(10, 40), h = r.so(8, 30), k = r.so(5, 20), a = b + k; return raSo(r, `Thửa ruộng hình thang có đáy bé ${b} m, đáy lớn hơn đáy bé ${k} m, chiều cao ${h} m. Diện tích là bao nhiêu?`, nua((a + b) * h), [[(a + b) * h, "Con quên chia cho 2."], [nua((b + k) * h), "Con tìm đáy lớn rồi cộng cả hai đáy."]], ["Tìm đáy lớn trước.", `${b} + ${k} = ${a} (m)`, `(${a} + ${b}) × ${h} : 2 = ${nua((a + b) * h)} (m²)`], { donVi: "m²" }); },
  },
});
