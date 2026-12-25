// Máy kiểm tra 9 bài Toán phần mở rộng (mục B2b): câu viết tay, cố ý làm sai rồi xem máy có báo đúng loại lỗi không.
import { describe, expect, it } from "vitest";
import { bang, q } from "../scripts/kiem-tra/dai-so";
import { gapO, thanhLapPhuong } from "../scripts/kiem-tra/khoi";
import { kiemTraCau } from "../scripts/kiem-tra/kiem-cau";
import { bamMay, tachPhim } from "../scripts/kiem-tra/may-tinh";
import { chamGiaiToan } from "../src/luyen-tap/cham-tu-luan";
import { gap as gapThu, hinhSauO, viSaoDoi } from "../src/toan/t5-15";
import t517 from "../src/toan/t5-17";

type Tho = Record<string, unknown>;
const N = "\u00a0";
const goc = { id: "x", mucDo: 1, trangThai: "cho-duyet", giaiThich: ["Con đọc kĩ đề nhé.", "Làm xong con kiểm tra lại."] };
const so = (maBai: string, mau: string, de: string, dapAn: string, them: Tho = {}): Tho => ({ ...goc, maBai, mau, dang: "dien-so", de, dapAn, kieuSo: dapAn.includes("{") ? "phan-so" : "nguyen", ...them });
const chon = (maBai: string, mau: string, de: string, luaChon: string[], dapAn: string, them: Tho = {}): Tho => ({ ...goc, maBai, mau, dang: "chon", de, luaChon, dapAn, ...them });
const ds = (maBai: string, mau: string, de: string, dapAn: boolean, them: Tho = {}): Tho => ({ ...goc, maBai, mau, dang: "dung-sai", de, dapAn, ...them });
const loi = (c: Tho, doi: Tho = {}) => kiemTraCau({ ...c, ...doi }).join("\n");
const bangSo = (cot: string[], ...hang: [string, string][]) => ({ loai: "bang", cot, hang });

const CHU_T: [number, number][] = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [1, 3]]; // chữ thập
const HAI_BA: [number, number][] = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]];
const GAP = "Gấp hình này theo các nét đứt thì được một hình lập phương. Đúng hay sai?";

