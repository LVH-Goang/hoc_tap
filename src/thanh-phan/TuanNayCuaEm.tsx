/** Khối "Tuần này của em" ở Góc của em. Chỉ đánh dấu ngày đã học; ngày nghỉ để trống, không trách, không đếm chuỗi. */
import type { NgayTuan } from "../luyen-tap/thanh-tich";
import { BieuTuong } from "./Ve";
import "./TuanNayCuaEm.css";

const TEN_THU: Record<NgayTuan["thu"], string> = { T2: "Thứ hai", T3: "Thứ ba", T4: "Thứ tư", T5: "Thứ năm", T6: "Thứ sáu", T7: "Thứ bảy", CN: "Chủ nhật" };

/** Câu tổng kết, dùng cho cả chữ trên màn hình lẫn phần đọc to */
export function loiTuan(soNgay: number, mucTieu: number | null): string {
  if (mucTieu === null) return soNgay ? `Tuần này em đã học ${soNgay} ngày.` : "Tuần mới đang chờ em. Học một bài nhé!";
  return `Tuần này em đã học ${soNgay} ngày, mục tiêu là ${mucTieu} ngày.${soNgay >= mucTieu ? " Em đã đạt mục tiêu!" : ""}`;
}

export function TuanNayCuaEm({ tuan, mucTieu }: { tuan: NgayTuan[]; mucTieu: number | null }) {
  const soNgay = tuan.filter((n) => n.soCau > 0).length;
  const dat = mucTieu !== null && soNgay >= mucTieu;
  return (
    <section className="the-khoi tuan-em" aria-labelledby="tuan-nay">
      <div className="tuan-dau">
        <h2 id="tuan-nay">Tuần này của em</h2>
        {mucTieu !== null && <span className="nhan-vien" data-kieu={dat ? "tot" : undefined}>{dat && <BieuTuong ten="dung" co={20} />}{soNgay}/{mucTieu} ngày</span>}
      </div>
      <ol className="tuan-o">
        {tuan.map((n) => (
          <li key={n.ngay} data-hoc={n.soCau > 0 || undefined} data-nay={n.homNay || undefined}>
            <span aria-hidden="true">{n.thu}</span>
            <span className="tuan-dau-ngay" aria-hidden="true">{n.soCau > 0 && <BieuTuong ten="dung" co={22} />}</span>
            <span className="tuan-nay-chu" aria-hidden="true">{n.homNay ? "Nay" : ""}</span>
            <span className="an">{TEN_THU[n.thu]}{n.homNay ? ", hôm nay" : ""}{n.soCau > 0 ? ": đã học" : ""}</span>
          </li>
        ))}
      </ol>
      <p>{loiTuan(soNgay, mucTieu)}</p>
    </section>
  );
}
