/** Ghi một câu trả lời trong trò chơi vào ôn tập, dùng đúng luật của bài học (lịch ôn, sao, số câu trong ngày). */
import { gioUtc, maMoi, type TienDo } from "../luu-tru/kieu-luu";
import { thieuNoiDung } from "../noi-dung";
import { ngayCua } from "../luyen-tap/lich-on";
import { congGio, ghiTraLoi } from "../luyen-tap/luot";

/** Đủ để dựng lại câu và để ôn lại đúng kiểu */
export interface NguonTroChoi { maBai: string; mucDo: 1 | 2 | 3; mau: string; hat: number }

/** Lượt tạm một câu, để mượn luật của bài học mà không đụng lượt bé đang làm dở */
const luotTam = (c: NguonTroChoi, luc: Date) => ({ id: maMoi(), maBai: c.maBai, batDau: gioUtc(luc), cau: [{ ...c, vai: "bai-nay" as const }], ketQua: [], viTri: 0, daSai: 0, hatTuongTu: null, xongCau: false });

/** Chỉ cộng giờ học trong ngày: lần trả lời lại, bước không chấm, lượt lật thẻ. */
export function congGioTroChoi(td: TienDo, giay: number, luc: Date): TienDo {
  return { ...congGio({ ...td, luot: luotTam({ maBai: "", mucDo: 1, mau: "", hat: 0 }, luc) }, giay, luc), luot: td.luot };
}

/**
 * Mượn một lượt tạm một câu cho ghiTraLoi, rồi trả lại đúng lượt bé đang làm dở (nếu có).
 * Chỉ gọi cho lần trả lời ĐẦU của mỗi câu. daCongGio: trò đã tự cộng giờ, ở đây không cộng nữa.
 */
export function ghiTroChoi(td: TienDo, c: NguonTroChoi, dung: boolean, giay: number, luc: Date, daCongGio = false): TienDo {
  const moi = ghiTraLoi({ ...td, luot: luotTam(c, luc) }, dung, giay, luc);
  if (daCongGio) {
    const homNay = ngayCua(luc);
    moi.ngay = { ...moi.ngay, [homNay]: { ...moi.ngay[homNay], giay: td.ngay[homNay]?.giay ?? 0 } };
  }
  // Trò miễn phí mượn mẫu ôn của một bài cần gói: nhà chưa có gói thì không hẹn ôn câu không mở được
  return { ...moi, on: thieuNoiDung(c.maBai) ? td.on : moi.on, luot: td.luot };
}
