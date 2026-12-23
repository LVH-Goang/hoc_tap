import { useEffect, useState, type ReactNode } from "react";
import { NavLink, Navigate, useNavigate } from "react-router";
import type { VaiTroQuanTri } from "../luu-tru/thanh-toan";
import { useQuanTri } from "../thanh-toan";
import { DangTaiKhung } from "../thanh-phan/GoiHoc";
import { Bt, KhungPhuHuynh, useDangXuLy } from "../thanh-phan/PhuHuynh";
import "./thanh-toan.css";

/**
 * Khung chung của trang quản trị (màn hình 16, 17): thanh việc, vai trò, đăng xuất.
 * Chưa qua hai lớp xác thực thì đưa về /quan-tri. Giáo viên chỉ thấy mục Nội dung: trang chỉ dành cho quản trị
 * (`chiQuanTri`) đưa giáo viên về trang nội dung, không hiện gì về đơn hàng. Máy chủ vẫn là nơi chặn thật.
 */
export const TEN_VAI_TRO: Record<VaiTroQuanTri, string> = { "quan-tri": "Quản trị viên", "giao-vien": "Giáo viên" };

export function KhungQuanTri({ tieuDe, moTa, chiQuanTri, children }: { tieuDe: string; moTa?: string; chiQuanTri?: boolean; children: (vaiTro: VaiTroQuanTri) => ReactNode }) {
  const qt = useQuanTri();
  const di = useNavigate();
  const [vaiTro, datVaiTro] = useState<VaiTroQuanTri | null | undefined>(undefined);
  const { dang, chay } = useDangXuLy();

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
      <nav className="khung-ph tt-qt-thanh" aria-label="Khu quản trị">
        <span className="tt-vai-tro"><Bt ten="may-khac" co={20} />{TEN_VAI_TRO[vaiTro]}</span>
        <NavLink className="tt-tab" to="/quan-tri/noi-dung">Nội dung</NavLink>
        {vaiTro === "quan-tri" && <NavLink className="tt-tab" to="/quan-tri/don">Đơn hàng và gói</NavLink>}
        <button type="button" className="nut nho tt-thoat" disabled={dang} onClick={() => void chay(async () => { await qt.dangXuat(); di("/quan-tri", { replace: true }); })}>
          {dang ? "Đang thoát…" : "Đăng xuất"}
        </button>
      </nav>
      {children(vaiTro)}
    </KhungPhuHuynh>
  );
}
