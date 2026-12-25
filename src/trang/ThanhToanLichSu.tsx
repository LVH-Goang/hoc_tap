import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import type { DonHang, QuyenDung } from "../luu-tru/thanh-toan";
import { useThanhToan } from "../thanh-toan";
import { DangTaiKhung, LoiTai, NhanDon, gioViet, ngayConLai, ngayViet, tien } from "../thanh-phan/GoiHoc";
import { Bt, CanPhien, KhungPhuHuynh, cauLoiApi, giu } from "../thanh-phan/PhuHuynh";
import { Cay } from "../thanh-phan/Ve";
import { CongPhuHuynh, useManRong } from "./GocPhuHuynh";
import "./thanh-toan.css";

/** Màn hình 14 (C13b): lịch sử đơn, ngày hết hạn của gói. Đường dẫn đề xuất: /don-hang */
export default function ThanhToanLichSu() {
  return <CongPhuHuynh><CanPhien veLai="/don-hang">{() => <NoiDung />}</CanPhien></CongPhuHuynh>;
}

function NoiDung() {
  const dv = useThanhToan();
  const [ds, datDs] = useState<DonHang[] | null>(null);
  const [quyen, datQuyen] = useState<QuyenDung | null>(null);
  const [loi, datLoi] = useState("");
  const rong = useManRong();

  const tai = useCallback(async () => {
    datLoi("");
    const [d, q] = await Promise.all([dv.lichSuDon(), dv.quyenDung()]);
    if (!d.ok) { datLoi(cauLoiApi(d.loi)); return; }
    // Mới nhất lên đầu
    datDs([...d.gt].sort((a, b) => b.taoLuc.localeCompare(a.taoLuc)));
    if (q.ok) datQuyen(q.gt);
  }, [dv]);
  useEffect(() => { void tai(); }, [tai]);

  return (
    <KhungPhuHuynh tieuDe="Các đơn đã mua" moTa="Đơn hàng và ngày hết hạn của gói." lop="tt">
      {loi ? <LoiTai chu={loi} onThuLai={() => void tai()} />
        : !ds ? <DangTaiKhung chu="Đang tải các đơn…" />
        : (
          <>
            {quyen && (
              <section className="khung-ph tt-han-goi" aria-label="Gói hiện tại">
                <Cay trangThai={quyen.conGoi ? "vung" : "moi"} co={52} />
                <div>
                  {quyen.vip ? <><b>Tài khoản VIP</b><p>{giu("Bé học được mọi bài, không cần mua gói.")}</p></> : quyen.conGoi && quyen.hetHanLuc
                    ? <><b>Gói đang dùng đến hết {ngayViet(quyen.hetHanLuc)}</b><p>{giu(`Còn ${Math.max(ngayConLai(quyen.hetHanLuc), 0)} ngày.${quyen.sapHet ? " Gói sắp hết hạn và không tự gia hạn." : ""}`)}</p></>
                    : <><b>{quyen.hetHanLuc ? `Gói đã hết hạn ngày ${ngayViet(quyen.hetHanLuc)}` : "Đang dùng gói miễn phí"}</b><p>{giu("Tiến độ và báo cáo cũ vẫn xem được.")}</p></>}
                </div>
              </section>
            )}
            {ds.length === 0
              ? (
                <section className="khung-ph tt-trong">
                  <Cay trangThai="moi" co={64} />
                  <p><b>Chưa có đơn nào.</b></p>
                  <p>{giu("Khi bạn mua gói, đơn sẽ hiện ở đây.")}</p>
                </section>
              )
              : (
                <ul className="tt-don" aria-label="Danh sách đơn">
                  {ds.map((d) => (
                    <li key={d.id} className="khung-ph tt-don-muc">
                      <div className="tt-don-dau"><b>{d.tenGoi}</b><NhanDon trangThai={d.trangThai} /></div>
                      <dl className="tt-thong-tin tt-gon">
                        <div className="tt-dong"><dt>Số tiền</dt><dd>{tien(d.soTien)}</dd></div>
                        {d.maDon && <div className="tt-dong"><dt>Mã đơn</dt><dd>{d.maDon}</dd></div>}
                        <div className="tt-dong"><dt>Ngày tạo</dt><dd>{gioViet(d.taoLuc)}</dd></div>
                        {d.hoanLuc && <div className="tt-dong"><dt>Đã hoàn tiền</dt><dd>{gioViet(d.hoanLuc)}</dd></div>}
                        {d.trangThai === "da-tra" && !d.hoanLuc && d.goiHetHanLuc && <div className="tt-dong"><dt>Gói dùng đến</dt><dd>{gioViet(d.goiHetHanLuc)}</dd></div>}
                      </dl>
                      {d.trangThai === "cho-kiem-tra" && <Link className="nut nho" to={`/thanh-toan/${d.id}/ket-qua`}><Bt ten="canh-bao" co={20} />Xem cách xử lý</Link>}
                    </li>
                  ))}
                </ul>
              )}
            <div className="tt-chan">
              <Link className="nut chinh to" to="/goi">Xem các gói học</Link>
              {!rong && <Link className="nut phu" to="/phu-huynh">Về góc phụ huynh</Link>}
            </div>
          </>
        )}
    </KhungPhuHuynh>
  );
}
