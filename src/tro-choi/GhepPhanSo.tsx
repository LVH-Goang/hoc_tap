/** Trò chơi "Ghép phân số" (C9b): chạm một hình, rồi chạm thẻ phân số của hình đó. */
import { useEffect, useRef, useState } from "react";
import { maMoi } from "../luu-tru/kieu-luu";
import { ngayCua } from "../luyen-tap/lich-on";
import { hetGio } from "../luyen-tap/luot";
import { bam } from "../noi-dung/xao";
import { tiengDung } from "../thanh-phan/am-thanh";
import { ChuToan } from "../thanh-phan/ChuToan";
import { Hinh } from "../thanh-phan/Hinh";
import { HetGio } from "../thanh-phan/TrangThai";
import { BieuTuong, DenGoiY } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { SO_CAP, SO_VONG, taoVan } from "./ghep-phan-so-logic";
import { useGhiTroChoi } from "./useGhiTroChoi";
import { DauTro } from "./KhungTro";
import { KetThucVan } from "./VeTroChoi";
import "./tro-choi-2.css";

export function GhepPhanSo() {
  const [van, datVan] = useState(0);
  const { be } = useBe();
  if (be.lop < 3) return null; // khung trang đã đưa lớp này về danh sách
  return <Van key={`${be.id}-${van}`} choiLai={() => datVan(van + 1)} />;
}

