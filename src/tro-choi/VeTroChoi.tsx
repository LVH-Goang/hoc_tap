/** Hình vẽ và màn kết thúc dùng chung cho Ghép phân số và Săn chính tả */
import { ngayCua } from "../luyen-tap/lich-on";
import { hetGio } from "../luyen-tap/luot";
import { BinhTuoi, Cay } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { ManKet } from "./KhungTro";
import { MAU, net } from "./mau";

/** Chiếc lá trên đầu biển chữ, đúng thì thành quả */
export function LaBien({ tt }: { tt?: "dung" }) {
  return <svg width="46" height="36" viewBox="0 0 38 30" aria-hidden="true" {...net} strokeWidth="2.4">
    {tt === "dung"
      ? <><circle cx="17" cy="19" r="9" fill={MAU.qua} /><path d="M17 10c1-6 8-9 14-7-2 7-8 9-14 7z" fill={MAU.la} /></>
      : <><path d="M5 26C3 10 17 3 34 5c0 16-12 24-29 21z" fill={MAU["la-non"]} /><path d="M5 26L23 13" fill="none" /></>}
  </svg>;
}

export function KetThucVan({ ten, dung, tong, kq, loi, choiLai }: { ten: string; dung: number; tong: number; kq?: boolean[]; loi: string; choiLai: () => void }) {
  const { be, td } = useBe();
  const nghi = hetGio(be.phutMoiNgay, td, ngayCua(new Date()));
  return <ManKet ten={ten} kq={kq} tong={tong} tieuDe="Xong một ván rồi!" nghi={nghi} nut="Chơi ván mới" khac="Chọn trò khác" choiLai={choiLai}
    tranh={<><Cay trangThai={dung >= tong * 0.8 ? "vung" : "dang-luyen"} co={150} /><BinhTuoi co={96} /></>}
    diem={<><b>{dung} / {tong}</b> {loi}</>}>
    {!nghi && <p>Nghỉ mắt một chút rồi chơi tiếp cũng được.</p>}
  </ManKet>;
}
