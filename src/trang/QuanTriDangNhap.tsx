import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useQuanTri } from "../thanh-toan";
import { Bt, DongLoi, KhungPhuHuynh, ONhapChu, ONhapMatKhau, cauLoiApi, denOLoi, dungEmail, giu, useDangXuLy } from "../thanh-phan/PhuHuynh";
import "./thanh-toan.css";

/**
 * Màn hình 15 (C13b): quản trị, đăng nhập. Trang riêng, không có đường dẫn từ màn hình của bé hay phụ huynh.
 * Hai lớp xác thực: (1) email và mật khẩu, (2) mã từ ứng dụng xác thực. Sai thì chỉ nói "chưa đúng", không nói sai lớp nào.
 * Đường dẫn đề xuất: /quan-tri
 */
export default function QuanTriDangNhap() {
  const qt = useQuanTri();
  const di = useNavigate();
  const [email, datEmail] = useState(""), [mk, datMk] = useState(""), [ma, datMa] = useState("");
  const [loiEmail, datLoiEmail] = useState(""), [loiMk, datLoiMk] = useState(""), [loiMa, datLoiMa] = useState(""), [loiChung, datLoiChung] = useState("");
  const { dang, chay } = useDangXuLy();

  // Đã đăng nhập đủ hai lớp thì vào thẳng
  useEffect(() => {
    let con = true;
    qt.vaiTro().then((v) => { if (con && v) di("/quan-tri/noi-dung", { replace: true }); }, () => {});
    return () => { con = false; };
  }, [qt, di]);

  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const em = email.trim(), m = ma.replace(/\s/g, "");
    const le = dungEmail(em) ? "" : "Gõ email theo dạng ten@mail.com";
    const lm = mk ? "" : "Gõ mật khẩu";
    const lma = /^\d{6,8}$/.test(m) ? "" : "Mã gồm 6 chữ số trong ứng dụng xác thực";
    datLoiEmail(le); datLoiMk(lm); datLoiMa(lma); datLoiChung("");
    if (le || lm || lma) { denOLoi(e); return; }
    await chay(async () => {
      const r = await qt.dangNhap(em, mk, m);
      if (!r.ok) {
        // Không cho biết sai lớp nào. Email giữ lại, mật khẩu và mã xoá đi để gõ lại.
        const chung = ["KHONG_CO_QUYEN", "HET_PHIEN", "DU_LIEU_SAI"].includes(r.loi.ma) && !r.loi.thuLai;
        datLoiChung(chung ? "Email, mật khẩu hoặc mã chưa đúng" : cauLoiApi(r.loi));
        datMk(""); datMa("");
        return;
      }
      di("/quan-tri/noi-dung", { replace: true });
    });
  }

  return (
    <KhungPhuHuynh tieuDe="Khu quản trị" moTa="Dành cho người quản lý nội dung và đơn hàng. Cần hai lớp xác thực." lop="tt tt-qt tt-dn">
      <form className="khung-ph tt-dang-nhap" onSubmit={gui} noValidate aria-busy={dang}>
        {loiChung && <DongLoi>{loiChung}</DongLoi>}
        <fieldset className="tt-lop">
          <legend><b className="tt-so-lop">1</b>Email và mật khẩu</legend>
          <ONhapChu nhan="Email" type="email" name="email" autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false}
            value={email} onChange={(e) => datEmail(e.target.value)} loi={loiEmail} />
          <ONhapMatKhau nhan="Mật khẩu" name="mat-khau" value={mk} onChange={(e) => datMk(e.target.value)} loi={loiMk} />
        </fieldset>
        <fieldset className="tt-lop">
          <legend><b className="tt-so-lop">2</b>Mã xác thực</legend>
          <ONhapChu nhan="Mã 6 chữ số" name="ma-hai-lop" inputMode="numeric" autoComplete="one-time-code" maxLength={9} spellCheck={false}
            goiY="Mở ứng dụng xác thực trên điện thoại và gõ mã đang hiện." value={ma} onChange={(e) => datMa(e.target.value)} loi={loiMa} />
        </fieldset>
        <button className="nut chinh to" disabled={dang}>{dang ? "Đang kiểm tra…" : "Đăng nhập"}</button>
        <p className="ghi-chu tt-ghi-nho"><Bt ten="dong" co={20} /><span>{giu("Mọi thao tác trong khu này đều được ghi lại.")}</span></p>
      </form>
    </KhungPhuHuynh>
  );
}
