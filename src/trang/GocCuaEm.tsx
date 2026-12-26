import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { ngayCua } from "../luyen-tap/lich-on";
import { dangBay, saoCon } from "../luyen-tap/trang-tri";
import { BAI, monCuaBai, monCuaLop, type Mon } from "../noi-dung";
import { useDocTo } from "../thanh-phan/am-thanh";
import { DaiTieuDe } from "../thanh-phan/DaiTieuDe";
import { loiTuan, TuanNayCuaEm } from "../thanh-phan/TuanNayCuaEm";
import { docMucTieuTuan } from "../luu-tru/ke-hoach-ngay";
import { soNgayHocTuan, tuanHoc } from "../luyen-tap/thanh-tich";
import { tenKemLop } from "../thanh-phan/DauTrang";
import { MAU_THANG, mauGiay, RuyBang, tenGiay } from "../thanh-phan/TamGiayKhen";
import { dsGiay } from "../luyen-tap/giay-khen";
import { cachThang, DU_NGAY_THANG, soNgayHoc, tenThang, thangDaDat } from "../luyen-tap/thang-cham-hoc";
import { DauVuon } from "../thanh-phan/DauVuon";
import { CanhDo, ChauCay, HopDoiDo } from "../thanh-phan/TrangTri";
import { BieuTuong, BinhTuoi, Cay, ConVat, DenGoiY, MAU, Sao, VatG } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { HinhBan } from "./ChonBe";
import { TEN_MON, TEN_NGAN } from "./mon";
import "./vuon.css";
import "./goc-cua-em.css";
import "./giay-khen.css";

