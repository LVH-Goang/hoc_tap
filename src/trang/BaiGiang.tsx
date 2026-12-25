import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import { coLuotDo, danhDauDaGiang } from "../luyen-tap/luot";
import { NGUON } from "../luyen-tap/nguon";
import { BAI, monCuaBai, thieuNoiDung } from "../noi-dung";
import { useDocTo } from "../thanh-phan/am-thanh";
import { ChuToan } from "../thanh-phan/ChuToan";
import { DauHoc } from "../thanh-phan/DauHoc";
import { Hinh } from "../thanh-phan/Hinh";
import { BieuTuong } from "../thanh-phan/Ve";
import { ManChanBai } from "../thanh-phan/ManKhoa";
import { useChanBai } from "../goi-hoc";
import { useBe } from "../vuon";
import { BaiTiengAnh } from "./BaiTiengAnh";
import { TEN_NGAN, nhoMon } from "./mon";
import { VietVan } from "./VietVan";
import "./hoc.css";

/** Bài giảng: mỗi lần một bước. Sang bài khác thì bắt đầu lại từ bước 1. */
export function BaiGiang() {
  const { ma = "" } = useParams(), { be, td } = useBe(), chan = useChanBai(ma);
  const bai = Object.hasOwn(BAI, ma) ? BAI[ma] : undefined;
  // Bài đang làm dở thì vẫn cho xem lại bài giảng tới khi làm xong lượt
  if (bai && chan !== "mo" && (thieuNoiDung(ma) || !coLuotDo(td, ma))) return <ManChanBai chan={chan} tenBai={bai.ten} lop={be.lop} />;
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
  const bai = Object.hasOwn(BAI, ma) ? BAI[ma] : undefined; // /bai/constructor không phải bài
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
  const mon = monCuaBai(ma), so = bai.baiGiang.length;
  // Lớp 1–2 chỉ thấy bước đang học; lớp 3–5 có thêm mục lục các bước ở cột phải trên máy tính
  const coMucLuc = be.lop >= 3 && so > 1;
  return (
    <main className="trang khung-rong hoc bai-giang" data-lop={be.lop} data-mon={mon}>
      <DauHoc mon={TEN_NGAN[mon]} ten={<ChuToan>{bai.ten}</ChuToan>}>
        {doc && <button className="nut-tron" aria-label="Đọc to" onClick={() => doc(`${b.tieuDe}. ${b.chu}`)}><BieuTuong ten="loa" /></button>}
      </DauHoc>
      <div className="khu-hoc" data-phu={coMucLuc || undefined}>
      <article className={`the-khoi khung-bai${b.hinh ? " co-hinh" : ""}`}>
        {b.hinh && <div className="o-hinh"><Hinh h={b.hinh} /></div>}
        <div className="loi-giang">
          <div className="hang-buoc"><span aria-hidden="true">Bước {buoc + 1}/{so}</span>
            <span className="cham-buoc" role="img" aria-label={`Bước ${buoc + 1} trên ${so}`}>{bai.baiGiang.map((_, i) => <i key={i} data-qua={i <= buoc || undefined} />)}</span></div>
          <h1 ref={tieuDe} tabIndex={-1}><ChuToan>{b.tieuDe}</ChuToan></h1>
          {b.chu.split("\n").map((d, i) => <p key={i}><ChuToan>{d}</ChuToan></p>)}
          {vietVan && !cuoi && <button type="button" className="nut" onClick={vaoViet}>Xem đề viết văn</button>}
        </div>
        <footer className="chan">
          {buoc > 0 ? <button className="nut phu" onClick={() => datBuoc(buoc - 1)}>Quay lại</button> : coCau && <Link className="nut phu" to={`/bai/${ma}/lam`}>Làm bài luôn</Link>}
          <button className="nut chinh" onClick={() => {
            if (!cuoi) return datBuoc(buoc + 1);
            if (vietVan) return vaoViet();
            capNhat((td) => danhDauDaGiang(td, ma));
            di(coCau ? `/bai/${ma}/lam` : danhSach);
          }}>{!cuoi ? "Tiếp" : vietVan ? "Viết văn" : coCau ? "Vào luyện tập" : "Về vườn"}</button>
        </footer>
      </article>
      {coMucLuc && <aside className="the-khoi gon muc-luc" aria-label="Các bước của bài">
        <h2>Trong bài này</h2>
        <ol>{bai.baiGiang.map((x, i) => <li key={i}><button type="button" aria-current={i === buoc ? "step" : undefined} data-qua={i < buoc || undefined} onClick={() => datBuoc(i)}>
          <i aria-hidden="true">{i < buoc ? <BieuTuong ten="dung" co={20} /> : i + 1}</i><span><ChuToan>{x.tieuDe}</ChuToan></span></button></li>)}</ol>
      </aside>}
      </div>
    </main>
  );
}
