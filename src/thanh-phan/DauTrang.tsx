import { Link } from "react-router";
import "./dung-chung.css";

/** Thanh đầu trang của góc phụ huynh: quay lại một bước và về trang chủ. Không in ra giấy. */
export function DauTrang({ ve }: { ve: string }) {
  return <nav className="dau-ph" aria-label="Điều hướng">
    <Link className="nut nho" to={ve}>← Quay lại</Link>
    <Link className="nut nho" to="/">Trang chủ</Link>
  </nav>;
}

/** Tên bé luôn kèm lớp, vì hai bé có thể trùng tên */
export const tenKemLop = (b: { bietDanh: string; lop: number }) => `${b.bietDanh} · Lớp ${b.lop}`;
