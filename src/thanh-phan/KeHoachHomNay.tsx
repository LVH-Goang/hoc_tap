/** Thẻ "Kế hoạch hôm nay" ở Vườn (C9d): tối đa ba việc, xong việc nào đánh dấu việc đó. Không khoá, không phạt. */
import { useEffect, useMemo } from "react";
import { Link } from "react-router";
import { docDauVao, docKeHoach, ghiKeHoach } from "../luu-tru/ke-hoach-ngay";
import { cacViec, lapKeHoach, monCuaKeHoach } from "../luyen-tap/ke-hoach";
import { ngayCua } from "../luyen-tap/lich-on";
import { BAI } from "../noi-dung";
import { TRO_CHOI } from "../tro-choi/danh-sach";
import { TEN_MON } from "../trang/mon";
import { useKhoaBai } from "../goi-hoc";
import { useBe } from "../vuon";
import { BieuTuong } from "./Ve";
import "./ke-hoach.css";

export function KeHoachHomNay({ onCon, boNghe }: { onCon: number; boNghe: boolean }) {
  const { be, td } = useBe();
  const homNay = ngayCua(new Date());
  // Máy không có giọng tiếng Anh thì trò nghe từ tiếng Anh vẫn chơi được bằng hình, nên không loại trò nào
  const tro = TRO_CHOI.filter((t) => t.lop.includes(be.lop));
  const khoa = useKhoaBai();
  const dv = docDauVao(be.id);
  const k = useMemo(() => lapKeHoach(docKeHoach(be.id), be.id, be.lop, td, homNay, tro.map((t) => t.ma), dv, boNghe, khoa), [be.id, be.lop, homNay, td, boNghe, khoa]); // eslint-disable-line
  useEffect(() => { ghiKeHoach(be.id, k); }, [be.id, k]);
  const viec = cacViec(k, onCon), xong = viec.filter((v) => v.xong).length, het = xong === viec.length;
  const bai = BAI[k.maBai], troHomNay = tro.find((t) => t.ma === k.tro)!;
  const tiep = viec.findIndex((v) => !v.xong);
  const noi = {
    on: { to: "/on-tap", ten: onCon > 0 ? `Ôn ${Math.min(onCon, 10)} câu cũ` : "Ôn câu cũ", phu: "Câu em từng sai", hinh: "on-tap" },
    bai: { to: `/bai/${bai.ma}`, ten: bai.ten, phu: `Học bài · ${TEN_MON[monCuaKeHoach(k)]}${bai.lop < be.lop ? ` lớp ${bai.lop}` : ""}`, hinh: "sach" },
    choi: { to: `/tro-choi/${troHomNay.ma}`, ten: troHomNay.ten, phu: "Chơi một ván", hinh: "tro-choi" },
  } as const;
  return (
    <section className="the-khoi gon kh" aria-labelledby="kh-ten">
      <header><h2 id="kh-ten">Kế hoạch hôm nay</h2><span className="kh-dem" aria-label={`Xong ${xong} trên ${viec.length} việc`}>{xong}/{viec.length}</span></header>
      <ol>{viec.map(({ ma, xong: x }, i) => { const n = noi[ma]; return (
        <li key={ma} data-xong={x || undefined} data-tiep={i === tiep || undefined}>
          <Link to={n.to}><span className="kh-o"><BieuTuong ten={x ? "dung" : n.hinh} co={24} /></span><span className="kh-chu"><b>{n.ten}</b><small>{x ? "Xong rồi" : n.phu}</small></span><BieuTuong ten="toi" co={20} /></Link>
        </li>
      ); })}</ol>
      {het ? <p className="kh-het">Em làm xong hết rồi. Nghỉ ngơi thôi!</p>
        : !dv && Object.keys(td.bai).length < 3 && <Link className="kh-vao" to="/kiem-tra-dau-vao">Chưa biết học từ đâu? Thử 10 câu nhé</Link>}
    </section>
  );
}
