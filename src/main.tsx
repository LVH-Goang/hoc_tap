import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router";
import "./phong-chu/phong-chu.css";
import "./kieu-dang.css";
import { ChanLoi, DangTai, ThongBao } from "./thanh-phan/TrangThai";
import { NguonTaiKhoan, useTaiKhoan } from "./tai-khoan";
import { BaiGiang } from "./trang/BaiGiang";
import { CAC_MON } from "./noi-dung";
import { BeMoi, ChonBe } from "./trang/ChonBe";
import { KetQua } from "./trang/KetQua";
import { KhuVuon } from "./trang/KhuVuon";
import { OnTap } from "./trang/OnTap";
import VeVuon from "./trang/VeVuon";
import { LamBai } from "./trang/LamBai";
import { ChuyenTienDo } from "./trang/ChuyenTienDo";
import { DangKy } from "./trang/DangKy";
import { DangNhap } from "./trang/DangNhap";
import { DatMatKhau } from "./trang/DatMatKhau";
import { DongY } from "./trang/DongY";
import { GioiThieu } from "./trang/GioiThieu";
import { GocCuaEm } from "./trang/GocCuaEm";
import { GiayKhen } from "./trang/GiayKhen";
import { DanhSachTroChoi, MotTroChoi } from "./trang/TroChoi";
import { GocHoc, MotCongCu } from "./trang/GocHoc";
import { ChonDe, DauVao, LamDe } from "./trang/DeKiemTra";
import { DanhSachDeNhap, LamDeNhap } from "./trang/DeNhapCuaBe";
import { SoCauSai } from "./trang/SoCauSai";
import { HoSoBe } from "./trang/HoSoBe";
import { QuenMatKhau } from "./trang/QuenMatKhau";
import { TaiKhoan } from "./trang/TaiKhoan";
import { XacMinh } from "./trang/XacMinh";
import { NguonVuon, useVuon } from "./vuon";
import { NguonGoi } from "./goi-hoc";
import { layHenVe } from "./thanh-phan/PhuHuynh";
import { NguonThanhToan } from "./thanh-toan";
import type { DichVuQuanTri, DichVuThanhToan } from "./luu-tru/thanh-toan";
import ThanhToanCacGoi from "./trang/ThanhToanCacGoi";
import ThanhToanQR from "./trang/ThanhToanQR";
import ThanhToanKetQua from "./trang/ThanhToanKetQua";
import ThanhToanLichSu from "./trang/ThanhToanLichSu";
import QuanTriDangNhap from "./trang/QuanTriDangNhap";
import QuanTriNoiDung from "./trang/QuanTriNoiDung";
import QuanTriDonHang from "./trang/QuanTriDonHang";
import QuanTriTaiKhoan from "./trang/QuanTriTaiKhoan";
import QuanTriBaoCao from "./trang/QuanTriBaoCao";
import QuanTriThuong from "./trang/QuanTriThuong";
import QuanTriTongQuan from "./trang/QuanTriTongQuan";
import QuanTriNha from "./trang/QuanTriNha";
import QuanTriGoi from "./trang/QuanTriGoi";
import QuanTriThongBao from "./trang/QuanTriThongBao";
import QuanTriNhatKy from "./trang/QuanTriNhatKy";
import QuanTriMaXacThuc from "./trang/QuanTriMaXacThuc";
import QuanTriCauBao from "./trang/QuanTriCauBao";
import QuanTriNhapDe from "./trang/QuanTriNhapDe";
import ThuongThang from "./trang/ThuongThang";
import { BAT_THANH_TOAN, batKhoaBai } from "./luu-tru/bat-thanh-toan";
import { TrangBaoCao, TrangBaoCau, TrangDuLieu, TrangPhieu, TrangPhuHuynh } from "./noi-phu-huynh";

