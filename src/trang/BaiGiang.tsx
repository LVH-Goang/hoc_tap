import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import { danhDauDaGiang } from "../luyen-tap/luot";
import { BAI } from "../noi-dung";
import { useDocTo } from "../thanh-phan/am-thanh";
import { ChuToan } from "../thanh-phan/ChuToan";
import { Hinh } from "../thanh-phan/Hinh";
import { BieuTuong } from "../thanh-phan/Ve";
import { useBe } from "../vuon";

/** Bài giảng: mỗi lần một bước. Sang bài khác thì bắt đầu lại từ bước 1. */
export function BaiGiang() { const { ma = "" } = useParams(); return <MotBai key={ma} ma={ma} />; }

function MotBai({ ma }: { ma: string }) {
  const { be, capNhat } = useBe();
  const di = useNavigate();
  const doc = useDocTo();
  const [buoc, datBuoc] = useState(0);
  const tieuDe = useRef<HTMLHeadingElement>(null);
  const bai = BAI[ma];
  const b = bai?.baiGiang[buoc];
  const coDoc = !!doc;
  useEffect(() => {
    if (!b) return;
    tieuDe.current?.focus();
    if (be.lop === 1 && be.amThanh) doc?.(`${b.tieuDe}. ${b.chu}`);
    // đọc lại khi sang bước mới hoặc khi giọng vừa sẵn sàng
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buoc, ma, coDoc]);
  if (!bai) return <Navigate to="/mon/toan" replace />;
  const cuoi = buoc === bai.baiGiang.length - 1;
  return (
    <main className="trang hoc" data-lop={be.lop}>
      <header className="dau-trang">
        <Link className="nut-tron" to="/mon/toan" aria-label="Về danh sách bài"><BieuTuong ten="dong" /></Link>
        <span className="cham-buoc" role="img" aria-label={`Bước ${buoc + 1} trên ${bai.baiGiang.length}`}>{bai.baiGiang.map((_, i) => <i key={i} data-qua={i <= buoc || undefined} />)}</span>
        {doc && <button className="nut-tron" aria-label="Đọc to" onClick={() => doc(`${b.tieuDe}. ${b.chu}`)}><BieuTuong ten="loa" /></button>}
      </header>
      <article className={`khung-bai${b.hinh ? " co-hinh" : ""}`}>
        {b.hinh && <div className="o-hinh"><Hinh h={b.hinh} /></div>}
        <div className="loi-giang">
          <p className="ten-bai">{bai.ten}</p>
          <h1 ref={tieuDe} tabIndex={-1}><ChuToan>{b.tieuDe}</ChuToan></h1>
          {b.chu.split("\n").map((d, i) => <p key={i}><ChuToan>{d}</ChuToan></p>)}
        </div>
      </article>
      <footer className="chan">
        {buoc > 0 ? <button className="nut phu" onClick={() => datBuoc(buoc - 1)}>Quay lại</button> : <Link className="nut phu" to={`/bai/${ma}/lam`}>Làm bài luôn</Link>}
        <button className="nut chinh" onClick={() => {
          if (!cuoi) return datBuoc(buoc + 1);
          capNhat((td) => danhDauDaGiang(td, ma));
          di(`/bai/${ma}/lam`);
        }}>{cuoi ? "Vào luyện tập" : "Tiếp"}</button>
      </footer>
    </main>
  );
}
