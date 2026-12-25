/** Báo câu sai: gói thông tin của một câu để phụ huynh gửi, và dựng lại câu đó để xem. Không có gì về bé. */
import type { CauHoi } from "../kieu";
import type { Luot } from "../luu-tru/kieu-luu";
import type { CauBao, LyDoBao } from "../luu-tru/thanh-toan";
import { vietDapAn } from "./cham";
import { dungCau, luotHopLe } from "./luot";
import { docTraLoi } from "./so-cau-sai";
import { vietTraLoi } from "./viet-tra-loi";

/** Đủ để dựng lại đúng câu bé đã làm */
export type MaCau = Pick<CauBao, "maBai" | "mau" | "mucDo" | "hat">;
/** Thứ màn của bé đưa sang màn báo câu, qua state của đường dẫn. traLoi: dạng đã lưu, rỗng nếu không có. */
export interface GuiSangBao { cau: MaCau; traLoi: string }

export const TEN_LY_DO: Record<LyDoBao, string> = { "dap-an-sai": "Đáp án sai", "de-kho-hieu": "Đề khó hiểu hoặc sai chữ", "hinh-sai": "Hình sai hoặc thiếu", khac: "Chuyện khác" };

/** Câu của bản cũ đã bỏ hay đổi, hoặc bài cần gói mà máy chưa có: trả null */
export function dungLaiCau(c: MaCau): CauHoi | null {
  try {
    if (![1, 2, 3].includes(c.mucDo) || !Number.isSafeInteger(c.hat) || !luotHopLe({ viTri: 0, cau: [{ ...c, vai: "on" }] } as unknown as Luot)) return null;
    return dungCau(c);
  } catch { return null; }
}

/** Chữ của câu để người soạn đọc được ngay: lời nghe, đề, các lựa chọn */
const chuCuaCau = (c: CauHoi) => [c.doc && `Câu nghe: ${c.doc.loi}`, c.baiDoc && `Bài đọc: ${c.baiDoc.tieuDe}`, c.de, "luaChon" in c && c.luaChon.length && `Lựa chọn: ${c.luaChon.join("; ")}`].filter(Boolean).join("\n");
export function lapCauBao(cau: CauHoi, ma: MaCau, traLoiLuu: string, lyDo: LyDoBao, ghiChu: string): CauBao {
  const x = traLoiLuu ? docTraLoi(cau, traLoiLuu) : null;
  return { maBai: ma.maBai, mau: ma.mau, mucDo: ma.mucDo, hat: ma.hat, lyDo, ghiChu: ghiChu.trim().slice(0, 300), de: chuCuaCau(cau).slice(0, 1000), dapAn: vietDapAn(cau).slice(0, 500), traLoi: x === null ? "" : vietTraLoi(cau, x).slice(0, 500) };
}
