/**
 * Đề do chủ dự án nhập bằng JSON: đọc, kiểm lỗi và tự chia thành từng đề theo môn và lớp.
 * Đề nhập là bài làm thử riêng: không ghi vào tiến độ, ôn tập hay sao của bé.
 */
import { sCauHoi, type CauHoi, type Lop } from "../kieu";
import type { Mon } from "../noi-dung";
import { chamVietCau } from "./cham-tu-luan";

export interface DeNhap { ten: string; mon: Mon; lop: Lop; cau: CauHoi[] }
export interface KetQuaNhap { de: DeNhap[]; loi: string[] }

/** Giới hạn một lần nhập, máy chủ cũng phải chặn đúng các số này */
export const CAU_TOI_DA_MOI_DE = 100;
export const CHU_TOI_DA_TEP = 1_000_000;

/** Người nhập viết tên môn kiểu nào trong danh sách này cũng nhận */
const MON_NHAN: Record<string, Mon> = {
  "toan": "toan", "toán": "toan",
  "tieng-viet": "tieng-viet", "tiếng việt": "tieng-viet",
  "tieng-anh": "tieng-anh", "tiếng anh": "tieng-anh",
  "tu-nhien-xa-hoi": "tu-nhien-xa-hoi", "tự nhiên và xã hội": "tu-nhien-xa-hoi",
  "khoa-hoc": "khoa-hoc", "khoa học": "khoa-hoc",
  "tin-hoc": "tin-hoc", "tin học": "tin-hoc",
};
const CHU_MON: Record<Mon, string> = { "toan": "T", "tieng-viet": "V", "tieng-anh": "A", "tu-nhien-xa-hoi": "X", "khoa-hoc": "K", "tin-hoc": "C" };

export const MAU_JSON = `{
  "tenDe": "Ôn tập cuối học kì 1",
  "cau": [
    { "mon": "Toán", "lop": 3, "dang": "trac-nghiem", "cauHoi": "6 × 7 bằng bao nhiêu?", "luaChon": ["36", "42", "48", "49"], "dapAn": "42", "giaiThich": "6 × 7 = 42." },
    { "mon": "Toán", "lop": 3, "dang": "dien-so", "cauHoi": "Tính: 125 + 75", "dapAn": "200" },
    { "mon": "Toán", "lop": 3, "dang": "tu-luan", "cauHoi": "Lan có 15 quyển vở, mẹ mua thêm 8 quyển. Lan có tất cả bao nhiêu quyển vở?", "dapAn": "23", "donVi": "quyển vở" },
    { "mon": "Tiếng Việt", "lop": 2, "dang": "dung-sai", "cauHoi": "Từ \\"chạy\\" là từ chỉ hoạt động.", "dapAn": true },
    { "mon": "Tiếng Việt", "lop": 2, "dang": "tu-luan", "cauHoi": "Viết một câu nói về mẹ của em.", "dapAn": "Mẹ em nấu cơm rất ngon.", "tuKhoa": ["mẹ"] },
    { "mon": "Tiếng Anh", "lop": 4, "dang": "dien-tu", "cauHoi": "Điền từ: I ___ a student.", "dapAn": "am" }
  ]
}`;

type Vat = Record<string, unknown>;
const laVat = (x: unknown): x is Vat => typeof x === "object" && x !== null && !Array.isArray(x);
const chu = (x: unknown) => (typeof x === "string" || typeof x === "number" ? String(x).trim() : "");

