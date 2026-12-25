import type { CauHoi, Lop, MucDo } from "../kieu";
import { gioUtc, maMoi, type Luot, type LuotHoc, type TienDo } from "../luu-tru/kieu-luu";
import { thieuNoiDung } from "../noi-dung";
import { bam } from "../noi-dung/xao";
import { NGUON as BO_SINH } from "./nguon";
import { capNhatOn, congNgay, denHan, khoaOn, ngayCua, type MucOn } from "./lich-on";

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
export const dauVet = (c: CauHoi) => JSON.stringify([c.de, c.hinh, c.dapAn, c.baiDoc?.tieuDe, c.doc?.loi]);

/** Câu cùng kiểu nhưng khác số, cho bé làm lại sau khi nghe giải thích */
/** trongLuot: các câu của lượt, để câu tương tự không phải là câu bé sắp gặp */
export function hatCauTuongTu(c: CauTrongLuot, trongLuot: CauTrongLuot[] = [], boNghe = false): number {
  const bo = BO_SINH[c.maBai];
  if (bo?.hatCo) {
    const co = (mucDo: MucDo, mau?: string) => bo.hatCo!(mucDo, mau).filter((h) => !boNghe || !bo.sinhDe(h, mucDo).doc);
    // Câu khác cùng nhóm, hết thì câu khác cùng mức
    const khac = [...co(c.mucDo, c.mau), ...co(c.mucDo)].filter((h) => h !== c.hat);
    const moi = khac.find((h) => !trongLuot.some((x) => x.maBai === c.maBai && x.hat === h));
    return moi ?? khac[0] ?? c.hat;
  }
  const goc = dauVet(dungCau(c));
  for (let h = c.hat + 100_000; ; h++) if (dauVet(dungCau({ ...c, hat: h })) !== goc || h > c.hat + 100_200) return h;
}

const coRieng = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
/** Bộ sinh đề còn dựng được mẫu này. Mã lạ như "constructor" không được lấy nhầm thuộc tính có sẵn của đối tượng. */
function boCua(c: { maBai: string; mucDo: MucDo; mau: string }) {
  const bo = coRieng(BO_SINH, c.maBai) ? BO_SINH[c.maBai] : undefined;
  return bo && coRieng(bo.mau[c.mucDo], c.mau) ? bo : undefined;
}

/** Một lượt 10 câu: 6 câu bài này, 2 câu ôn phần yếu, 2 câu thử thách. Thiếu phần yếu thì lấy từ bài này. */
/** Mục ôn chỉ gồm câu nghe: máy không có giọng thì để dành, không chiếm chỗ ôn của phần khác */
export function chiCoCauNghe(m: { maBai: string; mucDo: MucDo; mau: string }): boolean {
  const bo = boCua(m);
  return !!bo?.hatCo && bo.hatCo(m.mucDo, m.mau).every((h) => bo.sinhDe(h, m.mucDo).doc);
}

