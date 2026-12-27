/**
 * Đề kiểm tra TỰ LUYỆN (C9b): theo chủ đề, giữa kì, cuối kì. Không phải đề chính thức.
 * Đề chỉ lưu "công thức" của từng câu (bài, mức, mẫu, hạt giống) nên dựng lại được đúng câu đó.
 */
import { z } from "zod";
import type { CauHoi, Lop, MucDo, TraLoi } from "../kieu";
import { gioUtc, maMoi, type Luot, type TienDo, type TraLoiLuu } from "../luu-tru/kieu-luu";
import { baiCuaLop, chuDeCuaLop, type Mon } from "../noi-dung";
import { May } from "../toan/cong-cu";
import { cham, traLoiDeLuu } from "./cham";
import { ngayCua } from "./lich-on";
import { GIAY_TOI_DA, dauVet, dungCau, ghiTraLoi, luotHopLe } from "./luot";
import { NGUON } from "./nguon";

/** "bai": đề 10 câu cho đúng một bài (chuDe giữ mã bài). "nhanh": 10 câu trộn mọi bài của môn. Hai loại này có cho cả 6 môn. */
export type LoaiDe = "chu-de" | "giua-ki" | "cuoi-ki" | "nhanh" | "bai" | "dau-vao";
/** Bài kiểm tra đầu vào (C9d): 10 câu xem bé nên bắt đầu từ đâu. Chỉ có ở hai môn đủ bài xếp theo thứ tự. */
export const MON_DAU_VAO = ["toan", "tieng-viet"] as const satisfies readonly Mon[];
const SO_CAU_LOP_DUOI = 4;
export const MON_CO_DE = ["toan", "tieng-viet", "tieng-anh", "tu-nhien-xa-hoi", "khoa-hoc", "tin-hoc"] as const satisfies readonly Mon[];
/** Môn đủ bài để ra thêm đề theo chủ đề, giữa kì, cuối kì: cả sáu môn từ đợt thêm bài 26/12/2026 */
export const MON_DE_DAY_DU: readonly Mon[] = MON_CO_DE;
export const loaiDeCuaMon = (mon: Mon): LoaiDe[] => (MON_DE_DAY_DU.includes(mon) ? ["nhanh", "bai", "chu-de", "giua-ki", "cuoi-ki"] : ["nhanh", "bai"]);
export type MonDe = (typeof MON_CO_DE)[number];

export const soCauDe = (lop: Lop, loai: LoaiDe) => (loai === "nhanh" || loai === "bai" || loai === "dau-vao" ? 10 : loai === "chu-de" ? (lop <= 2 ? 10 : 15) : lop <= 2 ? 15 : 20);
/** Khoảng một phút rưỡi mỗi câu, làm tròn lên bội của 5 */
export const soPhutDe = (soCau: number) => Math.ceil((soCau * 1.5) / 5) * 5;

/** Rải đều n bài trên cả danh sách, luôn giữ thứ tự */
const raiDeu = (ds: string[], n: number) => (ds.length <= n ? ds : Array.from({ length: n }, (_, i) => ds[Math.floor(((i + 0.5) * ds.length) / n)]));
/** Lớp 1: 10 câu của lớp 1. Lớp 2 trở lên: 4 câu của lớp dưới để tìm chỗ hổng cũ, 6 câu của lớp đang học. */
function baiDauVao(lop: Lop, mon: Mon): string[] {
  const cua = (l: Lop) => baiCuaLop(l, mon).map((b) => b.ma).filter((ma) => NGUON[ma]).sort();
  const duoi = lop > 1 ? raiDeu(cua((lop - 1) as Lop), SO_CAU_LOP_DUOI) : [];
  return [...duoi, ...raiDeu(cua(lop), 10 - duoi.length)];
}

