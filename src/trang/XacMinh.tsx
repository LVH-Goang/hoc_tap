import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { useTaiKhoan } from "../tai-khoan";
import { DongLoi, DongThanhCong, KhungPhuHuynh, ONhapChu, cauLoiDangNhap, denOLoi, useDangXuLy, useDiSauKhiCoPhien } from "../thanh-phan/PhuHuynh";
import { DauTrang } from "../thanh-phan/DauTrang";
import { moCongSauDangNhap, useGiuCong } from "./GocPhuHuynh";

const GIAY_CHO = 60;

/** Màn hình 4 (C13b): nhập mã số gửi qua email. Thư chỉ có mã số, không có link xác minh. */
export function XacMinh() {
  useGiuCong();
  const { dv } = useTaiKhoan();
  const trang = useLocation().state as { email?: string; guiMa?: boolean } | null;
  const email = trang?.email ?? "";
  const diSauPhien = useDiSauKhiCoPhien();
  const [ma, datMa] = useState(""), [loiMa, datLoiMa] = useState(""), [loiChung, datLoiChung] = useState(""), [daGui, datDaGui] = useState(false), [daGuiGanDay, datDaGuiGanDay] = useState(false);
  const [conLai, datConLai] = useState(GIAY_CHO);
  const { dang, chay } = useDangXuLy();
  const { dang: dangGuiLai, chay: chayGuiLai } = useDangXuLy();
  const daGuiLucMo = useRef(false);

  // Vào từ đăng nhập (email chưa xác minh) thì gửi ngay một mã mới
  useEffect(() => {
    if (!trang?.guiMa || !email || daGuiLucMo.current) return;
    daGuiLucMo.current = true;
    void dv.guiLaiMaXacMinh(email).then((r) => {
      if (r.ok) return;
      // Máy chủ giữ khoảng cách 60 giây: mã vừa gửi chưa lâu thì không phải lỗi của người dùng
      if (r.loi === "QUA_NHIEU") { datDaGuiGanDay(true); datConLai(GIAY_CHO); } else datLoiChung(cauLoiDangNhap(r.loi, "ma"));
    });
  }, [dv, email, trang?.guiMa]);

  useEffect(() => {
    if (conLai <= 0) return;
    const h = setTimeout(() => datConLai((x) => x - 1), 1000);
    return () => clearTimeout(h);
  }, [conLai]);

  if (!email) return <Navigate to="/dang-ky" replace />;

  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const m = ma.replace(/\s+/g, "");
    datLoiChung(""); datDaGui(false);
    if (!m) { datLoiMa("Gõ mã số có trong email nhé"); denOLoi(e); return; }
    datLoiMa("");
    await chay(async () => {
      const r = await dv.xacMinhMa(email, m, "dang-ky");
      if (!r.ok) {
        if (r.loi === "SAI_THONG_TIN") datLoiMa(cauLoiDangNhap(r.loi, "ma")); else datLoiChung(cauLoiDangNhap(r.loi, "ma"));
        return; // giữ lại mã đã gõ
      }
      moCongSauDangNhap();
      diSauPhien("/dong-y");
    });
  }
  async function guiLai() {
    datLoiChung(""); datDaGui(false); datDaGuiGanDay(false);
    await chayGuiLai(async () => {
      const r = await dv.guiLaiMaXacMinh(email);
      if (!r.ok) {
        if (r.loi === "QUA_NHIEU") { datDaGuiGanDay(true); datConLai(GIAY_CHO); } else datLoiChung(cauLoiDangNhap(r.loi, "ma"));
        return;
      }
      datDaGui(true); datConLai(GIAY_CHO);
    });
  }

  return (
    <><DauTrang ve="/dang-ky" />
    <KhungPhuHuynh ve="/dang-ky" tieuDe="Nhập mã xác minh" lop="ph-vao" moTa={<>Mã số đã gửi tới <b className="email-hien">{email}</b>. Nếu chưa thấy, xem cả mục thư rác nhé.</>}>
      <form className="khung-ph" onSubmit={gui} noValidate aria-busy={dang}>
        {loiChung && <DongLoi>{loiChung}</DongLoi>}
        {daGuiGanDay && !daGui && <p className="dong-bo" data-kieu="cho">{conLai > 0 ? `Mã đã được gửi cách đây chưa lâu. Kiểm tra hộp thư, hoặc gửi lại sau ${conLai} giây.` : "Chưa thấy mã? Bấm Gửi lại mã bên dưới."}</p>}
        {daGui && <DongThanhCong>Đã gửi mã mới. Dùng mã trong thư mới nhất.</DongThanhCong>}
        <ONhapChu nhan="Mã số" name="ma" autoComplete="one-time-code" inputMode="numeric" autoCapitalize="none" spellCheck={false}
          value={ma} onChange={(e) => datMa(e.target.value)} loi={loiMa} />
        <button className="nut chinh" disabled={dang}>{dang ? "Đang kiểm tra…" : "Xác minh"}</button>
        <button type="button" className="nut" disabled={conLai > 0 || dangGuiLai} onClick={guiLai}>
          {dangGuiLai ? "Đang gửi lại…" : conLai > 0 ? `Gửi lại mã (còn ${conLai} giây)` : "Gửi lại mã"}
        </button>
        <Link className="nut phu" to="/dang-ky">Đổi email</Link>
      </form>
    </KhungPhuHuynh></>
  );
}