const VatHinh = ({ ma }: { ma: string }) => <svg width="54" height="54" viewBox="0 0 48 48" aria-hidden="true"><VatG ma={ma} /></svg>;
const net = { stroke: MAU.muc, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const HinhLich = () => <svg width="54" height="54" viewBox="0 0 48 48" {...net} aria-hidden="true"><rect x="6" y="9" width="36" height="33" rx="6" fill={MAU.nen} /><path d="M6 19h36v-4a6 6 0 00-6-6H12a6 6 0 00-6 6z" fill={MAU.qua} /><path d="M15 5v8M33 5v8" fill="none" /><path d="M16 30l6 6 11-12" fill="none" stroke={MAU.la} strokeWidth="4" /></svg>;
const HinhSach = () => <svg width="56" height="56" viewBox="0 0 48 48" {...net} aria-hidden="true"><path d="M24 13c-5-4-12-5-19-4v28c7-1 14 0 19 4 5-4 12-5 19-4V9c-7-1-14 0-19 4z" fill={MAU.nen} /><path d="M24 13v28M10 17l9 2M10 24l9 2M38 17l-9 2M38 24l-9 2" fill="none" /></svg>;
const HinhChongSach = () => <svg width="56" height="56" viewBox="0 0 48 48" {...net} aria-hidden="true"><rect x="7" y="32" width="34" height="10" rx="2" fill={MAU.la} /><rect x="10" y="22" width="32" height="10" rx="2" fill={MAU.sao} /><rect x="6" y="12" width="32" height="10" rx="2" fill={MAU.qua} /><path d="M13 37h10M16 27h10M12 17h10" fill="none" stroke={MAU.nen} /></svg>;

/** Trang riêng của bé. Mọi số và huy hiệu tính từ tiến độ đang có, không lưu thêm, không so với bé khác. */
export function GocCuaEm() {
  const { be, td } = useBe();
  const doc = useDocTo();
  const [kho, datKho] = useState(false);
  const [xemHet, datXemHet] = useState(false);
  const tieuDe = useRef<HTMLHeadingElement>(null);
  useEffect(() => { scrollTo(0, 0); tieuDe.current?.focus({ preventScroll: true }); }, []);
  const noHoa = Object.entries(td.bai).filter(([ma, b]) => BAI[ma] && b.ngayDat.length >= 2).map(([ma]) => monCuaBai(ma));
  const cuaMon = (m: Mon) => noHoa.filter((x) => x === m).length;
  // Môn của lớp đang học, thêm môn đã có hoa từ lớp trước
  const cacMon: Mon[] = [...new Set([...monCuaLop(be.lop), ...noHoa])];
  const homNay = td.ngay[ngayCua(new Date())]?.soCau ?? 0;
  // Đếm tổng số ngày đã học, không phải ngày liên tiếp: nghỉ một hôm không mất gì
  const soNgay = Object.values(td.ngay).filter((n) => n.soCau > 0).length;
  // Chỉ dùng số chỉ tăng, để huy hiệu đã đạt không bị mất (điểm gần nhất có thể giảm nên không dùng)
  const soCauTong = Object.values(td.ngay).reduce((t, n) => t + n.soCau, 0);
  const baiDaLam = Object.entries(td.bai).filter(([ma, b]) => BAI[ma] && b.soLuot > 0).length;
  const cauDaGo = Object.keys(td.onXong ?? {}).length;
  const homNayMa = ngayCua(new Date()), tuan = tuanHoc(td, homNayMa), mucTieu = docMucTieuTuan(be.id);
  const huyHieu = ([
    { ten: "Bông hoa đầu tiên", cach: "Làm một bài đúng từ 8 câu, vào 2 ngày khác nhau.", co: noHoa.length, can: 1, hinh: <Cay trangThai="vung" giong={0} co={48} /> },
    { ten: "Ba ngày chăm vườn", cach: "Học đủ 3 ngày, ngày nào cũng được.", co: soNgay, can: 3, hinh: <BinhTuoi co={56} /> },
    { ten: "Vườn năm hoa", cach: "Cho 5 cây nở hoa.", co: noHoa.length, can: 5, hinh: <Cay trangThai="vung" giong={2} co={48} /> },
    { ten: "Năm mươi sao", cach: "Gom đủ 50 sao.", co: td.sao, can: 50, hinh: <Sao co={52} /> },
    { ten: "Mười ngày chăm vườn", cach: "Học đủ 10 ngày, ngày nào cũng được.", co: soNgay, can: 10, hinh: <HinhLich /> },
    { ten: "Một trăm câu", cach: "Làm đủ 100 câu.", co: soCauTong, can: 100, hinh: <HinhSach /> },
    { ten: "Năm trăm câu", cach: "Làm đủ 500 câu.", co: soCauTong, can: 500, hinh: <HinhChongSach /> },
    { ten: "Mười bài đã làm", cach: "Làm xong 10 bài khác nhau.", co: baiDaLam, can: 10, hinh: <VatHinh ma="la" /> },
    { ten: "Vườn mười hoa", cach: "Cho 10 cây nở hoa.", co: noHoa.length, can: 10, hinh: <Cay trangThai="vung" giong={1} co={48} /> },
    { ten: "Hoa ba môn", cach: "Có cây nở hoa ở 3 môn.", co: new Set(noHoa).size, can: 3, hinh: <VatHinh ma="hoa" /> },
    { ten: "Gỡ được câu khó", cach: "Ôn cho nhớ hẳn 5 loại câu em từng làm sai.", co: cauDaGo, can: 5, hinh: <DenGoiY co={54} /> },
    { ten: "Trang trí vườn", cach: "Đổi sao lấy một món đồ cho vườn.", co: td.trangTri?.daDoi.length ?? 0, can: 1, hinh: <ConVat ma="chim" co={56} /> },
  ] as { ten: string; cach: string; co: number; can: number; hinh: ReactNode }[]).map((h) => ({ ...h, dat: h.co >= h.can }));
  const bay = dangBay(td);
  const loi = [`${be.bietDanh}, lớp ${be.lop}.`, `Em có ${saoCon(td)} sao.`, ...cacMon.map((m) => `${TEN_MON[m]}: ${cuaMon(m)} cây nở hoa.`), `Hôm nay em đã làm ${homNay} câu.`, loiTuan(soNgayHocTuan(td, homNayMa), mucTieu),
    ...huyHieu.map((h) => (h.dat ? `Em đã có huy hiệu ${h.ten}.` : `Huy hiệu ${h.ten}: ${h.cach}`))].join(" ");
  const thangNay = cachThang(new Date(), 0);
  return (
    <main className="trang san co-thanh khung-rong goc-em" data-lop={be.lop}>
      <DauVuon />
      <section className="gce-ve-em" aria-label="Về em">
        <DaiTieuDe nhan={tenKemLop(be)} tieuDe="Góc của em" refTieuDe={tieuDe} hinh={<HinhBan ma={be.conVat} />}>
          <ul className="gce-so">
            <li><Sao co={30} /><span><b>{saoCon(td)}</b> sao</span></li>
            <li><BinhTuoi co={34} /><span>Hôm nay <b>{homNay}</b> câu</span></li>
          </ul>
        </DaiTieuDe>
        {doc && <button className="nut-tron gce-doc" aria-label="Đọc to" onClick={() => doc(loi)}><BieuTuong ten="loa" /></button>}
      </section>
      <div className="gce-nut">
        <Link className="nut chinh to" to="/vuon">Về vườn</Link>
        <Link className="nut to" to="/">Đổi bé</Link>
      </div>
      <div className="gce-cot">
        <div className="gce-chinh">
          <TuanNayCuaEm tuan={tuan} mucTieu={mucTieu} />
          <section className="the-khoi" aria-labelledby="no-hoa">
            <h2 id="no-hoa">Vườn của em</h2>
            <ul className="gce-mon">
              {cacMon.map((m, i) => <li key={m} data-mon={m}><Cay trangThai={cuaMon(m) ? "vung" : "dang-luyen"} giong={i} co={52} /><span><span className="lien"><b>{cuaMon(m)}</b> cây</span> <span className="lien">{TEN_NGAN[m]}</span> <span className="lien">nở hoa</span></span></li>)}
            </ul>
          </section>
          <section className="the-khoi" aria-labelledby="giay-khen">
            <h2 id="giay-khen">Giấy khen</h2>
            <ul className="gk-ds">
              {[...(soNgayHoc(td, thangNay) < DU_NGAY_THANG ? [{ thang: thangNay, soNgay: soNgayHoc(td, thangNay) }] : []), ...thangDaDat(td)].map((t) => { const rb = <svg className="gk-rb" viewBox="-58 -58 116 168" aria-hidden="true"><RuyBang tren="Tháng" lop={Number(t.thang.slice(5))} mau={MAU_THANG} /></svg>;
                return <li key={t.thang}>{t.soNgay >= DU_NGAY_THANG
                  ? <Link className="gk-the" to={`/giay-khen/thang/${t.thang}`}>{rb}<span className="gk-chu"><b>Chăm học {tenThang(t.thang).toLowerCase()}</b><span>Xem giấy khen</span></span><BieuTuong ten="toi" co={22} /></Link>
                  : <div>{rb}<span className="gk-chu"><b>Chăm học tháng này</b><span>Đã học {t.soNgay}/{DU_NGAY_THANG} ngày</span><span className="vach" aria-hidden="true"><i style={{ width: `${(100 * t.soNgay) / DU_NGAY_THANG}%` }} /></span></span></div>}</li>; })}
              {dsGiay(td, be.lop).map((g) => { const rb = <svg className="gk-rb" viewBox="-58 -58 116 168" aria-hidden="true"><RuyBang lop={g.lop} mau={mauGiay(g.loai)} /></svg>;
                return <li key={`${g.lop}-${g.loai}`}>{g.dat
                  ? <Link className="gk-the" to={`/giay-khen/${g.lop}/${g.loai}`}>{rb}<span className="gk-chu"><b>{tenGiay(g.loai, g.lop)}</b><span>Xem giấy khen</span></span><BieuTuong ten="toi" co={22} /></Link>
                  : <div>{rb}<span className="gk-chu"><b>{tenGiay(g.loai, g.lop)}</b><span>Đã xong {g.xong}/{g.tong} bài</span><span className="vach" aria-hidden="true"><i style={{ width: `${(100 * g.xong) / g.tong}%` }} /></span></span></div>}</li>; })}
            </ul>
          </section>
          <section className="the-khoi" aria-labelledby="huy-hieu">
            <h2 id="huy-hieu">Huy hiệu</h2>
            <ul className="gce-hh">
              {(xemHet ? huyHieu : [...huyHieu].sort((a, b) => Number(b.dat) - Number(a.dat)).slice(0, 4)).map((h) => <li key={h.ten} data-dat={h.dat || undefined}>
                <span className="gce-hinh">{h.hinh}</span>
                <span className="gce-chu"><b>{h.ten}</b>{h.dat ? <span className="nhan-vien" data-kieu="tot"><BieuTuong ten="dung" co={20} />Đã đạt</span>
                  : <><span>{h.cach}</span><span className="gce-tien"><span className="vach" aria-hidden="true"><i style={{ width: `${(100 * h.co) / h.can}%` }} /></span>{h.co}/{h.can}</span></>}</span>
              </li>)}
            </ul>
            <button type="button" className="nut gce-them" aria-expanded={xemHet} onClick={() => datXemHet(!xemHet)}>{xemHet ? "Thu gọn huy hiệu" : `Xem cả ${huyHieu.length} huy hiệu`}</button>
          </section>
        </div>
        <aside className="gce-phu">
          <section className="the-khoi gon" aria-labelledby="do-trang-tri">
            <h2 id="do-trang-tri">Đồ trang trí</h2>
            <div className="gce-canh"><CanhDo /><ChauCay><Cay trangThai="vung" giong={2} co={104} /></ChauCay></div>
            <p>{bay.length ? `Đang bày: ${bay.map((m) => m.ten).join(", ")}.` : "Đổi sao lấy chậu cây, hàng rào và bạn nhỏ cho vườn."}</p>
            <button type="button" className="nut" aria-haspopup="dialog" onClick={() => datKho(true)}>Chọn đồ</button>
          </section>
        </aside>
      </div>
      <HopDoiDo mo={kho} dongHop={() => datKho(false)} />
    </main>
  );
}
