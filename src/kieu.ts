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
]);
export type DuLieuHinh = z.infer<typeof sDuLieuHinh>;

const maBai = chu.regex(/^[TVAXKC][1-5]-\d\d$/);
const trangThai = z.enum(["cho-duyet", "da-duyet"]);
const mucDo = z.union([z.literal(1), z.literal(2), z.literal(3)]);
const sChung = {
  id: chu.min(1),
  maBai,
  /** tên mẫu câu, để ôn lại đúng kiểu câu bé hay sai */
  mau: chu.min(1),
  mucDo,
  de: chu.min(1),
  hinh: sDuLieuHinh.optional(),
  giaiThich: z.array(chu.min(1)).min(2),
  loiHayGap: z.record(chu, chu).optional(),
  trangThai,
};
export const sCauHoi = z.discriminatedUnion("dang", [
  z.object({ ...sChung, dang: z.literal("chon"), luaChon: z.array(chu).min(2), dapAn: chu }),
  z.object({
    ...sChung, dang: z.literal("dien-so"), dapAn: chu, donVi: chu.optional(),
    kieuSo: z.enum(["nguyen", "thap-phan", "phan-so"]), toiGian: z.boolean().optional(),
  }),
  z.object({ ...sChung, dang: z.literal("dung-sai"), dapAn: z.boolean() }),
  /** dapAn[i] là vế phải khớp với veTrai[i] */
  z.object({ ...sChung, dang: z.literal("noi"), veTrai: z.array(chu).min(2), luaChon: z.array(chu).min(2), dapAn: z.array(chu) }),
  z.object({ ...sChung, dang: z.literal("sap-xep"), luaChon: z.array(chu).min(3), dapAn: z.array(chu) }),
  z.object({ ...sChung, dang: z.literal("dong-ho"), buocPhut: so, dapAn: z.object({ gio: so, phut: so }) }),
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
  trangThai,
});
export type BaiHoc = z.infer<typeof sBaiHoc>;