const ghiQua = so("T2-12", "demDanhSach", "Các bạn trong tổ ghi loại quả mình thích: cam, táo, cam, ổi, cam, táo. Có mấy bạn thích quả cam?", "3");
const tuGhi = ds("T2-12", "kiemTraGhi", "Mỗi khung vẽ số quả táo của một bạn, từ trên xuống: Lan, Nam, Mai. Tú ghi lại: Lan 4, Nam 7, Mai 5. Tú ghi đúng cả ba số. Đúng hay sai?", true, { hinh: { loai: "dem-vat", vat: "tao", nhom: [4, 7, 5] } });
const canhBang = so("T3-14", "canhBang", "Khối hộp chữ nhật trong hình có mấy cạnh dài 3 cm?", "8", { hinh: { loai: "hop", dai: "3 cm", rong: "3 cm", cao: "7 cm" } });
const matTruoc = chon("T3-14", "matCuaHop", "Khối hộp chữ nhật có chiều dài 9 cm, chiều rộng 5 cm, chiều cao 4 cm. Mặt trước là hình chữ nhật có chiều dài và chiều rộng là bao nhiêu?", ["9 cm và 4 cm", "9 cm và 5 cm", "5 cm và 4 cm"], "9 cm và 4 cm", { hinh: { loai: "hop", dai: "9 cm", rong: "5 cm", cao: "4 cm" } });
const phanCua = so("T4-15", "tinh", "{4/5} của 15 là bao nhiêu?", "12");
const docTruyen = so("T4-15", "loiVan", "Quyển truyện có 120 trang. Minh đã đọc {3/4} số trang. Minh đã đọc bao nhiêu trang?", "90", { donVi: "trang" });
const rut = so("T4-16", "xuoi", "3 hộp bút chì màu như nhau có 36 chiếc. 5 hộp như thế có bao nhiêu chiếc bút chì màu?", "60", { donVi: "chiếc" });
const rutNguoc = so("T4-16", "nguoc", "3 hộp bút chì màu như nhau có 36 chiếc. 60 chiếc thì xếp đầy được mấy hộp như thế?", "5", { donVi: "hộp" });
const buocDau = chon("T4-16", "buocDau", "3 hộp bút chì màu như nhau có 36 chiếc. 60 chiếc thì xếp đầy được mấy hộp như thế? Bước đầu tiên con làm phép tính nào?", ["36 : 3", "36 × 3", "60 : 3", "36 + 3"], "36 : 3");
const XU = "Lan tung nhiều lần một đồng xu có mặt N và mặt S";
const bangXu = bangSo(["Mặt xuất hiện", "Số lần"], ["Mặt N", "9"], ["Mặt S", "13"]);
const conLai = so("T4-17", "conLai", `${XU}, tất cả 22 lần. Trong bảng, số lần mặt S xuất hiện bị che. Số đó là bao nhiêu?`, "13", { donVi: "lần", hinh: bangSo(["Mặt xuất hiện", "Số lần"], ["Mặt N", "9"], ["Mặt S", "?"]) });
const gap = ds("T5-15", "gapKho", GAP, true, { hinh: { loai: "khai-trien", o: CHU_T } });
const doiDien = chon("T5-15", "matDoiDien", "Gấp hình này thành hình lập phương. Mặt đối diện với ô 1 là ô nào?", ["Ô 2", "Ô 3", "Ô 4", "Ô 5"], "Ô 5", { hinh: { loai: "khai-trien", o: CHU_T } });
const doVat = chon("T5-15", "doVat", "Đồ vật nào có dạng hình trụ?", ["Lon nước ngọt", "Viên bi", "Bao diêm", "Con xúc xắc"], "Lon nước ngọt");
const nhanTruoc = chon("T5-16", "nhanTruoc", "Muốn tính 31 + 152 × 22, con bấm các phím theo thứ tự nào để máy nào cũng ra kết quả đúng?", ["152 × 22 = + 31 =", "31 + 152 = × 22 =", "31 × 22 = + 152 ="], "152 × 22 = + 31 =");
const hopLi = ds("T5-16", "hopLi", "Lan dùng máy tính để tính 60,1 × 1,9. Màn hình hiện 114,19. Ước lượng cho thấy kết quả này hợp lý. Đúng hay sai?", true);
const congGio = chon("T5-17", "congNho", "Tính:\n2 giờ 45 phút + 1 giờ 30 phút = ?", ["4 giờ 15 phút", "3 giờ 15 phút", "3 giờ 45 phút"], "4 giờ 15 phút");
const mayAo = chon("T5-17", "vanNhanChia", "Cô thợ may xong 3 chiếc áo như nhau hết 4 giờ 15 phút. Trung bình may một chiếc áo hết bao nhiêu thời gian?", ["1 giờ 25 phút", "1 giờ 5 phút", "1 giờ 15 phút"], "1 giờ 25 phút");
const tiSo = so("T5-18", "tinhTong", `${XU} rồi ghi kết quả vào bảng. Tỉ số của số lần mặt S xuất hiện và tổng số lần tung là phân số nào?`, "{13/22}", { hinh: bangXu });

const TOT = { ghiQua, tuGhi, canhBang, matTruoc, phanCua, docTruyen, rut, rutNguoc, buocDau, conLai, gap, doiDien, doVat, nhanTruoc, hopLi, congGio, mayAo, tiSo };

describe("câu tốt thì máy không kêu", () => { it.each(Object.entries(TOT))("%s", (_, c) => { expect(kiemTraCau(c)).toEqual([]); }); });