/** Chặng 6: dịch vụ thanh toán. Có cấu hình Supabase thì dùng bản thật; không thì chỉ dùng bản giả lập khi build đặt VITE_THANH_TOAN_GIA_LAP=1 (để xem giao diện, không đưa vào bản phát hành). Không có cả hai thì không có màn hình thanh toán. */
type DichVuChang6 = { thanhToan: DichVuThanhToan; quanTri: DichVuQuanTri } | null;
let hua6: Promise<DichVuChang6> | null = null;
function moChang6(): Promise<DichVuChang6> {
  hua6 ??= (async (): Promise<DichVuChang6> => {
    const url = import.meta.env.VITE_SUPABASE_URL as string | undefined, khoa = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
    try {
      if (url && khoa) return (await import("./luu-tru/thanh-toan-supabase")).taoThanhToanSupabase(url, khoa);
      if ((import.meta.env.VITE_THANH_TOAN_GIA_LAP as string | undefined) === "1") return (await import("./luu-tru/thanh-toan-gia-lap")).moThanhToanGiaLap();
    } catch { /* không nạp được thì web vẫn chạy, chỉ không có màn hình thanh toán */ }
    return null;
  })();
  return hua6;
}
const LA_CHANG_6 = (p: string) => p === "/goi" || p === "/don-hang" || p === "/thuong-thang" || p.startsWith("/thanh-toan/") || p.startsWith("/quan-tri");

/** Màn hình phụ huynh: mở thẳng hoặc tải lại ở đây thì phải đợi dịch vụ nạp xong, không thì tuyến "*" đẩy về "/" trước khi tuyến này kịp đăng ký */
/** Tên tab của các màn hình không theo nhóm đường dẫn */
const TIEU_DE: Record<string, string> = {
  "/": "Chọn bé", "/be-moi": "Thêm bé", "/goc-cua-em": "Góc của em", "/ket-qua": "Kết quả", "/kiem-tra-dau-vao": "Kiểm tra đầu vào", "/so-cau-sai": "Sổ câu sai",
  "/gioi-thieu": "Giới thiệu", "/dang-ky": "Đăng ký", "/dang-nhap": "Đăng nhập", "/xac-minh": "Xác minh", "/quen-mat-khau": "Quên mật khẩu", "/dat-mat-khau": "Đặt mật khẩu",
  "/dong-y": "Đồng ý", "/ho-so-be": "Hồ sơ bé", "/chuyen-tien-do": "Chuyển tiến độ", "/tai-khoan": "Tài khoản", "/goi": "Các gói học", "/don-hang": "Lịch sử đơn", "/quan-tri": "Quản trị", "/thuong-thang": "Thưởng tháng", "/quan-tri/don": "Đơn hàng và gói", "/quan-tri/noi-dung": "Duyệt nội dung", "/quan-tri/cau-bao": "Câu bị báo sai", "/quan-tri/nhap-de": "Nhập đề", "/quan-tri/ma-xac-thuc": "Mã xác thực", "/quan-tri/tai-khoan": "Tài khoản phụ huynh", "/quan-tri/bao-cao": "Báo cáo quản trị", "/quan-tri/thuong": "Chọn bé thưởng tháng",
};

const MAN_PHU_HUYNH = ["/gioi-thieu", "/dang-ky", "/dang-nhap", "/xac-minh", "/quen-mat-khau", "/dat-mat-khau", "/dong-y", "/ho-so-be", "/chuyen-tien-do", "/tai-khoan", "/phu-huynh", "/phu-huynh/bao-cao", "/phu-huynh/du-lieu", "/phu-huynh/phieu", "/phu-huynh/bao-cau"];

/** Màn chọn bé. Phụ huynh vừa đăng nhập để mua gói thì về lại đúng trang gói học. */
function TrangDau() {
  const { phien } = useTaiKhoan();
  const [hen] = useState(() => { const h = layHenVe(); return phien ? h : null; });
  return hen ? <Navigate to={hen} replace /> : <ChonBe />;
}

