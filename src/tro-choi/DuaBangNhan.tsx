/** Trò chơi "Đua bảng nhân" (C9b): 20 câu, đua với ván hay nhất trước đó của chính bé. */
import { useEffect, useRef, useState, type RefObject } from "react";
import { Link } from "react-router";
import { CauTraLoi } from "../cau-hoi/CauTraLoi";
import type { CauHoi, TraLoi } from "../kieu";
import { gioUtc, maMoi } from "../luu-tru/kieu-luu";
import { ngayCua } from "../luyen-tap/lich-on";
import { dungCau, hetGio } from "../luyen-tap/luot";
import { tiengDung } from "../thanh-phan/am-thanh";
import { HetGio } from "../thanh-phan/TrangThai";
import { BieuTuong, Cay, CON_VAT, ConVat, MAU, Sao } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { hon, maVanDua, SO_CAU_DUA, taoVanDua, thanhTichCu, vietGiay, type CauDua, type ThanhTich } from "./dua-logic";
import { ghiTroChoi } from "./ghi-on-logic";
import { dauMan } from "./useGhiTroChoi";
import "./DuaBangNhan.css";

interface Van { id: string; tinhGio: boolean; cau: CauDua[]; xuatPhat: number }
interface KetQua { van: Van; ketQua: boolean[]; giay: number; cu: ThanhTich | null; dungSom: boolean }

/** Đua thì câu nào cũng gõ số, kể cả khi bộ sinh đề đưa ra dạng chọn */
const oDien = (c: CauDua): CauHoi => {
  const g = dungCau(c);
  return { id: g.id, maBai: g.maBai, mau: g.mau, mucDo: g.mucDo, de: g.de, giaiThich: g.giaiThich, trangThai: g.trangThai, dang: "dien-so", kieuSo: "nguyen", dapAn: c.dapAn };
};

const coSo = (x: TraLoi | null): x is string => typeof x === "string" && /\d/.test(x);

