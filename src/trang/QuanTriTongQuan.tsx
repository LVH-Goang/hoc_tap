import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { BAT_THANH_TOAN } from "../luu-tru/bat-thanh-toan";
import type { TongQuanQuanTri } from "../luu-tru/thanh-toan";
import { useQuanTri } from "../thanh-toan";
import { DangTaiKhung, LoiTai, ngayViet, tien } from "../thanh-phan/GoiHoc";
import { Bt, giu } from "../thanh-phan/PhuHuynh";
import { KhungQuanTri } from "./QuanTriKhung";
import { useLoiQuanTri } from "./quan-tri-chung";
import "./thanh-toan.css";
import "./thuong.css";
import "./quan-tri.css";

/** Trang đầu của quản trị: việc đang chờ mình làm, rồi mới tới con số. Đường dẫn: /quan-tri/tong-quan */
export default function QuanTriTongQuan() {
  return <KhungQuanTri tieuDe="Tổng quan" moTa="Việc đang chờ và tình hình hôm nay." chiQuanTri>{() => <NoiDung />}</KhungQuanTri>;
}

interface Viec { so: number; ten: string; phu: string; den: string; loc?: string }

function NoiDung() {
  const qt = useQuanTri(), xemLoi = useLoiQuanTri();
  const [d, datD] = useState<TongQuanQuanTri | null>(null), [loi, datLoi] = useState("");
  const tai = useCallback(async () => { datLoi(""); const r = await qt.tongQuan(); if (r.ok) datD(r.gt); else datLoi(xemLoi(r.loi)); }, [qt, xemLoi]);
  useEffect(() => { void tai(); }, [tai]);
  if (loi) return <LoiTai chu={loi} onThuLai={() => void tai()} />;
  if (!d) return <DangTaiKhung chu="Đang xem việc cần làm…" />;

  const viec: Viec[] = [
    { so: d.tienCho, ten: "khoản tiền chờ xử lý", phu: "Tiền đã về nhưng gói chưa mở", den: "/quan-tri/don" },
    ...(BAT_THANH_TOAN ? [
      { so: d.sapHet, ten: "nhà sắp hết gói", phu: "Còn dưới 7 ngày, nên nhắn nhắc", den: "/quan-tri/tai-khoan", loc: "sap-het" },
      { so: d.thuong.khoiCho.length, ten: "khối chưa trao thưởng", phu: `Tháng ${Number(d.thuong.thang.slice(5))}, lớp ${d.thuong.khoiCho.join(", ")}`, den: "/quan-tri/thuong" },
    ] : []),
    { so: d.cauBao, ten: "câu phụ huynh báo sai", phu: "Xem rồi nhờ người soạn sửa", den: "/quan-tri/cau-bao" },
    { so: d.baiCho, ten: "bài chờ duyệt", phu: "Giáo viên xem rồi duyệt", den: "/quan-tri/noi-dung" },
  ].filter((v) => v.so > 0);

  return (
    <div className="qb">
      <section className="khung-ph" aria-labelledby="tq-viec">
        <h2 id="tq-viec">Việc cần làm</h2>
        {viec.length ? (
          <ul className="tq-viec">{viec.map((v) => (
            <li key={v.ten}><Link to={v.den} state={v.loc ? { loc: v.loc } : undefined}><b className="tq-so">{v.so}</b><span><b>{giu(v.ten)}</b><small>{giu(v.phu)}</small></span><Bt ten="toi" /></Link></li>
          ))}</ul>
        ) : <p>Không còn việc nào đang chờ.</p>}
      </section>
      <section className="khung-ph" aria-labelledby="tq-nay">
        <h2 id="tq-nay">Hôm nay</h2>
        <dl className="bc-tong tq-tong">
          <div><dt>Bé vào học</dt><dd>{d.beHocHomNay}</dd></div>
          <div><dt>Lượt làm bài</dt><dd>{d.luotHomNay}</dd></div>
          <div><dt>Nhà mới trong 7 ngày</dt><dd>{d.nhaMoi7}</dd></div>
          {BAT_THANH_TOAN ? <div className="tq-tien"><dt>Tiền gói tháng này</dt><dd>{tien(d.thuThangNay)}</dd></div> : <div><dt>Tài khoản đang khoá</dt><dd>{d.taiKhoanKhoa}</dd></div>}
        </dl>
      </section>
      <section className="khung-ph" aria-labelledby="tq-moi">
        <h2 id="tq-moi">Tài khoản mới nhất</h2>
        {d.moiNhat.length ? <ul className="th-ds">{d.moiNhat.map((m) => <li key={m.ten}><b>{m.ten}</b><span>{ngayViet(m.taoLuc)}</span></li>)}</ul> : <p>Chưa có tài khoản nào.</p>}
        <Link className="nut nho tq-xem" to="/quan-tri/tai-khoan">Xem mọi tài khoản</Link>
      </section>
      <section className="khung-ph" aria-labelledby="tq-nhanh">
        <h2 id="tq-nhanh">Làm nhanh</h2>
        <div className="tq-nhanh">
          <Link className="nut" to="/quan-tri/tai-khoan">Cấp tài khoản</Link>
          <Link className="nut" to="/quan-tri/thong-bao">Gửi thông báo</Link>
          {BAT_THANH_TOAN && <Link className="nut" to="/quan-tri/goi">Sửa giá gói học</Link>}
          <Link className="nut" to="/quan-tri/nhat-ky">Xem nhật ký</Link>
        </div>
      </section>
    </div>
  );
}
