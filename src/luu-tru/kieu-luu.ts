import { z } from "zod";

export const PHIEN_BAN_DU_LIEU = 1;
/** Mã UUID v4 tạo ngay trên máy. crypto.randomUUID chỉ có ở https và localhost nên cần bản dự phòng. */
export function maMoi(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join("-");
}
/** Giờ UTC dạng "2026-12-16T12:00:00.000Z" */
export const gioUtc = (d: Date = new Date()) => d.toISOString();
const mucDo = z.union([z.literal(1), z.literal(2), z.literal(3)]);

export const sBe = z.object({
  id: z.string(),
  bietDanh: z.string().min(1).max(20),
  conVat: z.string(),
  lop: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  amThanh: z.boolean(),
  /** phụ huynh đặt ở chặng 3, để trống là không giới hạn */
  phutMoiNgay: z.number().optional(),
});
export type Be = z.infer<typeof sBe>;

export const sLuot = z.object({
  id: z.string(),
  maBai: z.string(),
  /** giờ UTC lúc bắt đầu */
  batDau: z.string().default(() => gioUtc()),
  cau: z.array(z.object({ maBai: z.string(), mucDo, mau: z.string(), hat: z.number(), vai: z.enum(["bai-nay", "on", "thu-thach"]) })),
  /** kết quả lần trả lời đầu của các câu đã trả lời */
  ketQua: z.array(z.object({ dung: z.boolean(), sao: z.boolean(), giay: z.number() })),
  /** câu đang làm và số lần đã sai ở câu đó, để tải lại trang vẫn tiếp tục đúng chỗ */
  viTri: z.number(),
  daSai: z.number(),
  /** hạt giống của câu tương tự, có khi bé đã sai hai lần */
  hatTuongTu: z.number().nullable(),
  /** câu đang hiện đã trả lời đúng, chỉ còn bấm sang câu tiếp */
  xongCau: z.boolean().default(false),
});
export type Luot = z.infer<typeof sLuot>;

export const sTienDo = z.object({
  phienBan: z.literal(PHIEN_BAN_DU_LIEU),
  beId: z.string(),
  sao: z.number(),
  bai: z.record(z.string(), z.object({ daHocGiang: z.boolean(), soLuot: z.number(), diemGanNhat: z.number().nullable(), ngayDat: z.array(z.string()) })),
  on: z.record(z.string(), z.object({ maBai: z.string(), mucDo, mau: z.string(), bac: z.number(), ngayOn: z.string() })),
  ngay: z.record(z.string(), z.object({ soCau: z.number(), giay: z.number() })),
  luot: sLuot.nullable(),
  luotCuoi: sLuot.nullable(),
  /** lượt làm dở của các bài khác, theo mã bài */
  luotDo: z.record(z.string(), sLuot).default({}),
});
export type TienDo = z.infer<typeof sTienDo>;
export const tienDoMoi = (beId: string): TienDo => ({ phienBan: PHIEN_BAN_DU_LIEU, beId, sao: 0, bai: {}, on: {}, ngay: {}, luot: null, luotCuoi: null, luotDo: {} });

/** Từng lần trả lời. Chỉ thêm, không sửa; ghi lại cùng id thì không nhân đôi. Chặng 1B đồng bộ bảng này. */
export interface TraLoiLuu {
  id: string; beId: string; luotId: string; maBai: string; mau: string; mucDo: 1 | 2 | 3;
  /** cùng maBai, mucDo, mau và hatGiong là dựng lại được đúng câu đó */
  hatGiong: number;
  dapAnBe: string; dung: boolean;
  /** lần thử thứ mấy ở câu này; chỉ lần 1 được tính điểm */
  lanThu: number;
  tuongTu: boolean;
  /** giờ UTC */
  luc: string;
  /** ngày theo lịch trên máy bé, để thống kê theo ngày */
  ngay: string;
  giay: number;
}
/** Một lượt đã làm xong */
export interface LuotHoc { id: string; beId: string; maBai: string; batDau: string; ketThuc: string; soCau: number; soDung: number }
