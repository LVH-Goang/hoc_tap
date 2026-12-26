/** Ôn tập: câu bé từng làm sai quay lại sau 1, 3, 7 ngày. Mỗi lượt tối đa 10 câu, sinh câu mới cùng kiểu. */
import { useNavigate, Link } from "react-router";
import { monCuaBai } from "../noi-dung";
import { ngayCua } from "../luyen-tap/lich-on";
import { SO_CAU_ON, demOnThieu, demOnTheoMon, luotOnDo, moLuotOn } from "../luyen-tap/luot";
import { useGiong } from "../thanh-phan/am-thanh";
import { CauCanGoi } from "../thanh-phan/CauCanGoi";
import { DaiTieuDe, HinhMon } from "../thanh-phan/DaiTieuDe";
import { DauVuon } from "../thanh-phan/DauVuon";
import { BieuTuong, BinhTuoi, Cay, ConVat } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { LUOT_ON, TEN_MON } from "./mon";
import "./on-tap.css";

/** Thứ tự hiện các môn: chữ cái đầu mã bài */
const THU_TU = ["T", "V", "A", "X", "K", "C"];

export function OnTap() {
  const { be, td, capNhat } = useBe();
  const dieu = useNavigate();
  const { trangThai: giong } = useGiong();
  const boNghe = giong === "khong";
  const { tong, theoMon } = demOnTheoMon(td, be.lop, ngayCua(new Date()), boNghe);
  const bat = (monChu?: string) => {
    const moi = capNhat((t) => moLuotOn(t, be.lop, Date.now() % 1_000_000_000, new Date(), boNghe, monChu));
    if (moi.luot?.loai === "on") dieu(`/bai/${moi.luot.maBai}/lam`, { state: LUOT_ON });
  };
  const thieu = demOnThieu(td, be.lop, ngayCua(new Date()));
  const dangDo = !!luotOnDo(td); // kể cả lượt đã cất khi bé mở bài khác
  return (
    <main className="trang san co-thanh khung-rong on-tap" data-lop={be.lop}>
      <DauVuon />
      {tong === 0 && !dangDo ? <>
        <DaiTieuDe lop="gon" nhan="Ôn tập" tieuDe={<>Giỏi quá! <span className="ot-loi">{thieu ? "Em đã ôn hết các câu mở được" : "Hôm nay em không còn câu nào cần ôn"}</span></>} moTa="Câu nào làm sai sẽ tự quay lại đây."
          hinh={<div className="ban-vui"><ConVat ma={be.conVat} co={150} /><Cay trangThai="vung" giong={3} co={120} /></div>} />
        <section className="the-khoi ot-het">
          {thieu > 0 && <CauCanGoi n={thieu} />}
          <CachOn />
          <div className="ot-lua"><Link to="/so-cau-sai" className="nut to">Sổ câu sai</Link><Link to="/vuon" className="nut chinh to">Về vườn</Link></div>
        </section>
      </> : <>
        <DaiTieuDe lop="gon" nhan={`Lớp ${be.lop}`} tieuDe="Ôn tập" moTa="Những câu em từng sai quay lại để em làm lại cho vững."
          hinh={<div className="ban-vui"><ConVat ma={be.conVat} co={150} /><BinhTuoi co={110} /></div>} />
        <div className="bo-cot hai">
          <div className="cot-chinh ot-chinh">
            <section className="the-khoi ot-dau" aria-labelledby="ot-tieu">
              <div>
                <h2 id="ot-tieu">{dangDo ? "Lượt ôn đang dở" : "Lượt ôn hôm nay"}</h2>
                <p>{tong > SO_CAU_ON ? `Mỗi lượt ôn tối đa ${SO_CAU_ON} câu, còn ${tong} câu cần ôn hôm nay.` : dangDo ? "Em làm tiếp từ câu đang dừng nhé." : "Câu mới, cùng kiểu với câu em từng sai."}</p>
              </div>
              <button type="button" className="nut cam to ot-nut" onClick={() => bat()}>
                {dangDo ? "Làm tiếp lượt ôn" : `Ôn ${Math.min(tong, SO_CAU_ON)} câu hôm nay`}<BieuTuong ten="toi" />
              </button>
            </section>
            {thieu > 0 && <CauCanGoi n={thieu} />}
            {tong > 0 && <section aria-labelledby="ot-mon" className="the-khoi ot-mon">
              <h2 id="ot-mon">Chọn theo môn</h2>
              <ul>
                {THU_TU.filter((c) => theoMon[c]).map((c) => {
                  const mon = monCuaBai(c);
                  return <li key={c} data-mon={mon}><button type="button" onClick={() => bat(c)}><span className="ot-hinh"><HinhMon mon={mon} /></span><span className="ot-chu"><span>{TEN_MON[mon]}</span> <b>{theoMon[c]} câu</b></span><BieuTuong ten="toi" co={22} /></button></li>;
                })}
              </ul>
            </section>}
          </div>
          <aside className="cot-phai ot-phu"><Link to="/so-cau-sai" className="the-khoi gon ot-so"><span className="ot-so-hinh"><BieuTuong ten="sach" co={28} /></span><span><b>Sổ câu sai</b><small>Xem lại câu cũ kèm cách làm</small></span><BieuTuong ten="toi" co={22} /></Link><div className="the-khoi gon"><CachOn /></div></aside>
        </div>
      </>}
    </main>
  );
}

/** Lịch quay lại của câu sai: 1, 3, 7 ngày */
const CachOn = () => <div className="ot-cach">
  <h3>Câu sai quay lại khi nào?</h3>
  <ol>{[1, 3, 7].map((n, i) => <li key={n}><i>{n}</i><span><b>Sau {n} ngày</b><small>{["Làm lại lần đầu", "Nhớ lâu hơn rồi", "Đúng là câu này vững!"][i]}</small></span></li>)}</ol>
</div>;
