import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import type { DonHang, DonVuaTao } from "../luu-tru/thanh-toan";
import { useThanhToan } from "../thanh-toan";
import { Dong, ngayViet, phutGiay, tien, useDemNguoc } from "../thanh-phan/GoiHoc";
import { MaQR, taoMaQR } from "../thanh-phan/MaQR";
import { Bt, CanPhien, CAU_MAT_MANG, DongLoi, KhungPhuHuynh, cauLoiApi, giu } from "../thanh-phan/PhuHuynh";
import { CongPhuHuynh } from "./GocPhuHuynh";
import "./thanh-toan.css";

/**
 * Màn hình 12 (C13b): thanh toán QR. Mã QR, số tiền, mã đơn, đếm ngược. Tự hỏi máy chủ vài giây một lần cho tới khi đơn đã trả.
 * Số tiền và nội dung QR lấy nguyên từ máy chủ, web không tự ghép. Đường dẫn đề xuất: /thanh-toan/:donId
 * Nhận `state.don` (kiểu DonVuaTao) từ màn hình các gói; mở lại trang mà không có thì chỉ theo dõi đơn, không có mã để vẽ.
 */
export default function ThanhToanQR() {
  return <CongPhuHuynh><CanPhien>{() => <NoiDung />}</CanPhien></CongPhuHuynh>;
}

const NHIP_HOI_MS = 4000;

