import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { MAT_KHAU_TOI_THIEU } from "../luu-tru/tai-khoan";
import { DANG_KY_EMAIL, LIEN_HE, suaTen } from "../luu-tru/ten-dang-nhap";
import { useTaiKhoan } from "../tai-khoan";
import { DongLoi, DongThanhCong, KhungPhuHuynh, ONhapChu, ONhapMatKhau, cauLoiDangNhap, denOLoi, dungEmail, useDangXuLy, useDiSauKhiCoPhien } from "../thanh-phan/PhuHuynh";
import { MaTaiKhoan } from "../thanh-phan/MaTaiKhoan";
import { DauTrang } from "../thanh-phan/DauTrang";

/** Màn hình 5 (C13b): hai bước ngay trong trang. Luôn báo cùng một câu dù email có tài khoản hay không. */
export function QuenMatKhau() {
  const { dv } = useTaiKhoan();
  const diSauPhien = useDiSauKhiCoPhien();
  const [buoc, datBuoc] = useState<1 | 2>(1);
  const [email, datEmail] = useState(""), [ma, datMa] = useState("");
  const [loiEmail, datLoiEmail] = useState(""), [loiMa, datLoiMa] = useState(""), [loiChung, datLoiChung] = useState("");
  const { dang, chay } = useDangXuLy();
  const [bangTen, datBangTen] = useState(false);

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

  if (!DANG_KY_EMAIL || bangTen) return <BangMaKhoiPhuc />;
  if (buoc === 1) {
    return (
      <><DauTrang ve="/dang-nhap" />
      <KhungPhuHuynh ve="/dang-nhap" tieuDe="Quên mật khẩu" lop="ph-vao" moTa="Gõ email đã đăng ký, mình sẽ gửi một mã số để đặt mật khẩu mới.">
        <form className="khung-ph" onSubmit={guiEmail} noValidate aria-busy={dang}>
          {loiChung && <DongLoi>{loiChung}</DongLoi>}
          <ONhapChu nhan="Email" type="email" name="email" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false}
            value={email} onChange={(e) => datEmail(e.target.value)} loi={loiEmail} />
          <button className="nut chinh" disabled={dang}>{dang ? "Đang gửi…" : "Gửi mã"}</button>
          <button type="button" className="nut" onClick={() => datBangTen(true)}>Tài khoản dùng tên đăng nhập</button>
          <Link className="nut phu" to="/dang-nhap">Quay lại đăng nhập</Link>
        </form>
      </KhungPhuHuynh></>
    );
  }
  return (
    <><DauTrang ve="/dang-nhap" />
    <KhungPhuHuynh ve="/dang-nhap" tieuDe="Nhập mã để đặt mật khẩu mới" lop="ph-vao">
      <form className="khung-ph" onSubmit={guiMa} noValidate aria-busy={dang}>
        <DongThanhCong>Nếu email này có tài khoản, mã đã được gửi.</DongThanhCong>
        {loiChung && <DongLoi>{loiChung}</DongLoi>}
        <ONhapChu nhan="Mã số" name="ma" autoComplete="one-time-code" inputMode="numeric" autoCapitalize="none" spellCheck={false}
          value={ma} onChange={(e) => datMa(e.target.value)} loi={loiMa} goiY="Xem cả mục thư rác nếu chưa thấy thư." />
        <button className="nut chinh" disabled={dang}>{dang ? "Đang kiểm tra…" : "Tiếp tục"}</button>
        <button type="button" className="nut phu" onClick={() => { datBuoc(1); datMa(""); datLoiMa(""); datLoiChung(""); }}>Đổi email hoặc gửi lại mã</button>
      </form>
    </KhungPhuHuynh></>
  );
}

