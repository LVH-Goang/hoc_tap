import { Link, useLocation } from "react-router";
import { useTaiKhoan } from "../tai-khoan";

/** Đăng nhập, Đăng ký (hoặc Tài khoản) trên thanh đầu. Chỉ bản có tài khoản, cùng điều kiện với các tuyến /dang-ky, /dang-nhap */
export function LoiTaiKhoan() {
  const { dv, phien } = useTaiKhoan();
  const { pathname } = useLocation();
  if (!dv.coBackend) return null;
  if (phien) return <Link className="nut nho tk-nut tk-vao" to="/tai-khoan"><HinhNguoi />Tài khoản</Link>;
  return <>
    <Link className="nut nho tk-nut tk-vao" to="/dang-nhap" aria-label={pathname === "/gioi-thieu" ? "Phụ huynh đăng nhập" : undefined}><HinhNguoi />Đăng nhập</Link>
    <Link className="nut nho tk-nut tk-moi" to="/dang-ky"><HinhNguoi them />Đăng ký</Link>
  </>;
}

const HinhNguoi = ({ them }: { them?: boolean }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <circle cx={them ? 9 : 12} cy="8" r="4" /><path d={them ? "M2.5 20c1-4 4-5.5 6.5-5.5s5.5 1.5 6.5 5.5M19 8v7M15.5 11.5h7" : "M5 20c1-4 4-5.5 7-5.5s6 1.5 7 5.5"} />
</svg>;
