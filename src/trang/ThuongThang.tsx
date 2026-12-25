import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import type { BeThuong, ThuongCuaToi } from "../luu-tru/thanh-toan";
import { DU_NGAY_THANG, tenThang } from "../luyen-tap/thang-cham-hoc";
import { useThanhToan } from "../thanh-toan";
import { DangTaiKhung, LoiTai } from "../thanh-phan/GoiHoc";
import { CanPhien, DongLoi, KhungPhuHuynh, cauLoiApi, giu } from "../thanh-phan/PhuHuynh";
import { RuyBang } from "../thanh-phan/TamGiayKhen";
import { CON_VAT, ConVat } from "../thanh-phan/Ve";
import { CongPhuHuynh } from "./GocPhuHuynh";
import "./thanh-toan.css";
import "./thuong.css";

/** Phụ huynh xem bé học được bao nhiêu ngày trong tháng, cho bé tham gia thưởng tháng hay không, và ai được thưởng. Đường dẫn: /thuong-thang */
export default function ThuongThang() {
  return <CongPhuHuynh><CanPhien veLai="/thuong-thang">{() => <NoiDung />}</CanPhien></CongPhuHuynh>;
}

const HAU_TO = ["Hay Cười", "Ham Đọc", "Chăm Chỉ", "Mê Toán", "Vui Tính", "Tò Mò"];
/** Biệt danh có sẵn của con vật thì nhà nào cũng giống nhau: gợi ý thêm vài chữ cho riêng nhà mình */
export function goiYBietDanh(b: { beId: string; ten: string }): string | null {
  if (!CON_VAT.some((c) => c.bietDanh.toLowerCase() === b.ten.trim().toLowerCase())) return null;
  return `${b.ten.trim()} ${HAU_TO[[...b.beId].reduce((t, c) => t + c.charCodeAt(0), 0) % HAU_TO.length]}`;
}

function NoiDung() {
  const dv = useThanhToan();
  const [d, datD] = useState<ThuongCuaToi | null>(null), [loi, datLoi] = useState("");
  const tai = useCallback(async () => { datLoi(""); const r = await dv.thuongCuaToi(); if (r.ok) datD(r.gt); else datLoi(cauLoiApi(r.loi)); }, [dv]);
  useEffect(() => { void tai(); }, [tai]);
  const nhaMinh = d?.daTrao.filter((x) => x.cuaToi) ?? [];
  return (
    <KhungPhuHuynh tieuDe="Thưởng tháng" moTa="Mỗi tháng, mỗi khối có một bé chăm học được tặng 30 ngày học hết mọi bài." lop="tt">
      {loi ? <LoiTai chu={loi} onThuLai={() => void tai()} /> : !d ? <DangTaiKhung chu="Đang xem các bé đã học mấy ngày…" /> : (
        <div className="th-man">
          <div className="th-cot">
            {nhaMinh.length > 0 && <section className="khung-ph th-mung" aria-label="Bé nhà mình được thưởng"><svg viewBox="-58 -58 116 168" aria-hidden="true"><RuyBang lop={nhaMinh[0].lop} mau="#FFFEFA" /></svg>
              <div><h2>Bé nhà mình được thưởng!</h2>{nhaMinh.map((x) => <p key={`${x.thang}-${x.lop}`}>{giu(`${x.ten}, lớp ${x.lop}, ${tenThang(x.thang).toLowerCase()}. Nhà mình đã được cộng 30 ngày.`)}</p>)}</div></section>}
            {d.be.length === 0 && <section className="khung-ph tt-trong"><p><b>Tài khoản chưa có bé nào.</b></p><Link className="nut chinh" to="/ho-so-be">Thêm bé</Link></section>}
            {d.be.map((b) => <MotBe key={b.beId} b={b} thang={d.thang} onDoi={(ma) => datD((c) => c && { ...c, be: c.be.map((x) => (x.beId === b.beId ? { ...x, ma } : x)) })} />)}
          </div>
          <div className="th-cot">
            <section className="khung-ph" aria-labelledby="th-ai"><h2 id="th-ai">Các bé được thưởng</h2>
              {d.daTrao.length === 0 ? <p>Chưa có tháng nào trao thưởng. Đầu tháng sau quay lại xem nhé.</p>
                : <ul className="th-ds">{d.daTrao.map((x) => <li key={`${x.thang}-${x.lop}`}><b>{x.ten} · {x.ma}</b><span>Lớp {x.lop}</span><span className="tt-nho">{tenThang(x.thang)}{x.cuaToi && ", bé nhà mình"}</span></li>)}</ul>}
            </section>
            <section className="khung-ph" aria-labelledby="th-cach"><h2 id="th-cach">Cách tính</h2>
              <ul className="tt-ds">
                <li><span>{giu("Một ngày được tính khi bé làm từ 10 câu. Đúng hay sai đều tính.")}</span></li>
                <li><span>{giu(`Tháng nào đủ ${DU_NGAY_THANG} ngày thì bé được giấy khen, và được xét thưởng nếu có đăng ký.`)}</span></li>
                <li><span>{giu("Hết tháng, ban quản trị chọn mỗi khối một bé và có thể nhắn hỏi thăm phụ huynh. Không cần mua gói để được xét.")}</span></li>
              </ul>
            </section>
          </div>
        </div>
      )}
    </KhungPhuHuynh>
  );
}