describe("sai đáp án", () => {
  it.each<[string, Tho, unknown]>([
    ["T2-12 đếm nhầm loại", ghiQua, "2"], ["T2-12 ghi đúng mà bảo sai", tuGhi, false], ["T3-14 quên chiều thứ hai", canhBang, "4"], ["T3-14 nhầm mặt", matTruoc, "9 cm và 5 cm"],
    ["T4-15 chưa nhân tử số", phanCua, "3"], ["T4-15 phần còn lại", docTruyen, "30"], ["T4-16 mới tìm một phần", rut, "12"], ["T4-16 hỏi số phần", rutNguoc, "12"], ["T4-16 nhân thay chia", buocDau, "36 × 3"],
    ["T4-17 quên trừ", conLai, "22"], ["T5-15 gấp được mà bảo không", gap, false], ["T5-15 ô kề", doiDien, "Ô 3"], ["T5-15 đồ vật", doVat, "Viên bi"], ["T5-16 bấm cộng trước", nhanTruoc, "31 + 152 = × 22 ="],
    ["T5-16 kết quả hợp lí", hopLi, false], ["T5-17 quên nhớ 1 giờ", congGio, "3 giờ 15 phút"], ["T5-17 chia sót phần dư", mayAo, "1 giờ 5 phút"], ["T5-18 mẫu là số lần còn lại", tiSo, "{13/9}"],
  ])("%s", (_, c, dapAn) => { expect(loi(c, { dapAn })).toContain("SAI ĐÁP ÁN"); });
  it("đề hoặc hình đổi mà đáp án giữ nguyên", () => {
    expect(loi(tuGhi, { hinh: { loai: "dem-vat", vat: "tao", nhom: [4, 6, 5] } })).toContain("SAI ĐÁP ÁN");
    expect(loi(gap, { hinh: { loai: "khai-trien", o: HAI_BA } })).toContain("SAI ĐÁP ÁN");
    expect(loi(hopLi, { de: String(hopLi.de).replace("114,19", "11,419") })).toContain("SAI ĐÁP ÁN");
    expect(loi(tiSo, { hinh: bangSo(["Mặt xuất hiện", "Số lần"], ["Mặt N", "8"], ["Mặt S", "13"]) })).toContain("SAI ĐÁP ÁN");
  });
});

describe("phương án sai mà cũng đúng", () => {
  it("T3-14: mặt khối lập phương vừa là hình vuông vừa là hình chữ nhật", () => {
    const c = chon("T3-14", "matHinhGi", "Các mặt của khối lập phương đều là hình gì?", ["Hình vuông", "Hình tròn", "Hình tam giác"], "Hình vuông", { hinh: { loai: "cac-hinh", hinh: ["lap-phuong"] } });
    expect(loi(c)).toBe(""); expect(loi(c, { luaChon: ["Hình vuông", "Hình tròn", "Hình chữ nhật"] })).toContain("2 lựa chọn");
  });
  it("T4-16: lấy số chiếc nhân số hộp trước rồi mới chia cũng ra đáp số", () => {
    const de = "3 hộp bút chì màu như nhau có 36 chiếc. 5 hộp như thế có bao nhiêu chiếc bút chì màu? Bước đầu tiên con làm phép tính nào?", luaChon = ["36 : 3", "36 × 3", "36 × 5", "36 + 3"];
    expect(loi(buocDau, { de, luaChon })).toContain("2 lựa chọn");
    expect(loi(buocDau, { de: de.replace("Bước đầu tiên", "Để rút về đơn vị, bước đầu tiên").replace("bước đầu tiên con làm", "Bước đầu tiên con làm"), luaChon })).toBe("");
    expect(loi(buocDau, { de, luaChon: ["36 : 3", "36 × 3", "36 − 3", "36 + 3"] })).toBe("");
  });
  it("T5-15: con xúc xắc cũng có dạng hình hộp chữ nhật", () => { expect(loi(doVat, { de: "Đồ vật nào có dạng hình hộp chữ nhật?", dapAn: "Bao diêm" })).toContain("2 lựa chọn"); });
  it("T5-16: dãy phím chỉ đúng trên một loại máy", () => {
    expect(loi(nhanTruoc, { luaChon: ["152 × 22 = + 31 =", "31 + 152 × 22 =", "31 × 22 = + 152 ="] })).toContain("chỉ đúng trên máy nhân chia trước");
    expect(loi(nhanTruoc, { mau: "ngoac", de: "Muốn tính (31 + 152) × 22, con bấm các phím theo thứ tự nào?", luaChon: ["31 + 152 = × 22 =", "31 + 152 × 22 ="], dapAn: "31 + 152 = × 22 =" })).toContain("chỉ đúng trên máy tính theo thứ tự bấm");
  });
  it("T5-17: 3 giờ 75 phút bằng 4 giờ 15 phút", () => { expect(loi(congGio, { luaChon: ["4 giờ 15 phút", "3 giờ 75 phút", "3 giờ 45 phút"] })).toContain("2 lựa chọn"); });
});

