import type { CauHoi, Lop, MucDo } from "../kieu";
import { gioUtc, maMoi, type Luot, type LuotHoc, type TienDo } from "../luu-tru/kieu-luu";
import { BO_SINH } from "../toan";
import { capNhatOn, congNgay, denHan, khoaOn, ngayCua } from "./lich-on";

export const SO_CAU = 10;
export const MUC_TIEU_NGAY = 10;
/** Trả lời nhanh hơn mức này thì chưa kịp đọc đề, câu đó không có sao */
export const GIAY_TOI_THIEU = 1.5;
/** Bỏ máy lâu thì một câu chỉ tính tối đa từng này giây học */
export const GIAY_TOI_DA = 120;

type CauTrongLuot = Luot["cau"][number];

export function dungCau(c: Pick<CauTrongLuot, "maBai" | "mucDo" | "mau" | "hat">): CauHoi {
  const bo = BO_SINH[c.maBai];
  if (!bo) throw new Error(`Chưa có bộ sinh đề cho ${c.maBai}`);
  return bo.sinhDe(c.hat, c.mucDo, c.mau);
}
export const dauVet = (c: CauHoi) => JSON.stringify([c.de, c.hinh, c.dapAn]);

/** Câu cùng kiểu nhưng khác số, cho bé làm lại sau khi nghe giải thích */
export function hatCauTuongTu(c: CauTrongLuot): number {
  const goc = dauVet(dungCau(c));
  for (let h = c.hat + 100_000; ; h++) if (dauVet(dungCau({ ...c, hat: h })) !== goc || h > c.hat + 100_200) return h;
}

/** Một lượt 10 câu: 6 câu bài này, 2 câu ôn phần yếu, 2 câu thử thách. Thiếu phần yếu thì lấy từ bài này. */
export function taoLuot(maBai: string, lop: Lop, td: TienDo, hat: number, homNay: string, luc = new Date()): Luot {
  let h = hat;
  const daCo = new Set<string>();
  const cau: CauTrongLuot[] = [];
  const them = (ma: string, mucDo: MucDo, vai: CauTrongLuot["vai"], mau?: string) => {
    let c = BO_SINH[ma].sinhDe(h, mucDo, mau);
    for (let i = 0; i < 80 && daCo.has(dauVet(c)); i++) c = BO_SINH[ma].sinhDe(++h, mucDo, mau);
    daCo.add(dauVet(c));
    cau.push({ maBai: ma, mucDo, mau: c.mau, hat: h++, vai });
  };
  const yeu = Object.values(td.on)
    .filter((m) => BO_SINH[m.maBai]?.mau[m.mucDo][m.mau] && denHan(m, homNay) && Number(m.maBai[1]) <= lop)
    .sort((a, b) => a.ngayOn.localeCompare(b.ngayOn) || a.bac - b.bac)
    .slice(0, 2);
  for (let i = 0; i < 6; i++) them(maBai, i < 3 ? 1 : 2, "bai-nay");
  for (const m of yeu) them(m.maBai, m.mucDo, "on", m.mau);
  while (cau.length < SO_CAU - 2) them(maBai, 2, "bai-nay");
  while (cau.length < SO_CAU) them(maBai, 3, "thu-thach");
  return { id: maMoi(), maBai, batDau: gioUtc(luc), cau, ketQua: [], viTri: 0, daSai: 0, hatTuongTu: null, xongCau: false };
}

/** Lượt lưu từ bản cũ có thể trỏ tới mẫu câu đã bỏ, khi đó không dựng lại được */
export const luotHopLe = (l: Luot) => l.viTri < l.cau.length && l.cau.every((c) => BO_SINH[c.maBai]?.mau[c.mucDo][c.mau]);

/** Mở bài để làm: còn lượt dở của bài này thì làm tiếp, và cất lượt dở của bài khác lại chứ không bỏ */
export function moLuot(td: TienDo, maBai: string, lop: Lop, hat: number, luc = new Date()): TienDo {
  const { [maBai]: cu, ...con } = td.luotDo, dang = td.luot;
  const luotDo = dang && dang.maBai !== maBai && dang.ketQua.length ? { ...con, [dang.maBai]: dang } : con;
  return { ...td, luotDo, luot: cu && luotHopLe(cu) ? cu : taoLuot(maBai, lop, td, hat, ngayCua(luc), luc) };
}

