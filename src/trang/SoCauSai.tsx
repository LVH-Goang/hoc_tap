/** Sổ câu sai (C9d): xem lại câu từng sai kèm đáp án và cách làm */
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import type { Mon } from "../noi-dung";
import { BAI, CAC_MON, monCuaBai } from "../noi-dung";
import { cauCuaSo, demSaiThieu, docTraLoi, lapSoCauSai, type CauSai } from "../luyen-tap/so-cau-sai";
import { ChuaCau } from "../thanh-phan/ChuaCau";
import { DaiTieuDe } from "../thanh-phan/DaiTieuDe";
import { DauVuon } from "../thanh-phan/DauVuon";
import { NutBaoCau } from "../thanh-phan/NutBaoCau";
import { NhomChon } from "../thanh-phan/NhomChon";
import { CauCanGoi } from "../thanh-phan/CauCanGoi";
import { BieuTuong, ConVat } from "../thanh-phan/Ve";
import { useBe, useVuon } from "../vuon";
import { TEN_MON, TEN_NGAN } from "./mon";
import "./de-kiem-tra.css";
import "./so-cau-sai.css";
import "./bao-cau-sai.css";

const MOI_LAN = 10;
const ngayThang = (n: string) => `${Number(n.slice(8, 10))}/${Number(n.slice(5, 7))}`;

function MotCau({ c }: { c: CauSai }) {
  const cau = useMemo(() => cauCuaSo(c), [c]);
  return <li className="the-khoi" data-kq={c.daSua ? "dung" : "chua"}>
    <header><span className="dk-dau"><BieuTuong ten={c.daSua ? "dung" : "tim"} /></span>
      <h2>{BAI[c.maBai].ten}<small>Sai {c.soLan > 1 ? `${c.soLan} lần, gần nhất ` : ""}ngày {ngayThang(c.ngay)}</small></h2>
      <span>{c.daSua ? "Đã sửa được" : "Cần xem lại"}</span></header>
    <ChuaCau cau={cau} traLoi={docTraLoi(cau, c.dapAnBe)} dung={false} xungHo="Em" chuTraLoi={cau.dang === "viet-cau" ? "Bài viết không được lưu lại" : null} />
    <div className="cs-chan"><Link className="nut nho" to={`/bai/${c.maBai}`}>Học lại bài này<BieuTuong ten="toi" co={20} /></Link><NutBaoCau cau={c} traLoi={cau.dang === "viet-cau" ? "" : c.dapAnBe} /></div>
  </li>;
}

export function SoCauSai() {
  const { be } = useBe();
  const { docDuLieuBe } = useVuon();
  const [so, datSo] = useState<CauSai[] | "loi" | null>(null);
  const [mon, datMon] = useState<Mon | "tat-ca">("tat-ca");
  const [chiChua, datChiChua] = useState(false);
  const [thieu, datThieu] = useState(0);
  const [hien, datHien] = useState(MOI_LAN);
  const ds = useRef<HTMLOListElement>(null);
  useEffect(() => {
    let con = true;
    docDuLieuBe(be.id).then((d) => { if (con) { datSo(lapSoCauSai(be.id, d?.traLoi ?? [])); datThieu(demSaiThieu(be.id, d?.traLoi ?? [])); } }).catch(() => { if (con) datSo("loi"); });
    return () => { con = false; };
  }, [be.id]); // eslint-disable-line
  const ca = Array.isArray(so) ? so : [];
  const coMon = CAC_MON.filter((m) => ca.some((c) => monCuaBai(c.maBai) === m));
  const loc = ca.filter((c) => (mon === "tat-ca" || monCuaBai(c.maBai) === mon) && !(chiChua && c.daSua));
  const daSua = ca.filter((c) => c.daSua).length;
  const them = () => { const n = hien; datHien(n + MOI_LAN); requestAnimationFrame(() => { const o = ds.current?.children[n] as HTMLElement | undefined; if (o) { o.tabIndex = -1; o.focus({ preventScroll: true }); } }); };
  return (
    <main className="trang san co-thanh khung-rong cau-sai" data-lop={be.lop}>
      <DauVuon />
      <DaiTieuDe lop="gon" nhan={`Lớp ${be.lop} · Ôn tập`} tieuDe="Sổ câu sai" moTa="Xem lại câu cũ, hiểu cách làm rồi thử lại nhé."
        hinh={<div className="ban-vui"><ConVat ma={be.conVat} co={150} /></div>} />
      {so === null ? <p className="the-khoi" role="status">Đang mở sổ…</p>
        : so === "loi" ? <section className="the-khoi cs-trong" role="alert"><h2>Chưa mở được sổ</h2><p>Em nhờ người lớn tải lại trang giúp nhé.</p><Link className="nut" to="/on-tap">Quay lại Ôn tập</Link></section>
        : !ca.length ? <section className="the-khoi cs-trong"><h2>{thieu ? "Chưa mở được câu nào" : "Sổ đang trống"}</h2>{thieu ? <CauCanGoi n={thieu} /> : <p>Câu nào em làm sai sẽ được ghi vào đây kèm cách làm.</p>}<Link className="nut chinh" to="/vuon">Về vườn học bài</Link></section>
        : <>
          <div className="cs-loc">
            {coMon.length > 1 && <NhomChon nhan="Chọn môn" giaTri={mon} onChon={(m) => { datMon(m); datHien(MOI_LAN); }} muc={[{ giaTri: "tat-ca" as const, noiDung: "Tất cả" }, ...coMon.map((m) => ({ giaTri: m, noiDung: TEN_NGAN[m], tenDayDu: TEN_NGAN[m] === TEN_MON[m] ? undefined : TEN_MON[m] }))]} />}
            {daSua > 0 && <label className="dk-gat"><input type="checkbox" role="switch" checked={chiChua} onChange={(e) => { datChiChua(e.target.checked); datHien(MOI_LAN); }} /><span aria-hidden="true" />Chỉ câu cần xem lại</label>}
            <p role="status">{loc.length} câu{thieu > 0 ? ` (còn ${thieu} câu ở bài cần gói học)` : ""}{daSua > 0 && !chiChua ? `, đã sửa được ${loc.filter((c) => c.daSua).length}` : ""}</p>
          </div>
          {loc.length ? <ol ref={ds} className="dk-chua">{loc.slice(0, hien).map((c) => <MotCau key={c.khoa} c={c} />)}</ol>
            : <section className="the-khoi cs-trong"><h2>Không còn câu nào</h2><p>Các câu ở đây em đều đã sửa được.</p></section>}
          {loc.length > hien && <button type="button" className="nut cs-them" onClick={them}>Xem thêm {Math.min(MOI_LAN, loc.length - hien)} câu</button>}
        </>}
    </main>
  );
}
