import { useEffect } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import type { Luot } from "../luu-tru/kieu-luu";
import { ngayCua } from "../luyen-tap/lich-on";
import { SO_CAU_ON, demOnTheoMon, demOnThieu, hetGio, moLuotOn, trangThaiBai } from "../luyen-tap/luot";
import { BAI, monCuaBai } from "../noi-dung";
import { useDocTo, useGiong } from "../thanh-phan/am-thanh";
import { DaiTieuDe } from "../thanh-phan/DaiTieuDe";
import { mauGiay, RuyBang, tenGiay } from "../thanh-phan/TamGiayKhen";
import { giayVuaDat } from "../luyen-tap/giay-khen";
import { BieuTuong, BinhTuoi, Cay, ConVat, Sao } from "../thanh-phan/Ve";
import { useKhoaBai } from "../goi-hoc";
import { useBe } from "../vuon";
import { baiNenHoc } from "./bai-tiep";
import { LUOT_ON, TEN_MON, nhoMon } from "./mon";
import "./hoc.css";
import "./giay-khen.css";

const TEN_PHAN = { 1: "câu cơ bản", 2: "câu luyện thêm", 3: "câu thử\u00a0thách" } as const;

export function KetQua() {
  const { td } = useBe();
  if (td.luotCuoi?.loai === "on") return <TomTatOn l={td.luotCuoi} />;
  return td.luotCuoi && BAI[td.luotCuoi.maBai] ? <TomTat l={td.luotCuoi} /> : <Navigate to="/vuon" replace />;
}

/** Từng câu của lượt: ô tròn có dấu và số câu, đúng sai không chỉ dựa vào màu */
const CacCau = ({ l }: { l: Luot }) => <ol className="kq-cau" aria-hidden="true">{l.ketQua.map((k, i) => <li key={i} data-tt={k.dung ? "dung" : "sai"}>
  <i>{k.dung ? <BieuTuong ten="dung" co={26} /> : "!"}</i><span>Câu {i + 1}</span></li>)}</ol>;

function TomTat({ l }: { l: Luot }) {
  const { be, td } = useBe(), khoa = useKhoaBai();
  // Bài Tiếng Anh: màn này toàn tiếng Việt, bé lớp 1 chưa đọc thạo thì giọng Việt đọc kết quả
  const anh = l.maBai.startsWith("A"), giongDoc = useDocTo(anh ? "" : l.maBai);
  const doc = anh && be.lop !== 1 ? null : giongDoc, coDoc = !!doc;
  const bai = BAI[l.maBai], dung = l.ketQua.filter((k) => k.dung).length, sao = l.ketQua.filter((k) => k.sao).length;
  const tt = trangThaiBai(td, bai.ma), b = td.bai[bai.ma];
  const phan = ([3, 2, 1] as const).map((m) => {
    const i = l.cau.flatMap((c, k) => (c.mucDo === m ? [k] : []));
    return { m, tong: i.length, dung: i.filter((k) => l.ketQua[k]?.dung).length };
  }).filter((p) => p.tong && p.dung).sort((x, y) => y.dung / y.tong - x.dung / x.tong)[0];
  const mon = monCuaBai(bai.ma), dat = dung >= 8, sau = baiNenHoc(be.lop, td, monCuaBai(bai.ma), bai.ma, khoa);
  nhoMon(be.id, monCuaBai(bai.ma));
  const lamLai = !dat && !khoa(bai.ma);
  // Bài Tiếng Anh còn bước cuối "Nói theo" sau lượt luyện
  const noiTheo = !!bai.tiengAnh;
  const khen = phan ? `Con làm tốt ${TEN_PHAN[phan.m]}: đúng ${phan.dung} trên ${phan.tong}.` : "Con đã làm hết 10 câu, kiên trì lắm!";
  const nhac = tt === "vung" ? "Cây của bài này đã nở hoa!" : dat && b?.ngayDat.length === 1 ? "Ngày khác làm thêm một lượt như thế này là cây nở hoa." : "Làm lại một lượt để cây lớn thêm nhé.";
  const giay = giayVuaDat(td, bai.lop, mon, bai.ma);
  const loi = `${giay ? `Con đã học xong ${tenGiay(giay.loai, giay.lop)}, được tặng giấy khen! ` : ""}Đúng ${dung} trên ${l.cau.length} câu. Thêm ${sao} sao. ${khen} ${nhac}`;
  useEffect(() => { if (be.lop === 1 && be.amThanh) doc?.(loi); }, [coDoc]); // eslint-disable-line
  return (
    <main className="trang khung-rong ket-qua" data-lop={be.lop} data-mon={mon}>
      <DaiTieuDe mon={mon} nhan={`${TEN_MON[mon]} · Kết quả`} tieuDe={`Đúng ${dung} trên ${l.cau.length} câu`} moTa={bai.ten}
        hinh={<div className="ban-vui"><ConVat ma={be.conVat} co={150} /><Cay trangThai={tt} giong={bai.ma.charCodeAt(4)} co={120} lop="vua-tuoi" /></div>} />
      {giay && <section className="gk-moi" aria-label="Giấy khen mới"><svg viewBox="-58 -58 116 168" aria-hidden="true"><RuyBang lop={giay.lop} mau={mauGiay(giay.loai)} /></svg>
        <div><h2>Con đã học xong {tenGiay(giay.loai, giay.lop)}!</h2><p>Có một tờ giấy khen mang tên con đây.</p></div>
        <Link className="nut cam" to={`/giay-khen/${giay.lop}/${giay.loai}`}>Nhận giấy khen</Link></section>}
      <div className="bo-cot hai">
        <section className="the-khoi cot-chinh" aria-labelledby="kq-xem">
          <h2 id="kq-xem">Cả lượt của con</h2>
          <CacCau l={l} />
          <ul className="nhan-xet">
            <li data-kieu="khen"><i><BieuTuong ten="dung" /></i><span>{khen}</span></li>
            <li><i><BieuTuong ten="toi" /></i><span>{nhac}</span></li>
          </ul>
        </section>
        <aside className="the-khoi gon cot-phai kq-phu">
          <p className="nhan-sao"><Sao co={56} /><span>Thêm {sao} sao</span>{doc && <button className="nut-tron" aria-label={anh ? "Đọc kết quả" : "Đọc to"} onClick={() => doc(loi)}><BieuTuong ten="loa" /></button>}</p>
          <footer className="chan">
            {noiTheo ? <Link className="nut chinh" to={`/bai/${bai.ma}?buoc=noi`}>Nói theo</Link>
              : lamLai ? <Link className="nut chinh" to={`/bai/${bai.ma}/lam`}>Làm lại bài này</Link> : <Link className="nut chinh" to={`/bai/${sau.ma}`}>Bài tiếp theo</Link>}
            {noiTheo && <Link className="nut" to={lamLai ? `/bai/${bai.ma}/lam` : `/bai/${sau.ma}`}>{lamLai ? "Làm lại" : "Bài tiếp theo"}</Link>}
            <Link className="nut" to="/vuon">Về vườn</Link>
          </footer>
        </aside>
      </div>
    </main>
  );
}

