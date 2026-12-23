import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { useTaiKhoan } from "../tai-khoan";
import { DongLoi, DongThanhCong, KhungPhuHuynh, ONhapChu, cauLoiDangNhap, denOLoi, dungEmail, useDangXuLy, useDiSauKhiCoPhien } from "../thanh-phan/PhuHuynh";

/** Màn hình 5 (C13b): hai bước ngay trong trang. Luôn báo cùng một câu dù email có tài khoản hay không. */
export function QuenMatKhau() {
  const { dv } = useTaiKhoan();
  const diSauPhien = useDiSauKhiCoPhien();
  const [buoc, datBuoc] = useState<1 | 2>(1);
  const [email, datEmail] = useState(""), [ma, datMa] = useState("");
  const [loiEmail, datLoiEmail] = useState(""), [loiMa, datLoiMa] = useState(""), [loiChung, datLoiChung] = useState("");
  const { dang, chay } = useDangXuLy();

  async function guiEmail(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const em = email.trim();
    datLoiChung("");
    if (!dungEmail(em)) { datLoiEmail("Gõ email theo dạng ten@mail.com nhé"); denOLoi(e); return; }
    datLoiEmail("");
    await chay(async () => {
      const r = await dv.quenMatKhau(em);
      if (!r.ok) { datLoiChung(cauLoiDangNhap(r.loi, "ma")); return; } // mất mạng: giữ email đã nhập
      datBuoc(2);
    });
  }
  async function guiMa(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const m = ma.replace(/\s+/g, "");
    datLoiChung("");
    if (!m) { datLoiMa("Gõ mã số có trong email nhé"); denOLoi(e); return; }
    datLoiMa("");
    await chay(async () => {
      const r = await dv.xacMinhMa(email.trim(), m, "khoi-phuc");
      if (!r.ok) {
        if (r.loi === "SAI_THONG_TIN") datLoiMa(cauLoiDangNhap(r.loi, "ma")); else datLoiChung(cauLoiDangNhap(r.loi, "ma"));
        return;
      }
      diSauPhien("/dat-mat-khau", true);
    });
  }

  if (buoc === 1) {
    return (
      <KhungPhuHuynh tieuDe="Quên mật khẩu" moTa="Gõ email đã đăng ký, mình sẽ gửi một mã số để đặt mật khẩu mới.">
        <form className="khung-ph" onSubmit={guiEmail} noValidate aria-busy={dang}>
          {loiChung && <DongLoi>{loiChung}</DongLoi>}
          <ONhapChu nhan="Email" type="email" name="email" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false}
            value={email} onChange={(e) => datEmail(e.target.value)} loi={loiEmail} />
          <button className="nut chinh" disabled={dang}>{dang ? "Đang gửi…" : "Gửi mã"}</button>
          <Link className="nut phu" to="/dang-nhap">Quay lại đăng nhập</Link>
        </form>
      </KhungPhuHuynh>
    );
  }
  return (
    <KhungPhuHuynh tieuDe="Nhập mã để đặt mật khẩu mới">
      <form className="khung-ph" onSubmit={guiMa} noValidate aria-busy={dang}>
        <DongThanhCong>Nếu email này có tài khoản, mã đã được gửi.</DongThanhCong>
        {loiChung && <DongLoi>{loiChung}</DongLoi>}
        <ONhapChu nhan="Mã số" name="ma" autoComplete="one-time-code" inputMode="numeric" autoCapitalize="none" spellCheck={false}
          value={ma} onChange={(e) => datMa(e.target.value)} loi={loiMa} goiY="Xem cả mục thư rác nếu chưa thấy thư." />
        <button className="nut chinh" disabled={dang}>{dang ? "Đang kiểm tra…" : "Tiếp tục"}</button>
        <button type="button" className="nut phu" onClick={() => { datBuoc(1); datMa(""); datLoiMa(""); datLoiChung(""); }}>Đổi email hoặc gửi lại mã</button>
      </form>
    </KhungPhuHuynh>
  );
}
