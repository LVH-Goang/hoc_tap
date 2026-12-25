import { z } from "zod";
import type { KhoDuLieu } from "./kho";
import { gopTienDo } from "../luyen-tap/gop";
import { coJsonb, coKiTuHong, gioUtc, lamSach, sBe, sLuot, sTienDo, TOI_DA_BE, TOI_DA_TIEN_DO, trungTenHinh, type Be, type LuotHoc, type TienDo, type TraLoiLuu } from "./kieu-luu";

/** Sao lưu dữ liệu học ra tệp và nhập lại (C9). Không gọi mạng. Không xuất, không nhập cài đặt của máy (chủ của bé, cờ đồng bộ). */

export interface TepSaoLuu {
  loai: "khu-vuon-cua-em";
  phienBan: 1;
  xuatLuc: string;
  be: { hoSo: Be; tienDo: TienDo; traLoi: Omit<TraLoiLuu, "daGui" | "biTuChoi">[]; luotHoc: Omit<LuotHoc, "daGui" | "biTuChoi">[] }[];
}

/** Giới hạn cỡ tệp nhập, tính theo số kí tự */
export const TOI_DA_KI_TU = 50_000_000;
/** Số bé nhiều nhất trong một tệp. Tệp cũ có thể nhiều hơn số bé máy nhận. */
const TOI_DA_BE_TEP = 30, TOI_DA_DONG = 200_000;
const DAI_DAP_AN = 200, TOI_DA_GIAY = 86_400;
/** Trần cho các số cộng dồn trong tiến độ: rộng, chỉ để chặn số vô lý */
const TOI_DA_SO = 1_000_000_000, TOI_DA_HAT = 2147483647;

// máy chủ trả mã chữ thường: đổi ngay khi nhập để không thành hai bé, hai dòng
const ma = z.guid().transform((x) => x.toLowerCase());
const RE_BAI = /^([TVAXKC][1-5]-\d\d|A[1-5]-O\d)$/;
const maBai = z.string().regex(RE_BAI);
const luc = z.iso.datetime({ offset: true });
const ngayLich = z.iso.date();
const soNguyen = z.number().int();
const dem = soNguyen.min(0).max(TOI_DA_SO);
const hat = soNguyen.min(0).max(TOI_DA_HAT);
const mau = z.string().min(1).max(80);
const mucDo = z.union([z.literal(1), z.literal(2), z.literal(3)]);

// Tiến độ trong tệp kiểm chặt hơn lúc đọc kho (sTienDo): tệp sửa tay không được làm hỏng vườn hay màn làm bài
const sLuotNhap = sLuot.extend({
  id: z.string().min(1).max(64).transform((x) => x.toLowerCase()),
  maBai,
  batDau: luc.default(() => gioUtc()),
  cau: z.array(sLuot.shape.cau.element.extend({ maBai, mau, hat })).max(100),
  ketQua: z.array(z.object({ dung: z.boolean(), sao: z.boolean(), giay: z.number().min(0).max(TOI_DA_SO) })).max(100),
  viTri: soNguyen.min(0).max(100),
  daSai: soNguyen.min(0).max(10_000),
  hatTuongTu: hat.nullable(),
});
const sBaiNhap = z.object({ daHocGiang: z.boolean(), soLuot: dem, diemGanNhat: soNguyen.min(0).max(100).nullable(), ngayDat: z.array(ngayLich).max(5000) });
const sOnNhap = z.object({ maBai, mucDo, mau, bac: soNguyen.min(0).max(100), ngayOn: ngayLich });
const khoaOnNhap = z.string().regex(/^([TVAXKC][1-5]-\d\d|A[1-5]-O\d)\|[123]\|[\s\S]{1,80}$/);
const sNgayNhap = z.object({ soCau: dem, giay: z.number().min(0).max(TOI_DA_SO) });
const sTrangTri = z.object({ daDoi: z.array(mau).max(500), dangBay: z.array(mau).max(500) });
const sTienDoNhap = sTienDo.extend({
  trangTri: sTrangTri.optional(),
  onXong: z.record(khoaOnNhap, ngayLich).optional(),
  beId: ma,
  sao: dem,
  bai: z.record(maBai, sBaiNhap),
  on: z.record(khoaOnNhap, sOnNhap),
  ngay: z.record(ngayLich, sNgayNhap),
  luot: sLuotNhap.nullable(),
  luotCuoi: sLuotNhap.nullable(),
  luotDo: z.record(maBai, sLuotNhap).default({}),
}).refine((t) => coJsonb(t) <= TOI_DA_TIEN_DO, "Tiến độ quá lớn");