/** Bài nằm trong đề. Giữa kì là nửa đầu chương trình của lớp (theo thứ tự mã bài), cuối kì là cả năm. */
export function baiCuaDe(lop: Lop, mon: MonDe, loai: LoaiDe, chuDe?: string): string[] {
  if (loai === "bai") return chuDe && NGUON[chuDe] && baiCuaLop(lop, mon).some((b) => b.ma === chuDe) ? [chuDe] : [];
  if (loai === "dau-vao") return baiDauVao(lop, mon);
  if (loai === "nhanh") return baiCuaLop(lop, mon).map((b) => b.ma).filter((ma) => NGUON[ma]).sort();
  if (loai === "chu-de") return (chuDeCuaLop(lop, mon).find((c) => c.ten === chuDe)?.bai ?? []).map((b) => b.ma).filter((ma) => NGUON[ma]);
  const ds = baiCuaLop(lop, mon).map((b) => b.ma).filter((ma) => NGUON[ma]).sort();
  return loai === "giua-ki" ? ds.slice(0, Math.ceil(ds.length / 2)) : ds;
}

export const tenDe = (loai: LoaiDe, chuDe?: string) => (loai === "dau-vao" ? "Bài kiểm tra đầu vào" : loai === "nhanh" ? "Đề nhanh 10 câu" : loai === "bai" ? `Đề theo bài ${chuDe}` : loai === "chu-de" ? `Chủ đề: ${chuDe}` : loai === "giua-ki" ? "Đề giữa kì" : "Đề cuối kì");

const sMucDo = z.union([z.literal(1), z.literal(2), z.literal(3)]);
const sDe = z.object({
  id: z.string(),
  lop: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  mon: z.enum(MON_CO_DE),
  loai: z.enum(["chu-de", "giua-ki", "cuoi-ki", "nhanh", "bai", "dau-vao"]),
  chuDe: z.string().optional(),
  /** bỏ trống là đề có cả hai hình thức */
  hinhThuc: z.enum(["trac-nghiem", "tu-luan"]).optional(),
  cau: z.array(z.object({ maBai: z.string(), mucDo: sMucDo, mau: z.string(), hat: z.number() })).min(1),
  traLoi: z.array(z.union([z.string(), z.boolean(), z.array(z.string()), z.object({ gio: z.number(), phut: z.number() })]).nullable()),
  /** số giây bé nhìn từng câu */
  giay: z.array(z.number()),
  viTri: z.number().int().min(0),
  tinhGio: z.boolean(),
  daNop: z.boolean(),
  /** số giây của đề đã cộng vào giờ học trong ngày */
  daCong: z.number().optional(),
});
export type De = z.infer<typeof sDe>;

const TU_LUAN = new Set<CauHoi["dang"]>(["giai-toan", "viet-cau"]);
/** Số câu tự luận ít nhất trong đề giữa kì, cuối kì, khi các bài của đề có dạng này */
export const SO_TU_LUAN = 2;
/** Đổi vài câu thành tự luận cho giống đề thật. Đổi câu cùng bài nếu có, không thì câu cùng mức, để đề vẫn chia đều bài và mức độ. */
function themTuLuan(cau: De["cau"], bai: string[], r: May, daCo: Set<string>) {
  const laTuLuan = (c: De["cau"][number]) => TU_LUAN.has(dungCau(c).dang);
  let con = SO_TU_LUAN - cau.filter(laTuLuan).length;
  if (con <= 0) return;
  const ung = bai.flatMap((maBai) => {
    const bo = NGUON[maBai];
    if (bo.hatCo) return bo.hatCo().map((hat) => ({ hat, c: bo.sinhDe(hat, 1) })).filter((x) => TU_LUAN.has(x.c.dang)).map((x) => ({ maBai, mucDo: x.c.mucDo, mau: x.c.mau, hat: x.hat }));
    return ([1, 2, 3] as const).flatMap((mucDo) => Object.keys(bo.mau[mucDo]).filter((mau) => TU_LUAN.has(bo.sinhDe(1, mucDo, mau).dang)).map((mau) => ({ maBai, mucDo, mau, hat: r.so(1, 900_000) })));
  });
  for (const u of r.xao(ung)) {
    if (con <= 0) break;
    const vet = dauVet(dungCau(u));
    if (daCo.has(vet)) continue;
    const doi = [(c: De["cau"][number]) => c.maBai === u.maBai && c.mucDo === u.mucDo, (c: De["cau"][number]) => c.mucDo === u.mucDo]
      .map((hop) => cau.findIndex((c) => hop(c) && !laTuLuan(c))).find((i) => i >= 0);
    if (doi === undefined) continue;
    cau[doi] = u; daCo.add(vet); con--;
  }
}

