import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { MAT_KHAU_TOI_THIEU } from "../luu-tru/tai-khoan";
import { useTaiKhoan } from "../tai-khoan";
import { ChinhSachDuLieu, DongLoi, KhungPhuHuynh, ONhapChu, ONhapMatKhau, cauLoiDangNhap, denOLoi, dungEmail, useDangXuLy, useDiSauKhiCoPhien } from "../thanh-phan/PhuHuynh";

/** Màn hình 2 (C13b): đăng ký bằng email và mật khẩu */
export function DangKy() {
  const { dv } = useTaiKhoan();
  const di = useNavigate(), diSauPhien = useDiSauKhiCoPhien();
  const [email, datEmail] = useState(""), [mk, datMk] = useState("");
  const [loiEmail, datLoiEmail] = useState(""), [loiMk, datLoiMk] = useState(""), [loiChung, datLoiChung] = useState("");
  const { dang, chay } = useDangXuLy();

  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const em = email.trim();
    const le = dungEmail(em) ? "" : "Gõ email theo dạng ten@mail.com nhé";
    const lm = mk.length >= MAT_KHAU_TOI_THIEU ? "" : `Mật khẩu cần ít nhất ${MAT_KHAU_TOI_THIEU} ký tự (hiện có ${mk.length})`;
    datLoiEmail(le); datLoiMk(lm); datLoiChung("");
    if (le || lm) { denOLoi(e); return; }
    await chay(async () => {
      const r = await dv.dangKy(em, mk);
      if (!r.ok) {
        if (r.loi === "MAT_KHAU_YEU") datLoiMk(cauLoiDangNhap(r.loi));
        else datLoiChung(cauLoiDangNhap(r.loi, "dang-ky"));
        return;
      }
      if (r.gt.canXacMinh) di("/xac-minh", { state: { email: em } });
      else diSauPhien("/dong-y");
    });
  }

  return (
    <KhungPhuHuynh tieuDe="Tạo tài khoản phụ huynh" moTa="Để bé học tiếp trên mọi máy và bố mẹ xem được bé học thế nào.">
      <form className="khung-ph" onSubmit={gui} noValidate aria-busy={dang}>
        {loiChung && <DongLoi>{loiChung}</DongLoi>}
        <ONhapChu nhan="Email" type="email" name="email" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false}
          value={email} onChange={(e) => datEmail(e.target.value)} loi={loiEmail} />
        <ONhapMatKhau nhan="Mật khẩu" moi name="mat-khau" value={mk} onChange={(e) => datMk(e.target.value)} loi={loiMk}
          goiY={`Ít nhất ${MAT_KHAU_TOI_THIEU} ký tự. Có thể dán từ trình quản lý mật khẩu.`} />
        <details className="chinh-sach">
          <summary>Đọc chính sách dữ liệu</summary>
          <ChinhSachDuLieu />
        </details>
        <button className="nut chinh" disabled={dang}>{dang ? "Đang tạo tài khoản…" : "Tạo tài khoản"}</button>
        <p className="ghi-chu giua-chu">Sau khi tạo, một mã số sẽ được gửi tới email để xác minh. Email và mật khẩu được lưu ngay khi tạo tài khoản. Việc đồng ý lưu dữ liệu học của bé được hỏi riêng ở bước sau, chưa đồng ý thì chưa lưu dữ liệu học của bé.</p>
        <Link className="nut phu" to="/dang-nhap">Đã có tài khoản? Đăng nhập</Link>
      </form>
    </KhungPhuHuynh>
  );
}
