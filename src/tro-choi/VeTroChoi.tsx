/** Hình vẽ và màn kết thúc dùng chung cho Ghép phân số và Săn chính tả */
import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { BieuTuong, BinhTuoi, Cay } from "../thanh-phan/Ve";

const net = { stroke: "var(--muc)", strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Đầu ván: nút về danh sách, tên trò và đang ở đâu. Khung trang để hai trò này tự vẽ hàng tên. */
export function DauVan({ ten, buoc }: { ten: string; buoc?: string }) {
  return <header className="tc2-dau">
    <div>
      <Link className="nut-tron" to="/tro-choi" aria-label="Thôi, về danh sách trò chơi"><BieuTuong ten="lui" /></Link>
      <h1>{ten}</h1>
      {buoc && <p>{buoc}</p>}
    </div>
  </header>;
}

/** Chiếc lá trên đầu biển chữ, đúng thì thành quả */
export function LaBien({ tt }: { tt?: "dung" }) {
  return <svg width="38" height="30" viewBox="0 0 38 30" aria-hidden="true" {...net}>
    {tt === "dung"
      ? <><circle cx="17" cy="19" r="9" fill="var(--qua)" /><path d="M17 10c1-6 8-9 14-7-2 7-8 9-14 7z" fill="var(--la)" /></>
      : <><path d="M5 26C3 10 17 3 34 5c0 16-12 24-29 21z" fill="var(--la-nhat)" /><path d="M5 26L23 13" fill="none" /></>}
  </svg>;
}

export function KetThucVan({ ten, dung, tong, loi, choiLai }: { ten: string; dung: number; tong: number; loi: string; choiLai: () => void }) {
  const dau = useRef<HTMLHeadingElement>(null);
  useEffect(() => { dau.current?.focus({ preventScroll: true }); }, []);
  return <section className="tc2">
    <DauVan ten={ten} />
    <div className="tc2-ket">
    <div className="tc2-thuong"><Cay trangThai={dung >= tong * 0.8 ? "vung" : "dang-luyen"} co={130} /><BinhTuoi co={72} /></div>
    <h2 ref={dau} tabIndex={-1}>Xong một ván rồi!</h2>
    <p className="tc2-diem"><b>{dung} / {tong}</b> {loi}</p>
    <p>Nghỉ mắt một chút rồi chơi tiếp cũng được.</p>
    <div className="chan"><button type="button" className="nut chinh" onClick={choiLai}>Chơi ván mới</button></div>
    <Link className="nut phu" to="/tro-choi">Chọn trò khác</Link>
    </div>
  </section>;
}