/** Kết quả lượt ôn: câu của nhiều bài, nên không nhắc tên bài và không nói bài nào đã xong hay đã vững */
function TomTatOn({ l }: { l: Luot }) {
  const { be, td, capNhat } = useBe();
  const di = useNavigate(), doc = useDocTo(), coDoc = !!doc;
  const boNghe = useGiong().trangThai === "khong", homNay = ngayCua(new Date());
  const tong = l.cau.length, dung = l.ketQua.filter((k) => k.dung).length, sao = l.ketQua.filter((k) => k.sao).length;
  const con = demOnTheoMon(td, be.lop, homNay, boNghe).tong, nghi = hetGio(be.phutMoiNgay, td, homNay);
  const onTiep = () => {
    const moi = capNhat((t) => moLuotOn(t, be.lop, Date.now() % 1_000_000_000, new Date(), boNghe));
    if (moi.luot?.loai === "on") di(`/bai/${moi.luot.maBai}/lam`, { state: LUOT_ON });
  };
  const khen = dung === tong ? "Con nhớ hết các câu vừa ôn!" : `${tong - dung} câu làm sai lần đầu sẽ quay lại vào ngày mai.`;
  const nhac = con ? `Hôm nay còn ${con} câu cần ôn.` : demOnThieu(td, be.lop, homNay) ? "Con đã ôn hết các câu mở được." : "Giỏi quá! Hôm nay con đã ôn hết câu.";
  const loi = `Đã ôn xong ${tong} câu. Đúng ${dung} trên ${tong} câu. ${sao ? `Thêm ${sao} sao. ` : ""}${khen} ${nhac}`;
  useEffect(() => { if (be.lop === 1 && be.amThanh) doc?.(loi); }, [coDoc]); // eslint-disable-line
  return (
    <main className="trang khung-rong ket-qua ket-qua-on" data-lop={be.lop}>
      <DaiTieuDe tieuDe={<><span className="kq-xong">Đã ôn xong {tong} câu</span> Đúng {dung} trên {tong} câu</>}
        hinh={<div className="ban-vui"><ConVat ma={be.conVat} co={150} /><BinhTuoi co={110} /></div>} />
      <div className="bo-cot hai">
        <section className="the-khoi cot-chinh" aria-labelledby="kq-xem">
          <h2 id="kq-xem">Các câu vừa ôn</h2>
          <CacCau l={l} />
          <ul className="nhan-xet">
            <li data-kieu={dung === tong ? "khen" : undefined}><i><BieuTuong ten={dung === tong ? "dung" : "on-tap"} /></i><span>{khen}</span></li>
            <li data-kieu={con ? undefined : "khen"}><i><BieuTuong ten={con ? "toi" : "dung"} /></i><span>{nhac}</span></li>
          </ul>
        </section>
        <aside className="the-khoi gon cot-phai kq-phu">
          {(sao > 0 || doc) && <p className="nhan-sao">{sao > 0 && <><Sao co={56} /><span>Thêm {sao} sao</span></>}{doc && <button className="nut-tron" aria-label="Đọc to" onClick={() => doc(loi)}><BieuTuong ten="loa" /></button>}</p>}
          <footer className="chan">
            {con > 0 && !nghi ? <>
              <button type="button" className="nut chinh" onClick={onTiep}>Ôn tiếp {Math.min(con, SO_CAU_ON)} câu</button>
              <Link className="nut" to="/vuon">Về vườn</Link>
            </> : <Link className="nut chinh" to="/vuon">Về vườn</Link>}
          </footer>
        </aside>
      </div>
    </main>
  );
}
