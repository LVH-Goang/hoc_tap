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

/** jsonb trên máy chủ từ chối kí tự \u0000 và nửa cặp surrogate lẻ, và từ chối là cả gói đồng bộ. Cờ u: cặp surrogate đủ đôi không khớp. */
const KI_TU_HONG = /[\u0000\uD800-\uDFFF]/gu;
/** Thay kí tự hỏng trong mọi chuỗi và khoá: bỏ \u0000, nửa cặp lẻ thành U+FFFD */
export function lamSach<T>(x: T): T {
  if (typeof x === "string") return x.replace(KI_TU_HONG, (c) => (c === "\u0000" ? "" : "\uFFFD")) as T;
  if (Array.isArray(x)) return x.map(lamSach) as T;
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [lamSach(k), lamSach(v)])) as T;
  return x;
}
export function coKiTuHong(x: unknown): boolean {
  if (typeof x === "string") return x.search(KI_TU_HONG) >= 0;
  if (Array.isArray(x)) return x.some(coKiTuHong);
  return !!x && typeof x === "object" && Object.entries(x).some(([k, v]) => coKiTuHong(k) || coKiTuHong(v));
}

/** Máy chủ nhận tiến độ tối đa từng này byte, đo trên dạng chữ của jsonb (cột tien_do_may.du_lieu) */
export const TOI_DA_TIEN_DO = 262_144;
const soByte = (s: string) => new TextEncoder().encode(s).length;
/** Cỡ theo cách jsonb viết ra: sau mỗi dấu ":" và "," có thêm một dấu cách nên lớn hơn JSON.stringify */
export function coJsonb(x: unknown): number {
  if (!x || typeof x !== "object") return soByte(JSON.stringify(x) ?? "null");
  const phan = Array.isArray(x) ? x.map(coJsonb) : Object.entries(x).filter(([, v]) => v !== undefined).map(([k, v]) => soByte(JSON.stringify(k)) + 2 + coJsonb(v));
  return phan.reduce((a, b) => a + b, 2 + 2 * Math.max(phan.length - 1, 0));
}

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
/** Mỗi nhà, mỗi máy tối đa 3 bé (chủ dự án quyết ngày 24/12/2026). Máy chủ chặn cùng số này ở public.bao_ve_be. */
export const TOI_DA_BE = 3;
/** Biệt danh để so trùng: bỏ khoảng trắng hai đầu, gộp dấu (NFC), không phân biệt hoa thường */
export const chuanTen = (s: string) => s.trim().normalize("NFC").toLocaleLowerCase("vi");
/** Hai bé trùng cả biệt danh lẫn hình: người nhà không phân biệt được */
export const trungTenHinh = (a: Be, b: Be) => a.conVat === b.conVat && chuanTen(a.bietDanh) === chuanTen(b.bietDanh);

export const sLuot = z.object({
  id: z.string(),
  maBai: z.string(),
  /** "on": lượt ôn câu đã sai (trang Ôn tập), gồm câu của nhiều bài; maBai là bài của câu đầu tiên. Không tính vào số lượt hay độ vững của bài. */
  loai: z.enum(["bai", "on"]).optional(),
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
  /** Giờ học đã cộng cho câu đang hiện (kể cả làm lại): moc là số giây đồng hồ lần trả lời trước, tong là số đã cộng */
  daTinh: z.object({ viTri: z.number(), hat: z.number().nullable(), moc: z.number(), tong: z.number() }).optional(),
});
export type Luot = z.infer<typeof sLuot>;

export const sTienDo = z.object({
  phienBan: z.literal(PHIEN_BAN_DU_LIEU),
  beId: z.string(),
  sao: z.number(),
  bai: z.record(z.string(), z.object({ daHocGiang: z.boolean(), soLuot: z.number(), diemGanNhat: z.number().nullable(), ngayDat: z.array(z.string()) })),
  on: z.record(z.string(), z.object({ maBai: z.string(), mucDo, mau: z.string(), bac: z.number(), ngayOn: z.string() })),
  ngay: z.record(z.string(), z.object({ soCau: z.number(), giay: z.number() })),
  /** mục ôn đã xong (khoá như `on`) và ngày xong, để gộp hai máy không đưa mục đó trở lại */
  onXong: z.record(z.string(), z.string()).optional(),
  luot: sLuot.nullable(),
  luotCuoi: sLuot.nullable(),
  /** lượt làm dở của các bài khác, theo mã bài */
  luotDo: z.record(z.string(), sLuot).default({}),
  /** Đồ trang trí vườn (C9b): mã món đã đổi bằng sao và mã món đang bày. Sao đã kiếm (`sao`) không bị trừ. */
  trangTri: z.object({ daDoi: z.array(z.string()), dangBay: z.array(z.string()) }).optional(),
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
  /** true khi máy chủ đã nhận. Chỉ dùng cho đồng bộ, không ảnh hưởng việc học. */
  daGui?: boolean;
  /** true khi máy chủ từ chối dòng này (dữ liệu sai, giờ máy lệch). Không gửi lại, không xoá: giữ trên máy để phụ huynh biết. */
  biTuChoi?: boolean;
}
/** Một lượt đã làm xong */
export interface LuotHoc { id: string; beId: string; maBai: string; batDau: string; ketThuc: string; soCau: number; soDung: number; daGui?: boolean; biTuChoi?: boolean }