/** `boNghe`: máy không có giọng Tiếng Anh thì không đưa câu nghe vào lượt (C9c) */
export function taoLuot(maBai: string, lop: Lop, td: TienDo, hat: number, homNay: string, luc = new Date(), boNghe = false): Luot {
  let h = hat;
  const daCo = new Set<string>();
  const cau: CauTrongLuot[] = [];
  const them = (ma: string, mucDo: MucDo, vai: CauTrongLuot["vai"], mau?: string) => {
    const bo = BO_SINH[ma];
    let c: CauHoi, hatDung: number;
    if (bo.hatCo) {
      // Câu soạn sẵn: xáo trong nhóm; hết câu chưa dùng thì mở rộng ra cùng mức rồi cả bài
      const xep = (ds: number[]) => ds.map((x) => [bam(`${h}|${x}`), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      const tatCa = [...xep(bo.hatCo(mucDo, mau)), ...xep(bo.hatCo(mucDo)), ...xep(bo.hatCo())];
      const khongNghe = boNghe ? tatCa.filter((x) => !bo.sinhDe(x, mucDo).doc) : tatCa;
      const ung = khongNghe.length ? khongNghe : tatCa;
      hatDung = ung.find((x) => !daCo.has(dauVet(bo.sinhDe(x, mucDo)))) ?? ung[0];
      c = bo.sinhDe(hatDung, mucDo);
      h++;
    } else {
      c = bo.sinhDe(h, mucDo, mau);
      for (let i = 0; i < 80 && daCo.has(dauVet(c)); i++) c = bo.sinhDe(++h, mucDo, mau);
      hatDung = h++;
    }
    daCo.add(dauVet(c));
    cau.push({ maBai: ma, mucDo: c.mucDo, mau: c.mau, hat: hatDung, vai });
  };
  const yeu = Object.values(td.on)
    .filter((m) => boCua(m) && denHan(m, homNay) && m.maBai[0] === maBai[0] && Number(m.maBai[1]) <= lop && !(boNghe && chiCoCauNghe(m))) // ôn phần yếu cùng môn
    .sort((a, b) => a.ngayOn.localeCompare(b.ngayOn) || a.bac - b.bac)
    .slice(0, 2);
  for (let i = 0; i < 6; i++) them(maBai, i < 3 ? 1 : 2, "bai-nay");
  for (const m of yeu) them(m.maBai, m.mucDo, "on", m.mau);
  while (cau.length < SO_CAU - 2) them(maBai, 2, "bai-nay");
  while (cau.length < SO_CAU) them(maBai, 3, "thu-thach");
  return { id: maMoi(), maBai, batDau: gioUtc(luc), cau, ketQua: [], viTri: 0, daSai: 0, hatTuongTu: null, xongCau: false };
}

/** Số câu tối đa một lượt ôn */
export const SO_CAU_ON = 10;
/** Mục ôn đã đến hạn, câu cũ nhất trước. `mon` (chữ cái đầu mã bài: T, V, A, X, K, C) để lọc theo môn. */
export function mucOnDenHan(td: TienDo, lop: Lop, homNay: string, boNghe = false, mon?: string): MucOn[] {
  return Object.values(td.on)
    .filter((m) => boCua(m) && denHan(m, homNay) && Number(m.maBai[1]) <= lop && (!mon || m.maBai[0] === mon) && !(boNghe && chiCoCauNghe(m)))
    .sort((a, b) => a.ngayOn.localeCompare(b.ngayOn) || a.bac - b.bac || a.maBai.localeCompare(b.maBai));
}
/** Số câu đến hạn thuộc bài cần gói mà máy này chưa có nội dung: chưa ôn được, nhưng phải báo để bé không tưởng là hết */
export const demOnThieu = (td: TienDo, lop: Lop, homNay: string): number =>
  Object.values(td.on).filter((m) => thieuNoiDung(m.maBai) && denHan(m, homNay) && Number(m.maBai[1]) <= lop).length;
/** Số câu cần ôn hôm nay theo môn (chữ cái đầu mã bài) và tổng. Mỗi mục ôn là một kiểu câu: bé gặp câu MỚI cùng kiểu. */
export function demOnTheoMon(td: TienDo, lop: Lop, homNay: string, boNghe = false): { tong: number; theoMon: Record<string, number> } {
  const theoMon: Record<string, number> = {};
  for (const m of mucOnDenHan(td, lop, homNay, boNghe)) theoMon[m.maBai[0]] = (theoMon[m.maBai[0]] ?? 0) + 1;
  return { tong: Object.values(theoMon).reduce((a, b) => a + b, 0), theoMon };
}

/** Lượt ôn: tối đa SO_CAU_ON câu, mỗi câu là một kiểu câu bé từng sai, sinh câu mới cùng kiểu. Không có mục nào đến hạn thì trả null. */
export function taoLuotOn(td: TienDo, lop: Lop, hat: number, homNay: string, luc = new Date(), boNghe = false, mon?: string): Luot | null {
  const ds = mucOnDenHan(td, lop, homNay, boNghe, mon).slice(0, SO_CAU_ON);
  if (!ds.length) return null;
  let h = hat;
  const daCo = new Set<string>();
  const cau: CauTrongLuot[] = [];
  for (const m of ds) {
    const bo = BO_SINH[m.maBai];
    let c: CauHoi, hatDung: number;
    if (bo.hatCo) {
      // Câu soạn sẵn: ưu tiên câu khác trong nhóm (mức, mẫu) để bé không gặp lại đúng câu cũ
      const xep = (x: number[]) => x.map((k) => [bam(`${h}|${k}`), k] as const).sort((a, b) => a[0] - b[0]).map((k) => k[1]);
      const tatCa = [...xep(bo.hatCo(m.mucDo, m.mau)), ...xep(bo.hatCo(m.mucDo)), ...xep(bo.hatCo())];
      const ung = (boNghe ? tatCa.filter((k) => !bo.sinhDe(k, m.mucDo).doc) : tatCa);
      const dung = ung.length ? ung : tatCa;
      hatDung = dung.find((k) => !daCo.has(dauVet(bo.sinhDe(k, m.mucDo)))) ?? dung[0];
      c = bo.sinhDe(hatDung, m.mucDo);
      h++;
    } else {
      c = bo.sinhDe(h, m.mucDo, m.mau);
      for (let i = 0; i < 80 && daCo.has(dauVet(c)); i++) c = bo.sinhDe(++h, m.mucDo, m.mau);
      hatDung = h++;
    }
    daCo.add(dauVet(c));
    // Giữ đúng mức và mẫu của mục ôn để cập nhật đúng mục khi bé trả lời
    cau.push({ maBai: m.maBai, mucDo: m.mucDo, mau: m.mau, hat: hatDung, vai: "on" });
  }
  return { id: maMoi(), maBai: ds[0].maBai, loai: "on", batDau: gioUtc(luc), cau, ketQua: [], viTri: 0, daSai: 0, hatTuongTu: null, xongCau: false };
}

/** Ô cất lượt ôn đang dở trong `luotDo`. Lượt ôn mượn mã bài của câu đầu, cất theo mã đó sẽ đè lượt dở của chính bài ấy. */
export const O_LUOT_ON = "on";
/** Cất lượt đang dở để mở lượt khác. Chưa trả lời câu nào thì không cần giữ. */
function catLuot(td: TienDo, luotDo: TienDo["luotDo"]): TienDo["luotDo"] {
  const dang = td.luot;
  return dang?.ketQua.length ? { ...luotDo, [dang.loai === "on" ? O_LUOT_ON : dang.maBai]: dang } : luotDo;
}
/** Lượt ôn đang dở: đang mở, hoặc đã cất khi bé chuyển sang bài khác */
export function luotOnDo(td: TienDo): Luot | null {
  const l = td.luot?.loai === "on" ? td.luot : td.luotDo[O_LUOT_ON];
  return l?.loai === "on" && luotHopLe(l) ? l : null;
}

/** Mở lượt ôn: có lượt ôn dở thì làm tiếp; lượt của một bài đang dở thì cất lại chứ không bỏ. Không có gì để ôn thì giữ nguyên td.
 *  Chọn một môn mà lượt dở là của môn khác thì lập lượt mới: câu đã trả lời đã ghi vào lịch ôn, câu chưa làm vẫn còn đến hạn. */
export function moLuotOn(td: TienDo, lop: Lop, hat: number, luc = new Date(), boNghe = false, mon?: string): TienDo {
  const doDang = luotOnDo(td), dungMon = doDang && (!mon || doDang.cau.every((c) => c.maBai[0] === mon)) ? doDang : null;
  if (dungMon && dungMon === td.luot) return td;
  const moi = dungMon ?? taoLuotOn(td, lop, hat, ngayCua(luc), luc, boNghe, mon);
  if (!moi) return td;
  const { [O_LUOT_ON]: _bo, ...con } = td.luotDo;
  return { ...td, luotDo: td.luot?.loai === "on" ? con : catLuot(td, con), luot: moi };
}

/** Lượt lưu từ bản cũ có thể trỏ tới mẫu câu đã bỏ, khi đó không dựng lại được */
export const luotHopLe = (l: Luot) => Number.isInteger(l.viTri) && l.viTri >= 0 && l.viTri < l.cau.length && l.cau.every((c) => {
  const bo = boCua(c);
  return !!bo && (!bo.hatCo || bo.hatCo(c.mucDo, c.mau).includes(c.hat));
});

/** Mở bài để làm: còn lượt dở của bài này thì làm tiếp, và cất lượt dở của bài khác lại chứ không bỏ */
export function moLuot(td: TienDo, maBai: string, lop: Lop, hat: number, luc = new Date(), boNghe = false): TienDo {
  const { [maBai]: cu, ...con } = td.luotDo, dang = td.luot;
  const luotDo = dang && (dang.loai === "on" || dang.maBai !== maBai) ? catLuot(td, con) : con;
  return { ...td, luotDo, luot: cu && cu.loai !== "on" && luotHopLe(cu) ? cu : taoLuot(maBai, lop, td, hat, ngayCua(luc), luc, boNghe) };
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

/**
 * Cộng giờ học cho câu đang hiện. `giay` là đồng hồ của màn làm bài, chạy dồn qua các lần thử và chạy lại từ 0 khi mở lại câu,
 * nên chỉ cộng phần tăng thêm. Mỗi câu (và mỗi câu tương tự) tối đa GIAY_TOI_DA.
 */
function tinhGio(l: Luot, giay: number) {
  const g = Math.max(giay, 0), cu = l.daTinh;
  const dau = l.hatTuongTu === null ? l.ketQua[l.viTri]?.giay : undefined; // lượt lưu từ bản cũ chưa có daTinh
  const truoc = cu && cu.viTri === l.viTri && cu.hat === l.hatTuongTu ? cu
    : { moc: dau ?? 0, tong: Math.min(dau ?? 0, GIAY_TOI_DA) };
  const them = Math.max(0, Math.min(g >= truoc.moc ? g - truoc.moc : g, GIAY_TOI_DA - truoc.tong));
  return { them, daTinh: { viTri: l.viTri, hat: l.hatTuongTu, moc: g, tong: truoc.tong + them } };
}

/** Giờ của lần trả lời không tính điểm (câu tương tự): chỉ cộng vào thời gian học trong ngày, để giới hạn phút đúng */
export function congGio(td: TienDo, giay: number, luc: Date): TienDo {
  const l = td.luot;
  if (!l || l.viTri >= l.cau.length) return td;
  const homNay = ngayCua(luc), ng = td.ngay[homNay] ?? { soCau: 0, giay: 0 }, { them, daTinh } = tinhGio(l, giay);
  return { ...td, ngay: { ...td.ngay, [homNay]: { ...ng, giay: ng.giay + them } }, luot: { ...l, daTinh } };
}

/** Ghi một lần trả lời. Chỉ lần ĐẦU của mỗi câu được tính điểm, sao và lịch ôn; giờ học thì lần nào cũng tính. */
export function ghiTraLoi(td: TienDo, dung: boolean, giay: number, luc: Date): TienDo {
  const l = td.luot;
  if (!l || l.viTri >= l.cau.length) return td;
  const daSai = l.daSai + (dung ? 0 : 1);
  if (l.ketQua.length > l.viTri) {
    const sau = congGio(td, giay, luc);
    return { ...sau, luot: { ...sau.luot!, daSai, xongCau: dung } };
  }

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
  const ng = td.ngay[homNay] ?? { soCau: 0, giay: 0 }, { them, daTinh } = tinhGio(l, giay);
  return {
    ...td, on, sao: td.sao + (sao ? 1 : 0),
    ngay: { ...td.ngay, [homNay]: { soCau: ng.soCau + 1, giay: ng.giay + them } },
    luot: { ...l, daTinh, daSai, xongCau: dung, ketQua: [...l.ketQua, { dung, sao, giay }] },
  };
}

/** Sang câu tiếp. Hết câu cuối thì khép lượt; vững khi đạt 8/10 ở hai lượt thuộc hai ngày khác nhau. */
export function sangCau(td: TienDo, luc: Date): TienDo {
  const l = td.luot;
  if (!l || l.ketQua.length <= l.viTri) return td;
  const luot: Luot = { ...l, viTri: l.viTri + 1, daSai: 0, hatTuongTu: null, xongCau: false, daTinh: undefined };
  if (luot.viTri < l.cau.length) return { ...td, luot };
  // Lượt ôn gồm câu của nhiều bài: không tính vào số lượt hay độ vững của bài nào
  if (l.loai === "on") return { ...td, luot: null, luotCuoi: luot };
  const homNay = ngayCua(luc), b = baiTrong(td, l.maBai);
  const diem = l.ketQua.filter((k) => k.dung).length;
  const dat = diem >= 8 && !b.ngayDat.includes(homNay);
  return {
    ...td, luot: null, luotCuoi: luot,
    bai: { ...td.bai, [l.maBai]: { ...b, soLuot: b.soLuot + 1, diemGanNhat: diem, ngayDat: dat ? [...b.ngayDat, homNay] : b.ngayDat } },
  };
}

/** Bản ghi của một lượt đã xong, để lưu lâu dài. Lượt ôn gồm câu của nhiều bài thì KHÔNG ghi (kiểm tra `loai` trước khi gọi). */
export const lapLuotHoc = (l: Luot, luc: Date): Omit<LuotHoc, "beId"> => ({ id: l.id, maBai: l.maBai, batDau: l.batDau, ketThuc: gioUtc(luc), soCau: l.cau.length, soDung: l.ketQua.filter((k) => k.dung).length });

export const hetGio = (phutMoiNgay: number | undefined, td: TienDo, homNay: string) =>
  phutMoiNgay !== undefined && (td.ngay[homNay]?.giay ?? 0) >= phutMoiNgay * 60;

/** Có lượt của chính bài này đang làm dở (lượt hiện tại hoặc lượt đã cất), không tính lượt ôn */
export const coLuotDo = (td: TienDo, ma: string): boolean => (td.luot?.maBai === ma && td.luot.loai !== "on") || (!!td.luotDo[ma] && td.luotDo[ma].loai !== "on");
