import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, Navigate, useLocation, useNavigate } from "react-router";
import type { VaiTroQuanTri } from "../luu-tru/thanh-toan";
import { BAT_THANH_TOAN } from "../luu-tru/bat-thanh-toan";
import { useQuanTri } from "../thanh-toan";
import { DangTaiKhung } from "../thanh-phan/GoiHoc";
import { Bt, KhungPhuHuynh, useDangXuLy } from "../thanh-phan/PhuHuynh";
import "./thanh-toan.css";
import "./quan-tri.css";
import "./quan-tri-khung.css";

/**
 * Khung chung của trang quản trị (màn hình 16, 17): thanh việc, vai trò, đăng xuất.
 * Chưa qua hai lớp xác thực thì đưa về /quan-tri. Giáo viên chỉ thấy mục Nội dung: trang chỉ dành cho quản trị
 * (`chiQuanTri`) đưa giáo viên về trang nội dung, không hiện gì về đơn hàng. Máy chủ vẫn là nơi chặn thật.
 */
export const TEN_VAI_TRO: Record<VaiTroQuanTri, string> = { "quan-tri": "Quản trị viên", "giao-vien": "Giáo viên" };

/** Biểu tượng nét mảnh của thanh bên và ô số liệu */
const NET = {
  "tong-quan": "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  "bao-cao": "M5 20v-8M12 20V5M19 20v-11",
  "tai-khoan": "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.5 2.700-5.5 6-5.5s6 2 6 5.5M16 4.5a3.5 3.5 0 0 1 0 6.500M17.500 14.800c2.200.7 3.5 2.500 3.5 5.200",
  "don": "M3 6h18v12H3zM3 10h18M7 15h4",
  "gia": "M3 12V4h8l10 10-7 7zM7.5 8.500h.01",
  "thuong": "M8 4h8v5a4 4 0 0 1-8 0zM8 6H4c0 3 1.5 4 4 4M16 6h4c0 3-1.5 4-4 4M12 13v4M8 20h8",
  "nhap-de": "M12 3v11M8 10l4 4 4-4M5 16v4h14v-4",
  "noi-dung": "M12 6c-2-1.500-5-2-8-1.500v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500v-13c-3-.5-6 0-8 1.500zM12 6v13",
  "co": "M5 21V4M5 5h13l-3 4 3 4H5",
  "chuong": "M6 17v-6a6 6 0 0 1 12 0v6l2 1H4zM10 21h4",
  "nhat-ky": "M6 3h9l4 4v14H6zM9 11h7M9 15h7",
  "khoa": "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
} as const;
export function Hinh({ ten }: { ten: keyof typeof NET }) {
  return <svg className="qt-hinh" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={NET[ten]} /></svg>;
}
const Nhom = ({ ten }: { ten: string }) => <p className="qt-nhom">{ten}</p>;

