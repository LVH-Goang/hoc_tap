import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { PHIEN_BAN_CHINH_SACH } from "../luu-tru/tai-khoan";
import { DANG_TEN } from "../luu-tru/ten-dang-nhap";
import { useTaiKhoan } from "../tai-khoan";
import type { Be } from "../luu-tru/kieu-luu";
import { DongLoi, HopBeTaiKhoanKhac, KhungPhuHuynh, TabTaiKhoan, ONhapChu, ONhapMatKhau, ThanhTrangThaiDongBo, cauLoiDangNhap, denOLoi, dungEmail, useDangXuLy, useDiSauKhiCoPhien } from "../thanh-phan/PhuHuynh";
import { useVuon } from "../vuon";
import { DauTrang } from "../thanh-phan/DauTrang";
import { moCongSauDangNhap, useGiuCong } from "./GocPhuHuynh";

/** Màn hình 3 (C13b): đăng nhập. Sai thì chỉ nói "chưa đúng", không nói sai phần nào, và giữ lại email đã nhập. */
export function DangNhap() {
  useGiuCong();
  const { dv, dongBo } = useTaiKhoan();
  const { kho, lamMoi, xoaBe } = useVuon();
  const di = useNavigate(), diSauPhien = useDiSauKhiCoPhien();
  // Lời nhắn từ màn trước (xoá tài khoản xong mà máy này không xoá được dữ liệu)
  const nhan = (useLocation().state as { nhan?: string } | null)?.nhan;
  const [email, datEmail] = useState(""), [mk, datMk] = useState("");
  const [loiEmail, datLoiEmail] = useState(""), [loiMk, datLoiMk] = useState(""), [loiChung, datLoiChung] = useState("");
  const [khac, datKhac] = useState<Be[]>([]);
  const { dang, chay } = useDangXuLy();

  /** Kéo dữ liệu về rồi vào vườn. Mất mạng hay chậm thì vẫn vào: bé không phải chờ, đồng bộ tự thử lại sau. */
  async function vaoVuon() {
    await Promise.race([dv.dongBoNgay(kho()).catch(() => null), new Promise((x) => setTimeout(x, 8000))]);
    await lamMoi();
    // Bé học thử còn trên máy (chưa thuộc tài khoản nào): hỏi chuyển tiến độ, không tự đưa lên (C13b)
    const [ds, nay, khacLuc] = await Promise.all([kho().dsBe(), dv.beCuaTaiKhoanNay(kho()), dv.beCuaTaiKhoanKhac(kho())]).catch(() => [[], [], []] as Be[][]);
    const hocThu = ds.filter((b) => !nay.some((x) => x.id === b.id) && !khacLuc.some((x) => x.id === b.id));
    // daHoi: bé của tài khoản khác đã được hỏi ở màn này, màn sau không hỏi lại
    if (hocThu.length) diSauPhien("/chuyen-tien-do", false, { daHoi: true }); else diSauPhien("/");
  }

  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const em = email.trim();
    const le = dungEmail(em) || DANG_TEN.test(em.toLowerCase()) ? "" : "Gõ email, hoặc tên đăng nhập được cấp";
    const lm = mk ? "" : "Gõ mật khẩu nhé";
    datLoiEmail(le); datLoiMk(lm); datLoiChung("");
    if (le || lm) { denOLoi(e); return; }
    await chay(async () => {
      const r = await dv.dangNhap(em, mk);
      if (!r.ok) {
        if (r.loi === "EMAIL_CHUA_XAC_MINH") { di("/xac-minh", { state: { email: em, guiMa: true } }); return; }
        // Câu "chưa đúng" nằm ngay dưới ô mật khẩu; email vẫn giữ nguyên để không phải gõ lại
        if (r.loi === "SAI_THONG_TIN") datLoiMk(cauLoiDangNhap(r.loi, "dang-nhap")); else datLoiChung(cauLoiDangNhap(r.loi, "dang-nhap"));
        return;
      }
      moCongSauDangNhap(); // vừa gõ đúng mật khẩu: không hỏi thêm PIN
      // Đã có đồng ý đúng phiên bản chính sách thì kéo dữ liệu về, chưa thì hỏi đồng ý trước
      const dy = await dv.dongYHienTai();
      if (dy.ok && dy.gt?.dongY && dy.gt.phienBan === PHIEN_BAN_CHINH_SACH) {
        // Máy dùng chung có thể còn bé của tài khoản khác: hỏi trước khi kéo dữ liệu về
        const k = await dv.beCuaTaiKhoanKhac(kho());
        if (k.length) { datKhac(k); return; }
        await vaoVuon();
      } else diSauPhien("/dong-y");
    });
  }

  return (
    <><DauTrang ve="/" />
    <KhungPhuHuynh ve="/" tieuDe="Phụ huynh đăng nhập" moTa="Để bé học tiếp trên mọi máy và bố mẹ xem được bé học thế nào." lop="ph-vao">
      <form className="khung-ph" onSubmit={gui} noValidate aria-busy={dang}>
        <TabTaiKhoan dang="dang-nhap" />
        {/* Phiên hết hạn hoặc bị thu hồi: nói rõ, không để phụ huynh tưởng vẫn đang đồng bộ */}
        {dongBo.loai === "het-phien" && <ThanhTrangThaiDongBo trangThai={dongBo} />}
        {nhan && <DongLoi>{nhan}</DongLoi>}
        {loiChung && <DongLoi>{loiChung}</DongLoi>}
        <ONhapChu nhan="Email hoặc tên đăng nhập" type="text" name="email" autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false}
          value={email} onChange={(e) => datEmail(e.target.value)} loi={loiEmail} />
        <ONhapMatKhau nhan="Mật khẩu" name="mat-khau" value={mk} onChange={(e) => datMk(e.target.value)} loi={loiMk} />
        <button className="nut chinh" disabled={dang}>{dang ? "Đang đăng nhập…" : "Đăng nhập"}</button>
        <div className="hang-link">
          <Link className="nut phu" to="/quen-mat-khau">Quên mật khẩu?</Link>
          <Link className="nut phu" to="/dang-ky">Chưa có tài khoản? Đăng ký</Link>
        </div>
      </form>
      <HopBeTaiKhoanKhac ds={khac} dang={dang} onXoa={() => chay(async () => {
        datLoiChung("");
        try { for (const b of khac) await xoaBe(b.id); }
        catch { datKhac([]); datLoiChung("Máy không ghi được dữ liệu nên chưa xoá được bé của tài khoản khác. Bấm Đăng nhập để thử lại."); return; }
        datKhac([]); await vaoVuon();
      })} onGiu={() => chay(async () => { datKhac([]); await vaoVuon(); })} />
    </KhungPhuHuynh></>
  );
}
