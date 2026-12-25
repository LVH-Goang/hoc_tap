/**
 * Bài Tiếng Anh (C9c): nghe và nhìn từ mới, chọn hình, nghe mẫu câu, luyện tập, nói theo.
 * Không micro, không ghi âm, không chấm phát âm. Bước chọn hình chỉ để làm quen, không tính điểm.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import type { BaiHoc } from "../kieu";
import { danhDauDaGiang } from "../luyen-tap/luot";
import { NGUON } from "../luyen-tap/nguon";
import { bam } from "../noi-dung/xao";
import { tiengDung, useDocTo, useGiong, type TrangThaiGiong } from "../thanh-phan/am-thanh";
import { DauHoc } from "../thanh-phan/DauHoc";
import { Hinh } from "../thanh-phan/Hinh";
import { Tranh } from "../thanh-phan/tranh";
import { TEN_TRANH } from "../noi-dung/tranh-anh";
import { ChuToan } from "../thanh-phan/ChuToan";
import { BieuTuong, Cay, ConVat } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import "./hoc.css";
import "./tieng-anh.css";

const BUOC = [
  { ten: "Nghe và nhìn từ mới", ngan: "Từ mới", loi: "Chạm vào từng thẻ để nghe." },
  { ten: "Chọn hình", ngan: "Chọn hình", loi: "Chạm vào hình đúng với từ." },
  { ten: "Nghe mẫu câu", ngan: "Mẫu câu", loi: "Chạm vào loa để nghe cả câu." },
  { ten: "Luyện tập", ngan: "Luyện tập", loi: "Đến lượt con làm bài." },
  { ten: "Nói theo", ngan: "Nói theo", loi: "Nghe, rồi nói to theo nhé." },
] as const;

const KHONG_GIONG = "Máy chưa có giọng Tiếng Anh. Con nhờ người lớn đọc giúp nhé.";

/** Con rùa: nút nghe chậm */
const Rua = () => (
  <svg width="30" height="30" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 21c0-7 4-11 9-11s9 4 9 11z" fill="var(--la-nhat)" /><path d="M23 18c1-6 7-6 7-2 0 3-3 4-7 4M9 21v4M19 21v4M5 21l-3 1M10 14l3 3-2 4M17 13l-3 4 4 4" />
  </svg>
);

/** Loa to và nút nghe chậm. Giọng chưa sẵn sàng thì nút mờ; máy không có giọng thì nơi gọi không hiện. */
export function CapNutNghe({ trangThai, nghe, nhan = "Nghe", to, chiCham }: { chiCham?: boolean; trangThai: TrangThaiGiong; nghe: (cham: boolean) => void; nhan?: string; to?: boolean }) {
  return (
    <div className={`cap-nghe${to ? " to" : ""}`}>
      {!chiCham && <button type="button" className="nut-loa" disabled={trangThai !== "co"} onClick={() => nghe(false)}>
        <BieuTuong ten="loa" co={to ? 44 : 30} /><span>{nhan}</span>
      </button>}
      <button type="button" className="nut-cham" disabled={trangThai !== "co"} aria-label={`${nhan} chậm`} onClick={() => nghe(true)}>
        <Rua /><span aria-hidden="true">Chậm</span>
      </button>
    </div>
  );
}

type Tu = NonNullable<BaiHoc["tiengAnh"]>["tu"][number];
type Cau = { en: string; vi: string; tranh?: string };

