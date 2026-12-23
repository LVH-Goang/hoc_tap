import type { ReactNode } from "react";
import { Link } from "react-router";
import "./dung-chung.css";

export interface MucChon<T extends string | number> {
  giaTri: T;
  noiDung: ReactNode;
  /** Tên đầy đủ, khi chữ trên nút viết tắt */
  tenDayDu?: string;
  /** Có `den` thì mục là liên kết (đổi trang), không thì là nút bấm */
  den?: string;
  du_lieu?: string;
}

/** Nhóm nút chọn dùng chung: môn học, chọn bé, 7/30 ngày, số phút. Trạng thái "đang chọn" giống nhau ở mọi nơi. */
export function NhomChon<T extends string | number>({ nhan, giaTri, muc, onChon, lop }: {
  nhan: string; giaTri: T | null; muc: MucChon<T>[]; onChon?: (giaTri: T) => void; lop?: string;
}) {
  return <div className={lop ? `nhom-chon ${lop}` : "nhom-chon"} role="group" aria-label={nhan}>
    {muc.map((m) => {
      const chon = m.giaTri === giaTri;
      return m.den
        ? <Link key={m.giaTri} to={m.den} data-muc={m.du_lieu} title={m.tenDayDu} aria-label={m.tenDayDu} aria-current={chon ? "page" : undefined}>{m.noiDung}</Link>
        : <button key={m.giaTri} type="button" data-muc={m.du_lieu} title={m.tenDayDu} aria-label={m.tenDayDu} aria-pressed={chon} onClick={() => onChon?.(m.giaTri)}>{m.noiDung}</button>;
    })}
  </div>;
}