const net = { stroke: MAU.muc, strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Đường đua ở màn mở: bé chạy trước, bóng của lần trước đuổi theo, cờ đích ở cuối */
function CanhDua({ ma }: { ma: string }) {
  const ve = (CON_VAT.find((c) => c.ma === ma) ?? CON_VAT[0]).ve;
  return (
    <svg className="dua-canh" viewBox="0 0 320 156" preserveAspectRatio="xMidYMax meet" {...net} aria-hidden="true">
      <path d="M-204 84q100-30 200 0q62-50 134-10t118-22q40-22 76 0q120 30 200-6v114H-204z" fill="#cfe3da" />
      <path d="M-204 96q100-30 200-6q90-22 172-6t156-8q100-10 200 14v70H-204z" fill={MAU.la} />
      <path d="M-204 112h728v48H-204z" fill={MAU.dat} />
      <path d="M-200 136h460M290 136h230" fill="none" stroke={MAU.nen} strokeWidth="3" strokeDasharray="14 12" />
      <path d="M272 148V36" fill="none" strokeWidth="5" />
      <path d="M272 38h40v30h-40z" fill={MAU.nen} />
      <path d="M272 38h10v10h-10zM292 38h10v10h-10zM282 48h10v10h-10zM302 48h10v10h-10zM272 58h10v10h-10zM292 58h10v10h-10z" fill={MAU.muc} stroke="none" />
      <g transform="translate(46 94) scale(.86)" opacity=".45">{ve}</g>
      <path d="M126 82h32M118 98h38M130 114h24" fill="none" />
      <g transform="translate(166 58) scale(1.3)">{ve}</g>
    </svg>
  );
}

export function DuaBangNhan() {
  const { be, docDuLieuBe } = useBe();
  /** undefined: đang đọc thành tích cũ */
  const [cu, datCu] = useState<ThanhTich | null | undefined>(undefined);
  const [van, datVan] = useState<Van | null>(null);
  const [kq, datKq] = useState<KetQua | null>(null);
  const moc = useRef<number[]>([]);
  const veLai = useRef(false);

  useEffect(() => {
    let con = true;
    docDuLieuBe(be.id).then((d) => { if (con) datCu((x) => x ?? thanhTichCu(d?.traLoi ?? [], be.lop)); }).catch(() => { if (con) datCu((x) => x ?? null); });
    return () => { con = false; };
  }, [be.id, be.lop]); // eslint-disable-line

  const batDau = (tinhGio: boolean) => {
    const id = maMoi();
    moc.current = [];
    datKq(null);
    datVan({ id: tinhGio ? maVanDua(id) : id, tinhGio, cau: taoVanDua(be.lop, Date.now() % 1_000_000_000), xuatPhat: performance.now() });
  };
  const xong = (k: KetQua) => {
    if (k.van.tinhGio && !k.dungSom) {
      const moi: ThanhTich = { dung: k.ketQua.filter(Boolean).length, giay: k.giay, moc: moc.current };
      if (!k.cu || hon(moi, k.cu)) datCu(moi);
    }
    datKq(k); datVan(null);
  };

  if (van) return <Dua key={van.id} van={van} cu={van.tinhGio ? cu ?? null : null} moc={moc} xong={xong} />;
  if (kq) return <Xong kq={kq} choiLai={() => batDau(kq.van.tinhGio)} veDau={() => { veLai.current = true; datKq(null); }} />;
  return (
    <section className="van dua-mo">
      <div className="van-khung">
        <CanhDua ma={be.conVat} />
        <h2 ref={veLai.current ? dauMan : undefined} tabIndex={-1}>{SO_CAU_DUA} câu {be.lop === 2 ? "bảng nhân 2 và 5" : "bảng nhân 2 đến 9"}</h2>
        <ol className="dua-cach">
          <li><b className="dua-the">{be.lop === 2 ? "5 × 3" : "6 × 7"}</b><span>Tính nhanh</span></li>
          <li><b className="dua-the" data-go>{be.lop === 2 ? "15" : "42"}</b><span>Gõ đáp án</span></li>
          <li><Sao co={52} /><span>Về đích</span></li>
        </ol>
        <p className="dua-ky-luc" aria-live="polite">
          <Sao />
          {cu === undefined ? <span>Đang xem thành tích cũ…</span> : cu
            ? <span>Ván hay nhất của con: <b>đúng {cu.dung}/{SO_CAU_DUA}</b> trong <b>{vietGiay(cu.giay)}</b></span>
            : <span>Ván đầu tiên, con đặt mốc nhé!</span>}
        </p>
        <button className="nut chinh to" disabled={cu === undefined} onClick={() => batDau(true)}>{cu ? "Đua với lần trước" : "Bắt đầu đua"}</button>
        <button className="nut phu" onClick={() => batDau(false)}>Chơi không tính giờ</button>
      </div>
    </section>
  );
}

/** Trời và đồi phía sau đường đua (chỉ hiện ở màn rộng) */
const Nui = () => (
  <svg className="dua-nui" viewBox="0 0 600 160" preserveAspectRatio="xMidYMax slice" {...net} aria-hidden="true">
    <circle cx="380" cy="42" r="22" fill={MAU.sao} />
    <path d="M86 46a18 18 0 0132-10a22 22 0 0138 10a14 14 0 01-2 28H92a14 14 0 01-6-28z" fill={MAU.nen} />
    <path d="M-10 124q90-62 190-14q80-66 190-8q90-50 240 10v60H-10z" fill="#cfe3da" />
    <path d="M-10 142q120-40 250-6q130-42 370-4v40H-10z" fill={MAU.la} />
  </svg>
);

/** Lan đua của bé và của lần trước */
function Lan({ ten, ma, so, mo }: { ten: string; ma: string; so: number; mo?: boolean }) {
  return (
    <div className="dua-lan" data-mo={mo || undefined}>
      <span className="dua-ten">{ten}</span>
      <div className="dua-duong" role="img" aria-label={`${ten}: ${so} trên ${SO_CAU_DUA} câu`}>
        <span className="dua-chay" style={{ left: `${(so / SO_CAU_DUA) * 100}%` }}><ConVat ma={ma} co={40} /></span>
      </div>
      <b className="dua-so">{so}</b>
    </div>
  );
}

function Dua({ van, cu, moc, xong }: { van: Van; cu: ThanhTich | null; moc: RefObject<number[]>; xong: (k: KetQua) => void }) {
  const { be, capNhat, ghiTraLoi } = useBe();
  const [viTri, datViTri] = useState(0);
  const [traLoi, datTraLoi] = useState<TraLoi | null>(null);
  const [truoc, datTruoc] = useState<{ dung: boolean; phep: string } | null>(null);
  const [troi, datTroi] = useState(0);
  const ketQua = useRef<boolean[]>([]);
  const tuCau = useRef(van.xuatPhat);
  const form = useRef<HTMLFormElement>(null);
  const c = van.cau[viTri];

  useEffect(() => { form.current?.querySelector<HTMLElement>(".o-dien")?.focus({ preventScroll: true }); }, [viTri]);
  useEffect(() => {
    if (!van.tinhGio) return;
    const h = setInterval(() => datTroi((performance.now() - van.xuatPhat) / 1000), 250);
    return () => clearInterval(h);
  }, [van]);

  const nop = () => {
    if (!coSo(traLoi) || ketQua.current.length !== viTri) return;
    const luc = new Date(), bay = performance.now(), giay = (bay - tuCau.current) / 1000;
    const dung = Number(traLoi) === Number(c.dapAn);
    tuCau.current = bay;
    ghiTraLoi({
      luotId: van.id, maBai: c.maBai, mau: c.mau, mucDo: c.mucDo, hatGiong: c.hat, tuongTu: false,
      dapAnBe: traLoi, dung, lanThu: 1, luc: gioUtc(luc), ngay: ngayCua(luc),
      // Giữ phần lẻ trên máy để dựng lại đúng thời gian ván cũ (khi đồng bộ sẽ được làm tròn)
      giay: Math.round(giay * 10) / 10,
    });
    const td = capNhat((t) => ghiTroChoi(t, c, dung, giay, luc));
    if (dung && be.amThanh) tiengDung();
    ketQua.current.push(dung);
    moc.current.push((bay - van.xuatPhat) / 1000);
    const het = viTri + 1 >= van.cau.length;
    if (het || hetGio(be.phutMoiNgay, td, ngayCua(luc))) return xong({ van, ketQua: ketQua.current, giay: (bay - van.xuatPhat) / 1000, cu, dungSom: !het });
    datTruoc({ dung, phep: c.phep.replace("?", c.dapAn) });
    datTraLoi(null); datViTri(viTri + 1);
  };

  return (
    <section className="van dua-dang" data-dang-choi>
      <div className="dua-san">
        <Nui />
        <p className="dua-dau"><b>Câu {viTri + 1}/{van.cau.length}</b><span>{van.tinhGio ? vietGiay(troi) : "Không tính giờ"}</span></p>
        <Lan ten="Con" ma={be.conVat} so={viTri} />
        {cu && <Lan ten="Lần trước" ma={be.conVat} so={cu.moc.filter((m) => m <= troi).length} mo />}
      </div>
      <form ref={form} className="van-khung dua-cau" onSubmit={(e) => { e.preventDefault(); nop(); }}>
        <h2 className="dua-phep">{c.phep}</h2>
        <p className="dua-truoc" data-kq={truoc ? (truoc.dung ? "dung" : "sai") : undefined} aria-live="polite">
          {truoc && (truoc.dung ? <><BieuTuong ten="dung" />Câu trước đúng rồi!</> : <>Câu trước: {truoc.phep}</>)}
        </p>
        <CauTraLoi key={viTri} cau={oDien(c)} giaTri={traLoi} doi={datTraLoi} khoa={false} sai={null} dung={false} />
        <button className="nut chinh" disabled={!coSo(traLoi)}>Trả lời</button>
      </form>
    </section>
  );
}

function Xong({ kq, choiLai, veDau }: { kq: KetQua; choiLai: () => void; veDau: () => void }) {
  const { be, td } = useBe();
  const dung = kq.ketQua.filter(Boolean).length, { cu } = kq;
  const sai = kq.van.cau.slice(0, kq.ketQua.length).filter((_, i) => !kq.ketQua[i]);
  const nghi = hetGio(be.phutMoiNgay, td, ngayCua(new Date()));
  const thang = kq.van.tinhGio && !kq.dungSom && (!cu || hon({ dung, giay: kq.giay, moc: [] }, cu));
  return (
    <section className="van dua-mo" aria-live="polite">
      <div className="van-khung">
        <div className="dua-anh"><Cay trangThai="vung" giong={2} co={64} /><ConVat ma={be.conVat} co={96} /><Cay trangThai="vung" giong={1} co={64} /></div>
        <h2 ref={dauMan} tabIndex={-1}>{thang ? (cu ? "Con vượt chính mình rồi!" : "Con đã đặt mốc đầu tiên!") : "Con về đích rồi!"}</h2>
        <p className="dua-diem">Đúng <b>{dung}/{kq.ketQua.length}</b> câu{kq.van.tinhGio && <> trong <b>{vietGiay(kq.giay)}</b></>}</p>
        {cu && kq.van.tinhGio && <p>Ván hay nhất trước đó: đúng {cu.dung}/{SO_CAU_DUA} trong {vietGiay(cu.giay)}</p>}
        {sai.length > 0 && <>
          <p>Mình xem lại nhé, vườn sẽ nhắc con ôn:</p>
          <ul className="dua-sai">{sai.map((c) => <li key={c.hat}>{c.phep.replace("?", c.dapAn)}</li>)}</ul>
        </>}
        {nghi ? <HetGio veVuon /> : <>
          <button className="nut chinh to" onClick={choiLai}>Đua ván nữa</button>
          <div className="van-bo"><button className="nut phu" onClick={veDau}>Đổi cách chơi</button><Link className="nut phu" to="/tro-choi">Trò khác</Link></div>
        </>}
      </div>
    </section>
  );
}
