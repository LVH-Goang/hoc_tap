/** Phần tính của các công cụ (C9b): không đụng tới màn hình nên test được. Phạm vi theo lớp lấy từ B1. */
import type { Lop } from "../kieu";
import { tp, vs } from "../toan/cong-cu";

export type MaCongCu = "dong-ho" | "tia-so" | "bang-nhan" | "hinh-hoc" | "so-tay" | "tap-viet";

/** Lớp 1 chưa học phép nhân nên không hiện bảng nhân (C8: ẩn mục chưa học, không để nút "sắp có"). Tập viết chỉ cho lớp 1, 2. */
export const congCuCuaLop = (lop: Lop): MaCongCu[] =>
  (["dong-ho", "tia-so", "bang-nhan", "hinh-hoc", "so-tay", "tap-viet"] as const).filter((m) => (m !== "bang-nhan" || lop >= 2) && (m !== "tap-viet" || lop <= 2));

/* ---- Đồng hồ: thời điểm là số phút từ 12 giờ, 0..719 ---- */
/** Số phút kim phút được dừng: lớp 1 giờ đúng, lớp 2 kim phút chỉ số 12, 3, 6; lớp 3 trở lên từng phút */
export const phutDuocPhep = (lop: Lop): number[] => (lop === 1 ? [0] : lop === 2 ? [0, 15, 30] : Array.from({ length: 60 }, (_, i) => i));
export const quayVong = (t: number) => ((t % 720) + 720) % 720;
export const gio12 = (t: number) => Math.floor(quayVong(t) / 60) || 12;
export const phutCua = (t: number) => quayVong(t) % 60;
/**
 * Kéo kim phút: `tho` là giờ thô (từng phút) đi theo đầu ngón tay, `phut` là phút đang trỏ tới.
 * Kim đi đường ngắn nhất, đúng nửa vòng thì tính là quay tới. Qua số 12 thì giờ đổi theo.
 */
export function keoPhut(tho: number, phut: number): number {
  let lech = (((phut - phutCua(tho)) % 60) + 60) % 60;
  if (lech > 30) lech -= 60;
  return quayVong(tho + lech);
}
/** Mốc được phép gần giờ thô nhất, kể cả số 12 của giờ sau */
export function lamTronGio(tho: number, lop: Lop): number {
  const p = phutCua(tho);
  return quayVong(tho - p + [...phutDuocPhep(lop), 60].reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a)));
}
/** Xoay kim phút tới `phut` từ giờ `t`, như đồng hồ thật */
export const xoayPhut = (t: number, phut: number, lop: Lop) => lamTronGio(keoPhut(t, phut), lop);
/** Đặt kim giờ vào giờ `gio` (1..12), giữ nguyên phút */
export const datGio = (t: number, gio: number) => quayVong((gio % 12) * 60 + phutCua(t));
/** Bấm nút tới, lui của kim phút: nhảy sang mốc được phép kế tiếp */
export function buocPhut(t: number, chieu: 1 | -1, lop: Lop): number {
  if (lop === 1) return t;
  const ds = phutDuocPhep(lop), p = phutCua(t);
  if (lop === 2) {
    const sau = chieu > 0 ? ds.find((x) => x > p) ?? 60 : [...ds].reverse().find((x) => x < p) ?? ds[ds.length - 1] - 60;
    return quayVong(t + sau - p);
  }
  // Lớp 3 trở lên: về mốc 5 phút kế tiếp, để từ giờ lẻ phút vẫn đặt được giờ đố
  const moc = chieu > 0 ? Math.floor(p / 5) * 5 + 5 : Math.ceil(p / 5) * 5 - 5;
  return quayVong(t + moc - p);
}
export function docGio(t: number): string {
  const g = gio12(t), p = phutCua(t);
  return p === 0 ? `${g} giờ` : p === 30 ? `${g} giờ rưỡi` : `${g} giờ ${p} phút`;
}
/** Giờ đố bé, khác giờ đang chỉ. Lớp 3 trở lên đố theo bước 5 phút. */
export function gioDo(t: number, lop: Lop, ngauNhien: () => number = Math.random): number {
  const phut = lop <= 2 ? phutDuocPhep(lop) : Array.from({ length: 12 }, (_, i) => i * 5);
  const moi = Math.floor(ngauNhien() * 12) * 60 + phut[Math.floor(ngauNhien() * phut.length)];
  return moi === quayVong(t) ? quayVong(moi + 60) : moi;
}