/** Sang bài khác thì bắt đầu lại; nơi gọi đặt key theo mã bài */
export function BaiTiengAnh({ bai }: { bai: BaiHoc & { tiengAnh: NonNullable<BaiHoc["tiengAnh"]> } }) {
  const { be, capNhat } = useBe();
  const di = useNavigate();
  const [thamSo] = useSearchParams();
  const [buoc, datBuoc] = useState(() => (thamSo.get("buoc") === "noi" ? 4 : 0));
  const { trangThai, noi } = useGiong();
  const docViet = useDocTo();
  const tieuDe = useRef<HTMLHeadingElement>(null);
  const { tu, mau } = bai.tiengAnh;
  const coCau = !!NGUON[bai.ma];
  // Bài không đủ tranh thì bước 2 là chọn nghĩa tiếng Việt, tên bước phải nói đúng việc bé làm
  const coHinh = tu.filter((t) => t.tranh).length >= 3;
  const nayLa = buoc === 1 && !coHinh ? { ten: "Chọn nghĩa", loi: "Chạm vào nghĩa đúng của từ." } : BUOC[buoc];
  const loiDan = `${nayLa.ten}. ${nayLa.loi}`;
  useEffect(() => { tieuDe.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); }, [buoc]);
  // Lớp 1 chưa đọc thạo: đọc lời dẫn tiếng Việt. Hai bước tự phát tiếng Anh thì không đọc chồng lên.
  useEffect(() => { if (be.lop === 1 && be.amThanh && (buoc === 0 || buoc === 2 || buoc === 3)) docViet?.(loiDan); }, [buoc, !!docViet]); // eslint-disable-line react-hooks/exhaustive-deps

  const vaoLuyen = () => { capNhat((td) => danhDauDaGiang(td, bai.ma)); di(coCau ? `/bai/${bai.ma}/lam` : "/vuon"); };
  const chung = { trangThai, noi };
  // Đầu thẻ của bước, nằm chung một khung với nội dung
  const dau = <>
    <div className="dau-buoc">
      <h1 ref={tieuDe} tabIndex={-1}>{nayLa.ten}</h1>
      <p>{nayLa.loi}</p>
    </div>
    {trangThai === "khong" && buoc !== 3 && <p className="bao-giong" role="status">{KHONG_GIONG}</p>}
  </>;
  return (
    <main className="trang khung-rong hoc bai-anh" data-lop={be.lop} data-mon="tieng-anh" data-buoc={buoc + 1}>
      <DauHoc mon="Tiếng Anh" ten={bai.ten}>
        {docViet && <button type="button" className="nut-tron" aria-label="Đọc lời dẫn" onClick={() => docViet(loiDan)}><BieuTuong ten="loa" /></button>}
      </DauHoc>
        <ol className="buoc-anh" aria-label={`Bước ${buoc + 1} trên ${BUOC.length}`}>
          {BUOC.map((b, i) => <li key={b.ngan} aria-current={i === buoc ? "step" : undefined} data-qua={i < buoc || undefined}><i aria-hidden="true">{i < buoc ? <BieuTuong ten="dung" co={18} /> : i + 1}</i><span>{i === 1 && !coHinh ? "Chọn nghĩa" : b.ngan}</span></li>)}
        </ol>
      {(buoc === 0 || buoc === 2 || buoc === 3) && <article className="the-khoi khung-bai">
        {dau}
        {buoc === 0 && <TuMoi ds={tu} {...chung} />}
        {buoc === 2 && <MauCau ds={mau} {...chung} />}
        {buoc === 3 && <div className="moi-luyen">
          <div className="ban-vui" aria-hidden="true"><ConVat ma={be.conVat} co={110} /><Cay trangThai="dang-luyen" co={120} /></div>
          <p>{coCau ? "10 câu ngắn. Sai cũng không sao, con được thử lại." : "Bài này chưa có câu luyện tập."}</p>
        </div>}
        {/* Bài giảng của bài, gọn lại để ai cần thì mở */}
        <details className="so-ghi-nho">
          <summary><BieuTuong ten="sach" />Ghi nhớ</summary>
          <dl>{bai.baiGiang.map((g) => <div key={g.tieuDe}><dt>{g.tieuDe}</dt><dd><ChuToan>{g.chu}</ChuToan>{g.hinh && <Hinh h={g.hinh} />}</dd></div>)}</dl>
        </details>
      </article>}
      {buoc === 1 && <ChonHinh khen={be.lop === 1 && be.amThanh ? docViet : null} dau={dau} tu={tu} tuDoc={be.amThanh} {...chung} lui={() => datBuoc(0)} xong={() => datBuoc(2)} />}
      {buoc === 4 && <NoiTheo dau={dau} ds={[...tu, ...mau]} tuDoc={be.amThanh} {...chung} maBai={bai.ma} conVat={be.conVat} coCau={coCau} />}
      {(buoc === 0 || buoc === 2 || buoc === 3) && <footer className="chan">
        {buoc > 0 ? <button type="button" className="nut phu" onClick={() => datBuoc(buoc - 1)}>Quay lại</button>
          : coCau && <Link className="nut phu" to={`/bai/${bai.ma}/lam`}>Làm bài luôn</Link>}
        {buoc === 3 && <button type="button" className="nut phu" onClick={() => datBuoc(4)}>Nói theo</button>}
        <button key={buoc} type="button" className="nut chinh" onClick={() => (buoc === 3 ? vaoLuyen() : datBuoc(buoc + 1))}>{buoc === 3 ? (coCau ? "Vào luyện tập" : "Về vườn") : "Tiếp"}</button>
      </footer>}
    </main>
  );
}

