import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import type { BaiHoc } from "../kieu";
import { NGUON } from "../luyen-tap/nguon";
import { useDocTo } from "../thanh-phan/am-thanh";
import { monCuaBai } from "../noi-dung";
import { ChuToan } from "../thanh-phan/ChuToan";
import { DauHoc } from "../thanh-phan/DauHoc";
import { BieuTuong } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { TEN_NGAN } from "./mon";
import "./hoc.css";

/** Viết văn: không chấm và không lưu. Bé viết vào vở rồi cùng phụ huynh đánh dấu bảng tự kiểm tra. */
export function VietVan({ bai, veBaiGiang }: { bai: BaiHoc & { vietVan: NonNullable<BaiHoc["vietVan"]> }; veBaiGiang: () => void }) {
  const { be } = useBe();
  const doc = useDocTo(bai.ma);
  const [tich, datTich] = useState<boolean[]>([]);
  const tieuDe = useRef<HTMLHeadingElement>(null);
  const v = bai.vietVan;
  useEffect(() => { scrollTo(0, 0); tieuDe.current?.focus({ preventScroll: true }); }, []);
  const mon = monCuaBai(bai.ma), soTich = v.tuKiemTra.filter((_, i) => tich[i]).length;
  return (
    <main className="trang khung-rong hoc viet-van" data-lop={be.lop} data-mon={mon}>
      <DauHoc mon={TEN_NGAN[mon]} ten={bai.ten}>
        {doc && <button className="nut-tron" aria-label="Đọc to" onClick={() => doc(`${v.deBai}\n${v.danY.join("\n")}`)}><BieuTuong ten="loa" /></button>}
      </DauHoc>
      <div className="khu-hoc" data-phu>
      <article className="vv-chinh">
        <div className="de-viet">
          <h1 ref={tieuDe} tabIndex={-1}>Viết văn</h1>
          <p><ChuToan>{v.deBai}</ChuToan></p>
        </div>
        <section className="the-khoi">
          <h2>Dàn ý</h2>
          <ol className="dan-y">{v.danY.map((d, i) => <li key={i}><ChuToan>{d}</ChuToan></li>)}</ol>
        </section>
        <section className="the-khoi">
          <h2>Câu gợi ý</h2>
          <ul className="goi-y-viet">{v.goiY.map((d, i) => <li key={i}><ChuToan>{d}</ChuToan></li>)}</ul>
        </section>
      </article>
      <aside className="the-khoi gon vv-phu">
        <fieldset className="tu-kiem-tra">
          <legend>Viết xong, cùng bố mẹ xem lại</legend>
          {v.tuKiemTra.map((d, i) => (
            <label key={i} className="o-tich">
              <input type="checkbox" checked={!!tich[i]} onChange={(e) => { const moi = [...tich]; moi[i] = e.target.checked; datTich(moi); }} />
              <span><ChuToan>{d}</ChuToan></span>
            </label>
          ))}
        </fieldset>
        <p className="vv-dem" role="status">{soTich === v.tuKiemTra.length ? "Đủ cả rồi, con giỏi lắm!" : `Đã xem ${soTich}/${v.tuKiemTra.length} ý`}</p>
        <footer className="chan">
          <button className="nut phu" onClick={veBaiGiang}>Xem lại bài giảng</button>
          {NGUON[bai.ma] ? <Link className="nut chinh" to={`/bai/${bai.ma}/lam`}>Luyện câu</Link>
            : <Link className="nut chinh" to="/vuon">Về vườn</Link>}
        </footer>
      </aside>
      </div>
    </main>
  );
}
