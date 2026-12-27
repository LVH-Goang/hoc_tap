import { useSyncExternalStore } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Cay } from "./Ve";
import "./dung-chung.css";

/** Góc phụ huynh đủ rộng để có cột mục bên trái */
const RONG = "screen and (min-width: 1000px)";
export const useManRong = () => useSyncExternalStore((bao) => { const m = matchMedia(RONG); m.addEventListener("change", bao); return () => m.removeEventListener("change", bao); }, () => matchMedia(RONG).matches);

/** Thanh đầu trang của góc phụ huynh: tên web (bấm là về trang chủ) và quay lại một bước. Không in ra giấy.
 *  Màn rộng đã có cột mục để đổi qua lại, nên trong góc phụ huynh nút bên phải đưa thẳng về vườn.
 *  `lui`: về đúng màn vừa đứng, dùng khi màn này mở ra từ chỗ bé đang học. */
export function DauTrang({ ve, lui }: { ve: string; lui?: boolean }) {
  const di = useNavigate();
  const rong = useManRong(), { pathname } = useLocation();
  const veVuon = rong && !lui && (ve === "/phu-huynh" || pathname === "/phu-huynh");
  return <nav className="dau-ph" aria-label="Điều hướng">
    <Link className="ten-web" to="/" aria-label="Khu vườn của em, về trang chủ"><Cay trangThai="vung" giong={2} co={34} />Khu vườn của em</Link>
    <Link className="ve-truoc" to={veVuon ? "/vuon" : ve} onClick={lui ? (e) => { e.preventDefault(); void di(-1); } : undefined}>{veVuon ? "Về vườn" : "Quay lại"}</Link>
  </nav>;
}

/** Tên bé luôn kèm lớp, vì hai bé có thể trùng tên */
export const tenKemLop = (b: { bietDanh: string; lop: number }) => `${b.bietDanh} · Lớp ${b.lop}`;