export function KhungQuanTri({ tieuDe, moTa, chiQuanTri, children }: { tieuDe: string; moTa?: string; chiQuanTri?: boolean; children: (vaiTro: VaiTroQuanTri) => ReactNode }) {
  const qt = useQuanTri();
  const di = useNavigate(), { pathname } = useLocation();
  const [vaiTro, datVaiTro] = useState<VaiTroQuanTri | null | undefined>(undefined);
  const { dang, chay } = useDangXuLy();
  const [moMenu, datMoMenu] = useState(false); // màn hẹp: thanh bên ẩn sau nút ba gạch
  useEffect(() => { datMoMenu(false); }, [pathname]);
  useEffect(() => {
    if (!moMenu) return;
    const dong = (e: KeyboardEvent) => { if (e.key === "Escape") datMoMenu(false); };
    addEventListener("keydown", dong);
    return () => removeEventListener("keydown", dong);
  }, [moMenu]);

  useEffect(() => {
    let con = true;
    qt.vaiTro().then((v) => { if (con) datVaiTro(v); }, () => { if (con) datVaiTro(null); });
    return () => { con = false; };
  }, [qt]);

  if (vaiTro === undefined) return <KhungPhuHuynh tieuDe="Khu quản trị" lop="tt tt-qt"><DangTaiKhung chu="Đang kiểm tra phiên quản trị…" /></KhungPhuHuynh>;
  if (vaiTro === null) return <Navigate to="/quan-tri" replace />;
  if (chiQuanTri && vaiTro !== "quan-tri") return <Navigate to="/quan-tri/noi-dung" replace />;

  return (
    <KhungPhuHuynh tieuDe={tieuDe} moTa={moTa} lop="tt tt-qt">
      <div className="qt-tren">
        <button type="button" className="qt-menu" aria-label="Danh mục quản trị" aria-expanded={moMenu} onClick={() => datMoMenu(!moMenu)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
        <p>Quản trị <span aria-hidden="true">/</span> <b>{tieuDe}</b></p>
        <Link to="/">Mở trang học</Link>
      </div>
      <nav className="khung-ph tt-qt-thanh" aria-label="Khu quản trị" data-mo={moMenu || undefined} onClick={(e) => { if ((e.target as Element).closest("a")) datMoMenu(false); }}>
        <span className="tt-vai-tro"><Bt ten="may-khac" co={20} />{TEN_VAI_TRO[vaiTro]}</span>
        {vaiTro === "quan-tri" && <>
          <Nhom ten="Không gian làm việc" />
          <NavLink className="tt-tab" to="/quan-tri/tong-quan"><Hinh ten="tong-quan" />Tổng quan</NavLink>
          <NavLink className="tt-tab" to="/quan-tri/bao-cao"><Hinh ten="bao-cao" />Báo cáo</NavLink>
          <Nhom ten="Gia đình và gói học" />
          <Link className="tt-tab" to="/quan-tri/tai-khoan" aria-current={/^\/quan-tri\/(tai-khoan|nha\/)/.test(pathname) ? "page" : undefined}><Hinh ten="tai-khoan" />Tài khoản</Link>
          <NavLink className="tt-tab" to="/quan-tri/don"><Hinh ten="don" />Đơn hàng và gói</NavLink>
          {BAT_THANH_TOAN && <NavLink className="tt-tab" to="/quan-tri/goi"><Hinh ten="gia" />Giá gói học</NavLink>}
          {BAT_THANH_TOAN && <NavLink className="tt-tab" to="/quan-tri/thuong"><Hinh ten="thuong" />Thưởng tháng</NavLink>}
        </>}
        <Nhom ten="Nội dung" />
        <NavLink className="tt-tab" to="/quan-tri/noi-dung"><Hinh ten="noi-dung" />Nội dung</NavLink>
        {vaiTro === "quan-tri" && <NavLink className="tt-tab" to="/quan-tri/nhap-de"><Hinh ten="nhap-de" />Nhập đề</NavLink>}
        <NavLink className="tt-tab" to="/quan-tri/cau-bao"><Hinh ten="co" />Câu bị báo</NavLink>
        <Nhom ten="Hệ thống" />
        {vaiTro === "quan-tri" && <>
          <NavLink className="tt-tab" to="/quan-tri/thong-bao"><Hinh ten="chuong" />Thông báo</NavLink>
          <NavLink className="tt-tab" to="/quan-tri/nhat-ky"><Hinh ten="nhat-ky" />Nhật ký</NavLink>
        </>}
        <NavLink className="tt-tab" to="/quan-tri/ma-xac-thuc"><Hinh ten="khoa" />Mã xác thực</NavLink>
        <button type="button" className="nut nho tt-thoat" disabled={dang} onClick={() => void chay(async () => { await qt.dangXuat(); di("/quan-tri", { replace: true }); })}>
          {dang ? "Đang thoát…" : "Đăng xuất"}
        </button>
      </nav>
      {moMenu && <div className="qt-man" aria-hidden="true" onClick={() => datMoMenu(false)} />}
      <div className="tt-qt-noi">{children(vaiTro)}</div>
    </KhungPhuHuynh>
  );
}
