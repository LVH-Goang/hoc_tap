/** Trò chơi "Săn chính tả" (C9b): chọn cách viết đúng, mỗi chữ đúng là một quả vào giỏ. */
import { useEffect, useRef, useState } from "react";
import { maMoi } from "../luu-tru/kieu-luu";
import { ngayCua } from "../luyen-tap/lich-on";
import { hetGio } from "../luyen-tap/luot";
import { tiengDung, useDocTo } from "../thanh-phan/am-thanh";
import { HetGio } from "../thanh-phan/TrangThai";
import { BieuTuong, DenGoiY } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { taoVanSan } from "./chinh-ta-logic";
import { useGhiTroChoi } from "./useGhiTroChoi";
import { DauVan, KetThucVan, LaBien } from "./VeTroChoi";
import "./tro-choi-2.css";

export function SanChinhTa() {
  const [van, datVan] = useState(0);
  const { be } = useBe();
  return <Van key={`${be.id}-${van}`} vanMoi={van > 0} choiLai={() => datVan(van + 1)} />;
}

function Van({ choiLai, vanMoi }: { choiLai: () => void; vanMoi: boolean }) {
  const { be, td } = useBe();
  const ghi = useGhiTroChoi();
  const doc = useDocTo("V1-03");
  const [{ cau, luotId }] = useState(() => ({ cau: taoVanSan(be.lop, Date.now() % 1_000_000_000), luotId: maMoi() }));
  const [nghi, datNghi] = useState(() => hetGio(be.phutMoiNgay, td, ngayCua(new Date())));
  const [vi, datVi] = useState(0);
  const [daSai, datDaSai] = useState<string[]>([]);
  const [trung, datTrung] = useState(false);
  const [kq, datKq] = useState<boolean[]>([]);
  const tu = useRef(performance.now()), moKq = useRef(0);
  const tiep = useRef<HTMLButtonElement>(null), deBai = useRef<HTMLHeadingElement>(null);
  const c = cau[vi];
  // Sai hai lần, hoặc chỉ còn một cách viết thì cho xem đáp án
  const het = daSai.length >= Math.min(2, (c?.luaChon.length ?? 3) - 1);
  const khoa = trung || het;

  useEffect(() => {
    tu.current = performance.now();
    if (vi || vanMoi) deBai.current?.focus({ preventScroll: true });
    if (be.lop === 1 && be.amThanh && cau[vi]) doc?.(cau[vi].doc);
  }, [vi, !!doc]); // eslint-disable-line
  useEffect(() => { if (khoa) { moKq.current = performance.now(); tiep.current?.focus({ preventScroll: true }); tiep.current?.scrollIntoView({ block: "nearest" }); } }, [khoa]);

  if (nghi) return <section className="tc2"><HetGio veVuon /></section>;
  const dungNgay = kq.filter(Boolean).length;
  if (!c) return <KetThucVan ten="Săn chính tả" dung={dungNgay} tong={cau.length} loi="câu chọn đúng ngay lần đầu" choiLai={choiLai} />;

  const chon = (x: string) => {
    if (khoa || daSai.includes(x)) return;
    const dung = x === c.dapAn;
    ghi(c.nguon, { luotId, dung, dapAnBe: x, lanThu: daSai.length + 1, giay: (performance.now() - tu.current) / 1000 });
    if (!daSai.length) datKq((k) => [...k, dung]);
    if (dung) { datTrung(true); if (be.amThanh) tiengDung(); } else datDaSai([...daSai, x]);
  };
  const sang = () => {
    if (performance.now() - moKq.current < 350) return; // bấm đúp không được bỏ qua đáp án
    if (vi + 1 < cau.length && hetGio(be.phutMoiNgay, td, ngayCua(new Date()))) return datNghi(true);
    datVi(vi + 1); datDaSai([]); datTrung(false);
  };

  return (
    <section className="tc2 tc2-san" data-dang-choi>
      <DauVan ten="Săn chính tả" buoc={`Câu ${vi + 1}/${cau.length}`} />
      <ol className="tc2-gio" aria-label={`Đã đúng ngay ${dungNgay} trên ${cau.length} câu`}>
        {cau.map((_, i) => <li key={i} data-tt={i < kq.length ? (kq[i] ? "qua" : "la") : undefined} data-dang={i === vi || undefined} />)}
      </ol>
      <div className="tc2-de">
        <h2 ref={deBai} tabIndex={-1}>{c.de}</h2>
        {doc && <button type="button" className="nut-tron" aria-label="Đọc to" onClick={() => doc(c.doc)}><BieuTuong ten="loa" /></button>}
      </div>
      <p className="tc2-hoi">Chạm vào cách viết đúng</p>
      <ul className="tc2-bien">
        {c.luaChon.map((x) => {
          const dung = khoa && x === c.dapAn, sai = daSai.includes(x);
          return <li key={`${vi}-${x}`}><button type="button" data-tt={dung ? "dung" : sai ? "sai" : undefined} aria-disabled={khoa || sai || undefined} onClick={() => chon(x)}>
            <LaBien tt={dung ? "dung" : undefined} />
            <span>{x}</span>
            {dung && <em><BieuTuong ten="dung" co={20} /> Đúng</em>}
            {sai && <em>Chưa đúng</em>}
          </button></li>;
        })}
      </ul>
      <div aria-live="polite">
        {!khoa && daSai.length > 0 && <div className="loi goi-y"><DenGoiY /><div><b>Thử lại nhé</b><p>{c.goiY}</p></div></div>}
        {khoa && <div className={`loi ${trung ? "dung" : "giai-thich"}`}><div><b>{trung ? <><BieuTuong ten="dung" /> Đúng rồi!</> : "Mình cùng nhớ nhé"}</b><p>{c.giaiThich}</p></div></div>}
      </div>
      {khoa && <footer className="chan"><button ref={tiep} type="button" className="nut chinh" onClick={sang}>{vi + 1 < cau.length ? "Câu tiếp" : "Xem kết quả"}</button></footer>}
    </section>
  );
}
