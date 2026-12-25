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
  return <CongPhuHuynh><CanPhien veLai={`/thanh-toan/${useParams().donId}`}>{() => <NoiDung />}</CanPhien></CongPhuHuynh>;
}

const NHIP_HOI_MS = 4000;
const CHO_TOI_DA_MS = 12_000;

/** da-di: đơn có kết quả, đã sang màn kế. chua-thay: máy chủ trả lời, đơn vẫn chờ. mat-mang: không hỏi được. loi: máy chủ từ chối. cham: quá lâu chưa trả lời. */
type KetQuaHoi = "da-di" | "chua-thay" | "mat-mang" | "loi" | "cham";
const DUNG_CHUYEN_LAI = "Nếu bạn đã chuyển tiền thì đừng chuyển lần hai.";
function cauKiemTra(k: KetQuaHoi | null): string {
  switch (k) {
    case null: case "da-di": return "";
    case "chua-thay": return "Chưa thấy tiền vào. Ngân hàng đôi khi chậm vài phút, trang này sẽ tự cập nhật.";
    case "mat-mang": return `${navigator.onLine ? "Chưa nối được máy chủ" : "Máy đang mất mạng"} nên chưa biết tiền đã vào hay chưa. ${DUNG_CHUYEN_LAI} Trang sẽ tự hỏi lại.`;
    case "cham": return `Máy chủ trả lời chậm nên chưa biết tiền đã vào hay chưa. ${DUNG_CHUYEN_LAI} Đợi một lát rồi kiểm tra lại.`;
    case "loi": return `Chưa kiểm tra được đơn này, lý do ghi ở đầu trang. ${DUNG_CHUYEN_LAI}`;
  }
}