describe("vượt phạm vi theo mục B2b", () => {
  const vuot = (c: Tho, doi: Tho = {}) => { const x = loi(c, doi); expect(x).toContain("VƯỢT PHẠM VI"); expect(x).not.toContain("SAI ĐÁP ÁN"); };
  it("T2-12 năm nhóm", () => { vuot(ghiQua, { de: "Các bạn trong tổ ghi loại quả mình thích: cam, táo, ổi, xoài, mít, cam. Có mấy bạn thích quả cam?", dapAn: "2" }); });
  it("T3-14 quá 100 000", () => { vuot(so("T3-14", "timSoKhoi", `Mỗi mặt của chiếc hộp dạng khối hộp chữ nhật được dán một nhãn. Có 600${N}000 nhãn thì dán được mấy hộp như thế?`, `100${N}000`, { donVi: "hộp" })); });
  it("T4-15 chia không hết, phân số lớn hơn 1", () => { vuot(phanCua, { de: "{4/5} của 12 là bao nhiêu?", dapAn: "{48/5}", kieuSo: "phan-so" }); vuot(phanCua, { de: "{6/5} của 15 là bao nhiêu?", dapAn: "18" }); });
  it("T4-16 chia không hết", () => { vuot(rut, { de: String(rut.de).replace("36", "35").replace("3 hộp", "2 hộp").replace("5 hộp", "4 hộp"), dapAn: "70" }); });
  it("T4-17 quá 100 lần", () => { vuot(conLai, { de: String(conLai.de).replace("22", "122"), dapAn: "113" }); });
  it("T5-15 hình khai triển không đủ sáu ô", () => { vuot(gap, { hinh: { loai: "khai-trien", o: CHU_T.slice(0, 5) }, dapAn: false }); });
  it("T5-16 ba phép tính", () => { vuot(nhanTruoc, { mau: "motPhep", de: "Muốn tính 2 × 3 × 4 × 5, con bấm các phím theo thứ tự nào?", luaChon: ["2 × 3 × 4 × 5 =", "2 × 3 ="], dapAn: "2 × 3 × 4 × 5 =" }); });
  it("T5-17 hai đơn vị không liền nhau, số chia có hai chữ số, chia không hết", () => {
    expect(loi(congGio, { de: "Tính:\n2 giờ 45 giây + 1 giờ 30 giây = ?", luaChon: ["3 giờ 75 giây", "3 giờ 15 giây"], dapAn: "3 giờ 75 giây" })).toContain("hai đơn vị thời gian liền nhau");
    expect(loi(congGio, { mau: "nhanNho", de: "Tính:\n1 giờ 10 phút × 12 = ?", luaChon: ["14 giờ", "12 giờ 10 phút"], dapAn: "14 giờ" })).toContain("KHÔNG ĐỌC ĐƯỢC");
    expect(loi(mayAo, { de: String(mayAo.de).replace("15 phút", "16 phút") })).toContain("không hết");
  });
  it("T5-18 tỉ số lớn hơn 1, dùng từ xác suất", () => { expect(loi(tiSo, { dapAn: "{22/13}" })).toContain("lớn hơn 1"); expect(loi(tiSo, { de: `${tiSo.de} (Đó là xác suất.)` })).toContain("xác suất"); });
});

