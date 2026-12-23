import { boSinh, chon, dien, raSo, vs, type May } from "./cong-cu";

const canh = (r: May, tu = 3, den = 15) => { const rong = r.so(tu, den - 1); return { rong, dai: r.so(rong + 1, den) }; };
const CV = "Chu vi là độ dài đường viền quanh hình.";
const DT = "Diện tích là phần bề mặt bên trong hình.";

// Chu vi và diện tích hình chữ nhật, hình vuông; đơn vị diện tích cm²
export default boSinh("T3-10", 10000, {
  1: {
    chuViCN: (r) => {
      const { dai, rong } = canh(r), kq = (dai + rong) * 2;
      return raSo(r, `Hình chữ nhật có chiều dài ${dai} cm, chiều rộng ${rong} cm. Chu vi hình chữ nhật là bao nhiêu?`, kq,
        [[dai * rong, "Con vừa tính diện tích. Chu vi là độ dài đường viền."], [dai + rong, "Con mới cộng hai cạnh. Hình chữ nhật có bốn cạnh."]],
        ["Con thử đi một vòng quanh hình: đi qua những cạnh nào?", `${CV} Lấy chiều dài cộng chiều rộng rồi nhân với 2.`, `(${dai} + ${rong}) × 2 = ${kq} (cm)`], { donVi: "cm", hinh: { loai: "chu-nhat", dai, rong, donVi: "cm" } });
    },
    chuViHV: (r) => {
      const a = r.so(3, 25), kq = a * 4;
      return raSo(r, `Hình vuông có cạnh ${a} cm. Chu vi hình vuông là bao nhiêu?`, kq,
        [[a * a, "Con vừa tính diện tích. Chu vi là độ dài đường viền."], [a * 2, "Hình vuông có bốn cạnh bằng nhau, con mới tính hai cạnh."]],
        ["Con thử đi một vòng quanh hình vuông: đi qua mấy cạnh?", `${CV} Hình vuông có 4 cạnh bằng nhau nên lấy cạnh nhân với 4.`, `${a} × 4 = ${kq} (cm)`], { donVi: "cm", hinh: { loai: "chu-nhat", dai: a, rong: a, donVi: "cm" } });
    },
    demO: (r) => {
      const rong = r.so(2, 5), dai = r.so(rong, 8), kq = dai * rong;
      return raSo(r, "Mỗi ô vuông có diện tích 1 cm². Diện tích cả hình là bao nhiêu?", kq,
        [[(dai + rong) * 2, "Con vừa tính chu vi. Hãy đếm số ô vuông bên trong."], [dai + rong, "Con đếm tất cả các ô nhé."], [kq - dai, "Con đếm thiếu một hàng rồi."]],
        ["Cả hình gồm bao nhiêu ô vuông 1 cm²? Con tìm cách đếm cho nhanh mà không sót.", "Đếm số ô ở một hàng rồi nhân với số hàng.", `${dai} × ${rong} = ${kq} (cm²)`], { donVi: "cm²", hinh: { loai: "chu-nhat", dai, rong, donVi: "cm", luoi: true } });
    },
  },
  2: {
    dienTichCN: (r) => {
      const { dai, rong } = canh(r, 3, 10), kq = dai * rong;
      return raSo(r, `Hình chữ nhật có chiều dài ${dai} cm, chiều rộng ${rong} cm. Diện tích hình chữ nhật là bao nhiêu?`, kq,
        [[(dai + rong) * 2, "Con vừa tính chu vi. Diện tích là chiều dài nhân chiều rộng."], [dai + rong, "Con mới cộng hai cạnh. Diện tích là phần bên trong hình."]],
        ["Nếu lát kín hình bằng các ô vuông 1 cm² thì cần bao nhiêu ô?", `${DT} Lấy chiều dài nhân với chiều rộng.`, `${dai} × ${rong} = ${kq} (cm²)`], { donVi: "cm²", hinh: { loai: "chu-nhat", dai, rong, donVi: "cm" } });
    },
    dienTichHV: (r) => {
      const a = r.lap(() => r.so(3, 10), (x) => x !== 4), kq = a * a;
      return raSo(r, `Hình vuông có cạnh ${a} cm. Diện tích hình vuông là bao nhiêu?`, kq,
        [[a * 4, "Con vừa tính chu vi. Diện tích là phần bên trong hình."], [a * 2, "Con mới tính hai cạnh. Diện tích là phần bên trong hình."]],
        ["Nếu lát kín hình vuông bằng các ô 1 cm² thì có mấy hàng, mỗi hàng mấy ô?", `${DT} Lấy cạnh nhân với cạnh.`, `${a} × ${a} = ${kq} (cm²)`], { donVi: "cm²", hinh: { loai: "chu-nhat", dai: a, rong: a, donVi: "cm" } });
    },
    nuaChuVi: (r) => {
      const [vat, dv, tu, den] = r.chon([["Khung ảnh", "cm", 10, 30], ["Mảnh vườn", "m", 5, 30], ["Tấm bìa", "cm", 5, 30], ["Sân bóng mini", "m", 15, 42]] as const);
      const { dai, rong } = canh(r, tu, den), kq = (dai + rong) * 2;
      return raSo(r, `${vat} hình chữ nhật có chiều dài ${dai} ${dv}, chiều rộng ${rong} ${dv}. Đường viền quanh ${vat.toLowerCase()} dài bao nhiêu?`, kq,
        [[dai + rong, "Con mới đi được nửa vòng. Phải đủ bốn cạnh nhé."], [dai * rong, "Đường viền là chu vi, không phải diện tích."]],
        ["Đường viền đi qua những cạnh nào của hình?", "Đường viền quanh hình chính là chu vi.", `(${dai} + ${rong}) × 2 = ${kq} (${dv})`], { donVi: dv, hinh: { loai: "chu-nhat", dai, rong, donVi: dv } });
    },
  },
  3: {
    canhTuChuVi: (r) => {
      const a = r.so(3, 30);
      return raSo(r, `Một hình vuông có chu vi ${a * 4} cm. Cạnh hình vuông dài bao nhiêu?`, a,
        [[a * 2, "Con thử tính chu vi với cạnh đó xem có đúng như đề không."], [a * 4, "Đó là chu vi rồi. Con tìm độ dài một cạnh."]],
        ["Chu vi hình vuông gồm mấy đoạn dài bằng nhau?", "Chu vi hình vuông bằng cạnh nhân 4, nên cạnh bằng chu vi chia 4.", `${a * 4} : 4 = ${a} (cm)`], { donVi: "cm" });
    },
    rongTuDienTich: (r) => {
      const rong = r.so(2, 9), dai = r.so(rong + 1, 12), s = dai * rong;
      return dien(`Hình chữ nhật có diện tích ${s} cm², chiều rộng ${rong} cm. Chiều dài là bao nhiêu?`, dai,
        ["Diện tích hình chữ nhật được tính từ hai cạnh thế nào? Con thử nghĩ ngược lại.", "Diện tích bằng chiều dài nhân chiều rộng. Muốn tìm chiều dài, lấy diện tích chia cho chiều rộng.", `${s} : ${rong} = ${dai} (cm)`],
        { donVi: "cm", sai: [[s - rong, "Con thử tính diện tích với chiều dài đó xem có đúng như đề không."]] });
    },
    gapDoi: (r) => {
      // bỏ 3 × 6 vì chu vi và diện tích cùng là 18
      const [rong, k] = r.lap(() => [r.so(3, 9), r.so(2, 3)], ([x, y]) => x !== 3 || y !== 2), dai = rong * k, kq = dai * rong;
      return raSo(r, `Hình chữ nhật có chiều rộng ${rong} cm, chiều dài gấp ${k} lần chiều rộng. Diện tích hình chữ nhật là bao nhiêu?`, kq,
        [[(dai + rong) * 2, "Con vừa tính chu vi rồi."], [rong * k, "Đó mới là chiều dài. Con tính tiếp diện tích nhé."]],
        ["Muốn tính diện tích con cần biết những độ dài nào? Đề đã cho đủ chưa?", "Tìm chiều dài trước, rồi mới tính diện tích.", `Chiều dài: ${rong} × ${k} = ${dai} (cm)`, `Diện tích: ${dai} × ${rong} = ${kq} (cm²)`], { donVi: "cm²" });
    },
    chonCachTinh: (r) => {
      // bỏ 3 × 6 (chu vi và diện tích cùng là 18) và chiều rộng 4 (trùng với phép nhân 4)
      const { dai, rong } = r.lap(() => canh(r, 3, 12), (c) => c.rong !== 4 && c.dai * c.rong !== (c.dai + c.rong) * 2);
      const cv = r.co();
      return chon(r, `Hình chữ nhật có chiều dài ${dai} cm, chiều rộng ${rong} cm. Phép tính nào cho ta ${cv ? "chu vi" : "diện tích"} hình đó?`, cv ? `(${dai} + ${rong}) × 2` : `${dai} × ${rong}`,
        [[cv ? `${dai} × ${rong}` : `(${dai} + ${rong}) × 2`, cv ? "Phép này cho diện tích." : "Phép này cho chu vi."], [`${dai} + ${rong}`, "Phép này mới cộng được hai cạnh."], [`${vs(dai)} × 4`, "Nhân 4 chỉ dùng cho chu vi hình vuông."]],
        ["Đề hỏi đường viền quanh hình hay phần bên trong hình?", cv ? `${CV} Cộng hai cạnh rồi nhân 2.` : `${DT} Nhân hai cạnh với nhau.`, cv ? `Chu vi: (${dai} + ${rong}) × 2` : `Diện tích: ${dai} × ${rong}`], { hinh: { loai: "chu-nhat", dai, rong, donVi: "cm" } });
    },
  },
});
