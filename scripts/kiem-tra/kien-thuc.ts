/**
 * Kiến thức ngoài đề mà máy buộc phải biết để chấm các câu không có phép tính.
 * Viết tay ở đây, không lấy từ src/toan. Thêm vật mới vào đề thì phải thêm vào đây, không thì máy báo lỗi.
 */

/** mã hình vẽ → mọi tên gọi đúng của nó theo cách dạy ở tiểu học */
export const TEN_DUNG: Record<string, string[]> = {
  vuong: ["hình vuông", "hình chữ nhật", "hình tứ giác", "hình thoi", "hình bình hành"],
  "chu-nhat": ["hình chữ nhật", "hình tứ giác", "hình bình hành"],
  tron: ["hình tròn"],
  "tam-giac": ["hình tam giác"],
  "tu-giac": ["hình tứ giác"],
  "binh-hanh": ["hình bình hành", "hình tứ giác"],
  thoi: ["hình thoi", "hình bình hành", "hình tứ giác"],
  thang: ["hình thang", "hình tứ giác"],
  // Lớp 1, 2 dạy khối lập phương và khối hộp chữ nhật là hai loại khác nhau
  "lap-phuong": ["khối lập phương", "hình lập phương"],
  hop: ["khối hộp chữ nhật", "hình hộp chữ nhật"],
  tru: ["khối trụ", "hình trụ"],
  cau: ["khối cầu", "hình cầu"],
};
export const laHinh = (ma: string, ten: string): boolean => {
  const t = TEN_DUNG[ma];
  if (!t) throw new Error(`hình vẽ lạ “${ma}”`);
  if (!Object.values(TEN_DUNG).some((x) => x.includes(ten.toLowerCase()))) throw new Error(`tên hình lạ “${ten}”`);
  return t.includes(ten.toLowerCase());
};
/** tên hình → [số cạnh thẳng, số góc vuông] */
export const CANH_GOC: Record<string, [number, number]> = {
  "hình tròn": [0, 0], "hình tam giác": [3, 0], "hình vuông": [4, 4], "hình chữ nhật": [4, 4],
};
/** đồ vật → hình hoặc khối giống nó */
export const DO_VAT: Record<string, string> = {
  "viên gạch": "khối hộp chữ nhật", "con xúc xắc": "khối lập phương", "khối ru-bích": "khối lập phương",
  "mặt trống": "hình tròn", "lá cờ đuôi nheo": "hình tam giác", "khăn quàng đỏ": "hình tam giác",
  "quả bóng đá": "khối cầu", "viên bi": "khối cầu", "quả địa cầu": "khối cầu",
  "lon nước ngọt": "khối trụ", "thùng phuy": "khối trụ", "hộp sữa bột": "khối trụ", "cuộn giấy": "khối trụ",
  "hộp sữa bột tròn": "khối trụ", "ống nước thẳng": "khối trụ", "khúc gỗ tròn thẳng": "khối trụ",
  "viên gạch xây": "khối hộp chữ nhật", "bao diêm": "khối hộp chữ nhật", "thùng các-tông": "khối hộp chữ nhật",
};
/** Mệnh đề về hình trụ, không phải câu đếm mảnh */
export const MENH_DE_TRU: [RegExp, boolean][] = [
  [/^Hai đáy của hình trụ là hai hình tròn bằng nhau$/, true],
  [/^Hình trụ có hai đáy là hình vuông$/, false],
  [/^Mặt xung quanh của hình trụ là mặt cong$/, true],
  [/^Cắt dọc rồi trải phẳng mặt xung quanh của hình trụ thì được hình chữ nhật$/, true],
  [/^Hình trụ có \d+ đỉnh/, false],
  [/^Hai đáy của hình trụ có thể là hai hình tròn to nhỏ khác nhau$/, false],
];
/** phím trên máy tính cầm tay → việc nó làm */
export const PHIM: [string, RegExp][] = [
  ["Phím ON", /^Bật máy$/], ["Phím C hoặc AC", /^Xoá /], ["Phím =", /^Hiện kết quả$/],
  ["Phím có một gạch ngang và hai chấm", /^Làm phép chia$/], ["Phím dấu chấm", /^Viết dấu phẩy của số thập phân$/],
];
/** mã vật trong hình đếm → từ chỉ loại trong đề */
export const VAT: Record<string, string> = { tao: "quả táo", hoa: "bông hoa", ca: "con cá", bong: "quả bóng", la: "chiếc lá", "ca-rot": "củ cà rốt" };

/** vật → [đại lượng, từ, đến] theo mm, g hoặc ml; dùng cho câu chọn đơn vị phù hợp */
export const CO_VAT: [RegExp, chieu: string, tu: number, den: number][] = [
  [/dưa hấu nặng/, "nặng", 1000, 12000],
  [/[Cc]an nước đựng/, "thể tích", 2000, 30000],
  [/bảng lớp dài/, "dài", 1500, 6000],
  [/[Bb]út chì mới dài/, "dài", 120, 250],
  [/nhà đến tỉnh bên dài/, "dài", 15e6, 300e6],
  [/[Bb]ao gạo nặng/, "nặng", 5000, 100000],
  [/[Nn]gón tay em bé rộng/, "dài", 4, 20],
];
/** đặc điểm của hình bình hành và hình thoi: [câu, đúng với hình bình hành nào cũng vậy, đúng với hình thoi nào cũng vậy] */
export const DAC_DIEM: [RegExp, boolean, boolean][] = [
  [/^bốn cạnh bằng nhau$/, false, true],
  [/^hai cặp cạnh đối diện song song và bằng nhau$/, true, true],
  [/^hai cặp cạnh đối diện song song$/, true, true],
  [/^các cạnh đối diện bằng nhau$/, true, true],
  [/^bốn góc vuông$/, false, false],
  [/^các cạnh đối diện song song và bốn cạnh bằng nhau$/, false, true],
  [/^(chỉ )?(có )?ba (cạnh|góc)$/, false, false],
  [/^chỉ (có )?hai cạnh bằng nhau$/, false, false],
  [/^không có hai cạnh nào bằng nhau$/, false, false],
  [/^(chỉ có|có đúng) một cặp cạnh song song$/, false, false],
  [/^không có cạnh nào song song$/, false, false],
];
/** Tên các phần của hình tròn theo câu mô tả */
export const PHAN_TRON: [RegExp, string][] = [
  [/^Điểm (chính giữa|ở giữa)/, "Tâm"],
  [/^Nối tâm với một điểm/, "Bán kính"],
  [/^Đi qua tâm, nối hai điểm/, "Đường kính"],
];
