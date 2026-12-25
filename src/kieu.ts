import { z } from "zod";

export type TrangThaiDuyet = "cho-duyet" | "da-duyet";
export type MucDo = 1 | 2 | 3;
export type Lop = 1 | 2 | 3 | 4 | 5;

const so = z.number();
const chu = z.string();
const muc = z.array(z.object({ ten: chu, so }));

/** Dữ liệu hình. Mỗi loại có một thành phần SVG trong thanh-phan/Hinh.tsx */
export const sDuLieuHinh = z.discriminatedUnion("loai", [
  z.object({ loai: z.literal("dem-vat"), vat: chu, nhom: z.array(so), gach: so.optional() }),
  z.object({ loai: z.literal("khoi-so"), tram: so, chuc: so, donVi: so }),
  z.object({ loai: z.literal("tia-so"), tu: so, buoc: so, soVach: so, danhDau: so }),
  z.object({ loai: z.literal("dong-ho"), gio: so, phut: so }),
  z.object({ loai: z.literal("cac-hinh"), hinh: z.array(chu) }),
  z.object({ loai: z.literal("thuoc"), dai: so, vat: chu, tu: so.optional() }),
  z.object({ loai: z.literal("phan-so"), tu: so, mau: so, kieu: z.enum(["tron", "thanh"]) }),
  z.object({ loai: z.literal("hai-phan-so"), a: z.tuple([so, so]), b: z.tuple([so, so]) }),
  z.object({ loai: z.literal("chu-nhat"), dai: so, rong: so, donVi: chu, luoi: z.boolean().optional() }),
  z.object({ loai: z.literal("goc"), do: so }),
  z.object({ loai: z.literal("hai-duong"), kieu: z.enum(["vuong-goc", "song-song", "cat-nhau"]) }),
  z.object({ loai: z.literal("tam-giac"), day: chu, cao: chu }),
  z.object({ loai: z.literal("hinh-thang"), lon: chu, be: chu, cao: chu }),
  z.object({ loai: z.literal("hinh-tron"), ghi: z.enum(["r", "d"]), so: chu }),
  z.object({ loai: z.literal("ten-hinh-tron"), danhDau: z.enum(["tam", "ban-kinh", "duong-kinh"]) }),
  z.object({ loai: z.literal("hop"), dai: chu, rong: chu, cao: chu }),
  /** Hình khai triển: các ô vuông trên lưới [cột, hàng], tính từ góc trên bên trái */
  z.object({ loai: z.literal("khai-trien"), o: z.array(z.tuple([so, so])).min(1) }),
  /** Hình khai triển của hình trụ: hình chữ nhật có một cạnh bằng chu vi đáy, hai hình tròn dính hai cạnh đó. Chỉ cần tỉ lệ, không ghi số */
  z.object({ loai: z.literal("khai-trien-tru"), duongKinh: so, cao: so }),
  /** Hình khai triển của hình hộp chữ nhật: 6 mặt dính nhau đúng tỉ lệ. Có donVi thì ghi số đo lên hình */
  z.object({ loai: z.literal("khai-trien-hop"), dai: so, rong: so, cao: so, donVi: chu.optional() }),
  z.object({ loai: z.literal("gap-khuc"), doan: z.array(so), donVi: chu }),
  z.object({ loai: z.literal("trung-diem"), dai: so, donVi: chu, tai: so }),
  z.object({ loai: z.literal("bang"), cot: z.array(chu), hang: z.array(z.array(chu)) }),
  z.object({ loai: z.literal("bieu-do-tranh"), vat: chu, moi: so, muc }),
  z.object({ loai: z.literal("bieu-do-cot"), ten: chu, donVi: chu, muc }),
  z.object({ loai: z.literal("bieu-do-quat"), muc }),
  z.object({ loai: z.literal("tuan"), chon: so }),
  z.object({ loai: z.literal("tien"), to: z.array(so) }),
  z.object({ loai: z.literal("dat-tinh"), a: chu, b: chu, phep: z.enum(["+", "−", "×"]) }),
  z.object({ loai: z.literal("so-do"), dong: z.array(z.object({ ten: chu, phan: so, them: chu.optional() })), ghi: chu }),
  z.object({ loai: z.literal("nhiet-ke"), do: so }),
  z.object({ loai: z.literal("hop-bong"), vang: so, do: so }),
  z.object({ loai: z.literal("dong-xu"), mat: z.enum(["ngua", "sap"]) }),
  /** Tranh từ vựng Tiếng Anh, mã ở noi-dung/tranh-anh.ts */
  z.object({ loai: z.literal("tranh"), ma: chu }),
]);
export type DuLieuHinh = z.infer<typeof sDuLieuHinh>;