describe("hình lệch với đề", () => {
  const hinhKT = (o: [number, number][], de = GAP) => loi(gap, { de, hinh: { loai: "khai-trien", o } });
  it("khai triển: ô rời, ô trùng, lệch góc, số ô khác đề, ô không có", () => {
    expect(hinhKT([...CHU_T.slice(0, 5), [5, 5]])).toContain("ô rời");
    expect(hinhKT([...CHU_T.slice(0, 5), [1, 0]])).toContain("hai ô trùng");
    expect(hinhKT(CHU_T.map(([x, y]) => [x + 1, y]))).toContain("góc trên bên trái");
    expect(loi(gap, { mau: "tenHinh", dang: "chon", luaChon: ["Hình lập phương", "Hình trụ"], dapAn: "Hình lập phương", de: "Hình khai triển này gồm 5 hình vuông bằng nhau. Gấp lại thì được hình nào?" })).toContain("đề nói 5 hình vuông");
    expect(loi(doiDien, { de: "Gấp hình này thành hình lập phương. Mặt đối diện với ô 7 là ô nào?" })).toContain("đề nhắc ô 7");
  });
  it("khối hộp: số đo chỉ ghi trên hình thì được, đề có nêu mà lệch thì không", () => {
    expect(loi(matTruoc, { hinh: { loai: "hop", dai: "9 cm", rong: "5 cm", cao: "3 cm" } })).toContain("hình ghi 3 cm");
    expect(loi(canhBang, { hinh: { loai: "hop", dai: "3 cm", rong: "4 cm", cao: "7 cm" } })).toContain("chiều dài bé hơn");
    expect(loi(canhBang, { hinh: { loai: "hop", dai: "3 cm", rong: "3 kg", cao: "7 cm" } })).toContain("không đọc được");
  });
  it("Tú ghi thiếu một khung", () => { expect(loi(tuGhi, { hinh: { loai: "dem-vat", vat: "tao", nhom: [4, 7, 5, 2] } })).toContain("hình có 4 khung"); });
  it("bảng điền sẵn không khớp với dãy ghi", () => {
    const c = so("T2-12", "ghiBang", "Các bạn trong tổ ghi loại quả mình thích: cam, táo, cam, ổi, cam, táo. Số cần ghi vào ô có dấu ? trong bảng là số nào?", "3", { hinh: bangSo(["Loại quả", "Số bạn"], ["Cam", "?"], ["Táo", "2"], ["Ổi", "1"]) });
    expect(loi(c)).toBe(""); expect(loi(c, { hinh: bangSo(["Loại quả", "Số bạn"], ["Cam", "?"], ["Táo", "4"], ["Ổi", "1"]) })).toContain("bảng ghi táo 4");
  });
  it("bảng cộng lại khác tổng số lần trong đề", () => { expect(loi(tiSo, { mau: "tuBang", de: `${XU}, tất cả 25 lần. Nhìn bảng: tỉ số của số lần mặt S xuất hiện và tổng số lần tung là phân số nào?` })).toContain("đề nói 25 lần"); });
});

