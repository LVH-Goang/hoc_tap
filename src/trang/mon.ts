import type { Lop } from "../kieu";
import type { TienDo } from "../luu-tru/kieu-luu";
import { trangThaiBai, type TrangThaiBai } from "../luyen-tap/luot";
import { monCuaBai, monCuaLop, type Mon } from "../noi-dung";

export const TEN_MON: Record<Mon, string> = { toan: "Toán", "tieng-viet": "Tiếng Việt", "tieng-anh": "Tiếng Anh", "tu-nhien-xa-hoi": "Tự nhiên và Xã hội", "khoa-hoc": "Khoa học", "tin-hoc": "Tin học" };

/** Chữ trên nút chọn môn và ô số liệu: tên dài thì viết tắt */
export const TEN_NGAN: Record<Mon, string> = { ...TEN_MON, "tu-nhien-xa-hoi": "TN & XH" };

/** Kèm theo khi chuyển sang màn làm bài: mở lượt ôn đang dở, không phải lượt của bài ghi trên đường dẫn */
export const LUOT_ON = { luotOn: true } as const;

/** Môn bé vừa xem, chỉ nhớ trong lúc trang đang mở */
const nho = new Map<string, Mon>();
export const nhoMon = (beId: string, mon: Mon) => { nho.set(beId, mon); };
/** Mở lại web thì theo môn của lượt đang dở hoặc lượt vừa xong */
export function monDangHoc(be: { id: string; lop: Lop }, td: TienDo): Mon {
  // Lượt ôn gồm câu của nhiều bài, không nói lên bé đang học môn nào
  const mon = nho.get(be.id) ?? monCuaBai([td.luot, td.luotCuoi].find((l) => l && l.loai !== "on")?.maBai ?? "T");
  // Bé đổi lớp thì môn đang nhớ có thể không còn
  return monCuaLop(be.lop).includes(mon) ? mon : "toan";
}

/** Cây của cả chủ đề: hạt khi chưa học bài nào, mầm khi đã học, hoa chỉ khi mọi bài đã vững */
export function trangThaiChuDe(td: TienDo, ds: { ma: string }[]): TrangThaiBai {
  const t = ds.map((b) => trangThaiBai(td, b.ma));
  if (t.length && t.every((x) => x === "vung")) return "vung";
  return t.some((x) => x !== "moi") ? "dang-luyen" : "moi";
}
