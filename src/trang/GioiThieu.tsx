import { Link } from "react-router";
import { Cay, ConVat } from "../thanh-phan/Ve";
import "./chon-be.css";

/** Màn hình 1 (C13b): bé học thử ngay, phụ huynh đăng nhập bằng nút nhỏ */
export function GioiThieu() {
  return (
    <main className="trang giua gioi-thieu" data-lop="1">
      <div className="cay-chao" aria-hidden="true"><Cay trangThai="dang-luyen" co={56} /><ConVat ma="meo" co={96} /><Cay trangThai="vung" giong={2} co={68} /></div>
      <h1>Khu vườn của em</h1>
      <p>Mỗi ngày một bài ngắn, mười câu, có giải thích ngay.</p>
      <Link className="nut chinh to" to="/be-moi">Học thử ngay</Link>
      <p className="ghi-chu">Học thử không cần đăng ký. Tiến độ lưu trên máy này.</p>
      <div className="loi-nguoi-lon" data-lop="3">
        <Link className="nut phu nho" to="/phu-huynh">Phụ huynh</Link>
        <Link className="nut phu nho" to="/dang-nhap">Phụ huynh đăng nhập</Link>
      </div>
    </main>
  );
}
