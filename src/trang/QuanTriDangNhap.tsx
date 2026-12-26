import type { MayMoi, VaiTroQuanTri } from "../luu-tru/thanh-toan";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { DANG_TEN } from "../luu-tru/ten-dang-nhap";
import { useQuanTri } from "../thanh-toan";
import { Bt, DongLoi, KhungPhuHuynh, ONhapChu, ONhapMatKhau, cauLoiApi, denOLoi, dungEmail, giu, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { CaiMa } from "./QuanTriMaXacThuc";
import "./thanh-toan.css";

/** Giáo viên chỉ có việc duyệt bài; quản trị vào thẳng việc cần làm */
const TRANG_DAU: Record<VaiTroQuanTri, string> = { "quan-tri": "/quan-tri/tong-quan", "giao-vien": "/quan-tri/noi-dung" };

/**
 * Màn hình 15 (C13b): quản trị, đăng nhập. Trang riêng, không có đường dẫn từ màn hình của bé hay phụ huynh.
 * Hai lớp xác thực: (1) email hoặc tên đăng nhập và mật khẩu, (2) mã từ ứng dụng xác thực. Sai thì chỉ nói "chưa đúng", không nói sai lớp nào.
 * Đường dẫn đề xuất: /quan-tri
 */
export default function QuanTriDangNhap() {
  const qt = useQuanTri();
  const di = useNavigate();
  const [email, datEmail] = useState(""), [mk, datMk] = useState(""), [ma, datMa] = useState("");
  const [loiEmail, datLoiEmail] = useState(""), [loiMk, datLoiMk] = useState(""), [loiMa, datLoiMa] = useState(""), [loiChung, datLoiChung] = useState("");
  const [lanDau, datLanDau] = useState(false), [may, datMay] = useState<MayMoi | null>(null);
  const { dang, chay } = useDangXuLy();

  // Đã đăng nhập đủ hai lớp thì vào thẳng
  useEffect(() => {
    let con = true;
    qt.vaiTro().then((v) => { if (con && v) di(TRANG_DAU[v], { replace: true }); }, () => {});
    return () => { con = false; };
  }, [qt, di]);

  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const em = email.trim(), m = ma.replace(/\s/g, "");
    const le = dungEmail(em) || DANG_TEN.test(em.toLowerCase()) ? "" : "Gõ email hoặc tên đăng nhập";
    const lm = mk ? "" : "Gõ mật khẩu";
    const lma = lanDau || /^\d{6,8}$/.test(m) ? "" : "Mã gồm 6 chữ số trong ứng dụng xác thực";
    datLoiEmail(le); datLoiMk(lm); datLoiMa(lma); datLoiChung("");
    if (le || lm || lma) { denOLoi(e); return; }
    if (lanDau) return void (await chay(async () => {
      const r = await qt.batDauCaiMa(em, mk);
      datMk("");
      if (r.ok) datMay(r.gt);
      else datLoiChung(r.loi.ma === "KHONG_CO_QUYEN" ? "Tên hoặc mật khẩu chưa đúng, hoặc tài khoản này đã cài mã rồi" : cauLoiApi(r.loi));
    }));
    await chay(async () => {
      const r = await qt.dangNhap(em, mk, m);
      if (!r.ok) {
        // Không cho biết sai lớp nào. Email giữ lại, mật khẩu và mã xoá đi để gõ lại.
        const chung = ["KHONG_CO_QUYEN", "HET_PHIEN", "DU_LIEU_SAI"].includes(r.loi.ma) && !r.loi.thuLai;
        datLoiChung(chung ? "Email, mật khẩu hoặc mã chưa đúng" : cauLoiApi(r.loi));
        datMk(""); datMa("");
        return;
      }
      di(TRANG_DAU[r.gt], { replace: true });
    });
  }

  if (may) return (
    <KhungPhuHuynh tieuDe="Khu quản trị" lop="tt tt-qt" moTa="Cài mã xác thực lần đầu.">
      <CaiMa may={may} xacNhan={(m) => qt.xacNhanMay(may, m)} onXong={(v) => di(TRANG_DAU[v], { replace: true })} onHuy={() => { datMay(null); void qt.dangXuat(); }} />
    </KhungPhuHuynh>
  );
  const doiKieu = () => { datLanDau(!lanDau); datLoiChung(""); datLoiMa(""); };
  return (
    <KhungPhuHuynh tieuDe="Khu quản trị" lop="ph-vao qt-vao" moTa="Dành cho người quản lý nội dung và đơn hàng. Cần hai lớp xác thực.">
      <form className="khung-ph tt-dang-nhap" onSubmit={gui} noValidate aria-busy={dang}>
        {loiChung && <DongLoi>{loiChung}</DongLoi>}
        <fieldset className="tt-lop">
          <legend><b className="tt-so-lop">1</b>Tài khoản</legend>
          <ONhapChu nhan="Email hoặc tên đăng nhập" type="text" name="email" autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false}
            value={email} onChange={(e) => datEmail(e.target.value)} loi={loiEmail} />
          <ONhapMatKhau nhan="Mật khẩu" name="mat-khau" value={mk} onChange={(e) => datMk(e.target.value)} loi={loiMk} />
        </fieldset>
        {!lanDau && <fieldset className="tt-lop">
          <legend><b className="tt-so-lop">2</b>Mã xác thực</legend>
          <ONhapChu nhan="Mã 6 chữ số" name="ma-hai-lop" inputMode="numeric" autoComplete="one-time-code" maxLength={9} spellCheck={false}
            goiY="Mở ứng dụng xác thực trên điện thoại và gõ mã đang hiện." value={ma} onChange={(e) => datMa(e.target.value)} loi={loiMa} />
        </fieldset>}
        <button className="nut chinh to" disabled={dang}>{dang ? "Đang kiểm tra…" : lanDau ? "Tiếp tục cài mã" : "Đăng nhập"}</button>
        <button type="button" className="nut phu mx-lan-dau" disabled={dang} onClick={doiKieu}>{lanDau ? "Đã có mã, đăng nhập" : "Chưa cài mã xác thực?"}</button>
        {lanDau && <p className="ghi-chu">{giu("Dùng khi vào lần đầu, hoặc sau khi mã trên điện thoại cũ đã được gỡ.")}</p>}
        <p className="ghi-chu tt-ghi-nho"><Bt ten="dong" co={20} /><span>{giu("Mọi thao tác trong khu này đều được ghi lại.")}</span></p>
      </form>
    </KhungPhuHuynh>
  );
}
