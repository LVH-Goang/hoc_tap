import type { LuotHoc, TienDo, TraLoiLuu } from "../luu-tru/kieu-luu";
import { congNgay, denHan } from "./lich-on";
import { GIAY_TOI_DA } from "./luot";

export interface LoiGap { maBai: string; mau: string; mucDo: 1 | 2 | 3; hatGiong: number; dapAnBe: string; soLan: number; lanCuoi: string }
export interface BaoCao {
  tuNgay: string; denNgay: string;
  theoNgay: { ngay: string; giayLam: number; soCau: number }[];
  soCau: number; soDung: number;
  baiVung: string[]; baiCanLuyen: string[];
  loiHayGap: LoiGap[];
}

/**
 * Báo cáo cho phụ huynh (C9) của bé `td.beId`, trong `soNgay` ngày tính cả hôm nay. Dòng của bé khác bị bỏ qua.
 * Thời gian, số câu và lỗi tính trong khoảng đó; bài vững và bài cần luyện là tình trạng hiện tại.
 */
export function lapBaoCao(td: TienDo, tl: TraLoiLuu[], lh: LuotHoc[], soNgay: 7 | 30, homNay: string): BaoCao {
  const tuNgay = congNgay(homNay, 1 - soNgay);
  const theoNgay = Array.from({ length: soNgay }, (_, i) => ({ ngay: congNgay(tuNgay, i), giayLam: 0, soCau: 0 }));
  const ngay = new Map(theoNgay.map((n) => [n.ngay, n]));
  const cuaBe = tl.filter((x) => x.beId === td.beId).sort((a, b) => a.luc.localeCompare(b.luc));

  // `giay` cộng dồn giữa các lần thử của một câu, nên mỗi câu chỉ lấy số lớn nhất, tính vào ngày thử đầu tiên
  const cauDaLam = new Map<string, { ngay: string; giay: number }>();
  const loi = new Map<string, LoiGap>();
  let soCau = 0, soDung = 0;
  for (const x of cuaBe) {
    const khoa = JSON.stringify([x.luotId, x.maBai, x.mucDo, x.mau, x.hatGiong, x.tuongTu]);
    const c = cauDaLam.get(khoa);
    if (c) c.giay = Math.max(c.giay, x.giay);
    else cauDaLam.set(khoa, { ngay: x.ngay, giay: x.giay });

    const n = ngay.get(x.ngay);
    if (!n || x.lanThu !== 1 || x.tuongTu) continue;
    n.soCau++;
    soCau++;
    if (x.dung) { soDung++; continue; }
    const k = JSON.stringify([x.maBai, x.mau]);
    // Đã xếp theo giờ nên dòng sau đè dòng trước: giữ lại lần sai gần nhất
    loi.set(k, { maBai: x.maBai, mau: x.mau, mucDo: x.mucDo, hatGiong: x.hatGiong, dapAnBe: x.dapAnBe, soLan: (loi.get(k)?.soLan ?? 0) + 1, lanCuoi: x.luc });
  }
  for (const c of cauDaLam.values()) {
    const n = ngay.get(c.ngay);
    if (n) n.giayLam += Math.min(Math.max(c.giay, 0), GIAY_TOI_DA);
  }

  const baiVung = Object.keys(td.bai).filter((ma) => td.bai[ma].ngayDat.length >= 2).sort();

  const luotCuoi = new Map<string, LuotHoc>();
  for (const l of lh) {
    if (l.beId !== td.beId) continue;
    const cu = luotCuoi.get(l.maBai);
    if (!cu || l.ketThuc > cu.ketThuc) luotCuoi.set(l.maBai, l);
  }
  const canLuyen = new Set<string>();
  for (const l of luotCuoi.values()) if (l.soDung < l.soCau * 0.6 && !baiVung.includes(l.maBai)) canLuyen.add(l.maBai);
  for (const m of Object.values(td.on)) if (denHan(m, homNay) && !baiVung.includes(m.maBai)) canLuyen.add(m.maBai);

  return {
    tuNgay, denNgay: homNay, theoNgay, soCau, soDung, baiVung,
    baiCanLuyen: [...canLuyen].sort(),
    loiHayGap: [...loi.values()].sort((a, b) => b.soLan - a.soLan || b.lanCuoi.localeCompare(a.lanCuoi)),
  };
}
