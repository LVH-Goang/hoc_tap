/** Danh sách trò chơi (C9b) và khung chung của một trò. Màn từng trò nằm trong src/tro-choi/. */
import { useState, type ReactNode } from "react";
import { Link, Navigate, useParams } from "react-router";
import { ngayCua } from "../luyen-tap/lich-on";
import { hetGio } from "../luyen-tap/luot";
import { DauVuon } from "../thanh-phan/DauVuon";
import { HetGio } from "../thanh-phan/TrangThai";
import { BieuTuong, ConVat, MAU, VatG } from "../thanh-phan/Ve";
import { TRO_CHOI } from "../tro-choi/danh-sach";
import { useBe } from "../vuon";
import "./tro-choi.css";

const net = { stroke: MAU.muc, strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const chu = { fontWeight: 800, textAnchor: "middle", fill: MAU.muc, stroke: "none" } as const;

/** Tranh của từng trò, vẽ trong ô 240×130 */
const TRANH: Record<string, ReactNode> = {
  "sieu-thi": <>
    <path d="M38 40h164v78H38z" fill={MAU.nen} />
    <path d="M32 20h176l8 24H24z" fill={MAU.nen} />
    {[0, 1, 2, 3].map((i) => <path key={i} d={`M${32 + i * 44} 20h22l2 24h-26z`} fill={MAU.qua} />)}
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d={`M${24 + i * 24} 44a12 10 0 0024 0z`} fill={i % 2 ? MAU.nen : MAU.qua} />)}
    <path d="M38 96h164v22H38z" fill={MAU.dat} />
    <VatG ma="tao" x={52} y={62} co={36} /><VatG ma="ca-rot" x={102} y={60} co={38} /><VatG ma="bong" x={154} y={62} co={36} />
  </>,
  "dua-bang-nhan": <>
    <path d="M10 92h220v26H10z" fill={MAU.dat} />
    <path d="M22 105h196" stroke={MAU.nen} strokeDasharray="12 12" fill="none" />
    <path d="M200 30v66" fill="none" /><path d="M200 30h28l-6 10 6 10h-28z" fill={MAU.sao} />
    <g transform="translate(108 34)"><ConVat ma="tho" co={62} /></g>
    <g transform="translate(34 46)" opacity="0.45"><ConVat ma="rua" co={50} /></g>
    <path d="M70 52h24M62 66h24" fill="none" />
    <text x="52" y="34" fontSize="24" {...chu}>3 × 4</text>
  </>,
  "ghep-phan-so": <>
    <circle cx="74" cy="68" r="44" fill={MAU.nen} />
    <path d="M74 68V24a44 44 0 0144 44z" fill={MAU.sao} /><path d="M74 68h44a44 44 0 01-44 44z" fill={MAU.sao} /><path d="M74 68v44a44 44 0 01-44-44z" fill={MAU.sao} />
    <path d="M30 68h88M74 24v88" fill="none" />
    <rect x="148" y="30" width="62" height="76" rx="12" fill={MAU.nen} />
    <text x="179" y="60" fontSize="26" {...chu}>3</text><path d="M164 68h30" fill="none" /><text x="179" y="96" fontSize="26" {...chu}>4</text>
  </>,
  "san-chinh-ta": <>
    <rect x="28" y="28" width="92" height="40" rx="14" fill={MAU.nen} transform="rotate(-7 74 48)" />
    <text x="74" y="56" fontSize="20" transform="rotate(-7 74 48)" {...chu}>cây tre</text>
    <rect x="50" y="80" width="92" height="40" rx="14" fill={MAU.nen} transform="rotate(5 96 100)" />
    <text x="96" y="107" fontSize="20" transform="rotate(5 96 100)" {...chu}>quả na</text>
    <circle cx="172" cy="62" r="32" fill={MAU.troi} /><path d="M195 86l22 24" fill="none" strokeWidth="10" /><path d="M157 63l10 11 20-23" fill="none" stroke={MAU.la} strokeWidth="7" />
  </>,
};

const MAU_THE: Record<string, number> = { "sieu-thi": 1, "dua-bang-nhan": 2, "ghep-phan-so": 3, "san-chinh-ta": 0 };

/** Trò nào tự vẽ hàng tên của mình thì khung không vẽ thêm */
const CAN_DAU = ["sieu-thi", "dua-bang-nhan", "hai-qua", "lat-the", "doan-tau", "ong-tim-hoa", "xep-cau", "bat-chu"];

function useNghi() {
  const { be, td } = useBe();
  // Chỉ xét lúc vào màn: ván đang chơi tự dừng sau câu đang làm, khung không được tháo ngang
  return useState(() => hetGio(be.phutMoiNgay, td, ngayCua(new Date())))[0];
}

export function DanhSachTroChoi() {
  const { be } = useBe();
  const nghi = useNghi();
  const ds = TRO_CHOI.filter((t) => t.lop.includes(be.lop));
  return (
    <main className="trang san co-thanh tro" data-lop={be.lop}>
      <DauVuon />
      {nghi ? <HetGio veVuon /> : <>
        <h1 className="tro-tieu-de"><BieuTuong ten="tro-choi" co={34} />Con chơi gì nào?</h1>
        <ul className="tro-ds">
          {ds.map((t) => (
            <li key={t.ma} data-mau={t.mau ?? MAU_THE[t.ma]}>
              <Link to={`/tro-choi/${t.ma}`} className="tro-the">
                <svg className="tro-tranh" viewBox="0 0 240 130" {...net} aria-hidden="true">{t.tranh ?? TRANH[t.ma]}</svg>
                <span className="tro-chu"><span className="tro-ten"><b>{t.ten}</b><small>{t.moTa}</small></span><span className="tro-mui"><BieuTuong ten="toi" co={28} /></span></span>
              </Link>
            </li>
          ))}
        </ul>
      </>}
    </main>
  );
}

export function MotTroChoi() {
  const { ten = "" } = useParams();
  return <MotTro key={ten} ten={ten} />;
}

function MotTro({ ten }: { ten: string }) {
  const { be } = useBe();
  const nghi = useNghi();
  const tro = TRO_CHOI.find((t) => t.ma === ten && t.lop.includes(be.lop));
  if (!tro) return <Navigate to="/tro-choi" replace />;
  return (
    <main className="trang san co-thanh tro mot-tro" data-lop={be.lop}>
      <DauVuon />
      {nghi ? <HetGio veVuon /> : <>
        {CAN_DAU.includes(tro.ma) && <div className="tro-dau">
          <Link className="nut-tron" to="/tro-choi" aria-label="Thôi, về danh sách trò chơi"><BieuTuong ten="lui" /></Link>
          <h1>{tro.ten}</h1>
        </div>}
        <tro.Man />
      </>}
    </main>
  );
}