/** Đổi một câu kiểu người nhập sang kiểu của web; trả chuỗi là câu báo lỗi */
function doiCau(v: Vat, mon: Mon, lop: Lop, so: number): CauHoi | string {
  const de = chu(v.cauHoi), dang = chu(v.dang) || "trac-nghiem";
  if (!de) return "thiếu \"cauHoi\"";
  if (v.dapAn === undefined || v.dapAn === "") return "thiếu \"dapAn\"";
  const dapAn = chu(v.dapAn);
  const gt = (Array.isArray(v.giaiThich) ? v.giaiThich : [v.giaiThich]).map(chu).filter(Boolean);
  const dapAnChu = typeof v.dapAn === "boolean" ? (v.dapAn ? "Đúng" : "Sai") : dapAn;
  const chung = {
    id: `NHAP-${so}`, maBai: `${CHU_MON[mon]}${lop}-99`, mau: "nhap", mucDo: 2 as const, de, trangThai: "cho-duyet" as const,
    giaiThich: gt.length >= 2 ? gt : [...(gt.length ? gt : ["Con đọc lại đề thật kĩ nhé."]), /^[.,!?…;:]+$/.test(dapAnChu) ? `Đáp án: “${dapAnChu}”` : `Đáp án: ${dapAnChu.replace(/[.!?]+$/, "")}.`],
  };
  let cau: unknown;
  if (dang === "trac-nghiem") {
    const luaChon = Array.isArray(v.luaChon) ? v.luaChon.map(chu).filter(Boolean) : [];
    if (luaChon.length < 2) return "trắc nghiệm cần \"luaChon\" có ít nhất 2 lựa chọn";
    if (new Set(luaChon).size !== luaChon.length) return "có hai lựa chọn giống nhau";
    if (!luaChon.includes(dapAn)) return `đáp án "${dapAn}" không nằm trong các lựa chọn`;
    cau = { ...chung, dang: "chon", luaChon, dapAn };
  } else if (dang === "dung-sai") {
    if (typeof v.dapAn !== "boolean") return "đúng–sai cần \"dapAn\" là true hoặc false (không có dấu nháy)";
    cau = { ...chung, dang: "dung-sai", dapAn: v.dapAn };
  } else if (dang === "dien-so" || (dang === "tu-luan" && mon === "toan")) {
    // "12.000" viết kiểu Việt Nam là mười hai nghìn, không phải số thập phân
    // Chỉ bỏ khoảng trắng ngăn hàng nghìn ("12 000"): bỏ hết thì hỗn số "1 1/2" thành 11/2
    let gon = dapAn.replace(/\s*\/\s*/, "/");
    if (/^[1-9]\d{0,2}(\s\d{3})+(,\d+)?$/.test(gon)) gon = gon.replace(/\s/g, "");
    // Đáp án ghi kiểu số trong JSON thì dấu chấm chắc chắn là dấu thập phân
    const so_ = typeof v.dapAn !== "number" && /^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(gon) ? gon.replace(/\./g, "") : gon;
    if (!/^\d+([.,]\d+)?$|^\d+\/0*[1-9]\d*$/.test(so_)) return `đáp án "${dapAn}" phải là một số, ví dụ 12, 3,5 hoặc 1/2`;
    const donVi = chu(v.donVi) || undefined;
    cau = dang === "tu-luan"
      ? { ...chung, dang: "giai-toan", dapAn: so_.replace(".", ","), donVi }
      : { ...chung, dang: "dien-so", dapAn: so_.replace(".", ","), donVi, kieuSo: so_.includes("/") ? "phan-so" : /[.,]/.test(so_) ? "thap-phan" : "nguyen" };
  } else if (dang === "dien-tu") {
    const chapNhan = Array.isArray(v.chapNhan) ? v.chapNhan.map(chu).filter(Boolean) : undefined;
    cau = { ...chung, dang: "dien-tu", dapAn, chapNhan };
  } else if (dang === "tu-luan") {
    const tuKhoa = Array.isArray(v.tuKhoa) ? v.tuKhoa.map(chu).filter(Boolean) : [];
    // Có từ khoá thì bắt buộc bài viết phải có; không có thì chỉ chấm hình thức câu
    const tieuChi = tuKhoa.length
      ? tuKhoa.map((t) => ({ ten: `Có từ "${t}"`, nhom: [[t]] }))
      : [{ ten: "Đúng ý đề bài", nhom: [[dapAn.split(/\s+/)[0]]], chiNhac: true }];
    cau = { ...chung, dang: "viet-cau", dapAn, toiThieuTu: Math.min(3, dapAn.split(/\s+/).length), tieuChi, vietHoaDauCau: true, dauCuoiCau: true };
  } else return `dạng "${dang}" không có; dùng trac-nghiem, dung-sai, dien-so, dien-tu hoặc tu-luan`;
  const kq = sCauHoi.safeParse(cau);
  if (!kq.success) return "sai cấu trúc, xem lại các trường theo mẫu";
  // Bé chép đúng câu mẫu mà vẫn bị chấm sai thì đề hỏng: báo ngay lúc nhập
  if (kq.data.dang === "viet-cau") {
    const sai = chamVietCau(kq.data, dapAn).nhanXet.find((x) => !x.ok);
    if (sai) return `câu mẫu "${dapAn}" không qua được chính phần chấm: ${sai.chu}`;
  }
  return kq.data;
}

export function docDeNhap(van: string): KetQuaNhap {
  const hong = (x: string): KetQuaNhap => ({ de: [], loi: [x] });
  if (van.length > CHU_TOI_DA_TEP) return hong("Nội dung quá dài, hãy chia thành nhiều lần nhập.");
  let goc: unknown;
  try { goc = JSON.parse(van.replace(/^\uFEFF/, "")); } catch (e) { return hong(`JSON bị lỗi cú pháp: ${(e as Error).message}`); }
  if (!laVat(goc) || !Array.isArray(goc.cau) || !goc.cau.length) return hong("JSON cần có \"tenDe\" và mảng \"cau\" như mẫu.");
  const ten = chu(goc.tenDe);
  if (!ten || ten.length > 100) return hong("\"tenDe\" phải có chữ và không quá 100 kí tự.");
  const loi: string[] = [], nhom = new Map<string, DeNhap>();
  goc.cau.forEach((v: unknown, i: number) => {
    const bao = (x: string) => loi.push(`Câu ${i + 1}: ${x}`);
    if (!laVat(v)) return bao("phải là một đối tượng { ... }");
    const mon = MON_NHAN[chu(v.mon).normalize("NFC").toLowerCase()], lop = Number(v.lop);
    if (!mon) return bao(`môn "${chu(v.mon)}" không có`);
    if (![1, 2, 3, 4, 5].includes(lop)) return bao("\"lop\" phải từ 1 đến 5");
    const cau = doiCau(v, mon, lop as Lop, i + 1);
    if (typeof cau === "string") return bao(cau);
    const khoa = `${mon}-${lop}`;
    const de = nhom.get(khoa) ?? { ten, mon, lop: lop as Lop, cau: [] };
    if (de.cau.length >= CAU_TOI_DA_MOI_DE) return bao(`một đề không quá ${CAU_TOI_DA_MOI_DE} câu`);
    de.cau.push(cau); nhom.set(khoa, de);
  });
  return { de: [...nhom.values()].sort((a, b) => a.lop - b.lop || a.mon.localeCompare(b.mon)), loi };
}
