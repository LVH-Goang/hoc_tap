import { useCallback, useEffect, useState, type ComponentProps } from "react";
import { Link } from "react-router";
import { BAT_THANH_TOAN } from "../luu-tru/bat-thanh-toan";
import type { TongQuanQuanTri } from "../luu-tru/thanh-toan";
import { useQuanTri } from "../thanh-toan";
import { DangTaiKhung, LoiTai, ngayViet, tien } from "../thanh-phan/GoiHoc";
import { Bt, giu } from "../thanh-phan/PhuHuynh";
import { Hinh, KhungQuanTri } from "./QuanTriKhung";
import { useLoiQuanTri } from "./quan-tri-chung";
import "./thanh-toan.css";
import "./thuong.css";
import "./quan-tri.css";

/** Trang đầu của quản trị: việc đang chờ mình làm, rồi mới tới con số. Đường dẫn: /quan-tri/tong-quan */
export default function QuanTriTongQuan() {
  return <KhungQuanTri tieuDe="Tổng quan" moTa="Việc đang chờ và tình hình hôm nay." chiQuanTri>{() => <NoiDung />}</KhungQuanTri>;
}

function O({ hinh, mau, ten, so, phu }: { hinh: ComponentProps<typeof Hinh>["ten"]; mau: string; ten: string; so: number | string; phu: string }) {
  return <div data-mau={mau}><dt><span><Hinh ten={hinh} /></span>{ten}</dt><dd>{so}</dd><dd className="tq-phu">{phu}</dd></div>;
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
    <div className="qb tq">
      <section className="tq-kpi" aria-labelledby="tq-nay">
        <h2 id="tq-nay" className="tq-an">Hôm nay</h2>
        <dl>
          <O hinh="tai-khoan" mau="lam" ten="Bé vào học" so={d.beHocHomNay} phu="Trong hôm nay" />
          <O hinh="noi-dung" mau="luc" ten="Lượt làm bài" so={d.luotHomNay} phu="Trong hôm nay" />
          <O hinh="tong-quan" mau="tim" ten="Nhà mới trong 7 ngày" so={d.nhaMoi7} phu="Mới đăng ký" />
          {BAT_THANH_TOAN
            ? <O hinh="don" mau="vang" ten="Tiền gói tháng này" so={tien(d.thuThangNay)} phu="Đã nhận trong tháng" />
            : <O hinh="khoa" mau="vang" ten="Tài khoản đang khoá" so={d.taiKhoanKhoa} phu="Đang bị khoá" />}
        </dl>
      </section>
      <section className="khung-ph tq-to" aria-labelledby="tq-viec">
        <h2 id="tq-viec">Việc cần làm</h2>
        {viec.length ? (
          <ul className="tq-viec">{viec.map((v) => (
            <li key={v.ten}><Link to={v.den} state={v.loc ? { loc: v.loc } : undefined}><b className="tq-so">{v.so}</b><span><b>{giu(v.ten)}</b><small>{giu(v.phu)}</small></span><Bt ten="toi" /></Link></li>
          ))}</ul>
        ) : <p className="tq-trong">Không còn việc nào đang chờ.</p>}
      </section>
      <section className="khung-ph" aria-labelledby="tq-nhanh">
        <h2 id="tq-nhanh">Làm nhanh</h2>
        <div className="tq-nhanh">
          <Link to="/quan-tri/tai-khoan"><Hinh ten="tai-khoan" />Cấp tài khoản</Link>
          <Link to="/quan-tri/thong-bao"><Hinh ten="chuong" />Gửi thông báo</Link>
          {BAT_THANH_TOAN && <Link to="/quan-tri/goi"><Hinh ten="gia" />Sửa giá gói học</Link>}
          <Link to="/quan-tri/nhat-ky"><Hinh ten="nhat-ky" />Xem nhật ký</Link>
        </div>
      </section>
      <section className="khung-ph tq-moi" aria-labelledby="tq-moi">
        <div className="tq-dau"><h2 id="tq-moi">Tài khoản mới nhất</h2><Link to="/quan-tri/tai-khoan">Xem mọi tài khoản</Link></div>
        {d.moiNhat.length ? (
          <table>
            <thead><tr><th scope="col">Tên tài khoản</th><th scope="col">Ngày tạo</th></tr></thead>
            <tbody>{d.moiNhat.map((m) => <tr key={m.ten}><td><b>{m.ten}</b></td><td>{ngayViet(m.taoLuc)}</td></tr>)}</tbody>
          </table>
        ) : <p className="tq-trong">Chưa có tài khoản nào.</p>}
      </section>
    </div>
  );
}
