import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router";
import { ngayCua } from "../luyen-tap/lich-on";
import { saoCon } from "../luyen-tap/trang-tri";
import { BAI, monCuaBai, monCuaLop, type Mon } from "../noi-dung";
import { useDocTo } from "../thanh-phan/am-thanh";
import { tenKemLop } from "../thanh-phan/DauTrang";
import { BieuTuong, BinhTuoi, Cay, ConVat, Sao } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { DoiChan, MayTroi } from "./ChonBe";
import { TEN_MON, TEN_NGAN } from "./mon";
import "./vuon.css";
import "./goc-cua-em.css";

/** Trang riêng của bé. Mọi số và huy hiệu tính từ tiến độ đang có, không lưu thêm, không so với bé khác. */
export function GocCuaEm() {
  const { be, td } = useBe();
  const doc = useDocTo();
  const tieuDe = useRef<HTMLHeadingElement>(null);
  useEffect(() => { scrollTo(0, 0); tieuDe.current?.focus({ preventScroll: true }); }, []);
  const noHoa = Object.entries(td.bai).filter(([ma, b]) => BAI[ma] && b.ngayDat.length >= 2).map(([ma]) => monCuaBai(ma));
  const cuaMon = (m: Mon) => noHoa.filter((x) => x === m).length;
  // Môn của lớp đang học, thêm môn đã có hoa từ lớp trước
  const cacMon: Mon[] = [...new Set([...monCuaLop(be.lop), ...noHoa])];
  const homNay = td.ngay[ngayCua(new Date())]?.soCau ?? 0;
  // Đếm tổng số ngày đã học, không phải ngày liên tiếp: nghỉ một hôm không mất gì
  const soNgay = Object.values(td.ngay).filter((n) => n.soCau > 0).length;
  const huyHieu: { ten: string; cach: string; dat: boolean; hinh: ReactNode }[] = [
    { ten: "Bông hoa đầu tiên", cach: "Làm một bài đúng từ 8 câu, vào 2 ngày khác nhau.", dat: noHoa.length >= 1, hinh: <Cay trangThai="vung" giong={0} co={48} /> },
    { ten: "Ba ngày chăm vườn", cach: "Học đủ 3 ngày, ngày nào cũng được.", dat: soNgay >= 3, hinh: <BinhTuoi co={56} /> },
    { ten: "Vườn năm hoa", cach: "Cho 5 cây nở hoa.", dat: noHoa.length >= 5, hinh: <Cay trangThai="vung" giong={2} co={48} /> },
    { ten: "Năm mươi sao", cach: "Gom đủ 50 sao.", dat: td.sao >= 50, hinh: <Sao co={52} /> },
  ];
  const loi = [`${be.bietDanh}, lớp ${be.lop}.`, `Em có ${saoCon(td)} sao.`, ...cacMon.map((m) => `${TEN_MON[m]}: ${cuaMon(m)} cây nở hoa.`), `Hôm nay em đã làm ${homNay} câu.`,
    ...huyHieu.map((h) => (h.dat ? `Em đã có huy hiệu ${h.ten}.` : `Huy hiệu ${h.ten}: ${h.cach}`))].join(" ");
  return (
    <main className="trang goc-em nen-troi" data-lop={be.lop}>
      <MayTroi />
      <header className="dau-trang">
        <Link className="nut-tron" to="/vuon" aria-label="Đóng, về vườn"><BieuTuong ten="dong" /></Link>
        <h1 ref={tieuDe} tabIndex={-1}>Góc của em</h1>
        {doc && <button className="nut-tron" aria-label="Đọc to" onClick={() => doc(loi)}><BieuTuong ten="loa" /></button>}
      </header>
      <section className="the-em" aria-label="Về em">
        <ConVat ma={be.conVat} co={104} />
        <p className="ten-em">{tenKemLop(be).replace(" · ", "\u00a0· ")}</p>
      </section>
      <ul className="so-lieu">
        <li><Sao co={44} /><span><b>{saoCon(td)}</b> sao</span></li>
        {cacMon.map((m, i) => <li key={m}><Cay trangThai="vung" giong={i} co={40} /><span><span className="lien"><b>{cuaMon(m)}</b> cây</span> <span className="lien">{TEN_NGAN[m]}</span> <span className="lien">nở hoa</span></span></li>)}
        <li><BinhTuoi co={46} /><span>Hôm nay <b>{homNay}</b> câu</span></li>
      </ul>
      <section aria-labelledby="huy-hieu">
        <h2 id="huy-hieu"><span className="bien">Huy hiệu</span></h2>
        <ul className="huy-hieu">
          {huyHieu.map((h) => <li key={h.ten} data-dat={h.dat || undefined}>
            <span className="hinh-hh">{h.hinh}</span>
            <span><b>{h.ten}</b>{h.dat ? <span className="da-dat"><BieuTuong ten="dung" />Đã đạt</span> : <span>{h.cach}</span>}</span>
          </li>)}
        </ul>
      </section>
      <footer className="chan">
        <Link className="nut phu" to="/">Đổi bé</Link>
        <Link className="nut chinh" to="/vuon">Về vườn</Link>
      </footer>
      <DoiChan />
    </main>
  );
}