export type TrangThaiBai = "moi" | "dang-luyen" | "vung";
export function trangThaiBai(td: TienDo, ma: string): TrangThaiBai {
  const b = td.bai[ma];
  if (!b || (!b.daHocGiang && !b.soLuot)) return "moi";
  return b.ngayDat.length >= 2 ? "vung" : "dang-luyen";
}
export const TEN_TRANG_THAI: Record<TrangThaiBai, string> = { moi: "Mới", "dang-luyen": "Đang luyện", vung: "Vững" };

const baiTrong = (td: TienDo, ma: string) => td.bai[ma] ?? { daHocGiang: false, soLuot: 0, diemGanNhat: null, ngayDat: [] };
export const danhDauDaGiang = (td: TienDo, ma: string): TienDo => ({ ...td, bai: { ...td.bai, [ma]: { ...baiTrong(td, ma), daHocGiang: true } } });

/** Ghi một lần trả lời. Chỉ lần ĐẦU của mỗi câu được tính điểm, sao và lịch ôn. */
export function ghiTraLoi(td: TienDo, dung: boolean, giay: number, luc: Date): TienDo {
  const l = td.luot;
  if (!l || l.viTri >= l.cau.length) return td;
  const daSai = l.daSai + (dung ? 0 : 1);
  if (l.ketQua.length > l.viTri) return { ...td, luot: { ...l, daSai, xongCau: dung } };

  const homNay = ngayCua(luc), c = l.cau[l.viTri], khoa = khoaOn(c);
  const sao = dung && giay >= GIAY_TOI_THIEU;
  const on = { ...td.on };
  const cu = on[khoa];
  if (cu) {
    const moi = capNhatOn(cu, dung, homNay);
    if (moi) on[khoa] = moi; else delete on[khoa];
  } else if (!dung) {
    on[khoa] = { maBai: c.maBai, mucDo: c.mucDo, mau: c.mau, bac: 0, ngayOn: congNgay(homNay, 1) };
  }
  const ng = td.ngay[homNay] ?? { soCau: 0, giay: 0 };
  return {
    ...td, on, sao: td.sao + (sao ? 1 : 0),
    ngay: { ...td.ngay, [homNay]: { soCau: ng.soCau + 1, giay: ng.giay + Math.min(Math.max(giay, 0), GIAY_TOI_DA) } },
    luot: { ...l, daSai, xongCau: dung, ketQua: [...l.ketQua, { dung, sao, giay }] },
  };
}

/** Sang câu tiếp. Hết câu cuối thì khép lượt; vững khi đạt 8/10 ở hai lượt thuộc hai ngày khác nhau. */
export function sangCau(td: TienDo, luc: Date): TienDo {
  const l = td.luot;
  if (!l || l.ketQua.length <= l.viTri) return td;
  const luot: Luot = { ...l, viTri: l.viTri + 1, daSai: 0, hatTuongTu: null, xongCau: false };
  if (luot.viTri < l.cau.length) return { ...td, luot };
  const homNay = ngayCua(luc), b = baiTrong(td, l.maBai);
  const diem = l.ketQua.filter((k) => k.dung).length;
  const dat = diem >= 8 && !b.ngayDat.includes(homNay);
  return {
    ...td, luot: null, luotCuoi: luot,
    bai: { ...td.bai, [l.maBai]: { ...b, soLuot: b.soLuot + 1, diemGanNhat: diem, ngayDat: dat ? [...b.ngayDat, homNay] : b.ngayDat } },
  };
}

/** Bản ghi của một lượt đã xong, để lưu lâu dài */
export const lapLuotHoc = (l: Luot, luc: Date): Omit<LuotHoc, "beId"> => ({ id: l.id, maBai: l.maBai, batDau: l.batDau, ketThuc: gioUtc(luc), soCau: l.cau.length, soDung: l.ketQua.filter((k) => k.dung).length });

export const hetGio = (phutMoiNgay: number | undefined, td: TienDo, homNay: string) =>
  phutMoiNgay !== undefined && (td.ngay[homNay]?.giay ?? 0) >= phutMoiNgay * 60;
