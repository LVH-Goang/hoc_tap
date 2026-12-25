import { useRef } from "react";
import { danhDauViec } from "../luu-tru/ke-hoach-ngay";
import { gioUtc } from "../luu-tru/kieu-luu";
import { ngayCua } from "../luyen-tap/lich-on";
import { useBe } from "../vuon";
import { congGioTroChoi, ghiTroChoi, type NguonTroChoi } from "./ghi-on-logic";

/** Gắn vào tiêu đề màn mới (cần tabIndex={-1}): bàn phím và trình đọc bắt đầu từ đó, Enter bấm dồn không kích nút nào */
export const dauMan = (e: HTMLElement | null) => {
  if (!e) return;
  e.style.outline = "none";
  e.focus({ preventScroll: true });
  window.scrollTo(0, 0);
};

interface LanTraLoi {
  luotId: string; dung: boolean; dapAnBe: string; lanThu: number; giay: number;
  /** câu chắc chắn đúng (cặp còn lại cuối cùng): không tính sao, không đưa vào lịch ôn */
  khongOn?: boolean;
  /** trò đã tự cộng giờ học */
  daCongGio?: boolean;
}

/** Ghi một lần trả lời như LamBai: nhật ký và giờ học mọi lần, còn điểm và lịch ôn chỉ tính lần đầu */
export function useGhiTroChoi() {
  const { be, capNhat, ghiTraLoi } = useBe();
  const truoc = useRef(0);
  return (c: NguonTroChoi, d: LanTraLoi) => {
    const luc = new Date(), bay = performance.now();
    // Có trò đo giây dồn từ đầu câu: lần sau chỉ cộng phần kể từ lần trả lời trước
    const them = d.lanThu === 1 ? d.giay : Math.min(d.giay, (bay - truoc.current) / 1000);
    truoc.current = bay;
    danhDauViec(be.id, "choi", ngayCua(luc));
    ghiTraLoi({
      luotId: d.luotId, maBai: c.maBai, mau: c.mau, mucDo: c.mucDo, hatGiong: c.hat,
      dapAnBe: d.dapAnBe, dung: d.dung, lanThu: d.lanThu, tuongTu: false, luc: gioUtc(luc), ngay: ngayCua(luc), giay: Math.round(d.giay),
    });
    return capNhat((td) => (d.lanThu === 1 && !d.khongOn ? ghiTroChoi(td, c, d.dung, d.giay, luc, d.daCongGio)
      : d.daCongGio ? td : congGioTroChoi(td, them, luc)));
  };
}