function MotBe({ b, thang, onDoi }: { b: BeThuong; thang: string; onDoi: (ma: number | undefined) => void }) {
  const dv = useThanhToan();
  const [dang, datDang] = useState(false), [loi, datLoi] = useState("");
  const du = b.soNgay >= DU_NGAY_THANG, goiY = goiYBietDanh(b);
  async function doi(co: boolean) {
    datDang(true); datLoi("");
    const r = await dv.datThamGiaThuong(b.beId, co).catch(() => null);
    datDang(false);
    if (r?.ok) onDoi(r.gt.ma); else datLoi(r ? cauLoiApi(r.loi) : "Chưa lưu được. Thử lại nhé.");
  }
  return (
    <section className="khung-ph th-be" aria-label={`${b.ten}, lớp ${b.lop}`}>
      <div className="th-dau"><ConVat ma={b.conVat} co={64} /><div><h2>{b.ten}, lớp {b.lop}</h2>
        <p>{giu(`${tenThang(thang)}: ${b.soNgay} ngày. ${du ? "Đủ điều kiện rồi!" : `Còn ${DU_NGAY_THANG - b.soNgay} ngày nữa là đủ.`}`)}</p></div></div>
      <ol className="th-ngay" data-du={du || undefined} aria-hidden="true">{Array.from({ length: DU_NGAY_THANG }, (_, i) => <li key={i} data-co={i < b.soNgay || undefined} />)}</ol>
      {b.soNgayTruoc >= DU_NGAY_THANG && <p className="bc-phu">Tháng trước bé học {b.soNgayTruoc} ngày, đủ điều kiện.</p>}
      <div className="th-tham">
        <label className="o-tich"><input type="checkbox" checked={b.ma !== undefined} disabled={dang} aria-label={`Cho ${b.ten} tham gia thưởng tháng`} onChange={(e) => void doi(e.target.checked)} />
          <span>Cho bé tham gia thưởng tháng<small>{giu("Ban quản trị sẽ thấy số ngày học của bé, tên tài khoản (hoặc email) và số liên hệ của phụ huynh để báo tin. Nếu bé được thưởng, các phụ huynh khác thấy biệt danh, mã và lớp của bé. Bỏ tích lúc nào cũng được.")}</small></span></label>
        {b.ma !== undefined && <p>Mã của bé: <span className="th-ma">{b.ma}</span></p>}
        {b.ma !== undefined && <p className="bc-phu">{goiY && giu(`Nhiều bé cùng tên ${b.ten}. Đổi thành tên riêng cho dễ nhận ra, ví dụ ${goiY}. `)}{giu("Đừng dùng họ tên thật của bé.")} <Link to="/ho-so-be">Sửa biệt danh</Link></p>}
        {loi && <DongLoi>{loi}</DongLoi>}
      </div>
    </section>
  );
}
