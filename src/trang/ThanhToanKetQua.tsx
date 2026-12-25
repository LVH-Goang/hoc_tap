import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link, Navigate, useParams } from "react-router";
import type { DonHang } from "../luu-tru/thanh-toan";
import { useLamMoiGoi } from "../goi-hoc";
import { useThanhToan } from "../thanh-toan";
import { DangTaiKhung, Dong, EMAIL_HO_TRO, LoiTai, NhanDon, gioViet, tien } from "../thanh-phan/GoiHoc";
import { Bt, CanPhien, KhungPhuHuynh, cauLoiApi, giu } from "../thanh-phan/PhuHuynh";
import { Cay } from "../thanh-phan/Ve";
import { CongPhuHuynh } from "./GocPhuHuynh";
import "./thanh-toan.css";

/**
 * Màn hình 13 (C13b): kết quả thanh toán. Ba kết quả: thành công, chờ kiểm tra, hết hạn. Có cách liên hệ.
 * Đường dẫn đề xuất: /thanh-toan/:donId/ket-qua
 */
export default function ThanhToanKetQua() {
  return <CongPhuHuynh><CanPhien veLai={`/thanh-toan/${useParams().donId}/ket-qua`}>{() => <NoiDung />}</CanPhien></CongPhuHuynh>;
}

function LienHe({ maThamChieu, daTra }: { maThamChieu: string; daTra: boolean }) {
  return (
    <section className="khung-ph tt-lien-he" aria-labelledby="tt-lh">
      <h2 id="tt-lh">Cần người giúp?</h2>
      <p>{giu(daTra ? "Cần hoàn tiền hay hỏi về gói thì gửi mã đơn bên dưới cho người hỗ trợ." : "Gửi cho người hỗ trợ mã đơn bên dưới, kèm ảnh chụp màn hình chuyển khoản nếu có.")}</p>
      <p className="tt-ma-don">{maThamChieu}</p>
      {EMAIL_HO_TRO
        ? <a className="nut" href={`mailto:${EMAIL_HO_TRO}?subject=${encodeURIComponent(`Đơn ${maThamChieu}`)}`}>Gửi thư cho người hỗ trợ</a>
        : <p className="ghi-chu">Liên hệ người quản lý dịch vụ mà bạn đã nhận được web này.</p>}
    </section>
  );
}

function NoiDung() {
  const dv = useThanhToan();
  const { donId = "" } = useParams();
  const [don, datDon] = useState<DonHang | null>(null);
  const [loi, datLoi] = useState("");
  const lamMoiGoi = useLamMoiGoi();
  const daTra = don?.trangThai === "da-tra";
  useEffect(() => { if (daTra) lamMoiGoi(); }, [daTra, lamMoiGoi]); // mở khoá bài ngay, không đợi lần hỏi sau

  const tai = useCallback(async () => {
    const r = await dv.trangThaiDon(donId);
    if (r.ok) { datDon(r.gt); datLoi(""); } else datLoi(cauLoiApi(r.loi));
  }, [dv, donId]);
  useEffect(() => { void tai(); }, [tai]);
  // Đơn chờ kiểm tra có thể được xử lý bất cứ lúc nào: hỏi lại thưa thớt để trang tự đổi
  useEffect(() => {
    if (don?.trangThai !== "cho-kiem-tra" && don?.trangThai !== "het-han") return; // ngân hàng có thể báo chậm: đơn hết hạn vẫn có thể mở gói
    const t = setInterval(() => { if (!document.hidden) void tai(); }, 10_000);
    return () => clearInterval(t);
  }, [don?.trangThai, tai]);

  if (loi && !don) return <KhungPhuHuynh tieuDe="Kết quả thanh toán" lop="tt"><LoiTai chu={loi} onThuLai={() => void tai()} /></KhungPhuHuynh>;
  if (!don) return <KhungPhuHuynh tieuDe="Kết quả thanh toán" lop="tt"><DangTaiKhung chu="Đang xem kết quả…" /></KhungPhuHuynh>;

  // Máy chủ nói còn chờ trả thì chưa có kết quả: quay lại màn quét mã. Không tự so giờ, vì đồng hồ của máy có thể sai
  if (don.trangThai === "cho-tra") return <Navigate to={`/thanh-toan/${donId}`} replace />;
  const loai = don.trangThai;

  let hinh: ReactNode, tieuDe: string, noi: ReactNode, nut: ReactNode;
  if (loai === "da-tra") {
    hinh = <Cay trangThai="vung" co={88} />;
    tieuDe = "Gói đã mở";
    noi = <p>{giu(`Cảm ơn bạn. ${don.tenGoi} dùng được${don.goiHetHanLuc ? ` đến ${gioViet(don.goiHetHanLuc)}` : ""}. Gói không tự gia hạn, sắp hết hạn thì góc phụ huynh sẽ nhắc.`)}</p>;
    nut = <Link className="nut chinh to" to="/">Chọn bé để học</Link>;
  } else if (loai === "cho-kiem-tra") {
    hinh = <span className="tt-bieu-tuong" data-kieu="luu-y"><Bt ten="canh-bao" co={44} /></span>;
    tieuDe = "Đơn đang chờ kiểm tra";
    noi = <p>{giu("Ngân hàng báo có tiền nhưng chưa khớp hẳn với đơn (có thể thiếu, thừa hoặc ghi sai mã). Gói chưa mở. Người quản lý sẽ xem và xử lý, bạn không cần chuyển thêm.")}</p>;
    nut = <Link className="nut chinh to" to="/don-hang">Xem các đơn đã mua</Link>;
  } else {
    hinh = <span className="tt-bieu-tuong" data-kieu="tat"><Bt ten="tat" co={44} /></span>;
    tieuDe = "Đơn đã hết hạn thanh toán";
    noi = <p>{giu("Mã QR của đơn này không dùng được nữa. Nếu bạn chưa chuyển tiền thì chọn gói để lấy mã mới. Nếu đã chuyển rồi thì đừng chuyển lại. Ngân hàng có thể báo chậm vài phút, trang này sẽ tự xem lại. Đợi lâu mà gói chưa mở thì gửi mã đơn bên dưới cho người hỗ trợ.")}</p>;
    nut = <Link className="nut chinh to" to="/goi">Xem các gói học</Link>;
  }

  return (
    <KhungPhuHuynh tieuDe="Kết quả thanh toán" lop="tt tt-man-kq">
      <section className="khung-ph tt-ket-qua" data-kieu={loai} aria-live="polite">
        {hinh}
        <h2 className="tt-tieu-de">{tieuDe}</h2>
        {noi}
        <dl className="tt-thong-tin tt-gon">
          <Dong nhan="Gói">{don.tenGoi}</Dong>
          <Dong nhan="Số tiền">{tien(don.soTien)}</Dong>
          <Dong nhan="Tình trạng"><NhanDon trangThai={loai} /></Dong>
        </dl>
        {nut}
      </section>
      <LienHe maThamChieu={don.maDon ?? don.id} daTra={loai === "da-tra"} />
    </KhungPhuHuynh>
  );
}