type Giong = ReturnType<typeof useGiong>;

function TuMoi({ ds, trangThai, noi }: { ds: Tu[] } & Giong) {
  const [cham, datCham] = useState(false);
  const [vua, datVua] = useState("");
  const ruot = (t: Tu) => <>
    {t.tranh && <span className="o-tranh"><Tranh ma={t.tranh} moTa="" /></span>}
    <b lang="en">{t.en}</b><span className="nghia">{t.vi}</span>
  </>;
  // Điện thoại: từ dài chiếm cả hàng; thẻ đứng lẻ ngay trước nó cũng nới ra cho khỏi trống ô (giữ nguyên thứ tự)
  const rong = ds.map((t) => /\S{9}/.test(t.en));
  let le = false;
  rong.forEach((dai, i) => { if (!dai) le = !le; else { if (le) rong[i - 1] = true; le = false; } });
  return <>
    {trangThai !== "khong" && <label className="nghe-cham"><input type="checkbox" role="switch" checked={cham} onChange={(e) => datCham(e.target.checked)} /><span aria-hidden="true" /><Rua />Nghe chậm</label>}
    <ul className="the-tu">
      {ds.map((t, i) => <li key={t.en} data-dai={rong[i] || undefined}>{trangThai === "khong" ? <div>{ruot(t)}</div>
        : <button type="button" data-vua={vua === t.en || undefined} disabled={trangThai !== "co"} onClick={() => { datVua(t.en); noi(t.en, cham); }}>
          {ruot(t)}<i className="dau-loa" aria-hidden="true"><BieuTuong ten="loa" co={22} /></i>
        </button>}</li>)}
    </ul>
  </>;
}

function MauCau({ ds, trangThai, noi }: { ds: Cau[] } & Giong) {
  return <ul className="ds-mau">
    {ds.map((c) => <li key={c.en}>
      <div><b lang="en">{c.en}</b><span>{c.vi}</span></div>
      {trangThai !== "khong" && <CapNutNghe trangThai={trangThai} nghe={(cham) => noi(c.en, cham)} />}
    </li>)}
  </ul>;
}

/** Ba hình (từ không có tranh thì ba nghĩa tiếng Việt), chọn đúng mới sang từ kế. Không lưu, không chấm điểm. */
function ChonHinh({ khen, dau, tu, trangThai, noi, tuDoc, lui, xong }: { /** Lớp 1: giọng Việt đọc lời khen, chỉ câu cố định không có tiếng Anh */ khen: ((s: string) => void) | null; dau: ReactNode; tu: Tu[]; tuDoc: boolean; lui: () => void; xong: () => void } & Giong) {
  const coTranh = tu.filter((t) => t.tranh);
  const bangHinh = coTranh.length >= 3;
  const ds = bangHinh ? coTranh : tu;
  const [i, datI] = useState(0);
  const [sai, datSai] = useState<string[]>([]);
  const [dung, datDung] = useState(false);
  const t = ds[i];
  const tron = (x: Tu[]) => [...x].sort((a, b) => bam(`${i}|${a.en}`) - bam(`${i}|${b.en}`));
  const chon = tron([t, ...tron(ds.filter((x) => x.en !== t.en))
    // Hình nhiễu không trùng tranh với đáp án và với nhau (hello và hi chung một tranh)
    .filter((x, k, con) => !bangHinh || (x.tranh !== t.tranh && con.findIndex((y) => y.tranh === x.tranh) === k)).slice(0, 2)]);
  const nutTiep = useRef<HTMLButtonElement>(null), tuHoi = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (tuDoc && trangThai === "co") noi(t.en); }, [i, trangThai === "co"]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (dung) nutTiep.current?.focus({ preventScroll: false }); }, [dung]);
  useEffect(() => { if (i) tuHoi.current?.focus({ preventScroll: true }); }, [i]);
  const tiep = () => { if (i === ds.length - 1) return xong(); datI(i + 1); datSai([]); datDung(false); };
  return <>
    <section className="the-khoi khung-bai chon-hinh" aria-label={`Từ ${i + 1} trên ${ds.length}`}>
      {dau}
      <p className="so-cau">Từ {i + 1} trên {ds.length}</p>
      <div className="tu-hoi">
        <p ref={tuHoi} tabIndex={-1} lang="en">{t.en}</p>
        {trangThai !== "khong" && <CapNutNghe trangThai={trangThai} nghe={(cham) => noi(t.en, cham)} />}
      </div>
      <div className="luoi-hinh" data-chu={!bangHinh || undefined} role="group" aria-label={bangHinh ? "Chọn hình đúng" : "Chọn nghĩa đúng"}>
        {chon.map((x) => {
          const kq = dung && x.en === t.en ? "dung" : sai.includes(x.en) ? "sai" : undefined;
          return <button key={x.en} type="button" data-kq={kq} disabled={dung && x.en !== t.en} aria-disabled={kq === "sai" || undefined} aria-label={`${(bangHinh && TEN_TRANH[x.tranh ?? ""]) || x.vi}${kq === "dung" ? ", đúng" : kq === "sai" ? ", chưa đúng" : ""}`}
            onClick={() => { if (dung || kq === "sai") return; if (x.en === t.en) { datDung(true); if (tuDoc) tiengDung(); khen?.("Đúng rồi!"); } else { datSai([...sai, x.en]); khen?.("Thử lại nhé."); } }}>
            {bangHinh && x.tranh ? <Tranh ma={x.tranh} moTa="" /> : <b>{x.vi}</b>}
            {kq && <i className="dau-kq" data-kq={kq}><BieuTuong ten={kq === "dung" ? "dung" : "dong"} co={18} /></i>}
          </button>;
        })}
      </div>
      <p className="loi-chon" aria-live="polite" data-kq={dung ? "dung" : sai.length ? "sai" : undefined}>{dung ? `Đúng rồi! ${t.en} là ${t.vi}.` : sai.length ? "Thử lại nhé." : ""}</p>
    </section>
    <footer className="chan">
      <button type="button" className="nut phu" onClick={lui}>Quay lại</button>
      <button ref={nutTiep} type="button" className="nut chinh" disabled={!dung} onClick={tiep}>{i === ds.length - 1 ? "Tiếp" : "Từ tiếp"}</button>
    </footer>
  </>;
}