export type HinhThuc = NonNullable<De["hinhThuc"]>;
/** Trắc nghiệm là câu chỉ cần chọn, nối, sắp xếp. Tự luận là câu bé tự viết ra đáp số, chữ, câu hay lời giải. */
const DANG_VIET = new Set<CauHoi["dang"]>(["dien-so", "dien-tu", "giai-toan", "viet-cau"]);
const dungHinhThuc = (c: CauHoi, ht: HinhThuc) => DANG_VIET.has(c.dang) === (ht === "tu-luan");
/** Ít câu hơn mức này thì không mở đề theo hình thức đó */
export const SO_CAU_IT_NHAT = 5;
/** Các câu đúng hình thức của một bài ở một mức, không trùng nhau */
function cauTheoHinhThuc(maBai: string, mucDo: MucDo, ht: HinhThuc, r: May, can: number): De["cau"] {
  const bo = NGUON[maBai], daCo = new Set<string>(), ra: De["cau"] = [];
  const them = (hat: number, mau?: string) => {
    const c = bo.sinhDe(hat, mucDo, mau);
    if (c.mucDo !== mucDo || !dungHinhThuc(c, ht) || daCo.has(dauVet(c))) return;
    daCo.add(dauVet(c)); ra.push({ maBai, mucDo, mau: c.mau, hat });
  };
  if (bo.hatCo) for (const hat of r.xao(bo.hatCo(mucDo))) them(hat);
  else {
    // Một mẫu có thể ra cả câu chọn lẫn câu điền tuỳ hạt, nên thử mọi mẫu rồi lọc theo từng câu
    const cacMau = Object.keys(bo.mau[mucDo]);
    for (let k = 0; k < cacMau.length * Math.max(can, 8) * 2 && ra.length < can; k++) them(r.so(1, 900_000), cacMau[k % cacMau.length]);
  }
  return ra.slice(0, can);
}
/** Đề một hình thức: chia đều bài, giữ tỉ lệ dễ, vừa, khó khi còn câu; hết câu mức đó thì lấy mức khác */
function cauMotHinhThuc(bai: string[], muc: MucDo[], ht: HinhThuc, r: May): De["cau"] {
  const kho = new Map(bai.map((maBai) => [maBai, ([1, 2, 3] as const).map((m) => cauTheoHinhThuc(maBai, m, ht, r, muc.length))]));
  const thu: string[] = [], ra: De["cau"] = [], daCo = new Set<string>();
  /** Lấy câu kế tiếp chưa có trong đề: hai mức hay hai bài có thể ra cùng một câu */
  const lay = (ds: De["cau"]) => { while (ds.length) { const c = ds.shift()!, vet = dauVet(dungCau(c)); if (!daCo.has(vet)) { daCo.add(vet); return c; } } };
  while (thu.length < muc.length) thu.push(...r.xao(bai));
  muc.forEach((mucDo, i) => {
    const ds = [...thu.slice(i), ...bai];
    for (const m of [mucDo, 2, 1, 3] as const) for (const ma of ds) {
      const c = lay(kho.get(ma)![m - 1]);
      if (c) { ra.push(c); return; }
    }
  });
  return ra;
}
/** Các bài này có đủ câu để ra một đề theo hình thức đó không */
export function coHinhThuc(bai: string[], ht: HinhThuc): boolean {
  const r = new May("co-hinh-thuc", 1_000_000);
  let n = 0;
  return bai.some((ma) => ([1, 2, 3] as const).some((m) => (n += cauTheoHinhThuc(ma, m, ht, r, SO_CAU_IT_NHAT).length) >= SO_CAU_IT_NHAT));
}

