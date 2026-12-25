import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { BAT_THANH_TOAN } from "../luu-tru/bat-thanh-toan";
import type { BaoCaoQuanTri, SoBai } from "../luu-tru/thanh-toan";
import { BAI } from "../noi-dung";
import { useQuanTri } from "../thanh-toan";
import { DangTaiKhung, LoiTai, tien } from "../thanh-phan/GoiHoc";
import { cauLoiApi, giu } from "../thanh-phan/PhuHuynh";
import { CotNgay, ngayThang } from "./BaoCao";
import { KhungQuanTri } from "./QuanTriKhung";
import "./thanh-toan.css";
import "./thuong.css";

/** Báo cáo chung của web: số nhà, số bé học, bài hay sai, tiền thu. Chỉ số tổng, không có tên bé. Đường dẫn: /quan-tri/bao-cao */
export default function QuanTriBaoCao() {
  return <KhungQuanTri tieuDe="Báo cáo" moTa="Tình hình chung của web, tính tới lúc này." chiQuanTri>{() => <NoiDung />}</KhungQuanTri>;
}

const viet = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0");
const tenBai = (ma: string) => (BAI[ma] ? `${BAI[ma].ten}, lớp\u00a0${BAI[ma].lop}` : ma);
const phanTram = (b: SoBai) => (b.cau ? Math.round((100 * b.dung) / b.cau) : 0);

function Ngang({ ds, kieu }: { ds: { ten: string; so: string; phan: number }[]; kieu?: "kho" | "tien" }) {
  return <ul className="qb-ngang">{ds.map((d) => <li key={d.ten}><span>{d.ten}</span><span>{d.so}</span><span className="qb-vach" data-kieu={kieu} aria-hidden="true"><i style={{ width: `${d.phan > 0 ? Math.max(2, d.phan) : 0}%` }} /></span></li>)}</ul>;
}

function NoiDung() {
  const qt = useQuanTri(), di = useNavigate();
  const [d, datD] = useState<BaoCaoQuanTri | null>(null), [loi, datLoi] = useState("");
  const tai = useCallback(async () => {
    datLoi("");
    const r = await qt.baoCao();
    if (r.ok) datD(r.gt); else if (r.loi.ma === "HET_PHIEN") di("/quan-tri", { replace: true }); else datLoi(cauLoiApi(r.loi));
  }, [qt, di]);
  useEffect(() => { void tai(); }, [tai]);
  if (loi) return <LoiTai chu={loi} onThuLai={() => void tai()} />;
  if (!d) return <DangTaiKhung chu="Đang tính số liệu…" />;

  const be = d.beTheoLop.reduce((t, x) => t + x.so, 0), dangHoc = d.beTheoLop.reduce((t, x) => t + x.dangHoc, 0), luot = d.theoNgay.reduce((t, x) => t + x.luot, 0);
  const homNay = d.theoNgay.at(-1)!, dong = d.theoNgay.reduce((a, b) => (b.luot > a.luot ? b : a)), nhieuBe = Math.max(1, ...d.beTheoLop.map((x) => x.so)), nhieuTien = Math.max(1, ...d.thu.map((x) => x.tien));
  return (
    <div className="qb">
      <section className="khung-ph qb-dai" aria-labelledby="qb-chung">
        <h2 id="qb-chung">Tổng quan</h2>
        <dl className="bc-tong" data-bon="">
          <div><dt>Gia đình ({viet(d.nhaMoi)} nhà mới trong 30 ngày)</dt><dd>{viet(d.soNha)}</dd></div>
          <div><dt>Bé đã có hồ sơ</dt><dd>{viet(be)}</dd></div>
          <div><dt>Bé có học trong 7 ngày qua</dt><dd>{viet(dangHoc)}</dd></div>
          <div><dt>Bé học hôm nay</dt><dd>{viet(homNay.be)}</dd></div>
        </dl>
      </section>
      <section className="khung-ph qb-dai" aria-labelledby="qb-ngay">
        <h2 id="qb-ngay">Lượt làm bài 30 ngày qua</h2>
        {luot ? <><p className="bc-phu">{giu(`Tổng ${viet(luot)} lượt. Đông nhất ngày ${ngayThang(dong.ngay)}: ${viet(dong.luot)} lượt, ${viet(dong.be)} bé vào học.`)}</p>
          <CotNgay moTa="Lượt làm bài" ds={d.theoNgay.map((n) => ({ ngay: n.ngay, gt: n.luot, chu: `${viet(n.luot)} lượt` }))} /></> : <p>Chưa có lượt làm bài nào trong 30 ngày này.</p>}
      </section>
      <section className="khung-ph" aria-labelledby="qb-lop">
        <h2 id="qb-lop">Số bé theo lớp</h2>
        <Ngang ds={d.beTheoLop.map((x) => ({ ten: `Lớp ${x.lop}`, so: `${viet(x.so)} bé, ${viet(x.dangHoc)} đang học`, phan: (100 * x.so) / nhieuBe }))} />
      </section>
      <section className="khung-ph" aria-labelledby="qb-kho">
        <h2 id="qb-kho">Bài các bé hay sai</h2>
        {d.baiKho.length ? <><Ngang kieu="kho" ds={d.baiKho.map((b) => ({ ten: tenBai(b.ma), so: `đúng ${phanTram(b)}%`, phan: phanTram(b) }))} /><p className="bc-phu">Nên xem lại đề và bài giảng của những bài này trước.</p></>
          : <p>Chưa có bài nào đúng dưới 80%. Bài có từ 5 lượt trong 30 ngày mới được xét.</p>}
      </section>
      <section className="khung-ph" aria-labelledby="qb-nhieu">
        <h2 id="qb-nhieu">Bài được làm nhiều nhất</h2>
        {d.baiNhieu.length ? <Ngang ds={d.baiNhieu.map((b) => ({ ten: tenBai(b.ma), so: `${viet(b.luot)} lượt`, phan: (100 * b.luot) / d.baiNhieu[0].luot }))} /> : <p>Chưa có lượt nào trong 30 ngày này.</p>}
      </section>
      {BAT_THANH_TOAN && <section className="khung-ph" aria-labelledby="qb-tien">
        <h2 id="qb-tien">Tiền gói học đã nhận</h2>
        <Ngang kieu="tien" ds={d.thu.map((t) => ({ ten: `Tháng ${Number(t.thang.slice(5))}/${t.thang.slice(0, 4)}`, so: `${tien(t.tien)}, ${t.don} đơn`, phan: (100 * t.tien) / nhieuTien }))} />
        <p className="bc-phu">{giu(`${d.conGoi} nhà đang còn gói, ${d.sapHet} nhà hết hạn trong 7 ngày tới, ${d.vip} nhà VIP.`)}</p>
        {d.choXuLy > 0 && <p className="dong-bo" data-kieu="luu-y"><span>{giu(`Có ${d.choXuLy} khoản tiền đang chờ xử lý.`)} <Link to="/quan-tri/don">Mở đơn hàng</Link></span></p>}
      </section>}
    </div>
  );
}
