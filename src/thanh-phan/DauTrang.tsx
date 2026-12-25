import { Link, useNavigate } from "react-router";
import { Cay } from "./Ve";
import "./dung-chung.css";

/** Thanh đầu trang của góc phụ huynh: tên web (bấm là về trang chủ) và quay lại một bước. Không in ra giấy.
 *  `lui`: về đúng màn vừa đứng, dùng khi màn này mở ra từ chỗ bé đang học. */
export function DauTrang({ ve, lui }: { ve: string; lui?: boolean }) {
  const di = useNavigate();
  return <nav className="dau-ph" aria-label="Điều hướng">
    <Link className="ten-web" to="/" aria-label="Khu vườn của em, về trang chủ"><Cay trangThai="vung" giong={2} co={34} />Khu vườn của em</Link>
    <Link className="ve-truoc" to={ve} onClick={lui ? (e) => { e.preventDefault(); void di(-1); } : undefined}>Quay lại</Link>
  </nav>;
}

/** Tên bé luôn kèm lớp, vì hai bé có thể trùng tên */
export const tenKemLop = (b: { bietDanh: string; lop: number }) => `${b.bietDanh} · Lớp ${b.lop}`;
