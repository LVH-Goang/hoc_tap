import { Link } from "react-router";
import type { Mon } from "../noi-dung";
import { DaiTieuDe, HinhMon } from "../thanh-phan/DaiTieuDe";
import { DauNgoai, HinhVuon } from "./ChonBe";
import { TEN_MON } from "./mon";
import "./chon-be.css";

/** Màn hình 1 (C13b): bé học thử ngay, phụ huynh đăng nhập bằng nút nhỏ */
export function GioiThieu() {
  return (
    <main className="trang khung-rong gioi-thieu" data-lop="1">
      <DauNgoai>
        <div className="loi-nguoi-lon">
          <Link className="nut nho cb-ph" to="/phu-huynh">Phụ huynh</Link>
          <Link className="nut nho cb-ph" to="/dang-nhap">Phụ huynh đăng nhập</Link>
        </div>
      </DauNgoai>
      <DaiTieuDe lop="gt-bang" nhan="Lớp 1 đến lớp 5" tieuDe="Khu vườn của em" moTa="Mỗi ngày một bài ngắn, mười câu, có giải thích ngay." hinh={<HinhVuon />}>
        <Link className="nut cam to" to="/be-moi">Học thử ngay</Link>
        <p className="ghi-chu">Học thử không cần đăng ký. Tiến độ lưu trên máy này.</p>
      </DaiTieuDe>
      <ul className="gt-mon" aria-label="Các môn học">
        {(Object.keys(TEN_MON) as Mon[]).map((m) => <li key={m} data-mon={m}><b>{TEN_MON[m]}</b><HinhMon mon={m} /></li>)}
      </ul>
    </main>
  );
}
