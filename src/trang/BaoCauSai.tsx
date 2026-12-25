import { useMemo, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import type { DichVuThanhToan, LyDoBao } from "../luu-tru/thanh-toan";
import { TEN_LY_DO, dungLaiCau, lapCauBao, type GuiSangBao } from "../luyen-tap/bao-cau";
import { docTraLoi } from "../luyen-tap/so-cau-sai";
import { BAI } from "../noi-dung";
import { useTaiKhoan } from "../tai-khoan";
import { ChuaCau } from "../thanh-phan/ChuaCau";
import { Bt, DongLoi, KhungPhuHuynh, cauLoiApi, denOLoi, giu, useDangXuLy } from "../thanh-phan/PhuHuynh";
import "./phu-huynh.css";
import "./bao-cau-sai.css";

const LY_DO = Object.keys(TEN_LY_DO) as LyDoBao[];

/** Phụ huynh báo một câu sai, đi từ Sổ câu sai hoặc từ phần xem cách làm. Đường dẫn: /phu-huynh/bao-cau. Phải đăng nhập mới gửi (quy tắc 7). */
export function BaoCauSai({ nguon }: { nguon: DichVuThanhToan }) {
  const sang = useLocation().state as GuiSangBao | null, di = useNavigate(), { phien } = useTaiKhoan();
  const cau = useMemo(() => (sang?.cau ? dungLaiCau(sang.cau) : null), [sang]);
  const [lyDo, datLyDo] = useState<LyDoBao | null>(null), [ghi, datGhi] = useState(""), [loiLyDo, datLoiLyDo] = useState(""), [loiGhi, datLoiGhi] = useState(""), [loi, datLoi] = useState(""), [xong, datXong] = useState(false);
  const { dang, chay } = useDangXuLy();
  if (!sang?.cau || !cau) return <Navigate to="/phu-huynh" replace />;
  const ve = () => void di(-1);

  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const l1 = lyDo ? "" : "Chọn một ý", l2 = lyDo === "khac" && ghi.trim().length < 3 ? "Ghi vài chữ để người soạn biết sai chỗ nào" : "";
    datLoiLyDo(l1); datLoiGhi(l2); datLoi("");
    if (l1 || l2) { denOLoi(e); return; }
    await chay(async () => { const r = await nguon.guiBaoCau(lapCauBao(cau!, sang!.cau, sang!.traLoi, lyDo!, ghi)).catch(() => null); if (r?.ok) datXong(true); else datLoi(!r ? "Chưa gửi được. Thử lại sau ít phút nhé." : r.loi.ma === "QUA_NHIEU" || r.loi.ma === "DU_LIEU_SAI" ? r.loi.thongBao : cauLoiApi(r.loi)); });
  }

  return (
    <KhungPhuHuynh tieuDe="Báo câu sai" moTa={BAI[sang.cau.maBai]?.ten} lop="bcs">
      <section className="khung-ph bcs-cau" aria-labelledby="bcs-cau"><h2 id="bcs-cau">Câu bé vừa làm</h2><div className="dk-chua"><ChuaCau cau={cau} traLoi={sang.traLoi ? docTraLoi(cau, sang.traLoi) : null} dung={false} chuTraLoi={null} xungHo="Em" /></div></section>
      {xong ? <section className="khung-ph bcs-xong" role="status"><span className="bcs-dau" aria-hidden="true"><Bt ten="dung" co={30} /></span><h2>Đã gửi, cảm ơn ba mẹ!</h2><p>{giu("Người soạn bài sẽ xem lại câu này. Nếu sai, câu sẽ được sửa ở bản web tiếp theo.")}</p><button type="button" className="nut chinh" onClick={ve}>Quay lại chỗ bé đang học</button></section>
        : !phien ? <section className="khung-ph"><h2>Cần đăng nhập để gửi</h2><p>{giu("Đăng nhập tài khoản phụ huynh rồi mở lại câu này từ Sổ câu sai nhé.")}</p><div className="hang-nut"><Link className="nut chinh" to="/dang-nhap">Đăng nhập</Link><button type="button" className="nut" onClick={ve}>Quay lại</button></div></section>
        : <form className="khung-ph bcs-form" onSubmit={(e) => void gui(e)} noValidate aria-busy={dang}>
          <h2>Câu này sai chỗ nào?</h2>
          <fieldset aria-describedby={loiLyDo ? "bcs-loi" : undefined}><legend className="an">Chọn một ý</legend>
            {LY_DO.map((l) => <label key={l} className="bcs-y"><input type="radio" name="ly-do" value={l} checked={lyDo === l} aria-invalid={loiLyDo ? true : undefined} onChange={() => { datLyDo(l); datLoiLyDo(""); datLoiGhi(""); }} /><span>{TEN_LY_DO[l]}</span></label>)}
          </fieldset>
          {loiLyDo && <DongLoi id="bcs-loi">{loiLyDo}</DongLoi>}
          <div className="o-nhap"><label htmlFor="bcs-ghi">{lyDo === "khac" ? "Ghi rõ giúp" : "Ghi thêm (không bắt buộc)"}</label>
            <textarea id="bcs-ghi" rows={3} maxLength={300} placeholder="Ví dụ: 12 × 4 phải bằng 48" value={ghi} aria-invalid={loiGhi ? true : undefined} aria-describedby={loiGhi ? "bcs-loi-ghi" : undefined} onChange={(e) => { datGhi(e.target.value); datLoiGhi(""); }} />
            {loiGhi && <DongLoi id="bcs-loi-ghi">{loiGhi}</DongLoi>}</div>
          {loi && <DongLoi>{loi}</DongLoi>}
          <p className="ghi-chu">{giu("Gửi kèm câu hỏi và câu trả lời ở bên. Không gửi tên bé.")}</p>
          <div className="hang-nut"><button className="nut chinh" disabled={dang}>{dang ? "Đang gửi…" : "Gửi cho người soạn"}</button><button type="button" className="nut" disabled={dang} onClick={ve}>Thôi, quay lại</button></div>
        </form>}
    </KhungPhuHuynh>
  );
}
