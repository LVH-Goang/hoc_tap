import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { MAT_KHAU_TOI_THIEU } from "../luu-tru/tai-khoan";
import { DANG_KY_EMAIL, DANG_TEN, suaTen } from "../luu-tru/ten-dang-nhap";
import { useTaiKhoan } from "../tai-khoan";
import { ChinhSachDuLieu, DongLoi, KhungPhuHuynh, TabTaiKhoan, ONhapChu, ONhapMatKhau, cauLoiDangNhap, denOLoi, dungEmail, useDangXuLy, useDiSauKhiCoPhien } from "../thanh-phan/PhuHuynh";
import { MaTaiKhoan } from "../thanh-phan/MaTaiKhoan";
import { DauTrang } from "../thanh-phan/DauTrang";
import { moCongSauDangNhap, useGiuCong } from "./GocPhuHuynh";

/** Màn hình 2 (C13b): đăng ký bằng tên đăng nhập và mật khẩu, vào thẳng, không có bước nhập mã.
 * Đổi theo yêu cầu chủ dự án (24/12/2026). Web bật VITE_DANG_KY_EMAIL thì ô này nhận thêm email, khi đó mới cần mã trong thư. */
export function DangKy() {
  useGiuCong();
  const { dv } = useTaiKhoan();
  const di = useNavigate(), diSauPhien = useDiSauKhiCoPhien();
  const [email, datEmail] = useState(""), [mk, datMk] = useState(""), [lienHe, datLienHe] = useState(""), [maKp, datMaKp] = useState("");
  const [loiEmail, datLoiEmail] = useState(""), [loiMk, datLoiMk] = useState(""), [loiChung, datLoiChung] = useState("");
  const { dang, chay } = useDangXuLy();

  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const em = email.trim(), laEmail = em.includes("@");
    const le = laEmail ? (!DANG_KY_EMAIL ? "Không cần email. Chọn một tên đăng nhập nhé" : dungEmail(em) ? "" : "Gõ email theo dạng ten@mail.com nhé")
      : DANG_TEN.test(em) ? "" : "Tên từ 3 đến 30 chữ, bắt đầu bằng chữ hoặc số";
    const lm = mk.length >= MAT_KHAU_TOI_THIEU ? "" : `Mật khẩu cần ít nhất ${MAT_KHAU_TOI_THIEU} ký tự (hiện có ${mk.length})`;
    datLoiEmail(le); datLoiMk(lm); datLoiChung("");
    if (le || lm) { denOLoi(e); return; }
    await chay(async () => {
      const r = await dv.dangKy(em, mk, lienHe);
      if (!r.ok) {
        if (r.loi === "MAT_KHAU_YEU") datLoiMk(cauLoiDangNhap(r.loi));
        else if (r.loi === "TEN_DA_CO") datLoiEmail(cauLoiDangNhap(r.loi));
        else datLoiChung(cauLoiDangNhap(r.loi, "dang-ky"));
        return;
      }
      if (r.gt.canXacMinh) di("/xac-minh", { state: { email: em } });
      else { moCongSauDangNhap(); if (r.gt.maKhoiPhuc) datMaKp(r.gt.maKhoiPhuc); else diSauPhien("/dong-y"); }
    });
  }

  // Tài khoản đã có và đã đăng nhập: đưa mã khôi phục trước, bấm tiếp mới sang bước đồng ý
  if (maKp) return (
    <KhungPhuHuynh tieuDe="Giữ mã khôi phục" lop="ph-vao" moTa="Tài khoản đã tạo xong. Còn một việc nhỏ.">
      <section className="khung-ph" aria-label="Mã khôi phục">
        <MaTaiKhoan ten={email.trim()} ma={maKp} />
        <button type="button" className="nut chinh" onClick={() => diSauPhien("/dong-y")}>Đã giữ mã, tiếp tục</button>
      </section>
    </KhungPhuHuynh>
  );

  return (
    <><DauTrang ve="/dang-nhap" />
    <KhungPhuHuynh ve="/dang-nhap" tieuDe="Tạo tài khoản phụ huynh" lop="ph-vao" moTa="Để bé học tiếp trên mọi máy và bố mẹ xem được bé học thế nào.">
      <form className="khung-ph" onSubmit={gui} noValidate aria-busy={dang}>
        <TabTaiKhoan dang="dang-ky" />
        {loiChung && <DongLoi>{loiChung}</DongLoi>}
        <ONhapChu nhan={DANG_KY_EMAIL ? "Tên đăng nhập hoặc email" : "Tên đăng nhập"} name="ten" autoComplete="username" autoCapitalize="none" spellCheck={false}
          goiY="Chữ thường không dấu và số, ví dụ mebong88."
          value={email} onChange={(e) => { const v = e.target.value; datEmail(v.includes("@") ? v : suaTen(v)); datLoiEmail(""); }} loi={loiEmail} />
        <ONhapMatKhau nhan="Mật khẩu" moi name="mat-khau" value={mk} onChange={(e) => datMk(e.target.value)} loi={loiMk}
          goiY={`Ít nhất ${MAT_KHAU_TOI_THIEU} ký tự. Có thể dán từ trình quản lý mật khẩu.`} />
        <ONhapChu nhan="Số Zalo (không bắt buộc)" name="lien-he" autoComplete="tel" inputMode="tel" maxLength={60} goiY="Để tìm lại tài khoản khi quên cả mật khẩu và mã khôi phục." value={lienHe} onChange={(e) => datLienHe(e.target.value)} />
        <details className="chinh-sach">
          <summary>Đọc chính sách dữ liệu</summary>
          <ChinhSachDuLieu />
        </details>
        <button className="nut chinh" disabled={dang}>{dang ? "Đang tạo tài khoản…" : "Tạo tài khoản"}</button>
        <p className="ghi-chu giua-chu">{DANG_KY_EMAIL && "Đăng ký bằng email thì cần nhập thêm mã số gửi trong thư. "}Việc đồng ý lưu dữ liệu học của bé được hỏi riêng ở bước sau, chưa đồng ý thì chưa lưu dữ liệu học của bé.</p>
        <Link className="nut phu" to="/dang-nhap">Đã có tài khoản? Đăng nhập</Link>
      </form>
    </KhungPhuHuynh></>
  );
}