// A1-O1: bài ôn Tiếng Anh (B4)
const maBai = chu.regex(/^([TVAXKC][1-5]-\d\d|A[1-5]-O\d)$/);
const trangThai = z.enum(["cho-duyet", "da-duyet"]);
const mucDo = z.union([z.literal(1), z.literal(2), z.literal(3)]);
/** Đoạn bài đọc đi kèm câu đọc hiểu */
export const sBaiDoc = z.object({ tieuDe: chu.min(1), chu: chu.min(1) });
export type BaiDoc = z.infer<typeof sBaiDoc>;
const sChung = {
  baiDoc: sBaiDoc.optional(),
  id: chu.min(1),
  maBai,
  /** tên mẫu câu, để ôn lại đúng kiểu câu bé hay sai */
  mau: chu.min(1).max(80), // máy chủ nhận tối đa 80 ký tự
  mucDo,
  de: chu.min(1),
  hinh: sDuLieuHinh.optional(),
  giaiThich: z.array(chu.min(1)).min(2),
  loiHayGap: z.record(chu, chu).optional(),
  /** Câu nghe (C9c): máy đọc `loi`. Không hiện `loi` trước khi bé trả lời, trừ khi bé bấm trợ giúp hoặc máy không có giọng. */
  doc: z.object({ loi: chu.min(1), ngonNgu: z.enum(["vi-VN", "en-US", "en-GB"]) }).optional(),
  /** Lựa chọn hiện bằng tranh: chữ lựa chọn → mã tranh. Áp dụng cho `luaChon` (chọn, nối) */
  hinhLuaChon: z.record(chu, chu).optional(),
  trangThai,
};
export const sCauHoi = z.discriminatedUnion("dang", [
  z.object({ ...sChung, dang: z.literal("chon"), luaChon: z.array(chu).min(2), dapAn: chu }),
  z.object({
    ...sChung, dang: z.literal("dien-so"), dapAn: chu, donVi: chu.optional(),
    kieuSo: z.enum(["nguyen", "thap-phan", "phan-so"]), toiGian: z.boolean().optional(),
  }),
  z.object({ ...sChung, dang: z.literal("dung-sai"), dapAn: z.boolean() }),
  /** Điền từ Tiếng Anh. `chapNhan`: các cách viết khác cũng đúng (ngoài dạng rút gọn và Anh/Mỹ đã tự nhận) */
  z.object({ ...sChung, dang: z.literal("dien-tu"), dapAn: chu.min(1), chapNhan: z.array(chu.min(1)).optional() }),
  /** dapAn[i] là vế phải khớp với veTrai[i] */
  z.object({ ...sChung, dang: z.literal("noi"), veTrai: z.array(chu).min(2), luaChon: z.array(chu).min(2), dapAn: z.array(chu) }),
  z.object({ ...sChung, dang: z.literal("sap-xep"), luaChon: z.array(chu).min(3), dapAn: z.array(chu) }),
  z.object({ ...sChung, dang: z.literal("dong-ho"), buocPhut: so, dapAn: z.object({ gio: so, phut: so }) }),
  /**
   * Tự luận Toán, chấm bằng luật (không AI): bé viết từng dòng phép tính rồi đáp số. TraLoi là string[], phần tử cuối là đáp số.
   * Máy tính lại từng dòng ("12 + 5 = 18" sai) và kiểm đáp số bằng `dapAn`; thiếu `ketQuaCan` thì chỉ nhắc. Cách giải khác vẫn đúng nếu các dòng đúng và đáp số đúng.
   */
  z.object({ ...sChung, dang: z.literal("giai-toan"), dapAn: chu, donVi: chu.optional(), ketQuaCan: z.array(chu).optional() }),
  /**
   * Tự luận Tiếng Việt, Tiếng Anh: bé viết câu hoặc đoạn ngắn. TraLoi là string.
   * Máy chỉ kiểm hình thức và từ khoá (số từ, viết hoa đầu câu, dấu cuối câu, mỗi tiêu chí có ít nhất một từ trong mỗi nhóm), KHÔNG hiểu nghĩa.
   * Tiêu chí `chiNhac`: từ gợi ý không thể kể hết (con vật, đồ dùng...), thiếu thì chỉ nhắc xem lại chứ không chấm sai. Không có `chiNhac` thì bắt buộc, chỉ dùng cho từ mà đề nêu rõ.
   * `dauCuoi`: đề yêu cầu đúng một loại dấu cuối bài. `soCau`: số câu ít nhất. `dapAn` là câu mẫu để bé xem sau khi làm.
   */
  z.object({
    ...sChung, dang: z.literal("viet-cau"), dapAn: chu.min(1),
    toiThieuTu: so, toiDaTu: so.optional(),
    tieuChi: z.array(z.object({ ten: chu.min(1), nhom: z.array(z.array(chu.min(1)).min(1)).min(1), chiNhac: z.boolean().optional() })).min(1),
    vietHoaDauCau: z.boolean().optional(), dauCuoiCau: z.boolean().optional(),
    dauCuoi: z.enum([".", "?", "!"]).optional(), soCau: so.optional(),
  }),
]);
export type CauHoi = z.infer<typeof sCauHoi>;
export type TraLoi = string | boolean | string[] | { gio: number; phut: number };

export const sBuocGiang = z.object({ tieuDe: chu.min(1), chu: chu.min(1), hinh: sDuLieuHinh.optional() });
export type BuocGiang = z.infer<typeof sBuocGiang>;
export const sBaiHoc = z.object({
  ma: maBai,
  lop: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  mon: chu,
  chuDe: chu,
  ten: chu,
  mucTieu: z.array(chu).min(1),
  baiTruoc: z.array(chu),
  baiGiang: z.array(sBuocGiang).min(3).max(6),
  /** Chỉ bài viết văn (V2-06, V3-06, V4-06, V5-06): không chấm tự động, bé xem cùng phụ huynh */
  vietVan: z.object({ deBai: chu.min(1), danY: z.array(chu.min(1)).min(3), goiY: z.array(chu.min(1)).min(3), tuKiemTra: z.array(chu.min(1)).min(6) }).optional(),
  /** Bài Tiếng Anh (C9c): từ mới và mẫu câu cho các bước nghe, nhìn, nói theo */
  tiengAnh: z.object({
    tu: z.array(z.object({ en: chu.min(1), vi: chu.min(1), tranh: chu.optional() })).min(3),
    mau: z.array(z.object({ en: chu.min(1), vi: chu.min(1) })).min(1),
  }).optional(),
  trangThai,
});
export type BaiHoc = z.infer<typeof sBaiHoc>;
