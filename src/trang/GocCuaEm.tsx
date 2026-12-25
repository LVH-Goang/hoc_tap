import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { ngayCua } from "../luyen-tap/lich-on";
import { dangBay, saoCon } from "../luyen-tap/trang-tri";
import { BAI, monCuaBai, monCuaLop, type Mon } from "../noi-dung";
import { useDocTo } from "../thanh-phan/am-thanh";
import { DaiTieuDe } from "../thanh-phan/DaiTieuDe";
import { tenKemLop } from "../thanh-phan/DauTrang";
import { MAU_THANG, mauGiay, RuyBang, tenGiay } from "../thanh-phan/TamGiayKhen";
import { dsGiay } from "../luyen-tap/giay-khen";
import { cachThang, DU_NGAY_THANG, soNgayHoc, tenThang, thangDaDat } from "../luyen-tap/thang-cham-hoc";
import { DauVuon } from "../thanh-phan/DauVuon";
import { CanhDo, ChauCay, HopDoiDo } from "../thanh-phan/TrangTri";
import { BieuTuong, BinhTuoi, Cay, Sao } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { HinhBan } from "./ChonBe";
import { TEN_MON, TEN_NGAN } from "./mon";
import "./vuon.css";
import "./goc-cua-em.css";
import "./giay-khen.css";

/** Trang riêng của bé. Mọi số và huy hiệu tính từ tiến độ đang có, không lưu thêm, không so với bé khác. */
export function GocCuaEm() {
  const { be, td } = useBe();
  const doc = useDocTo();
  const [kho, datKho] = useState(false);
  const tieuDe = useRef<HTMLHeadingElement>(null);
  useEffect(() => { scrollTo(0, 0); tieuDe.current?.focus({ preventScroll: true }); }, []);
  const noHoa = Object.entries(td.bai).filter(([ma, b]) => BAI[ma] && b.ngayDat.length >= 2).map(([ma]) => monCuaBai(ma));
  const cuaMon = (m: Mon) => noHoa.filter((x) => x === m).length;
  // Môn của lớp đang học, thêm môn đã có hoa từ lớp trước
  const cacMon: Mon[] = [...new Set([...monCuaLop(be.lop), ...noHoa])];
  const homNay = td.ngay[ngayCua(new Date())]?.soCau ?? 0;
  // Đếm tổng số ngày đã học, không phải ngày liên tiếp: nghỉ một hôm không mất gì
  const soNgay = Object.values(td.ngay).filter((n) => n.soCau > 0).length;
  const huyHieu = ([
    { ten: "Bông hoa đầu tiên", cach: "Làm một bài đúng từ 8 câu, vào 2 ngày khác nhau.", co: noHoa.length, can: 1, hinh: <Cay trangThai="vung" giong={0} co={48} /> },
    { ten: "Ba ngày chăm vườn", cach: "Học đủ 3 ngày, ngày nào cũng được.", co: soNgay, can: 3, hinh: <BinhTuoi co={56} /> },
    { ten: "Vườn năm hoa", cach: "Cho 5 cây nở hoa.", co: noHoa.length, can: 5, hinh: <Cay trangThai="vung" giong={2} co={48} /> },
    { ten: "Năm mươi sao", cach: "Gom đủ 50 sao.", co: td.sao, can: 50, hinh: <Sao co={52} /> },
  ] as { ten: string; cach: string; co: number; can: number; hinh: ReactNode }[]).map((h) => ({ ...h, dat: h.co >= h.can }));
  const bay = dangBay(td);
  const loi = [`${be.bietDanh}, lớp ${be.lop}.`, `Em có ${saoCon(td)} sao.`, ...cacMon.map((m) => `${TEN_MON[m]}: ${cuaMon(m)} cây nở hoa.`), `Hôm nay em đã làm ${homNay} câu.`,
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
      <div className="bo-cot hai gce-cot">
        <div className="gce-chinh">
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
              {huyHieu.map((h) => <li key={h.ten} data-dat={h.dat || undefined}>
                <span className="gce-hinh">{h.hinh}</span>
                <span className="gce-chu"><b>{h.ten}</b>{h.dat ? <span className="nhan-vien" data-kieu="tot"><BieuTuong ten="dung" co={20} />Đã đạt</span>
                  : <><span>{h.cach}</span><span className="gce-tien"><span className="vach" aria-hidden="true"><i style={{ width: `${(100 * h.co) / h.can}%` }} /></span>{h.co}/{h.can}</span></>}</span>
              </li>)}
            </ul>
          </section>
        </div>
        <aside className="gce-phu">
          <section className="the-khoi gon" aria-labelledby="do-trang-tri">
            <h2 id="do-trang-tri">Đồ trang trí</h2>
            <div className="gce-canh"><CanhDo /><ChauCay><Cay trangThai="vung" giong={2} co={104} /></ChauCay></div>
            <p>{bay.length ? `Đang bày: ${bay.map((m) => m.ten).join(", ")}.` : "Đổi sao lấy chậu cây, hàng rào và bạn nhỏ cho vườn."}</p>
            <button type="button" className="nut" aria-haspopup="dialog" onClick={() => datKho(true)}>Chọn đồ</button>
          </section>
          <div className="gce-nut">
            <Link className="nut chinh" to="/vuon">Về vườn</Link>
            <Link className="nut" to="/">Đổi bé</Link>
          </div>
        </aside>
      </div>
      <HopDoiDo mo={kho} dongHop={() => datKho(false)} />
    </main>
  );
}
