import { useEffect, useRef, useState } from "react";
import type { CauHoi } from "../kieu";
import type { useDocTo } from "./am-thanh";
import { Hinh } from "./Hinh";
import { BieuTuong } from "./Ve";

/**
 * Bài đọc đi kèm câu hỏi: khung cuộn riêng để đề và phương án vẫn ở gần. Tab vào khung được để cuộn bằng phím mũi tên.
 * Nút Mở rộng chỉ hiện khi chữ dài hơn khung.
 */
export function BaiDoc({ bai, hinh, doc, lop = "" }: { bai: NonNullable<CauHoi["baiDoc"]>; hinh?: CauHoi["hinh"]; doc: ReturnType<typeof useDocTo>; lop?: string }) {
  const khung = useRef<HTMLDivElement>(null);
  const [mo, datMo] = useState(false);
  const [tran, datTran] = useState(false);
  useEffect(() => { datMo(false); if (khung.current) khung.current.scrollTop = 0; }, [bai.chu]);
  useEffect(() => {
    const k = khung.current;
    if (!k || mo) return;
    const do_ = () => datTran(k.scrollHeight > k.clientHeight + 4);
    const theo = new ResizeObserver(do_);
    do_(); theo.observe(k);
    return () => theo.disconnect();
  }, [bai.chu, mo]);
  return <section className={`bai-doc ${lop}`} aria-label="Bài đọc" data-mo={mo || undefined} data-tran={tran || mo || undefined}>
    <header>
      <h2>{bai.tieuDe}</h2>
      {doc && <button type="button" className="nut-tron" aria-label="Đọc to bài đọc" onClick={() => doc(`${bai.tieuDe}.\n${bai.chu}`)}><BieuTuong ten="loa" /></button>}
    </header>
    <div ref={khung} className="chu-doc cuon-dep" tabIndex={0} role="region" aria-label={bai.tieuDe}>{bai.chu}{hinh && <Hinh h={hinh} />}</div>
    {(tran || mo) && <button type="button" className="nut nho nut-mo-doc" aria-expanded={mo} onClick={() => datMo(!mo)}><BieuTuong ten="xuong" co={20} />{mo ? "Thu gọn" : "Mở rộng"}</button>}
  </section>;
}