// zod bỏ các trường lạ, nên daGui và biTuChoi trong tệp không vào được kho
const sTraLoi = z.object({
  id: ma, beId: ma, luotId: ma, maBai, mau, mucDo,
  hatGiong: soNguyen.min(-2147483648).max(TOI_DA_HAT), dapAnBe: z.string().max(DAI_DAP_AN), dung: z.boolean(),
  lanThu: soNguyen.min(1).max(100), tuongTu: z.boolean(), luc, ngay: ngayLich, giay: z.number().min(0).max(TOI_DA_GIAY),
});
const sLuotHoc = z.object({ id: ma, beId: ma, maBai, batDau: luc, ketThuc: luc, soCau: soNguyen.min(0).max(100), soDung: soNguyen.min(0).max(100) })
  .refine((l) => l.soDung <= l.soCau, "Số câu đúng nhiều hơn số câu");
/** 0 phút nghĩa là hết giờ ngay từ đầu, máy chủ cũng không nhận: coi như không đặt giới hạn. Số lẻ thì làm tròn. */
function chuanPhut<T extends Be>({ phutMoiNgay, ...b }: T): Be {
  const phut = Math.min(Math.round(phutMoiNgay ?? 0), 1440);
  return phut >= 1 ? { ...b, phutMoiNgay: phut } : b;
}
const sHoSo = sBe.extend({
  id: ma, bietDanh: z.string().min(1).max(20).refine((s) => s.trim() !== "", "Biệt danh trống"),
  conVat: z.string().min(1).max(40), phutMoiNgay: z.number().min(0).max(1440).optional(),
}).transform(chuanPhut);
const sMotBe = z.object({
  hoSo: sHoSo,
  tienDo: sTienDoNhap,
  traLoi: z.array(sTraLoi).max(TOI_DA_DONG),
  luotHoc: z.array(sLuotHoc).max(TOI_DA_DONG),
}).refine((b) => b.tienDo.beId === b.hoSo.id && b.traLoi.every((x) => x.beId === b.hoSo.id) && b.luotHoc.every((x) => x.beId === b.hoSo.id), "Dữ liệu không khớp với bé");
const sTep = z.object({
  loai: z.literal("khu-vuon-cua-em"),
  phienBan: z.literal(1),
  xuatLuc: luc,
  be: z.array(sMotBe).max(TOI_DA_BE_TEP).refine((ds) => new Set(ds.map((b) => b.hoSo.id)).size === ds.length, "Một bé xuất hiện hai lần"),
}).refine((t) => !coKiTuHong(t), "Có kí tự máy chủ không nhận");

// ---- Lúc xuất: ép dữ liệu trên máy về đúng giới hạn của tệp, để tệp xuất ra luôn nhập lại được

/** Giữ các mục đọc được, bỏ mục hỏng */
const loc = <T>(ds: unknown[], s: z.ZodType<T>): T[] => ds.flatMap((x) => { const k = s.safeParse(x); return k.success ? [k.data] : []; });
const locMuc = <T>(o: Record<string, unknown>, khoa: z.ZodType<string>, s: z.ZodType<T>): Record<string, T> =>
  Object.fromEntries(Object.entries(o).flatMap(([k, v]) => { const x = s.safeParse(v); return khoa.safeParse(k).success && x.success ? [[k, x.data]] : []; }));