/** Mỗi bài một câu, theo thứ tự chương trình; ít bài hơn số câu thì quay lại từ đầu. Câu mức vừa, trả lời nhanh: bỏ tự luận, bỏ câu phải đọc bài dài khi bài đó còn câu khác. */
function cauDauVao(bai: string[], n: number, hat: number, r: May): De["cau"] {
  const daCo = new Set<string>();
  const cau = Array.from({ length: n }, (_, i) => {
    const maBai = bai[i % bai.length], bo = NGUON[maBai], mucDo: MucDo = i % 3 === 0 ? 1 : 2;
    const ung = bo.hatCo ? [...r.xao(bo.hatCo(mucDo)), ...r.xao(bo.hatCo())] : Array.from({ length: 60 }, (_, k) => hat + i * 100 + k);
    const kem = (h: number) => { const c = bo.sinhDe(h, mucDo); return (daCo.has(dauVet(c)) ? 4 : 0) + (TU_LUAN.has(c.dang) ? 2 : 0) + (c.baiDoc ? 1 : 0); };
    const chon = ung.find((h) => kem(h) === 0) ?? [...ung].sort((a, b) => kem(a) - kem(b))[0];
    const c = bo.sinhDe(chon, mucDo);
    daCo.add(dauVet(c));
    return { maBai, mucDo: c.mucDo, mau: c.mau, hat: chon };
  });
  return cau.sort((a, b) => bai.indexOf(a.maBai) - bai.indexOf(b.maBai));
}

/** Bài bé làm chưa đúng hoặc bỏ trống trong bài đầu vào, lớp dưới trước rồi theo thứ tự chương trình. Bài đầu tiên là nơi nên bắt đầu. */
export function baiHongCuaDe(d: De): string[] {
  const sai = new Set(chamDe(d).flatMap((k, i) => (k.dung ? [] : [d.cau[i].maBai])));
  return [...sai].sort((a, b) => Number(a[1]) - Number(b[1]) || a.localeCompare(b));
}

export function taoDe(lop: Lop, mon: MonDe, loai: LoaiDe, hat: number, tinhGio: boolean, chuDe?: string, hinhThuc?: HinhThuc): De {
  const bai = baiCuaDe(lop, mon, loai, chuDe);
  if (!bai.length) throw new Error("Không có bài nào cho đề này");
  // Môn soạn sẵn mà chủ đề còn ít câu thì ra đề ngắn hơn, không lặp câu
  const coSan = bai.every((ma) => NGUON[ma].hatCo) ? bai.reduce((t, ma) => t + NGUON[ma].hatCo!().length, 0) : Infinity;
  const n = loai === "dau-vao" ? soCauDe(lop, loai) : Math.min(soCauDe(lop, loai), coSan), r = new May(`de:${hat}`, 1_000_000);
  if (loai === "dau-vao") return { id: maMoi(), lop, mon, loai, cau: cauDauVao(bai, n, hat, r), traLoi: Array(n).fill(null), giay: Array(n).fill(0), viTri: 0, tinhGio: false, daNop: false };
  // Khoảng 40% dễ, 40% vừa, 20% khó; xếp từ dễ đến khó
  const de = Math.round(n * 0.4), kho = Math.round(n * 0.2);
  const muc = Array.from({ length: n }, (_, i): MucDo => (i < de ? 1 : i < n - kho ? 2 : 3));
  // Chia đều các bài: hết một vòng mới lặp lại bài
  const thu: string[] = [];
  while (thu.length < n) thu.push(...r.xao(bai));
  if (hinhThuc) {
    const cau = cauMotHinhThuc(bai, muc, hinhThuc, r);
    if (!cau.length) throw new Error("Không có câu nào đúng hình thức này");
    cau.sort((a, b) => a.mucDo - b.mucDo);
    return { id: maMoi(), lop, mon, loai, chuDe, hinhThuc, cau, traLoi: cau.map(() => null), giay: cau.map(() => 0), viTri: 0, tinhGio, daNop: false };
  }
  const daCo = new Set<string>();
  let h = hat;
  const cau = muc.map((mucDo, i) => {
    const maBai = thu[i], bo = NGUON[maBai];
    let c: CauHoi, hatDung: number;
    if (bo.hatCo) {
      const ung = [...r.xao(bo.hatCo(mucDo)), ...r.xao(bo.hatCo())];
      hatDung = ung.find((x) => !daCo.has(dauVet(bo.sinhDe(x, mucDo)))) ?? ung[0];
      c = bo.sinhDe(hatDung, mucDo);
    } else {
      c = bo.sinhDe(++h, mucDo);
      for (let k = 0; k < 80 && daCo.has(dauVet(c)); k++) c = bo.sinhDe(++h, mucDo);
      hatDung = h;
    }
    daCo.add(dauVet(c));
    return { maBai, mucDo: c.mucDo, mau: c.mau, hat: hatDung };
  });
  if (loai === "giua-ki" || loai === "cuoi-ki") themTuLuan(cau, bai, r, daCo);
  // Đề chủ đề, nhanh, theo bài: xếp từ dễ đến khó. Đề giữa kì và cuối kì giống đề thật: câu của mọi bài, mọi mức trộn lẫn, không xếp theo độ khó.
  if (loai === "giua-ki" || loai === "cuoi-ki") { const tron = r.xao(cau); cau.splice(0, cau.length, ...tron); }
  else cau.sort((a, b) => a.mucDo - b.mucDo);
  return { id: maMoi(), lop, mon, loai, chuDe, cau, traLoi: cau.map(() => null), giay: cau.map(() => 0), viTri: 0, tinhGio, daNop: false };
}

