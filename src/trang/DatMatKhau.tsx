import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router";
import { MAT_KHAU_TOI_THIEU } from "../luu-tru/tai-khoan";
import { useTaiKhoan } from "../tai-khoan";
import { DongLoi, Bt, KhungPhuHuynh, ONhapMatKhau, cauLoiDangNhap, denOLoi, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { DangTai } from "../thanh-phan/TrangThai";
import { moCongSauDangNhap, useGiuCong } from "./GocPhuHuynh";

/** Màn hình 6 (C13b): chỉ vào được bằng phiên khôi phục mật khẩu */
export function DatMatKhau() {
  useGiuCong();
  const { dv, phien, san } = useTaiKhoan();
  const di = useNavigate();
  const [mk, datMk] = useState(""), [loiMk, datLoiMk] = useState(""), [loiChung, datLoiChung] = useState("");
  const { dang, chay } = useDangXuLy();

  if (!san) return <DangTai />;
  if (!phien?.khoiPhucMatKhau && !dang) return <Navigate to="/dang-nhap" replace />;

  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    datLoiChung("");
    if (mk.length < MAT_KHAU_TOI_THIEU) { datLoiMk(`Mật khẩu cần ít nhất ${MAT_KHAU_TOI_THIEU} ký tự (hiện có ${mk.length})`); denOLoi(e); return; }
    datLoiMk("");
    await chay(async () => {
      const r = await dv.datMatKhauMoi(mk, true);
      if (!r.ok) {
        if (r.loi === "MAT_KHAU_YEU") datLoiMk(cauLoiDangNhap(r.loi)); else datLoiChung(cauLoiDangNhap(r.loi, "mat-khau"));
        return; // giữ lại mật khẩu đã gõ
      }
      moCongSauDangNhap();
      const p = await dv.phien();
      di(p && !p.khoiPhucMatKhau ? "/" : "/dang-nhap", { replace: true });
    });
  }

  return (
    <KhungPhuHuynh tieuDe="Đặt mật khẩu mới" lop="ph-vao">
      <form className="khung-ph" onSubmit={gui} noValidate aria-busy={dang}>
        {loiChung && <DongLoi>{loiChung}</DongLoi>}
        <ONhapMatKhau nhan="Mật khẩu mới" moi name="mat-khau-moi" value={mk} onChange={(e) => datMk(e.target.value)} loi={loiMk}
          goiY={`Ít nhất ${MAT_KHAU_TOI_THIEU} ký tự. Có thể dán từ trình quản lý mật khẩu.`} />
        {/* Không cho chọn: máy chủ xác thực thu hồi các phiên khác mỗi khi đổi mật khẩu, nên chỉ báo trước */}
        <div className="bao-may-khac"><Bt ten="may-khac" co={34} />
          <p><b>Các máy khác sẽ được đăng xuất</b><span>Cần dùng tiếp máy nào thì đăng nhập lại ở máy đó bằng mật khẩu mới.</span></p>
        </div>
        <button className="nut chinh" disabled={dang}>{dang ? "Đang lưu…" : "Lưu mật khẩu mới"}</button>
      </form>
    </KhungPhuHuynh>
  );
}
