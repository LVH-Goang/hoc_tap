/** Tách khỏi GoiHoc.tsx: file đó kéo theo thanh-toan.css, nhập vào màn của bé sẽ đổi thứ tự CSS của cả web. */
import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { useLamMoiGoi, useLoiGoi, type ChanBai } from "../goi-hoc";
import { useTaiKhoan } from "../tai-khoan";
import { useBe } from "../vuon";
import { giu } from "./PhuHuynh";
import { DangTai } from "./TrangThai";
import { BieuTuong, ConVat } from "./Ve";
import "./man-khoa.css";

/**
 * Hiện thay cho bài cần gói. Màn của bé: không có giá hay nút mua, chỉ nhắn bé nhờ người lớn.
 * Lối dành cho ba mẹ là một dòng nhỏ và phải qua cổng PIN mới thấy giá. Tiến độ và báo cáo cũ không bị khoá.
 */
function ManKhoaGoi({ tenBai, lop }: { tenBai: string; lop: number }) {
  const lamMoi = useLamMoiGoi(), loi = useLoiGoi();
  const hoi = useRef(lamMoi);
  useEffect(() => { hoi.current(); }, []); // nhà vừa mua trên máy khác thì mở ngay
  const { be } = useBe();
  return (
    <main className="trang giua tt-khoa" data-lop={lop}>
      <section className="the-khoi">
        <div className="tt-khoa-hinh"><ConVat ma={be.conVat} co={130} /><span><BieuTuong ten="khoa" co={34} /></span></div>
        <h1>Bài này cần gói học</h1>
        <p className="tt-khoa-ten">{tenBai}</p>
        <p>{giu("Em nhờ ba mẹ mở giúp nhé. Cây và sao của em vẫn còn nguyên.")}</p>
        {loi && <p className="tt-khoa-loi" role="status">{giu("Chưa hỏi được máy chủ. Nếu nhà mình đã mua gói thì bấm thử lại nhé.")}<button type="button" className="nut" onClick={lamMoi}>Thử lại</button></p>}
        <Link className="nut chinh to" to="/vuon">Học bài khác</Link>
        <Link className="tt-khoa-bm" to="/goi">Dành cho ba mẹ: xem gói học</Link>
      </section>
    </main>
  );
}

/** Nhà có gói nhưng máy này chưa có nội dung bài: đang lấy về thì chờ, không lấy được thì cho thử lại */
function ManTaiBai({ tenBai, lop, loi }: { tenBai: string; lop: number; loi: boolean }) {
  const lamMoi = useLamMoiGoi(), { be } = useBe(), { phien } = useTaiKhoan();
  return (
    <main className="trang giua tt-khoa" data-lop={lop} aria-busy={!loi || undefined}>
      <section className="the-khoi">
        <div className="tt-khoa-hinh"><ConVat ma={be.conVat} co={130} /></div>
        <h1>{loi ? "Chưa lấy được bài" : "Đang lấy bài về máy"}</h1>
        <p className="tt-khoa-ten">{tenBai}</p>
        <p role="status">{giu(loi ? "Em nhờ ba mẹ xem máy có mạng chưa và đã đăng nhập chưa, rồi bấm thử lại nhé." : "Em chờ một chút nhé. Lần sau mở bài sẽ không phải chờ nữa.")}</p>
        {loi && <button type="button" className="nut chinh to" onClick={lamMoi}>Thử lại</button>}
        <Link key={String(loi)} className={loi ? "nut" : "nut chinh to"} to="/vuon">Học bài khác</Link>
        {loi && !phien && <Link className="tt-khoa-bm" to="/dang-nhap">Dành cho ba mẹ: đăng nhập</Link>}
      </section>
    </main>
  );
}

/** Màn thay cho bài học khi bài chưa mở được */
export function ManChanBai({ chan, ...bai }: { chan: Exclude<ChanBai, "mo">; tenBai: string; lop: number }) {
  if (chan === "cho") return <DangTai />;
  return chan === "khoa" ? <ManKhoaGoi {...bai} /> : <ManTaiBai {...bai} loi={chan === "loi-tai"} />;
}