describe("câu chữ lạ thì báo không đọc được", () => {
  it.each<[string, Tho, string]>([
    ["T2-12", ghiQua, "Các bạn trong tổ ghi loại quả mình thích: cam, táo, cam. Có mấy bạn không thích quả táo, chỉ thích cam hoặc ổi?"],
    ["T3-14", canhBang, "Khối hộp chữ nhật trong hình có mấy cạnh dài hơn 3 cm?"],
    ["T4-15 hỏi phần còn lại", docTruyen, "Quyển truyện có 120 trang. Minh đã đọc {3/4} số trang. Minh còn phải đọc bao nhiêu trang?"],
    ["T4-16 các hộp không như nhau", rut, "3 hộp bút chì màu có 36 chiếc. 5 hộp có bao nhiêu chiếc bút chì màu?"],
    ["T4-17", conLai, `${XU}, tất cả 22 lần. Trong bảng, số lần mặt S không xuất hiện bị che. Số đó là bao nhiêu?`],
    ["T5-15", gap, "Gấp hình này thì không được một hình lập phương. Đúng hay sai?"],
    ["T5-16", nhanTruoc, "Muốn tính 31 cộng 152 nhân 22, con bấm thế nào?"],
    ["T5-17", mayAo, "Cô thợ may xong 3 chiếc áo hết 4 giờ 15 phút. May 5 chiếc áo hết bao nhiêu thời gian?"],
    ["T5-18", tiSo, `${XU} rồi ghi kết quả vào bảng. Tỉ số của số lần mặt S xuất hiện và số lần mặt N xuất hiện là phân số nào?`],
  ])("%s", (_, c, de) => { expect(loi(c, { de })).toContain("KHÔNG ĐỌC ĐƯỢC"); });
});