/* ---- Tia số: mọi giá trị là số nguyên đã nhân `10^le` ---- */
export interface KhoangTia { ma: string; ten: string; buoc: number; toiDa: number; le: number }
const k = (buoc: number, toiDa: number, le = 0): KhoangTia => ({ ma: `${buoc}/${le}`, ten: le ? tp(buoc, le) : vs(buoc), buoc, toiDa, le });
/** Bước nhảy được chọn theo lớp. Lớp 5 thêm số thập phân. */
export const khoangCuaLop = (lop: Lop): KhoangTia[] => ({
  1: [k(1, 100), k(10, 100)],
  2: [k(1, 1000), k(10, 1000), k(100, 1000)],
  3: [k(1, 100_000), k(100, 100_000), k(1000, 100_000), k(10_000, 100_000)],
  4: [k(1, 10_000_000), k(1000, 10_000_000), k(100_000, 10_000_000), k(1_000_000, 10_000_000)],
  5: [k(1, 1000, 1), k(10, 1000, 1), k(1, 10_000, 2)],
})[lop];
export const vietSo = (n: number, le: number) => (le ? tp(n, le) : vs(n));
export const kepGiaTri = (n: number, kh: KhoangTia) => Math.min(kh.toiDa, Math.max(0, Math.round(n / kh.buoc) * kh.buoc));
/** Đổi bước nhảy: giữ nguyên giá trị, đổi đơn vị khi số chữ số thập phân khác nhau */
export const doiKhoangTia = (n: number, tu: KhoangTia, den: KhoangTia) => kepGiaTri(n * 10 ** (den.le - tu.le), den);
/** Đoạn tia đang nhìn: 10 bước, chứa giá trị đang chọn */
export function dauDoan(n: number, kh: KhoangTia): number {
  const doan = kh.buoc * 10;
  return Math.max(0, Math.min(kh.toiDa - doan, Math.floor(n / doan) * doan));
}

/* ---- Bảng nhân ---- */
/** Lớp 2 chỉ bảng 2 và 5; lớp 3 trở lên từ 2 đến 9 */
export const bangCuaLop = (lop: Lop): number[] => (lop === 1 ? [] : lop === 2 ? [2, 5] : [2, 3, 4, 5, 6, 7, 8, 9]);

/* ---- Hình học ---- */
export type CheDoHinh = "nhan-hinh" | "goc" | "dien-tich";
export const cheDoCuaLop = (lop: Lop): CheDoHinh[] => (lop <= 2 ? ["nhan-hinh"] : ["dien-tich", "goc", "nhan-hinh"]);
export type HinhDo = "chu-nhat" | "vuong" | "tam-giac" | "thang" | "tron";
/** Diện tích tam giác, hình thang, hình tròn học ở lớp 5 */
export const hinhDoCuaLop = (lop: Lop): HinhDo[] => (lop < 3 ? [] : lop < 5 ? ["chu-nhat", "vuong"] : ["chu-nhat", "vuong", "tam-giac", "thang", "tron"]);

export interface KichThuoc { a: number; b: number; h: number }
/** Đổi một số đo. Chiều dài luôn hơn chiều rộng, đáy lớn luôn hơn đáy bé. */
export function datKichThuoc(hinh: HinhDo, cu: KichThuoc, k: keyof KichThuoc, v: number): KichThuoc {
  const moi = { ...cu, [k]: v };
  if ((hinh === "chu-nhat" || hinh === "thang") && moi.b >= moi.a) {
    if (k === "a") moi.b = moi.a - 1; else moi.a = moi.b + 1;
  }
  return moi;
}
export interface KetQuaHinh { chuVi?: string; dienTich: string }
/** Công thức có thay số. Đơn vị cm; hình tròn dùng 3,14 (B1, T5-09) và `a` là bán kính. */
export function tinhHinh(hinh: HinhDo, { a, b, h }: KichThuoc): KetQuaHinh {
  switch (hinh) {
    case "chu-nhat": return { chuVi: `(${a} + ${b}) × 2 = ${vs((a + b) * 2)} cm`, dienTich: `${a} × ${b} = ${vs(a * b)} cm²` };
    case "vuong": return { chuVi: `${a} × 4 = ${vs(a * 4)} cm`, dienTich: `${a} × ${a} = ${vs(a * a)} cm²` };
    case "tam-giac": return { dienTich: `${a} × ${h} : 2 = ${tp(a * h * 5, 1)} cm²` };
    case "thang": return { dienTich: `(${a} + ${b}) × ${h} : 2 = ${tp((a + b) * h * 5, 1)} cm²` };
    case "tron": return { chuVi: `${a} × 2 × 3,14 = ${tp(a * 2 * 314, 2)} cm`, dienTich: `${a} × ${a} × 3,14 = ${tp(a * a * 314, 2)} cm²` };
  }
}
export function tenGoc(do_: number): "nhọn" | "vuông" | "tù" | "bẹt" {
  return do_ < 90 ? "nhọn" : do_ === 90 ? "vuông" : do_ < 180 ? "tù" : "bẹt";
}

/* ---- Sổ tay ---- */
export interface MucSo { id: string; lop: number; loai: "cong-thuc" | "tu"; ten: string; noiDung: string; viDu?: string; trangThai: "cho-duyet" | "da-duyet" }
/** Bỏ dấu để gõ "chu vi" hay "cho" đều tìm được */
export const boDau = (s: string) => s.toLocaleLowerCase("vi").normalize("NFD").replace(/\p{Mn}/gu, "").replace(/đ/g, "d");
export function locSoTay(ds: MucSo[], lop: number, loai: MucSo["loai"] | "tat-ca", tim: string): MucSo[] {
  const t = boDau(tim.trim());
  return ds.filter((m) => m.lop === lop && (loai === "tat-ca" || m.loai === loai) && (!t || boDau(`${m.ten} ${m.noiDung} ${m.viDu ?? ""}`).includes(t)));
}