function CacTrang() {
  const { be, td } = useVuon();
  const { dv, san } = useTaiKhoan();
  const { pathname, hash } = useLocation();
  const truoc = useRef(pathname);
  const [c6, datC6] = useState<DichVuChang6 | undefined>(undefined);
  useEffect(() => { let con = true; void moChang6().then((v) => { if (con) datC6(v); }); return () => { con = false; }; }, []);
  // Chỉ chờ ở màn hình phụ huynh. Màn hình của bé không bao giờ chờ máy chủ hay dịch vụ.
  const doiDichVu = (!san && MAN_PHU_HUYNH.includes(pathname)) || (c6 === undefined && LA_CHANG_6(pathname));
  useEffect(() => { if (truoc.current !== pathname && !hash) scrollTo(0, 0);
    document.title = `${pathname.startsWith("/phu-huynh") ? "Góc phụ huynh" : pathname === "/vuon" ? "Vườn" : pathname.startsWith("/mon") ? "Vườn" : pathname.endsWith("/lam") ? "Luyện tập" : pathname.startsWith("/bai/") ? "Bài giảng" : pathname.startsWith("/giay-khen/") ? "Giấy khen" : pathname.startsWith("/tro-choi") ? "Trò chơi" : pathname.startsWith("/on-tap") ? "Ôn tập" : pathname.startsWith("/goc-hoc") ? "Công cụ" : pathname.startsWith("/de-kiem-tra") ? "Đề kiểm tra": pathname.startsWith("/thanh-toan/") ? (pathname.endsWith("/ket-qua") ? "Kết quả thanh toán" : "Thanh toán") : TIEU_DE[pathname] ?? "Chọn bé"} · Khu vườn của em`;
    // Màn hình mới mà chưa có gì được chọn thì đưa vị trí bàn phím và trình đọc màn hình về đầu trang
    if (truoc.current !== pathname && document.activeElement === document.body) { const m = document.querySelector("main"); if (m) { m.tabIndex = -1; m.focus({ preventScroll: true }); } }
    truoc.current = pathname; }, [pathname, hash]);
  if (doiDichVu) return <DangTai />;
  return (
    <NguonGoi bat={batKhoaBai()} thanhToan={c6 && c6.thanhToan}><Routes>
      <Route path="/" element={<TrangDau />} />
      <Route path="/be-moi" element={<BeMoi />} />
      {/* Góc phụ huynh có cả khi không nối máy chủ; mỗi màn tự qua cổng PIN */}
      <Route path="/phu-huynh" element={<TrangPhuHuynh thanhToan={BAT_THANH_TOAN ? c6?.thanhToan : undefined} nguonTin={c6?.thanhToan} />} />
      <Route path="/phu-huynh/bao-cao" element={<TrangBaoCao />} />
      <Route path="/phu-huynh/du-lieu" element={<TrangDuLieu />} />
      <Route path="/phu-huynh/phieu" element={<TrangPhieu />} />
      {/* Màn hình phụ huynh chỉ có khi build nối máy chủ (VITE_SUPABASE_URL). Không có thì web chạy y như chặng 1. */}
      {dv.coBackend && <>
        <Route path="/gioi-thieu" element={<GioiThieu />} />
        <Route path="/dang-ky" element={<DangKy />} />
        <Route path="/dang-nhap" element={<DangNhap />} />
        <Route path="/xac-minh" element={<XacMinh />} />
        <Route path="/quen-mat-khau" element={<QuenMatKhau />} />
        <Route path="/dat-mat-khau" element={<DatMatKhau />} />
        {/* Cần đăng nhập: các màn hình tự kiểm tra phiên (CanPhien), nên tải lại trang ở đây không bị đẩy về "/" lúc phiên còn đang đọc */}
        <Route path="/dong-y" element={<DongY />} />
        <Route path="/ho-so-be" element={<HoSoBe />} />
        <Route path="/chuyen-tien-do" element={<ChuyenTienDo />} />
        <Route path="/tai-khoan" element={<TaiKhoan />} />
        {/* Dịch vụ nạp sau màn đầu một nhịp: chưa có thì chờ, không để tuyến "*" đẩy về "/" */}
        <Route path="/phu-huynh/bao-cau" element={c6 ? <TrangBaoCau nguon={c6.thanhToan} /> : <DangTai />} />
      </>}
      {c6 && BAT_THANH_TOAN && <>
        <Route path="/goi" element={<NguonThanhToan {...c6}><ThanhToanCacGoi /></NguonThanhToan>} />
        <Route path="/thanh-toan/:donId" element={<NguonThanhToan {...c6}><ThanhToanQR /></NguonThanhToan>} />
        <Route path="/thanh-toan/:donId/ket-qua" element={<NguonThanhToan {...c6}><ThanhToanKetQua /></NguonThanhToan>} />
        <Route path="/don-hang" element={<NguonThanhToan {...c6}><ThanhToanLichSu /></NguonThanhToan>} />
        <Route path="/thuong-thang" element={<NguonThanhToan {...c6}><ThuongThang /></NguonThanhToan>} />
        <Route path="/quan-tri/thuong" element={<NguonThanhToan {...c6}><QuanTriThuong /></NguonThanhToan>} />
        <Route path="/quan-tri/goi" element={<NguonThanhToan {...c6}><QuanTriGoi /></NguonThanhToan>} />
      </>}
      {/* Quản trị vẫn có khi web miễn phí: giáo viên cần chỗ duyệt nội dung */}
      {c6 && <>
        <Route path="/quan-tri" element={<NguonThanhToan {...c6}><QuanTriDangNhap /></NguonThanhToan>} />
        <Route path="/quan-tri/bao-cao" element={<NguonThanhToan {...c6}><QuanTriBaoCao /></NguonThanhToan>} />
        <Route path="/quan-tri/tong-quan" element={<NguonThanhToan {...c6}><QuanTriTongQuan /></NguonThanhToan>} />
        <Route path="/quan-tri/nha/:giaDinhId" element={<NguonThanhToan {...c6}><QuanTriNha /></NguonThanhToan>} />
        <Route path="/quan-tri/thong-bao" element={<NguonThanhToan {...c6}><QuanTriThongBao /></NguonThanhToan>} />
        <Route path="/quan-tri/nhat-ky" element={<NguonThanhToan {...c6}><QuanTriNhatKy /></NguonThanhToan>} />
        <Route path="/quan-tri/ma-xac-thuc" element={<NguonThanhToan {...c6}><QuanTriMaXacThuc /></NguonThanhToan>} />
        <Route path="/quan-tri/cau-bao" element={<NguonThanhToan {...c6}><QuanTriCauBao /></NguonThanhToan>} />
        <Route path="/quan-tri/nhap-de" element={<NguonThanhToan {...c6}><QuanTriNhapDe /></NguonThanhToan>} />
        <Route path="/quan-tri/noi-dung" element={<NguonThanhToan {...c6}><QuanTriNoiDung /></NguonThanhToan>} />
        <Route path="/quan-tri/tai-khoan" element={<NguonThanhToan {...c6}><QuanTriTaiKhoan /></NguonThanhToan>} />
        <Route path="/quan-tri/don" element={<NguonThanhToan {...c6}><QuanTriDonHang /></NguonThanhToan>} />
      </>}
      {be && td && <>
        <Route path="/vuon" element={<KhuVuon />} />
        <Route path="/on-tap" element={<OnTap />} />
        <Route path="/goc-cua-em" element={<GocCuaEm />} />
        <Route path="/giay-khen/:lop/:loai" element={<GiayKhen />} />
        <Route path="/tro-choi" element={<DanhSachTroChoi />} />
        <Route path="/tro-choi/:ten" element={<MotTroChoi />} />
        <Route path="/goc-hoc" element={<GocHoc />} />
        <Route path="/goc-hoc/:ten" element={<MotCongCu />} />
        <Route path="/kiem-tra-dau-vao" element={<DauVao />} />
        <Route path="/so-cau-sai" element={<SoCauSai />} />
        <Route path="/de-kiem-tra" element={<ChonDe />} />
        <Route path="/de-kiem-tra/lam" element={<LamDe />} />
        <Route path="/de-kiem-tra/de-nhap" element={<DanhSachDeNhap />} />
        <Route path="/de-kiem-tra/de-nhap/:id" element={<LamDeNhap />} />
        {CAC_MON.map((m) => <Route key={m} path={`/mon/${m}`} element={<VeVuon mon={m} />} />)}
        <Route path="/bai/:ma" element={<BaiGiang />} />
        <Route path="/bai/:ma/lam" element={<LamBai />} />
        <Route path="/ket-qua" element={<KetQua />} />
      </>}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes></NguonGoi>
  );
}

// Đường dẫn kiểu cũ có dấu # (đã lưu hoặc in ra trước đây) vẫn mở đúng màn hình
if (/^#\/(?![/\\])/.test(location.hash)) history.replaceState(null, "", location.hash.slice(1));

createRoot(document.getElementById("goc")!).render(
  <StrictMode><ChanLoi><NguonTaiKhoan><NguonVuon dangTai={<DangTai />}><BrowserRouter><ThongBao /><CacTrang /></BrowserRouter></NguonVuon></NguonTaiKhoan></ChanLoi></StrictMode>,
);

if (import.meta.env.PROD && "serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js").catch(() => { /* không cài được thì vẫn học khi có mạng */ });