describe("gấp hình khai triển", () => {
  const chuan = (o: [number, number][]) => { const a = Math.min(...o.map((x) => x[0])), b = Math.min(...o.map((x) => x[1])); return o.map(([x, y]) => `${x - a},${y - b}`).sort().join(" "); };
  const khoa = (o: [number, number][]) => [0, 1, 2, 3].flatMap((k) => { let x = o; for (let i = 0; i < k; i++) x = x.map(([a, b]) => [-b, a]); return [chuan(x), chuan(x.map(([a, b]) => [-a, b]))]; }).sort()[0];
  /** mọi hình n ô dính cạnh nhau, không kể xoay và lật */
  const moi = (n: number): [number, number][][] => (n === 1 ? [[[0, 0]]] : [...new Map(moi(n - 1).flatMap((h) => h.flatMap(([x, y]) => ([[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as [number, number][]).filter((k) => !h.some((z) => z[0] === k[0] && z[1] === k[1])).map((k) => [...h, k])).map((h2) => [khoa(h2), h2] as const))).values()]);
  it("có 35 hình sáu ô, đúng 11 hình gấp được, và xoay lật không làm đổi kết quả", () => {
    const h = moi(6); expect(h).toHaveLength(35); expect(h.filter(thanhLapPhuong)).toHaveLength(11);
    for (const o of h) expect(thanhLapPhuong(o.map(([x, y]) => [-y, x])), JSON.stringify(o)).toBe(thanhLapPhuong(o));
  });
  it("bốn ô thẳng hàng: ô 1 đối diện ô 3; năm ô thẳng hàng thì chồng", () => { const g = gapO([[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]]); expect(g[0]).toBe("0,0,1"); expect(g[2]).toBe("0,0,-1"); expect(g[4]).toBe(g[0]); });
});

describe("hai loại máy tính cầm tay", () => {
  const hien = (s: string, uuTien: boolean, t: number, m = 1) => expect(bang(bamMay(tachPhim(s), uuTien), q(t, m)), `${s} ${uuTien}`).toBe(true);
  it("chỉ khác nhau khi bấm liền hai phép tính", () => { hien("2 + 3 × 4 =", false, 20); hien("2 + 3 × 4 =", true, 14); hien("3 × 4 = + 2 =", false, 14); hien("3 × 4 = + 2 =", true, 14); });
  it("chưa bấm = thì chưa có kết quả; số thập phân; kết quả âm", () => { hien("= 9 : 3", true, 3); hien("= 9 : 3", false, 3); hien("1,5 × 2 =", true, 3); hien("3 − 7 =", false, -4); hien("9 : 200 = × 100 =", false, 9, 2); });
});

describe("hình khai triển của hình trụ và hình hộp chữ nhật", () => {
  const TRU = "Hình khai triển này gồm 1 hình chữ nhật và 2 hình tròn bằng nhau. Gấp lại thì được hình nào?", HOP = "Hình khai triển này gồm 3 cặp hình chữ nhật, các cặp có kích thước khác nhau. Gấp lại thì được hình nào?";
  const hinhTru = { loai: "khai-trien-tru", duongKinh: 4, cao: 5 }, hinhHop = { loai: "khai-trien-hop", dai: 8, rong: 5, cao: 3 };
  const tru = chon("T5-15", "tenHinh", TRU, ["Hình trụ", "Hình lập phương", "Hình cầu"], "Hình trụ", { hinh: hinhTru }), hop = chon("T5-15", "tenHinh", HOP, ["Hình hộp chữ nhật", "Hình trụ", "Hình cầu"], "Hình hộp chữ nhật", { hinh: hinhHop });
  it("câu tốt", () => { expect(loi(tru)).toBe(""); expect(loi(hop)).toBe(""); });
  it("sai đáp án", () => { expect(loi(tru, { dapAn: "Hình cầu" })).toContain("SAI ĐÁP ÁN"); expect(loi(hop, { dapAn: "Hình trụ" })).toContain("SAI ĐÁP ÁN"); });
  it("hình vẽ của khối khác, các mảnh rời, hoặc không có hình", () => {
    expect(loi(tru, { hinh: hinhHop })).toContain("không gấp được thành hình mà đề tả"); expect(loi(tru, { hinh: hinhHop })).toContain("không giống hình vẽ");
    expect(loi(hop, { hinh: hinhTru })).toContain("không gấp được thành hình mà đề tả");
    expect(loi(tru, { hinh: { loai: "cac-hinh", hinh: ["tron", "chu-nhat", "tron"] } })).toContain("không gấp được thành hình mà đề tả");
    expect(loi(tru, { hinh: undefined })).toContain("không gấp được thành hình mà đề tả");
  });
  it("số đo hỏng, hai kích thước bằng nhau, số ghi trên hình không có trong đề", () => {
    expect(loi(tru, { hinh: { ...hinhTru, cao: 0 } })).toContain("số nguyên dương");
    expect(loi(hop, { hinh: { ...hinhHop, rong: 8 } })).toContain("hai kích thước bằng nhau");
    expect(loi(hop, { hinh: { ...hinhHop, donVi: "cm" } })).toContain("đề không cho chiều dài");
  });
});

describe("T4-16 gọi tên đại lượng cụ thể", () => {
  const CHO = "3 hộp bút chì màu như nhau có 36 chiếc.", T1 = "Tìm số bút chì màu trong 1 hộp: 36 : 3 = 12", T2 = "Tìm số bút chì màu trong 5 hộp: 12 × 5 = 60", T3 = "Viết đáp số: 60 chiếc";
  const xep = { ...goc, maBai: "T4-16", mau: "xepBuoc", dang: "sap-xep", de: `${CHO} 5 hộp như thế có bao nhiêu chiếc bút chì màu? Xếp các bước giải theo thứ tự.`, luaChon: [T2, T1, T3], dapAn: [T1, T2, T3] };
  it("xếp bước: đọc được, bắt sai thứ tự, sai số, sai tên phần", () => {
    expect(loi(xep)).toBe(""); expect(loi(xep, { dapAn: [T2, T1, T3] })).toContain("SAI ĐÁP ÁN");
    const doi = (a: string, b: string) => loi(xep, { luaChon: xep.luaChon.map((x) => x.replace(a, b)), dapAn: xep.dapAn.map((x) => x.replace(a, b)) });
    expect(doi("36 : 3 = 12", "36 : 4 = 9")).toContain("tính sai"); expect(doi("trong 1 hộp", "trong 1 thùng")).toContain("KHÔNG ĐỌC ĐƯỢC");
  });
  const noi = { ...goc, maBai: "T4-16", mau: "noiBang", dang: "noi", de: `${CHO} Nối số hộp với đúng số bút chì màu.`, veTrai: ["2 hộp", "5 hộp"], luaChon: ["60 chiếc", "24 chiếc"], dapAn: ["24 chiếc", "60 chiếc"] };
  it("nối bảng: đọc được, bắt nối sai, bắt tên không hợp đơn vị", () => {
    expect(loi(noi)).toBe(""); expect(loi(noi, { dapAn: ["60 chiếc", "24 chiếc"] })).toContain("SAI ĐÁP ÁN");
    expect(loi(noi, { de: `${CHO} Nối số hộp với đúng số mét vải.` })).toContain("KHÔNG ĐỌC ĐƯỢC");
  });
});

describe("T5-17 tự luận: bé viết phép đổi kiểu nào cũng được", () => {
  const de = "Bác thợ làm một chiếc đèn lồng hết 1 giờ 35 phút. Làm 3 chiếc như thế hết bao nhiêu phút?";
  const cau = { ...goc, maBai: "T5-17", mau: "tuLuan", mucDo: 3, dang: "giai-toan", de, dapAn: "285", donVi: "phút" } as never;
  it.each(["1 giờ 35 phút = 95 phút", "1 × 60 + 35 = 95"])("nhận %s", (d) => { expect(chamGiaiToan(cau, [d, "95 × 3 = 285", "285"]).dung).toBe(true); });
  it.each(["1 giờ 35 phút = 135 phút", "1 × 60 + 35 = 135"])("không nhận %s", (d) => { expect(chamGiaiToan(cau, [d, "95 × 3 = 285", "285"]).dung).toBe(false); });
  it("đề không còn lời dặn cách viết", () => { for (let i = 0; i < 60; i++) expect(t517.sinhDe(i, 3, "tuLuan").de).not.toContain("("); });
});

describe("T5-15 giải thích mặt đối diện", () => {
  it("11 hình gấp được, mọi cặp: lời giải thích đúng với hình", () => {
    const kieu = { thang: 0, conLai: 0, z: 0 };
    expect(hinhSauO().dung).toHaveLength(11);
    for (const o of hinhSauO().dung) {
      const g = gapThu(o), huong = gapO(o).map((x) => x.split(",").map(Number)), cot = (i: number) => o[i - 1][0], hang = (i: number) => o[i - 1][1];
      const thang = (a: number, b: number) => { const giua = o.some((k) => k[0] * 2 === cot(a) + cot(b) && k[1] * 2 === hang(a) + hang(b)); return giua && ((cot(a) === cot(b) && Math.abs(hang(a) - hang(b)) === 2) || (hang(a) === hang(b) && Math.abs(cot(a) - cot(b)) === 2)); };
      for (let a = 1; a <= 6; a++) {
        const b = g.findIndex((x, i) => i !== a - 1 && x >> 1 === g[a - 1] >> 1) + 1, s = viSaoDoi(o, a, b);
        expect(huong[a - 1].every((v, i) => v + huong[b - 1][i] === 0)).toBe(true);
        if (/cùng một dãy thẳng/.test(s)) { kieu.thang++; expect(thang(a, b)).toBe(true); }
        else if (/Còn lại/.test(s)) { kieu.conLai++; const n = [...s.split("vì")[0].matchAll(/\d/g)].map(Number); expect(thang(n[0], n[1]) && thang(n[2], n[3])).toBe(true); expect(new Set([...n, a, b]).size).toBe(6); }
        else {
          // chữ Z: bước đầu và bước cuối cùng chiều, các bước giữa cùng một chiều vuông góc
          kieu.z++; const d = [.../Các ô ([\d, ]+) nối/.exec(s)![1].matchAll(/\d/g)].map(Number), buoc = d.slice(1).map((x, i) => [cot(x) - cot(d[i]), hang(x) - hang(d[i])].join());
          expect(buoc.length).toBeGreaterThan(2); expect(buoc[0]).toBe(buoc.at(-1)); expect(new Set(buoc.slice(1, -1)).size).toBe(1);
          const [p, q2] = [buoc[0], buoc[1]].map((x) => x.split(",").map(Number)); expect(p[0] * q2[0] + p[1] * q2[1] === 0).toBe(true);
        }
      }
    }
    expect(Math.min(...Object.values(kieu)), JSON.stringify(kieu)).toBeGreaterThan(0);
  });
});
