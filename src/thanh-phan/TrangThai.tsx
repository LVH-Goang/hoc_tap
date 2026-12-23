import { Component, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { useVuon } from "../vuon";
import { Cay, ConVat } from "./Ve";

export const DangTai = () => <main className="trang giua" data-lop="1" aria-busy="true"><Cay trangThai="dang-luyen" co={96} /><p>Đang mở vườn…</p></main>;

/** Hết số phút phụ huynh đặt. Chỉ hiện sau khi bé làm xong câu đang làm. */
export function HetGio({ veVuon }: { veVuon?: boolean }) {
  const { be } = useVuon();
  return (
    <div className="het-gio"><ConVat ma={be?.conVat ?? "meo"} co={104} />
      <h2>Hôm nay con học đủ rồi!</h2><p>Cất máy, uống nước và ra chơi nhé. Bài đang làm vẫn được giữ lại.</p>
      {veVuon && <Link className="nut chinh" to="/vuon">Về vườn</Link>}</div>
  );
}

/** Báo mất mạng và báo không lưu được */
export function ThongBao() {
  const { luuDuoc } = useVuon();
  const [mang, datMang] = useState(navigator.onLine);
  useEffect(() => {
    const f = () => datMang(navigator.onLine);
    addEventListener("online", f); addEventListener("offline", f);
    return () => { removeEventListener("online", f); removeEventListener("offline", f); };
  }, []);
  return <div className="thong-bao" role="status">
    {!mang && <p>Máy đang không có mạng. Con vẫn học được bình thường.</p>}
    {!luuDuoc && <p>Máy này chưa lưu được tiến độ. Con cứ học nhé, rồi nhờ bố mẹ xem giúp.</p>}
  </div>;
}

export class ChanLoi extends Component<{ children: ReactNode }, { loi: boolean }> {
  state = { loi: false };
  static getDerivedStateFromError() { return { loi: true }; }
  componentDidCatch(e: unknown) { console.error("Lỗi giao diện:", e instanceof Error ? e.name : "không rõ"); } // chỉ ghi tên lỗi, không ghi nội dung có thể chứa email hay biệt danh
  render() {
    if (!this.state.loi) return this.props.children;
    return (
      <main className="trang giua" data-lop="1"><Cay trangThai="moi" co={96} /><h1>Có chỗ bị vướng rồi</h1><p>Không phải lỗi của con. Bấm nút để mở lại vườn nhé.</p>
        <button className="nut chinh" onClick={() => { location.hash = "#/"; location.reload(); }}>Mở lại vườn</button></main>
    );
  }
}