export const cacCau = (d: De): CauHoi[] => d.cau.map(dungCau);

/** Đã trả lời đủ (nối hết, xếp hết, gõ ra số). Cùng nghĩa với daDu của màn làm bài. */
export function daTraLoi(c: CauHoi, x: TraLoi | null): x is TraLoi {
  if (x === null) return false;
  if (c.dang === "noi") return Array.isArray(x) && x.every(Boolean);
  if (c.dang === "sap-xep") return Array.isArray(x) && x.length === c.luaChon.length;
  if (c.dang === "dien-tu" || c.dang === "viet-cau") return !!String(x).trim();
  if (c.dang === "giai-toan") return Array.isArray(x) && !!x[x.length - 1]?.trim() && x.slice(0, -1).some((d) => d.trim());
  if (c.dang !== "dien-so") return true;
  return c.kieuSo === "phan-so" ? /^\d+\/\d+$/.test(String(x)) : /\d/.test(String(x));
}

export function chamDe(d: De) {
  return cacCau(d).map((cau, i) => {
    const x = d.traLoi[i], co = daTraLoi(cau, x);
    return { cau, traLoi: x, co, dung: co && cham(cau, x) };
  });
}

/** Giờ học của đề, mỗi câu tối đa GIAY_TOI_DA như lượt học */
export const giayHoc = (d: De) => d.giay.reduce((t, g) => t + Math.min(g, GIAY_TOI_DA), 0);

/** Cộng phần giờ chưa cộng của đề vào giờ học trong ngày, kể cả khi chưa nộp. Nơi gọi ghi lại `daCong = giayHoc(d)`. */
export function congGioDe(td: TienDo, d: De, luc = new Date()): TienDo {
  const them = giayHoc(d) - (d.daCong ?? 0);
  if (them <= 0) return td;
  const homNay = ngayCua(luc), ng = td.ngay[homNay] ?? { soCau: 0, giay: 0 };
  return { ...td, ngay: { ...td.ngay, [homNay]: { ...ng, giay: ng.giay + them } } };
}

/**
 * Tính kết quả vào phần ôn tập bằng đúng hàm của lượt học (lịch ôn, sao, số câu trong ngày).
 * Lượt đang dở của bé và trạng thái "Vững" của bài giữ nguyên. Câu bỏ trống không ghi.
 */