/** Quá lớn thì bỏ dần thứ ít quan trọng nhất: lượt làm dở, thống kê ngày cũ, rồi mới đến lịch ôn */
function gonTienDo(t: TienDo): TienDo {
  const luot = (x: unknown) => loc([x], sLuotNhap)[0] ?? null;
  const td: TienDo = {
    ...t,
    sao: Math.min(Math.max(Math.round(t.sao), 0), TOI_DA_SO),
    bai: locMuc(t.bai, maBai, sBaiNhap), on: locMuc(t.on, khoaOnNhap, sOnNhap), ngay: locMuc(t.ngay, ngayLich, sNgayNhap),
    luot: luot(t.luot), luotCuoi: luot(t.luotCuoi), luotDo: locMuc(t.luotDo, maBai, sLuotNhap),
  };
  if (t.onXong) td.onXong = locMuc(t.onXong, khoaOnNhap, ngayLich);
  if (t.trangTri) {
    const gon = (ds: string[]) => loc(ds, mau).slice(0, 500);
    td.trangTri = { daDoi: gon(t.trangTri.daDoi), dangBay: gon(t.trangTri.dangBay) };
  }
  let co = coJsonb(td);
  const bo = (o: Record<string, unknown>, khoa: string[]) => {
    for (const k of khoa) {
      if (co <= TOI_DA_TIEN_DO) return;
      co -= coJsonb({ [k]: o[k] });
      delete o[k];
    }
  };
  bo(td.luotDo, Object.keys(td.luotDo).sort((a, b) => td.luotDo[a].batDau.localeCompare(td.luotDo[b].batDau)));
  bo(td.ngay, Object.keys(td.ngay).sort());
  bo(td.on, Object.keys(td.on));
  if (td.onXong) bo(td.onXong, Object.keys(td.onXong));
  return td;
}
const catDong = (x: TraLoiLuu) => ({ ...x, dapAnBe: x.dapAnBe.slice(0, DAI_DAP_AN), giay: Math.min(Math.max(x.giay, 0), TOI_DA_GIAY), lanThu: Math.min(Math.max(x.lanThu, 1), 100) });
const chuanHoSo = (b: Be): Be => chuanPhut({ ...b, bietDanh: b.bietDanh.trim() ? b.bietDanh : "Bé" });

/**
 * beIds để trống là xuất mọi bé trên máy. Máy dùng chung có thể còn bé của tài khoản khác:
 * màn hình phải truyền đúng các bé của nhà đang dùng.
 */
export async function xuatSaoLuu(kho: KhoDuLieu, beIds?: string[]): Promise<TepSaoLuu> {
  const be: TepSaoLuu["be"] = [];
  for (const hoSo of await kho.dsBe()) {
    if (beIds && !beIds.includes(hoSo.id)) continue;
    // Làm sạch trước khi kiểm: cắt chuỗi có thể để lại nửa cặp surrogate
    be.push(lamSach({
      hoSo: chuanHoSo(lamSach(hoSo)), // làm sạch trước: tên chỉ gồm kí tự hỏng phải được thay bằng "Bé"
      tienDo: gonTienDo(lamSach(await kho.docTienDo(hoSo.id))),
      traLoi: loc((await kho.dsTraLoi(hoSo.id)).map((x) => lamSach(catDong(x))), sTraLoi),
      luotHoc: loc(lamSach(await kho.dsLuotHoc(hoSo.id)), sLuotHoc),
    }));
  }
  return { loai: "khu-vuon-cua-em", phienBan: 1, xuatLuc: gioUtc(), be };
}

export function docSaoLuu(chuoi: string): { ok: true; gt: TepSaoLuu } | { ok: false; loi: string } {
  if (chuoi.length > TOI_DA_KI_TU) return { ok: false, loi: "Tệp quá lớn." };
  let tho: unknown;
  try { tho = JSON.parse(chuoi); } catch { return { ok: false, loi: "Tệp bị hỏng hoặc không phải tệp sao lưu." }; }
  const k = sTep.safeParse(tho);
  return k.success ? { ok: true, gt: k.data } : { ok: false, loi: "Tệp không đúng định dạng sao lưu của Khu vườn của em." };
}

