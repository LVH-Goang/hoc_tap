/** Ôn tập: câu bé từng làm sai quay lại sau 1, 3, 7 ngày. Mỗi lượt tối đa 10 câu, sinh câu mới cùng kiểu. */
import { useNavigate, Link } from "react-router";
import { monCuaBai } from "../noi-dung";
import { ngayCua } from "../luyen-tap/lich-on";
import { SO_CAU_ON, demOnTheoMon, moLuotOn } from "../luyen-tap/luot";
import { useGiong } from "../thanh-phan/am-thanh";
import { DauVuon } from "../thanh-phan/DauVuon";
import { BieuTuong, Cay, ConVat } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { TEN_MON } from "./mon";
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
    if (moi.luot?.loai === "on") dieu(`/bai/${moi.luot.maBai}/lam`);
  };
  const dangDo = td.luot?.loai === "on" && td.luot.viTri < td.luot.cau.length;
  return (
    <main className="trang san co-thanh on-tap" data-lop={be.lop}>
      <DauVuon />
      {tong === 0 && !dangDo ? (
        <section className="ot-het" aria-labelledby="ot-tieu">
          <div className="ot-hinh"><ConVat ma={be.conVat} co={96} /><Cay trangThai="vung" giong={3} co={96} /></div>
          <h1 id="ot-tieu">Giỏi quá! Hôm nay em không còn câu nào cần ôn</h1>
          <p>Câu nào làm sai sẽ quay lại sau 1 ngày, 3 ngày, rồi 7 ngày.</p>
          <Link to="/vuon" className="nut chinh">Về vườn</Link>
        </section>
      ) : (
        <>
          <section className="ot-dau" aria-labelledby="ot-tieu">
            <div className="ot-hinh"><ConVat ma={be.conVat} co={72} /><Cay trangThai="dang-luyen" giong={3} co={72} /></div>
            <h1 id="ot-tieu">Ôn tập</h1>
            <p>Những câu em từng sai quay lại để em làm lại cho vững.</p>
            <button type="button" className="nut chinh ot-nut" onClick={() => bat()}>
              {dangDo ? "Làm tiếp lượt ôn" : `Ôn ${Math.min(tong, SO_CAU_ON)} câu hôm nay`}<BieuTuong ten="toi" />
            </button>
            {tong > SO_CAU_ON && <p className="ghi-chu">Mỗi lượt ôn tối đa {SO_CAU_ON} câu, còn {tong} câu cần ôn hôm nay.</p>}
          </section>
          <section aria-labelledby="ot-mon" className="ot-mon">
            <h2 id="ot-mon">Chọn theo môn</h2>
            <ul>
              {THU_TU.filter((c) => theoMon[c]).map((c) => (
                <li key={c}><button type="button" className="nut" onClick={() => bat(c)}><span>{TEN_MON[monCuaBai(c)]}</span><b>{theoMon[c]} câu</b></button></li>
              ))}
            </ul>
          </section>
        </>
      )}
    </main>
  );
}