function NoiDung() {
  const dv = useThanhToan();
  const di = useNavigate();
  const { donId = "" } = useParams();
  const tuMan = (useLocation().state as { don?: DonVuaTao } | null)?.don;
  const vua = tuMan && tuMan.don.id === donId ? tuMan : undefined;
  const [don, datDon] = useState<DonHang | undefined>(vua?.don);
  const [matMang, datMatMang] = useState(false);
  const [loi, datLoi] = useState("");
  const [kiem, datKiem] = useState<KetQuaHoi | null>(null); // kết quả lần bấm kiểm tra gần nhất
  const [loiChep, datLoiChep] = useState(false);
  const [dangKiem, datDangKiem] = useState(false);
  const [daChep, datDaChep] = useState("");
  const dangHoi = useRef<Promise<KetQuaHoi> | null>(null);
  const giay = useDemNguoc(don?.hetHanThanhToanLuc);

  /** Hỏi máy chủ một lần. Đang có lượt hỏi thì đợi chung lượt đó, không gửi thêm; quá lâu thì trả "cham". */
  const hoi = useCallback((): Promise<KetQuaHoi> => {
    dangHoi.current ??= (async (): Promise<KetQuaHoi> => {
      try {
        const r = await dv.trangThaiDon(donId);
        if (!r.ok) {
          if (r.loi.thuLai) { datMatMang(true); return "mat-mang"; }
          datLoi(cauLoiApi(r.loi)); return "loi";
        }
        datMatMang(false); datLoi("");
        datDon(r.gt);
        if (r.gt.trangThai !== "cho-tra") { di(`/thanh-toan/${donId}/ket-qua`, { replace: true }); return "da-di"; }
        // Lần bấm trước không hỏi được mà nay đã hỏi được: thay câu cũ bằng câu đúng lúc này
        datKiem((k) => k && "chua-thay");
        return "chua-thay";
      } catch { datMatMang(true); return "mat-mang"; }
      finally { dangHoi.current = null; }
    })();
    return Promise.race([dangHoi.current, new Promise<KetQuaHoi>((x) => setTimeout(() => x("cham"), CHO_TOI_DA_MS))]);
  }, [dv, donId, di]);

  // Hỏi ngay một lần, rồi vài giây một lần. Tab đang ẩn thì nghỉ, quay lại thì hỏi liền.
  useEffect(() => {
    void hoi();
    const t = setInterval(() => { if (!document.hidden) void hoi(); }, NHIP_HOI_MS);
    const khiHien = () => { if (!document.hidden) void hoi(); };
    document.addEventListener("visibilitychange", khiHien);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", khiHien); };
  }, [hoi]);

  // Đồng hồ về 0 thì hỏi ngay. Chỉ máy chủ quyết đơn hết hạn: đồng hồ của máy chạy nhanh thì mã vẫn còn dùng được
  const hetGio = giay === 0;
  useEffect(() => { if (hetGio) void hoi(); }, [hetGio, hoi]);

  async function kiemTraNgay() {
    datKiem(null); datLoiChep(false); datDangKiem(true);
    const k = await hoi();
    datDangKiem(false); datKiem(k);
  }
  async function chep(ten: string, chu: string) {
    datLoiChep(false);
    try { await navigator.clipboard.writeText(chu); datDaChep(ten); setTimeout(() => datDaChep(""), 3000); } catch { datLoiChep(true); }
  }
  const ck = vua?.chuyenKhoan;

  const veDuoc = vua ? taoMaQR(vua.noiDungQR) !== null : false;
  const sapHet = giay !== null && giay > 0 && giay <= 120;

  return (
    <KhungPhuHuynh tieuDe="Quét mã để trả tiền" moTa={don ? `${don.tenGoi}, ${tien(don.soTien)}` : undefined} lop="tt tt-man-qr">
      {matMang && !loi && <p className="dong-bo" data-kieu="luu-y" role="status"><Bt ten="mang" /><span>{giu(`${navigator.onLine ? "Chưa nối được máy chủ" : CAU_MAT_MANG}. ${veDuoc ? "Mã vẫn dùng được, trang" : "Trang"} sẽ tự hỏi lại.`)}</span></p>}
      {loi && <DongLoi>{loi}</DongLoi>}

      <section className="khung-ph tt-qr" aria-label="Thông tin thanh toán">
        <div className="tt-qr-ma">
          {vua && veDuoc ? (
            <MaQR noiDung={vua.noiDungQR} nhan={`Mã QR thanh toán ${tien(vua.don.soTien)}, mã đơn ${vua.maDon}`} co={264} />
          ) : (
            <div className="tt-khong-ma" role="note">
              <Bt ten={vua ? "canh-bao" : "dong"} co={36} />
              <p>{vua
                ? "Web chưa vẽ được mã QR cho đơn này, nên bạn đừng chuyển tiền cho đơn này. Thử tải lại trang. Vẫn không được thì mở web trên máy khác rồi chọn lại gói."
                : "Mã QR chỉ hiện ngay sau khi tạo đơn. Nếu bạn đã chuyển tiền thì trang này sẽ tự báo khi nhận được."}</p>
              {vua && <button type="button" className="nut nho" onClick={() => location.reload()}>Tải lại trang</button>}
              {!vua && <Link className="nut nho" to="/goi">Lấy mã mới</Link>}
            </div>
          )}
        </div>

        <dl className="tt-thong-tin">
          {don && <Dong nhan="Số tiền"><b className="tt-so-tien">{tien(don.soTien)}</b></Dong>}
          {vua && <Dong nhan="Mã đơn"><span className="tt-ma-don">{vua.maDon}</span></Dong>}
          {vua && !ck && <Dong nhan="Tài khoản nhận"><span className="tt-ma-don">{vua.soTaiKhoanHienThi}</span></Dong>}
          {don && (
            <Dong nhan="Còn thời gian">
              <span className="tt-dem" data-sap={sapHet || undefined} role="timer" aria-label={giay === null ? undefined : `Còn ${Math.floor(giay / 60)} phút ${giay % 60} giây`}>
                {giay === null ? "…" : phutGiay(giay)}
              </span>
              <span className="tt-han-den"> đến {new Date(don.hetHanThanhToanLuc).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })} ngày {ngayViet(don.hetHanThanhToanLuc)}</span>
            </Dong>
          )}
        </dl>
        {vua && !ck && (
          <button type="button" className="nut nho tt-chep" onClick={() => void chep("ma", vua.maDon)}>
            <Bt ten={daChep ? "dung" : "chep"} co={20} />{daChep ? "Đã chép mã đơn" : "Chép mã đơn"}
          </button>
        )}
      </section>

      <div className="tt-ben">
      {(!vua || veDuoc) && <ol className="khung-ph tt-buoc" aria-label="Cách trả">
        <li><b>1</b><span>Mở ứng dụng ngân hàng, chọn quét mã QR.{ck && " Không quét được thì tự chuyển theo thông tin cuối trang."}</span></li>
        <li><b>2</b><span>Kiểm tra số tiền và nội dung chuyển, giữ nguyên rồi xác nhận.</span></li>
        <li><b>3</b><span>Đợi vài giây, trang này tự báo khi gói đã mở.</span></li>
      </ol>}

      <div className="khung-ph tt-chan">
        <p role="status" className="tt-tin">{loiChep ? "Máy không cho chép tự động. Bạn bấm giữ vào chữ để chép nhé." : cauKiemTra(kiem)}</p>
        <button type="button" className="nut chinh to" onClick={() => void kiemTraNgay()} disabled={dangKiem}>
          {dangKiem ? "Đang kiểm tra…" : "Tôi đã chuyển, kiểm tra ngay"}
        </button>
        <p className="ghi-chu">Đóng trang cũng được. Gói chỉ mở khi ngân hàng báo đã nhận đúng số tiền.</p>
        <Link className="nut phu" to="/goi">Chọn gói khác</Link>
      </div>
      </div>
      {vua && veDuoc && ck && (
        <section className="khung-ph tt-ck" aria-labelledby="tt-ck">
          <h2 id="tt-ck">Không quét được mã?</h2>
          <p className="ghi-chu">{giu("Tự chuyển khoản với đúng các thông tin này. Nội dung phải ghi đúng thì gói mới tự mở.")}</p>
          <dl className="tt-thong-tin">
            <Dong nhan="Ngân hàng">{ck.nganHang}</Dong>
            <Dong nhan="Chủ tài khoản">{ck.tenNhan}</Dong>
            {([["Số tài khoản", ck.soTaiKhoan], ["Số tiền", String(vua.don.soTien)], ["Nội dung", ck.noiDung]] as const).map(([ten, chu]) => (
              <Dong key={ten} nhan={ten}>
                <span className="tt-ck-hang"><span className="tt-ma-don">{ten === "Số tiền" ? tien(vua.don.soTien) : chu}</span>
                  <button type="button" className="nut nho" aria-label={`Chép ${ten.toLowerCase()}`} onClick={() => void chep(ten, chu)}><Bt ten={daChep === ten ? "dung" : "chep"} co={20} />{daChep === ten ? "Đã chép" : "Chép"}</button></span>
              </Dong>
            ))}
          </dl>
        </section>
      )}
    </KhungPhuHuynh>
  );
}
