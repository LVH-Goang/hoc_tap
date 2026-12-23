import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import { danhDauDaGiang } from "../luyen-tap/luot";
import { NGUON } from "../luyen-tap/nguon";
import { BAI, monCuaBai } from "../noi-dung";
import { useDocTo } from "../thanh-phan/am-thanh";
import { ChuToan } from "../thanh-phan/ChuToan";
import { Hinh } from "../thanh-phan/Hinh";
import { BieuTuong } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { BaiTiengAnh } from "./BaiTiengAnh";
import { nhoMon } from "./mon";
import { VietVan } from "./VietVan";

/** Bài giảng: mỗi lần một bước. Sang bài khác thì bắt đầu lại từ bước 1. */
export function BaiGiang() {
  const { ma = "" } = useParams();
  const bai = Object.hasOwn(BAI, ma) ? BAI[ma] : undefined;
  if (bai?.tiengAnh) return <BaiAnh key={ma} bai={{ ...bai, tiengAnh: bai.tiengAnh }} />;
  return <MotBai key={ma} ma={ma} />;
}
function BaiAnh(p: Parameters<typeof BaiTiengAnh>[0]) {
  const { be } = useBe();
  nhoMon(be.id, monCuaBai(p.bai.ma));
  return <BaiTiengAnh {...p} />;
}

function MotBai({ ma }: { ma: string }) {
  const { be, capNhat } = useBe();
  const di = useNavigate();
  const doc = useDocTo(ma);
  const [buoc, datBuoc] = useState(0);
  const [dangViet, datDangViet] = useState(false);
  const tieuDe = useRef<HTMLHeadingElement>(null);
  const bai = Object.hasOwn(BAI, ma) ? BAI[ma] : undefined; // #/bai/constructor không phải bài
  const b = bai?.baiGiang[buoc];
  const coDoc = !!doc;
  useEffect(() => {
    if (!b) return;
    tieuDe.current?.focus();
    if (be.lop === 1 && be.amThanh) doc?.(`${b.tieuDe}. ${b.chu}`);
    // đọc lại khi sang bước mới hoặc khi giọng vừa sẵn sàng
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buoc, ma, coDoc, dangViet]);
  // Thoát bài luôn về Vườn, bất kể bé vào bài từ đâu
  const danhSach = "/vuon";
  if (!bai || !b) return <Navigate to={danhSach} replace />;
  nhoMon(be.id, monCuaBai(ma));
  const vietVan = bai.vietVan;
  const vaoViet = () => { capNhat((td) => danhDauDaGiang(td, ma)); datDangViet(true); };
  if (vietVan && dangViet) return <VietVan bai={{ ...bai, vietVan }} veBaiGiang={() => { datDangViet(false); datBuoc(0); }} />;
  const cuoi = buoc === bai.baiGiang.length - 1, coCau = !!NGUON[ma];
  return (
    <main className="trang hoc" data-lop={be.lop}>
      <header className="dau-trang">
        <Link className="nut-tron" to={danhSach} aria-label="Về vườn"><BieuTuong ten="dong" /></Link>
        <span className="cham-buoc" role="img" aria-label={`Bước ${buoc + 1} trên ${bai.baiGiang.length}`}>{bai.baiGiang.map((_, i) => <i key={i} data-qua={i <= buoc || undefined} />)}</span>
        {doc && <button className="nut-tron" aria-label="Đọc to" onClick={() => doc(`${b.tieuDe}. ${b.chu}`)}><BieuTuong ten="loa" /></button>}
      </header>
      <article className={`khung-bai${b.hinh ? " co-hinh" : ""}`}>
        {b.hinh && <div className="o-hinh"><Hinh h={b.hinh} /></div>}
        <div className="loi-giang">
          <p className="ten-bai"><ChuToan>{bai.ten}</ChuToan></p>
          <h1 ref={tieuDe} tabIndex={-1}><ChuToan>{b.tieuDe}</ChuToan></h1>
          {b.chu.split("\n").map((d, i) => <p key={i}><ChuToan>{d}</ChuToan></p>)}
          {vietVan && !cuoi && <button type="button" className="nut phu" onClick={vaoViet}>Xem đề viết văn</button>}
        </div>
      </article>
      <footer className="chan">
        {buoc > 0 ? <button className="nut phu" onClick={() => datBuoc(buoc - 1)}>Quay lại</button> : coCau && <Link className="nut phu" to={`/bai/${ma}/lam`}>Làm bài luôn</Link>}
        <button className="nut chinh" onClick={() => {
          if (!cuoi) return datBuoc(buoc + 1);
          if (vietVan) return vaoViet();
          capNhat((td) => danhDauDaGiang(td, ma));
          di(coCau ? `/bai/${ma}/lam` : danhSach);
        }}>{!cuoi ? "Tiếp" : vietVan ? "Viết văn" : coCau ? "Vào luyện tập" : "Về vườn"}</button>
      </footer>
    </main>
  );
}