/** Nghe, nói to, rồi tự chọn "Nói được" hoặc "Nghe lại" */
function NoiTheo({ dau, ds, trangThai, noi, tuDoc, maBai, conVat, coCau }: { dau: ReactNode; ds: Cau[]; tuDoc: boolean; maBai: string; conVat: string; coCau: boolean } & Giong) {
  const [i, datI] = useState(0);
  const c = ds[i];
  const loiEn = useRef<HTMLParagraphElement>(null), xong = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (tuDoc && c && trangThai === "co") noi(c.en); }, [i, trangThai === "co"]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (i) (loiEn.current ?? xong.current)?.focus({ preventScroll: true }); }, [i]);
  if (!c) return <>
    <section className="the-khoi khung-bai noi-theo">
      {dau}
      <div className="ban-vui" aria-hidden="true"><ConVat ma={conVat} co={104} /><Cay trangThai="vung" co={124} lop="vua-tuoi" /></div>
      <p ref={xong} tabIndex={-1} className="khen">Con đã nói theo hết bài!</p>
    </section>
    <footer className="chan">
      {coCau && <Link className="nut phu" to={`/bai/${maBai}/lam`}>Luyện thêm</Link>}
      <Link className="nut chinh" to="/vuon">Về vườn</Link>
    </footer>
  </>;
  return <>
    <section className="the-khoi khung-bai noi-theo" aria-label={`Câu ${i + 1} trên ${ds.length}`}>
      {dau}
      <p className="so-cau">Câu {i + 1} trên {ds.length}</p>
      {c.tranh && <span className="o-tranh"><Tranh ma={c.tranh} moTa="" /></span>}
      <p ref={loiEn} tabIndex={-1} className="loi-en" lang="en">{c.en}</p>
      <p>{c.vi}</p>
      {/* Nghe ở tốc độ thường là nút "Nghe lại" dưới chân trang */}
      {trangThai !== "khong" && <CapNutNghe chiCham trangThai={trangThai} nghe={(cham) => noi(c.en, cham)} />}
    </section>
    <footer className="chan">
      {trangThai !== "khong" && <button type="button" className="nut" disabled={trangThai !== "co"} onClick={() => noi(c.en)}>Nghe lại</button>}
      <button key={i} type="button" className="nut chinh" onClick={() => datI(i + 1)}>Nói được</button>
    </footer>
  </>;
}