function Van({ choiLai }: { choiLai: () => void }) {
  const { be, td } = useBe();
  const ghi = useGhiTroChoi();
  const [{ vongs, luotId }] = useState(() => ({ vongs: taoVan(be.lop, Date.now() % 1_000_000_000), luotId: maMoi() }));
  const [nghi, datNghi] = useState(() => hetGio(be.phutMoiNgay, td, ngayCua(new Date())));
  const [vi, datVi] = useState(0);
  const [hinhChon, datHinh] = useState<number | null>(null);
  const [theChon, datThe] = useState<number | null>(null);
  const [xong, datXong] = useState<number[]>([]);
  const [sai, datSai] = useState<{ h: number; t: number } | null>(null);
  const [diem, datDiem] = useState(0);
  const soLan = useRef<Record<string, number>>({}), tu = useRef(performance.now());
  const dan = useRef<HTMLParagraphElement>(null), vung = useRef<HTMLDivElement>(null), tiep = useRef<HTMLButtonElement>(null);
  const vong = vongs[vi];
  // Thẻ xếp khác thứ tự hình
  const the = vong ? vong.cap.map((_, i) => i).sort((a, b) => bam(`${luotId}|${vi}|${a}`) - bam(`${luotId}|${vi}|${b}`)) : [];
  const xongVong = !!vong && xong.length === vong.cap.length;

  useEffect(() => {
    tu.current = performance.now();
    // Vào ván, sang vòng: đưa bàn phím về lời dặn
    window.scrollTo(0, 0); dan.current?.focus({ preventScroll: true });
  }, [vi]);
  useEffect(() => {
    if (xongVong) { tiep.current?.focus({ preventScroll: true }); tiep.current?.scrollIntoView({ block: "nearest" }); }
    else if (xong.length) vung.current?.querySelector<HTMLButtonElement>(".tc2-hinh:not(:disabled)")?.focus({ preventScroll: true });
  }, [xong.length, xongVong]);

  if (nghi) return <><DauTro ten="Ghép phân số" /><HetGio veVuon /></>;
  if (!vong) return <KetThucVan ten="Ghép phân số" dung={diem} tong={SO_VONG * SO_CAP} loi="hình ghép đúng ngay lần đầu" choiLai={choiLai} />;

  const xet = (h: number, t: number) => {
    const dung = h === t, khoa = `${vi}-${h}`;
    const lan = (soLan.current[khoa] = (soLan.current[khoa] ?? 0) + 1);
    ghi(vong.cap[h].nguon, { luotId, dung, dapAnBe: vong.cap[t].the, lanThu: lan, giay: (performance.now() - tu.current) / 1000, khongOn: xong.length === vong.cap.length - 1 });
    datHinh(null); datThe(null);
    tu.current = performance.now();
    if (!dung) return datSai({ h, t });
    datSai(null); datXong((x) => [...x, h]);
    if (lan === 1) datDiem((d) => d + 1);
    if (be.amThanh) tiengDung();
  };
  const chonHinh = (i: number) => { datSai(null); if (theChon !== null) xet(i, theChon); else datHinh(hinhChon === i ? null : i); };
  const chonThe = (i: number) => { datSai(null); if (hinhChon !== null) xet(hinhChon, i); else datThe(theChon === i ? null : i); };
  const sang = () => {
    // Hết giờ thì dừng ở cuối vòng, không cắt ngang
    if (vi + 1 < SO_VONG && hetGio(be.phutMoiNgay, td, ngayCua(new Date()))) return datNghi(true);
    datVi(vi + 1); datXong([]); datSai(null); datHinh(null); datThe(null);
  };

  return (
    <>
    <DauTro ten="Ghép phân số" buoc={`Vòng ${vi + 1}/${SO_VONG}`} kq={Array(diem).fill(true)} tong={SO_VONG * SO_CAP} vach={false} />
    <section className="van van-khung tc2 tc2-ghep" data-dang-choi>
      <p className="tc2-dan" ref={dan} tabIndex={-1} style={{ outline: "none" }}><b>{vong.loiDan}</b><span>Chạm một hình, rồi chạm thẻ của hình đó.</span></p>
      <div className="tc2-ban" ref={vung}>
        <ul className="tc2-cac-hinh" aria-label="Các hình">
          {vong.cap.map((c, i) => {
            const ok = xong.includes(i);
            return <li key={`${vi}-${i}`}><button type="button" className="tc2-hinh" data-tt={ok ? "dung" : sai?.h === i ? "sai" : undefined} aria-pressed={hinhChon === i} disabled={ok} onClick={() => chonHinh(i)}>
              <span className="an">Hình {i + 1}: </span>
              <span className="tc2-ve" data-so={c.nguyen + 1}>
                {Array.from({ length: c.nguyen }, (_, k) => <Hinh key={k} h={{ loai: "phan-so", tu: c.mau, mau: c.mau, kieu: "tron" }} />)}
                <Hinh h={{ loai: "phan-so", tu: c.tu, mau: c.mau, kieu: c.kieu }} />
              </span>
              {ok && <span className="tc2-nhan"><BieuTuong ten="dung" co={20} /> <span className="an">Đã ghép với </span><ChuToan>{c.the}</ChuToan></span>}
            </button></li>;
          })}
        </ul>
        <ul className="tc2-cac-the" aria-label="Các thẻ phân số">
          {the.map((i) => <li key={`${vi}-${i}`}><button type="button" className="tc2-the" data-tt={xong.includes(i) ? "dung" : sai?.t === i ? "sai" : undefined} aria-pressed={theChon === i} disabled={xong.includes(i)} onClick={() => chonThe(i)}>
            <span><ChuToan>{vong.cap[i].the}</ChuToan></span>{xong.includes(i) && <BieuTuong ten="dung" co={20} />}
          </button></li>)}
        </ul>
      </div>
      <div aria-live="polite">
        {sai && <div className="loi goi-y"><DenGoiY /><div><b>Thử lại nhé</b><p>{vong.goiY}</p></div></div>}
        {xongVong && <div className="loi dung"><div><b><BieuTuong ten="dung" /> Ghép đúng cả {SO_CAP} hình!</b></div></div>}
      </div>
      {xongVong && <footer className="chan"><button ref={tiep} type="button" className="nut chinh" onClick={sang}>{vi + 1 < SO_VONG ? "Vòng tiếp" : "Xem kết quả"}</button></footer>}
    </section>
    </>
  );
}
