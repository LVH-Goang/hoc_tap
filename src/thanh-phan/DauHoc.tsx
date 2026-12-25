import type { ReactNode } from "react";
import { Link } from "react-router";
import { BieuTuong } from "./Ve";

/**
 * Thanh đầu của màn học (bài giảng, làm bài, viết văn): dải trắng dính, chỉ có nút thoát về Vườn, tên bài và nút đọc.
 * Không có menu chính để bé khỏi bấm nhầm khi đang học. Kiểu ở trang/hoc.css.
 */
export function DauHoc({ nhanThoat = "Về vườn", mon, ten, children }: { nhanThoat?: string; mon: string; ten: ReactNode; children?: ReactNode }) {
  return <header className="dau-hoc">
    <Link className="nut-tron" to="/vuon" aria-label={nhanThoat}><BieuTuong ten="dong" /></Link>
    <p className="ten-bai"><span className="dh-mon">{mon}</span><b>{ten}</b></p>
    {children}
  </header>;
}
