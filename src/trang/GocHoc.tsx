/** Góc học: các công cụ, sổ tay và lối tới huy hiệu (C8, C9b). Các công cụ nằm ở src/cong-cu. */
import { useEffect, useRef, type ComponentType } from "react";
import { Link, Navigate, useParams } from "react-router";
import { BangNhan } from "../cong-cu/BangNhan";
import { HinhCongCu, TEN_CONG_CU, type ThuocTinhCongCu } from "../cong-cu/chung";
import { DongHo } from "../cong-cu/DongHo";
import { HinhHoc } from "../cong-cu/HinhHoc";
import { SoTay } from "../cong-cu/SoTay";
import { TapViet } from "../cong-cu/TapViet";
import { TiaSo } from "../cong-cu/TiaSo";
import { congCuCuaLop, type MaCongCu } from "../cong-cu/tinh";
import { useDocTo } from "../thanh-phan/am-thanh";
import { DaiTieuDe } from "../thanh-phan/DaiTieuDe";
import { DauVuon } from "../thanh-phan/DauVuon";
import { BieuTuong, MAU, Sao } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import "./goc-hoc.css";

const CONG_CU: Record<MaCongCu, ComponentType<ThuocTinhCongCu>> = { "dong-ho": DongHo, "tia-so": TiaSo, "bang-nhan": BangNhan, "hinh-hoc": HinhHoc, "so-tay": SoTay, "tap-viet": TapViet };

/** Hình của dải tiêu đề: đồng hồ, ê ke, thước kẻ */
const HINH_GOC = <svg viewBox="0 0 300 180" stroke={MAU.muc} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <circle cx="96" cy="72" r="58" fill={MAU.nen} /><path d="M96 24v9M96 111v9M48 72h9M135 72h9" /><path d="M96 72V42M96 72l24 14" fill="none" strokeWidth="6" /><circle cx="96" cy="72" r="5" fill={MAU.sao} />
  <path d="M72 128l-14 52M120 128l14 52" strokeWidth="6" />
  <path d="M170 180V46l118 134z" fill="#FBDF93" /><path d="M192 158v-54l48 54z" fill="var(--mon)" />
  <path d="M6 156h176v24H6z" fill="#F97B4F" /><path d="M26 156v9M46 156v13M66 156v9M86 156v13M106 156v9M126 156v13M146 156v9M166 156v13" />
</svg>;

export function GocHoc() {
  const { be } = useBe();
  return (
    <main className="trang san co-thanh khung-rong goc-hoc" data-lop={be.lop}>
      <DauVuon />
      <DaiTieuDe nhan={`Lớp ${be.lop}`} tieuDe="Công cụ" moTa="Chạm, xoay và xem thử. Không tính điểm." hinh={HINH_GOC} />
      <ul className="gh-ds">
        {congCuCuaLop(be.lop).map((ma) => <li key={ma} data-mon={TEN_CONG_CU[ma].mau}>
          <Link to={`/goc-hoc/${ma}`}>
            <span className="gh-hinh"><HinhCongCu ma={ma} co={150} /></span>
            <b>{TEN_CONG_CU[ma].ten}</b>
            <span className="gh-mo-ta">{TEN_CONG_CU[ma].moTa}</span>
          </Link>
        </li>)}
        <li data-mon="tin-hoc">
          <Link to="/goc-cua-em">
            <span className="gh-hinh"><Sao co={104} /></span>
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
  // Mã bài Toán: đọc "6 cm" là "6 xăng-ti-mét", dấu phép tính thành lời
  const doc = useDocTo("T1-03");
  const tieuDe = useRef<HTMLHeadingElement>(null);
  const ma = congCuCuaLop(be.lop).find((x) => x === ten);
  useEffect(() => { tieuDe.current?.focus({ preventScroll: true }); }, [ma]);
  if (!ma) return <Navigate to="/goc-hoc" replace />;
  const CongCu = CONG_CU[ma];
  return (
    <main className="trang san co-thanh khung-rong goc-hoc gh-mot" data-lop={be.lop}>
      <DauVuon />
      <div className="gh-than" data-mon={TEN_CONG_CU[ma].mau}>
        <DaiTieuDe lop="gon" refTieuDe={tieuDe} tieuDe={TEN_CONG_CU[ma].ten} moTa={TEN_CONG_CU[ma].moTa} hinh={<HinhCongCu ma={ma} co={150} />}
          nhan={<Link className="gh-ve" to="/goc-hoc" aria-label="Về Công cụ"><BieuTuong ten="lui" co={20} />Công cụ</Link>} />
        {/* đổi bé thì làm lại từ đầu theo đúng lớp */}
        <CongCu key={be.id} lop={be.lop} conVat={be.conVat} doc={doc} />
      </div>
    </main>
  );
}