function NoiDung() {
  const dv = useThanhToan();
  const di = useNavigate();
  const { donId = "" } = useParams();
  const tuMan = (useLocation().state as { don?: DonVuaTao } | null)?.don;
  const vua = tuMan && tuMan.don.id === donId ? tuMan : undefined;
  const [don, datDon] = useState<DonHang | undefined>(vua?.don);
  const [matMang, datMatMang] = useState(false);
  const [loi, datLoi] = useState("");
  const [thongBao, datThongBao] = useState("");
  const [dangKiem, datDangKiem] = useState(false);
  const [daChep, datDaChep] = useState(false);
  const dangHoi = useRef(false);
  const giay = useDemNguoc(don?.hetHanThanhToanLuc);

  /** Hỏi máy chủ một lần. Trả true nếu đã chuyển sang màn kết quả. */
  const hoi = useCallback(async (): Promise<boolean> => {
    if (dangHoi.current) return false;
    dangHoi.current = true;
    try {
      const r = await dv.trangThaiDon(donId);
      if (!r.ok) {
        if (r.loi.thuLai) datMatMang(true); else datLoi(cauLoiApi(r.loi));
        return false;
      }
      datMatMang(false); datLoi("");
      datDon(r.gt);
      if (r.gt.trangThai !== "cho-tra") { di(`/thanh-toan/${donId}/ket-qua`, { replace: true }); return true; }
      return false;
    } finally { dangHoi.current = false; }
  }, [dv, donId, di]);

  // Hỏi ngay một lần, rồi vài giây một lần. Tab đang ẩn thì nghỉ, quay lại thì hỏi liền.
  useEffect(() => {
    void hoi();
    const t = setInterval(() => { if (!document.hidden) void hoi(); }, NHIP_HOI_MS);
    const khiHien = () => { if (!document.hidden) void hoi(); };
    document.addEventListener("visibilitychange", khiHien);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", khiHien); };
  }, [hoi]);

  // Hết giờ: hỏi lần cuối để biết có tiền về sát giờ không, rồi chuyển sang kết quả
  const hetGio = giay === 0;
  useEffect(() => {
    if (!hetGio) return;
    void (async () => { if (!(await hoi())) di(`/thanh-toan/${donId}/ket-qua`, { replace: true, state: { hetGio: true } }); })();
  }, [hetGio, hoi, di, donId]);

  async function kiemTraNgay() {
    datThongBao(""); datDangKiem(true);
    const daDi = await hoi();
    datDangKiem(false);
    if (!daDi) datThongBao("Chưa thấy tiền vào. Ngân hàng đôi khi chậm vài phút, trang này sẽ tự cập nhật.");
  }
  async function chepMa() {
    if (!vua) return;
    try { await navigator.clipboard.writeText(vua.maDon); datDaChep(true); setTimeout(() => datDaChep(false), 3000); } catch { datThongBao("Máy không cho chép tự động. Bạn bấm giữ vào mã đơn để chép nhé."); }
  }

  const veDuoc = vua ? taoMaQR(vua.noiDungQR) !== null : false;
  const sapHet = giay !== null && giay > 0 && giay <= 120;

  return (
    <KhungPhuHuynh tieuDe="Quét mã để trả tiền" moTa={don ? `${don.tenGoi}, ${tien(don.soTien)}` : undefined} lop="tt">
      {matMang && !loi && <p className="dong-bo" data-kieu="luu-y" role="status"><Bt ten="mang" /><span>{giu(CAU_MAT_MANG + ". Mã vẫn dùng được, trang sẽ tự hỏi lại.")}</span></p>}
      {loi && <DongLoi>{loi}</DongLoi>}

      <section className="khung-ph tt-qr" aria-label="Thông tin thanh toán">
        <div className="tt-qr-ma">
          {vua && veDuoc ? (
            <MaQR noiDung={vua.noiDungQR} nhan={`Mã QR thanh toán ${tien(vua.don.soTien)}, mã đơn ${vua.maDon}`} co={264} />
          ) : (
            <div className="tt-khong-ma" role="note">
              <Bt ten={vua ? "canh-bao" : "dong"} co={36} />
              <p>{vua
                ? "Mã này dài quá nên chưa vẽ được. Bạn chuyển khoản thủ công theo số tài khoản và mã đơn bên cạnh."
                : "Mã QR chỉ hiện ngay sau khi tạo đơn. Nếu bạn đã chuyển tiền thì trang này sẽ tự báo khi nhận được."}</p>
              {!vua && <Link className="nut nho" to="/goi">Lấy mã mới</Link>}
            </div>
          )}
        </div>

        <dl className="tt-thong-tin">
          {don && <Dong nhan="Số tiền"><b className="tt-so-tien">{tien(don.soTien)}</b></Dong>}
          {vua && <Dong nhan="Mã đơn"><span className="tt-ma-don">{vua.maDon}</span></Dong>}
          {vua && <Dong nhan="Tài khoản nhận"><span className="tt-ma-don">{vua.soTaiKhoanHienThi}</span></Dong>}
          {don && (
            <Dong nhan="Còn thời gian">
              <span className="tt-dem" data-sap={sapHet || undefined} role="timer" aria-label={giay === null ? undefined : `Còn ${Math.floor(giay / 60)} phút ${giay % 60} giây`}>
                {giay === null ? "…" : phutGiay(giay)}
              </span>
              <span className="tt-han-den"> đến {new Date(don.hetHanThanhToanLuc).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })} ngày {ngayViet(don.hetHanThanhToanLuc)}</span>
            </Dong>
          )}
        </dl>
        {vua && (
          <button type="button" className="nut nho tt-chep" onClick={() => void chepMa()}>
            <Bt ten={daChep ? "dung" : "dong-bo"} co={20} />{daChep ? "Đã chép mã đơn" : "Chép mã đơn"}
          </button>
        )}
      </section>

      <ol className="khung-ph tt-buoc" aria-label="Cách trả">
        <li><b>1</b><span>Mở ứng dụng ngân hàng, chọn quét mã QR.</span></li>
        <li><b>2</b><span>Kiểm tra số tiền và mã đơn rồi xác nhận chuyển.</span></li>
        <li><b>3</b><span>Đợi vài giây, trang này tự báo khi gói đã mở.</span></li>
      </ol>

      <div className="khung-ph tt-chan">
        <p role="status" className="tt-tin">{thongBao}</p>
        <button type="button" className="nut chinh to" onClick={() => void kiemTraNgay()} disabled={dangKiem}>
          {dangKiem ? "Đang kiểm tra…" : "Tôi đã chuyển, kiểm tra ngay"}
        </button>
        <p className="ghi-chu">Không đóng trang cũng được. Gói chỉ mở khi ngân hàng báo đã nhận đúng số tiền.</p>
        <Link className="nut phu" to="/goi">Chọn gói khác</Link>
      </div>
    </KhungPhuHuynh>
  );
}