export function ghiKetQuaDe(td: TienDo, d: De, luc = new Date()): TienDo {
  const ket = chamDe(d).map((k, i) => ({ ...k, i })).filter((k) => k.co);
  if (!ket.length) return congGioDe(td, d, luc);
  const tam: Luot = { id: d.id, maBai: d.cau[0].maBai, batDau: gioUtc(luc), cau: ket.map((k) => ({ ...d.cau[k.i], vai: "bai-nay" })), ketQua: [], viTri: 0, daSai: 0, hatTuongTu: null, xongCau: false };
  let t: TienDo = { ...td, luot: tam };
  ket.forEach((k, n) => {
    t = ghiTraLoi(t, k.dung, d.giay[k.i], luc);
    t = { ...t, luot: { ...t.luot!, viTri: n + 1, daSai: 0 } };
  });
  // Giờ học tính theo cả đề, trừ phần đã cộng lúc đang làm: không lấy phần ghiTraLoi vừa cộng từng câu
  const homNay = ngayCua(luc), coGio = congGioDe(td, d, luc).ngay[homNay]?.giay ?? 0;
  return { ...t, ngay: { ...t.ngay, [homNay]: { ...t.ngay[homNay], giay: coGio } }, luot: td.luot };
}

/** Từng dòng trả lời để lưu lâu dài (báo cáo phụ huynh, đồng bộ) */
export function dongTraLoi(d: De, luc = new Date()): Omit<TraLoiLuu, "beId" | "id">[] {
  return chamDe(d).flatMap((k, i) => k.co ? [{
    luotId: d.id, maBai: d.cau[i].maBai, mau: d.cau[i].mau, mucDo: d.cau[i].mucDo, hatGiong: d.cau[i].hat, tuongTu: false,
    dapAnBe: traLoiDeLuu(k.cau, k.traLoi!), dung: k.dung, lanThu: 1,
    luc: gioUtc(luc), ngay: ngayCua(luc), giay: Math.round(d.giay[i]),
  }] : []);
}

/* Giữ đề đang làm qua lần tải lại trang. Chỉ là bản nháp của thẻ trình duyệt này (đóng thẻ là mất), không phải tiến độ học. */
const khoa = (beId: string) => `de-kiem-tra:${beId}`;
const KHOA_DA_NOP = "de-kiem-tra-da-nop";
/**
 * Nhân đôi thẻ trình duyệt thì hai thẻ cùng giữ một đề: chỉ lần nộp đầu được tính sao và ôn tập.
 * Trả false khi đề này đã nộp rồi. Chỉ nhớ mã của 20 đề gần nhất.
 */
export function giuQuyenNop(id: string): boolean {
  try {
    const ds: unknown = JSON.parse(localStorage.getItem(KHOA_DA_NOP) ?? "[]");
    const cu = Array.isArray(ds) ? ds : [];
    if (cu.includes(id)) return false;
    localStorage.setItem(KHOA_DA_NOP, JSON.stringify([...cu, id].slice(-20)));
  } catch { /* không nhớ được thì vẫn tính */ }
  return true;
}
export function docDeDo(chu: string | null, lop: Lop): De | null {
  try {
    const d = sDe.parse(JSON.parse(chu ?? ""));
    const n = d.cau.length;
    const hop = d.lop === lop && d.traLoi.length === n && d.giay.length === n && d.viTri < n
      && luotHopLe({ viTri: 0, cau: d.cau } as unknown as Luot);
    return hop ? d : null;
  } catch { return null; }
}
export function docNhap(beId: string, lop: Lop): De | null {
  try { return docDeDo(sessionStorage.getItem(khoa(beId)), lop); } catch { return null; }
}
export function ghiNhap(beId: string, d: De) {
  try { sessionStorage.setItem(khoa(beId), JSON.stringify(d)); } catch { /* không giữ được thì tải lại trang là mất đề */ }
}