/**
 * Gộp tệp vào kho trong một giao dịch, không đè: bé đã có giữ hồ sơ trên máy, tiến độ gộp bằng gopTienDo,
 * câu trả lời và lượt chỉ thêm mã chưa có. Bé mới là bé học thử chưa có chủ. Bé đang chờ xoá trên máy chủ thì bỏ qua (mã nằm trong boQua).
 * Bé trong tệp khác mã nhưng trùng cả tên và hình với bé đang có: cùng lớp và bé đó chưa thuộc tài khoản thì gộp vào bé đang có,
 * còn lại bỏ qua (mã nằm trong boQua, lý do trong lyDo).
 * Tệp sai thì ném lỗi và không ghi gì. Nhập xong màn hình phải đọc lại tiến độ từ kho, không ghi đè bằng bản đang giữ.
 */
export async function nhapSaoLuu(kho: KhoDuLieu, tep: TepSaoLuu): Promise<{ beMoi: number; beGop: number; traLoiThem: number; luotThem: number; boQua: string[]; lyDo?: Record<string, string> }> {
  const { be } = sTep.parse(tep);
  const choXoa = new Set((await kho.docCaiDat("beXoaCho"))?.split(",") ?? []);
  const dangCo = await kho.dsBe();
  const daCo = new Set(dangCo.map((b) => b.id));
  const boQua: string[] = [], lyDo: Record<string, string> = {};
  const nhan: typeof be = [];
  let soBe = dangCo.length;
  for (const b of be) {
    if (choXoa.has(b.hoSo.id)) { boQua.push(b.hoSo.id); continue; }
    const trung = daCo.has(b.hoSo.id) ? [] : dangCo.filter((x) => trungTenHinh(x, b.hoSo));
    if (!trung.length) {
      if (!daCo.has(b.hoSo.id) && soBe++ >= TOI_DA_BE) { boQua.push(b.hoSo.id); lyDo[b.hoSo.id] = `Mỗi máy có tối đa ${TOI_DA_BE} bé. Xoá bớt một bé rồi nhập lại.`; continue; }
      nhan.push(b); continue;
    }
    let dich: Be | undefined;
    for (const x of trung) if (x.lop === b.hoSo.lop && !(await kho.docCaiDat(`beChu:${x.id}`))) { dich = x; break; }
    if (!dich) {
      boQua.push(b.hoSo.id);
      lyDo[b.hoSo.id] = trung.some((x) => x.lop === b.hoSo.lop)
        ? "Máy đã có bé cùng tên và hình thuộc tài khoản, nên không nhập thêm."
        : "Máy đã có bé cùng tên và hình nhưng khác lớp, nên không nhập thêm.";
      continue;
    }
    const beId = dich.id;
    nhan.push({ hoSo: dich, tienDo: { ...b.tienDo, beId }, traLoi: b.traLoi.map((x) => ({ ...x, beId })), luotHoc: b.luotHoc.map((x) => ({ ...x, beId })) });
  }
  // Hai bé trong tệp có thể cùng gộp vào một bé: gộp tiến độ trước, ghiNhieu chỉ nhận một bản mỗi bé
  const tienDo = new Map<string, TienDo>();
  for (const b of nhan) { const cu = tienDo.get(b.tienDo.beId); tienDo.set(b.tienDo.beId, cu ? gopTienDo(cu, b.tienDo) : b.tienDo); }
  const them = await kho.ghiNhieu({
    be: nhan.map((b) => b.hoSo),
    tienDo: [...tienDo.values()],
    traLoi: nhan.flatMap((b) => b.traLoi),
    luotHoc: nhan.flatMap((b) => b.luotHoc),
  });
  // Cờ cũ còn sót của mã này (chủ, chờ gửi, con trỏ kéo về) không được gắn vào bé mới nhập. Chỉ xoá khi đã ghi được.
  for (const b of nhan) if (!daCo.has(b.hoSo.id)) for (const k of ["beChu", "beCho", "conTro", "tdGui"]) await kho.luuCaiDat(`${k}:${b.hoSo.id}`, "");
  return { beMoi: them.be, beGop: nhan.length - them.be, traLoiThem: them.traLoi, luotThem: them.luotHoc, boQua, ...(Object.keys(lyDo).length ? { lyDo } : {}) };
}
