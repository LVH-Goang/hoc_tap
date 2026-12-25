import { useState } from "react";
import type { Be } from "../luu-tru/kieu-luu";
import { useNavigate } from "react-router";
import { PHIEN_BAN_CHINH_SACH } from "../luu-tru/tai-khoan";
import { useTaiKhoan } from "../tai-khoan";
import { CanPhien, ChinhSachDuLieu, DongLoi, HopBeTaiKhoanKhac, KhungPhuHuynh, OTich, cauLoiApi, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { useVuon } from "../vuon";
import { CongPhuHuynh, useGiuCong } from "./GocPhuHuynh";

/** Màn hình 7 (C13b): đồng ý lưu dữ liệu. Ô đồng ý không đánh dấu sẵn. */
export function DongY() {
  useGiuCong();
  // key theo tài khoản: đổi tài khoản ở tab khác thì ô đồng ý phải trở về chưa đánh dấu
  return <CanPhien>{(p) => <CongPhuHuynh gon loiVe><NoiDungDongY key={p.id} /></CongPhuHuynh>}</CanPhien>;
}

function NoiDungDongY() {
  const { dv } = useTaiKhoan();
  const { dsBe, kho, lamMoi, xoaBe } = useVuon();
  const di = useNavigate();
  const [dongY, datDongY] = useState(false), [loi, datLoi] = useState("");
  const [khac, datKhac] = useState<Be[]>([]);
  const { dang, chay } = useDangXuLy();

  async function tiepTuc() {
    datLoi("");
    await chay(async () => {
      const r = await dv.ghiDongY(PHIEN_BAN_CHINH_SACH, true);
      if (!r.ok) { datLoi(cauLoiApi(r.loi)); return; }
      // Máy dùng chung có thể còn bé của tài khoản khác: hỏi trước khi làm tiếp
      const k = await dv.beCuaTaiKhoanKhac(kho());
      if (k.length) { datKhac(k); return; }
      await tiep(false, []);
    });
  }
  /** Tiếp sau đồng ý. daHoi: đã hỏi về bé của tài khoản khác, màn sau không hỏi lại */
  async function tiep(daHoi: boolean, giu: Be[]) {
    await lamMoi();
    // Bé của tài khoản khác (đã chọn giữ trên máy) không phải bé học thử, không tính vào đây
    const conBe = (await kho().dsBe()).some((b) => !giu.some((g) => g.id === b.id));
    if (conBe) { di("/chuyen-tien-do", { replace: true, state: { daHoi } }); return; } // có bé học thử trên máy: hỏi chuyển tiến độ
    // Máy mới: kéo bé của gia đình từ máy chủ về
    const d = await dv.dongBoNgay(kho());
    if (!d.ok) { datLoi(cauLoiApi(d.loi)); return; }
    await lamMoi();
    const ds = await dv.dsBe();
    di(ds.ok && ds.gt.length > 0 ? "/" : "/ho-so-be", { replace: true });
  }
  const xoaKhac = () => chay(async () => {
    datLoi("");
    try { for (const b of khac) await xoaBe(b.id); }
    catch { datKhac([]); datLoi("Máy không ghi được dữ liệu nên chưa xoá được bé của tài khoản khác. Bấm Đồng ý và tiếp tục để thử lại."); return; }
    datKhac([]); await tiep(true, []);
  });
  const giuKhac = () => chay(async () => { const g = khac; datKhac([]); await tiep(true, g); });

  return (
    <KhungPhuHuynh tieuDe="Cho phép lưu dữ liệu học của bé" lop="ph-vao ph-dai" moTa="Nói ngắn gọn để bố mẹ yên tâm.">
      <div className="khung-ph">
        <ChinhSachDuLieu />
        {loi && <DongLoi>{loi}</DongLoi>}
        <OTich nhan={"Tôi là phụ huynh và đồng ý để Khu vườn của em lưu những dữ\u00a0liệu trên."} checked={dongY} onChange={datDongY} />
        <button className="nut chinh" disabled={!dongY || dang} onClick={tiepTuc}>{dang ? "Đang lưu…" : "Đồng ý và tiếp tục"}</button>
        {!dongY && <p className="ghi-chu giua-chu">Nút sáng lên khi bố mẹ đã đánh dấu ô đồng ý ở trên.</p>}
        <button className="nut phu" disabled={dang} onClick={() => di(dsBe.length > 0 ? "/" : "/be-moi", { replace: true })}>Để sau</button>
        <p className="ghi-chu giua-chu">Chọn "Để sau": bé vẫn học trên máy này, tiến độ chưa được lưu vào tài khoản.</p>
      </div>
      <HopBeTaiKhoanKhac ds={khac} dang={dang} onXoa={xoaKhac} onGiu={giuKhac} />
    </KhungPhuHuynh>
  );
}