/** Tài khoản dùng tên: tự đặt mật khẩu mới bằng mã khôi phục, không cần nhắn ai. Chỉ khi mất cả mã mới nhờ quản trị. */
function BangMaKhoiPhuc() {
  const { dv } = useTaiKhoan();
  const [ten, datTen] = useState(""), [ma, datMa] = useState(""), [mk, datMk] = useState(""), [maMoi, datMaMoi] = useState("");
  const [loiTen, datLoiTen] = useState(""), [loiMa, datLoiMa] = useState(""), [loiMk, datLoiMk] = useState(""), [loiChung, datLoiChung] = useState("");
  const { dang, chay } = useDangXuLy();

  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const lt = ten ? "" : "Gõ tên đăng nhập nhé", lm = ma.replace(/[^a-z0-9]/gi, "").length === 12 ? "" : "Mã gồm 12 chữ và số, ví dụ K7MW-P3XD-9HQA";
    const lk = mk.length >= MAT_KHAU_TOI_THIEU ? "" : `Mật khẩu cần ít nhất ${MAT_KHAU_TOI_THIEU} ký tự (hiện có ${mk.length})`;
    datLoiTen(lt); datLoiMa(lm); datLoiMk(lk); datLoiChung("");
    if (lt || lm || lk) { denOLoi(e); return; }
    await chay(async () => {
      const r = await dv.datLaiBangMa(ten, ma, mk);
      if (r.ok) { datMaMoi(r.gt.maKhoiPhuc); return; }
      if (r.loi === "SAI_THONG_TIN") datLoiMa("Tên hoặc mã khôi phục chưa đúng");
      else if (r.loi === "MAT_KHAU_YEU") datLoiMk(cauLoiDangNhap(r.loi));
      else datLoiChung(cauLoiDangNhap(r.loi, "mat-khau"));
    });
  }

  if (maMoi) return (
    <KhungPhuHuynh tieuDe="Đã đổi mật khẩu" lop="ph-vao" moTa="Mã cũ hết dùng. Đây là mã khôi phục mới cho lần sau.">
      <section className="khung-ph" aria-label="Mã khôi phục mới">
        <MaTaiKhoan ten={ten} ma={maMoi} />
        <Link className="nut chinh" to="/dang-nhap">Đã giữ mã, đăng nhập</Link>
      </section>
    </KhungPhuHuynh>
  );
  return (
    <><DauTrang ve="/dang-nhap" />
    <KhungPhuHuynh ve="/dang-nhap" tieuDe="Quên mật khẩu" lop="ph-vao" moTa="Dùng mã khôi phục đã nhận lúc tạo tài khoản để đặt mật khẩu mới.">
      <form className="khung-ph" onSubmit={gui} noValidate aria-busy={dang}>
        {loiChung && <DongLoi>{loiChung}</DongLoi>}
        <ONhapChu nhan="Tên đăng nhập" name="ten" autoComplete="username" autoCapitalize="none" spellCheck={false} value={ten} onChange={(e) => datTen(suaTen(e.target.value))} loi={loiTen} />
        <ONhapChu nhan="Mã khôi phục" name="ma-khoi-phuc" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={20} value={ma} onChange={(e) => datMa(e.target.value.toUpperCase())} loi={loiMa} />
        <ONhapMatKhau nhan="Mật khẩu mới" moi name="mat-khau-moi" value={mk} onChange={(e) => datMk(e.target.value)} loi={loiMk} goiY={`Ít nhất ${MAT_KHAU_TOI_THIEU} ký tự.`} />
        <button className="nut chinh" disabled={dang}>{dang ? "Đang đổi…" : "Đặt mật khẩu mới"}</button>
        <details><summary>Mất cả mã khôi phục?</summary><p>Nhắn {LIEN_HE ? <b>{LIEN_HE}</b> : "người quản lý trang"} kèm tên đăng nhập để được đặt lại. Bài học của các bé vẫn còn nguyên.</p></details>
        <Link className="nut phu" to="/dang-nhap">Quay lại đăng nhập</Link>
      </form>
    </KhungPhuHuynh></>
  );
}
