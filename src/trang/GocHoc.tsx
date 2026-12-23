/** Góc học: 5 công cụ, sổ tay và lối tới huy hiệu (C8, C9b). Các công cụ nằm ở src/cong-cu. */
import { useEffect, useRef, type ComponentType } from "react";
import { Link, Navigate, useParams } from "react-router";
import { BangNhan } from "../cong-cu/BangNhan";
import { HinhCongCu, TEN_CONG_CU, type ThuocTinhCongCu } from "../cong-cu/chung";
import { DongHo } from "../cong-cu/DongHo";
import { HinhHoc } from "../cong-cu/HinhHoc";
import { SoTay } from "../cong-cu/SoTay";
import { TiaSo } from "../cong-cu/TiaSo";
import { congCuCuaLop, type MaCongCu } from "../cong-cu/tinh";
import { useDocTo } from "../thanh-phan/am-thanh";
import { DauVuon } from "../thanh-phan/DauVuon";
import { BieuTuong, Cay, ConVat, Sao } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import "./goc-hoc.css";

const CONG_CU: Record<MaCongCu, ComponentType<ThuocTinhCongCu>> = { "dong-ho": DongHo, "tia-so": TiaSo, "bang-nhan": BangNhan, "hinh-hoc": HinhHoc, "so-tay": SoTay };

export function GocHoc() {
  const { be } = useBe();
  return (
    <main className="trang san co-thanh goc-hoc" data-lop={be.lop}>
      <DauVuon />
      <div className="gh-chao">
        <ConVat ma={be.conVat} co={72} />
        <h1>Công cụ</h1>
        <Cay trangThai="vung" giong={0} co={52} />
      </div>
      <ul className="gh-ds">
        {congCuCuaLop(be.lop).map((ma) => <li key={ma} data-mau={TEN_CONG_CU[ma].mau}>
          <Link to={`/goc-hoc/${ma}`}>
            <span className="gh-hinh"><HinhCongCu ma={ma} co={108} /></span>
            <b>{TEN_CONG_CU[ma].ten}</b>
            <span className="gh-mo-ta">{TEN_CONG_CU[ma].moTa}</span>
          </Link>
        </li>)}
        <li className="gh-huy-hieu" data-mau="1">
          <Link to="/goc-cua-em">
            <span className="gh-hinh"><Sao co={76} /></span>
            <b>Huy hiệu</b>
            <span className="gh-mo-ta">Xem sao và hoa của em</span>
          </Link>
        </li>
      </ul>
    </main>
  );
}

export function MotCongCu() {
  const { be } = useBe();
  const { ten } = useParams();
  const doc = useDocTo();
  const tieuDe = useRef<HTMLHeadingElement>(null);
  const ma = congCuCuaLop(be.lop).find((x) => x === ten);
  useEffect(() => { tieuDe.current?.focus({ preventScroll: true }); }, [ma]);
  if (!ma) return <Navigate to="/goc-hoc" replace />;
  const CongCu = CONG_CU[ma];
  return (
    <main className="trang san co-thanh goc-hoc gh-mot" data-lop={be.lop}>
      <DauVuon />
      <div className="gh-than" data-mau={TEN_CONG_CU[ma].mau}>
        <header className="gh-dau">
          <Link className="nut-tron" to="/goc-hoc" aria-label="Về Công cụ"><BieuTuong ten="lui" /></Link>
          <h1 ref={tieuDe} tabIndex={-1}>{TEN_CONG_CU[ma].ten}</h1>
          <HinhCongCu ma={ma} co={68} />
        </header>
        {/* đổi bé thì làm lại từ đầu theo đúng lớp */}
        <CongCu key={be.id} lop={be.lop} conVat={be.conVat} doc={doc} />
      </div>
    </main>
  );
}
