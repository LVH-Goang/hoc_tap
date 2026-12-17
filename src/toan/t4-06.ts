import { ghiSoDo } from "./buoc-tinh";
import { vs, type May, raSo, boSinh, haiTen } from "./cong-cu";

const so = (r: May, tu: number, den: number) => { const be = r.so(tu, den), hieu = r.so(2, Math.max(4, Math.floor(den / 2))); return { be, hieu, lon: be + hieu, tong: be * 2 + hieu }; };
const giai = (r: May, de: string, x: ReturnType<typeof so>, lon: boolean, donVi?: string, nhan: [string, string] = ["Số lớn", "Số bé"], vat?: string) => raSo(r, de, lon ? x.lon : x.be, [[lon ? x.be : x.lon, nhan[0] === "Số lớn" ? `Đó là ${lon ? "số bé" : "số lớn"}.` : "Con xem lại đề hỏi bên nào nhé."], [x.tong - x.hieu, "Con nhớ chia cho 2."], [x.tong + x.hieu, "Con nhớ chia cho 2."]],
  [lon ? "Số lớn = (tổng + hiệu) : 2." : "Số bé = (tổng − hiệu) : 2.", `(${vs(x.tong)} ${lon ? "+" : "−"} ${x.hieu}) : 2 = ${vs(lon ? x.lon : x.be)}${donVi ? ` (${donVi})` : ""}`],
  { donVi, hinh: { loai: "so-do", dong: [{ ten: nhan[1], phan: 1 }, { ten: nhan[0], phan: 1, them: vs(x.hieu) }], ghi: ghiSoDo("Tổng", x.tong, donVi, vat) } });
// Tìm hai số khi biết tổng và hiệu
export default boSinh("T4-06", 100000, {
  1: { tim: (r) => { const x = so(r, 5, 40), lon = r.co(); return giai(r, `Tổng hai số là ${x.tong}, hiệu hai số là ${x.hieu}. Số ${lon ? "lớn" : "bé"} là bao nhiêu?`, x, lon); } },
  2: {
    timLon: (r) => { const x = so(r, 50, 900), lon = r.co(); return giai(r, `Tổng hai số là ${vs(x.tong)}, hiệu hai số là ${x.hieu}. Số ${lon ? "lớn" : "bé"} là bao nhiêu?`, x, lon); },
    loiVan: (r) => {
      const x = so(r, 12, 60), lon = r.co(), [t, u] = haiTen(r);
      const [de, dv, n, vat] = r.chon([
        [`Tủ sách của lớp có ${x.tong} quyển truyện và sách khoa học. Truyện nhiều hơn sách khoa học ${x.hieu} quyển. Có bao nhiêu quyển ${lon ? "truyện" : "sách khoa học"}?`, "quyển", ["Truyện", "Khoa học"]],
        [`${t} và ${u} có ${x.tong} viên bi. ${t} nhiều hơn ${u} ${x.hieu} viên. ${lon ? t : u} có bao nhiêu viên bi?`, "viên", [t, u]],
        [`Hai thùng có ${x.tong} lít dầu. Thùng to nhiều hơn thùng nhỏ ${x.hieu} lít. Thùng ${lon ? "to" : "nhỏ"} có bao nhiêu lít dầu?`, "lít", ["To", "Nhỏ"], "dầu"],
        [`Một trại nuôi ${x.tong} con gà và vịt. Gà nhiều hơn vịt ${x.hieu} con. Có bao nhiêu con ${lon ? "gà" : "vịt"}?`, "con", ["Gà", "Vịt"]],
        [`Hai đội trồng được ${x.tong} cây. Đội Một trồng nhiều hơn đội Hai ${x.hieu} cây. Đội ${lon ? "Một" : "Hai"} trồng bao nhiêu cây?`, "cây", ["Đội Một", "Đội Hai"]],
        [`Hai tấm vải dài tất cả ${x.tong} m. Tấm xanh dài hơn tấm vàng ${x.hieu} m. Tấm ${lon ? "xanh" : "vàng"} dài bao nhiêu?`, "m", ["Xanh", "Vàng"], "vải"],
      ] as [string, string, [string, string], string?][]);
      return giai(r, de, x, lon, dv, n, vat);
    },
  },
  3: {
    nuaChuVi: (r) => { const x = so(r, 5, 40), lon = r.co(); return raSo(r, `Hình chữ nhật có chu vi ${x.tong * 2} m. Chiều dài hơn chiều rộng ${x.hieu} m. Chiều ${lon ? "dài" : "rộng"} là bao nhiêu?`, lon ? x.lon : x.be, [[x.tong + (lon ? x.hieu : -x.hieu), "Con nhớ chia cho 2."], [lon ? x.be : x.lon, "Con xem đề hỏi chiều nào nhé."]], ["Nửa chu vi là tổng của chiều dài và chiều rộng.", `Nửa chu vi: ${x.tong * 2} : 2 = ${x.tong} (m)`, `(${x.tong} ${lon ? "+" : "−"} ${x.hieu}) : 2 = ${lon ? x.lon : x.be} (m)`], { donVi: "m" }); },
    tuTBC: (r) => { const x = r.lap(() => so(r, 20, 200), (y) => y.tong % 2 === 0), lon = r.co(); return raSo(r, `Trung bình cộng của hai số là ${x.tong / 2}. Số lớn hơn số bé ${x.hieu} đơn vị. Số ${lon ? "lớn" : "bé"} là bao nhiêu?`, lon ? x.lon : x.be, [[lon ? x.be : x.lon, "Con xem đề hỏi số nào nhé."], [x.tong / 2 + (lon ? x.hieu : -x.hieu), "Con tìm tổng hai số trước."]], ["Tổng hai số bằng trung bình cộng nhân 2.", `Tổng: ${x.tong / 2} × 2 = ${x.tong}`, `(${x.tong} ${lon ? "+" : "−"} ${x.hieu}) : 2 = ${lon ? x.lon : x.be}`]); },
  },
});
