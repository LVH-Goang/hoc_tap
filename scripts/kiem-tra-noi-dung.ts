/**
 * Máy kiểm tra nội dung soạn sẵn (Tiếng Việt và bài mẫu môn khác): npm run kiem-tra-noi-dung
 * Đọc thẳng file JSON (không qua src/noi-dung, để dữ liệu hỏng thì báo lỗi chứ không sập),
 * lấy danh sách mã bài từ mục B2, B3, B4 của tài liệu, rồi xuất duyet-noi-dung.csv cho giáo viên
 * và can-thu-am.csv (từ, câu Tiếng Anh cần thu âm).
 * Máy chỉ kiểm tra cấu trúc. Đúng kiến thức vẫn cần giáo viên duyệt.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { sBaiHoc, sCauHoi } from "../src/kieu";
import { chuanAnh, docSo } from "../src/luyen-tap/cham";
import { chamVietCau } from "../src/luyen-tap/cham-tu-luan";
import { TEN_TRANH } from "../src/noi-dung/tranh-anh";

export const SO_CAU_TOI_THIEU = 16;
/** Bài mẫu chặng 3 của môn khác (mã A, X, K, C) */
export const SO_CAU_BAI_MAU = 10;
export const TOI_THIEU_MUC = { 1: 5, 2: 7, 3: 4 } as const;
export const CAU_MOI_NHOM = 2;
/** Tiếng Anh chặng 5 (B4, C9c) */
export const CHUAN_ANH = { soCau: 14, nghe: 4, khongNghe: 10, muc: { 1: 4, 2: 4, 3: 2 }, moiMau: 2, giong: "en-GB", doanDoc: [30, 80] } as const;
/** Số từ mới mỗi bài theo lớp. Bài ôn gom từ của bốn chủ đề nên được tới 14. */
export const SO_TU: Record<number, readonly [number, number]> = { 1: [5, 6], 2: [5, 6], 3: [6, 8], 4: [8, 10], 5: [8, 10] };
export const SO_TU_ON_TOI_DA = 14;
/**
 * Bài số đếm: chủ đề ở B4 là cả dãy số, dạy 5–6 số thì không đủ chủ đề (agent chính quyết).
 * "Numbers 1–10" phải đủ 10 từ; "Numbers 1–20" được tới 20, tối thiểu vẫn theo lớp.
 */
export const SO_TU_BAI_SO: Record<string, readonly [number, number]> = { "A1-03": [10, 10], "A2-03": [5, 20] };
const laBaiOn = (ma: string) => /^A[1-5]-O\d$/.test(ma);
export const BAI_VIET_VAN = ["V2-06", "V3-06", "V4-06", "V5-06"];
const BAI_DOC_HIEU = ["V1-05", "V2-05", "V3-05", "V4-05", "V5-05", "V1-12", "V2-11", "V3-11", "V4-11", "V5-11"];
/** Số tiếng tối đa của một bài đọc. Tài liệu chỉ nêu lớp 1 và lớp 5; lớp 2–4 không được dài hơn lớp 5. */
const TIENG_TOI_DA: Record<number, number> = { 1: 60, 2: 250, 3: 250, 4: 250, 5: 250 };

/** Môn theo chữ đầu của mã bài. Thứ tự này cũng là thứ tự trong file CSV. */
export const MON = {
  V: { tep: "tieng-viet", ten: "Tiếng Việt", muc: "B2" },
  A: { tep: "tieng-anh", ten: "Tiếng Anh", muc: "B4" },
  X: { tep: "tu-nhien-xa-hoi", ten: "Tự nhiên và Xã hội", muc: "B3" },
  K: { tep: "khoa-hoc", ten: "Khoa học", muc: "B3" },
  C: { tep: "tin-hoc", ten: "Tin học và Công nghệ", muc: "B3" },
} as const;
export type ChuMon = keyof typeof MON;
const laMon = (x: string): x is ChuMon => x in MON;
/** mon bỏ trống nghĩa là Tiếng Việt */
export interface TepNoiDung { lop: number; duLieu: unknown; mon?: ChuMon }
export interface MaBai { ma: string; ten: string }
export interface Loi { ma: string; loi: string }
export interface DongBang { ma: string; ten: string; coBai: boolean; soCau: number; muc: [number, number, number]; soLoi: number }
/** Số mục người duyệt đã đổi sang "da-duyet", in ra để người chạy máy nhìn thấy */
export interface DemDuyet { bai: number; tongBai: number; cau: number; tongCau: number }
export interface KetQua { bang: DongBang[]; loi: Loi[]; canhBao: Loi[]; duyet: DemDuyet }
/** Tài liệu C4 chỉ có hai trạng thái. Ai được đổi sang "da-duyet" là quy trình của người duyệt, máy không phân biệt được. */
const TRANG_THAI: unknown[] = ["cho-duyet", "da-duyet"];

type Vat = Record<string, unknown>;
const laVat = (x: unknown): x is Vat => typeof x === "object" && x !== null && !Array.isArray(x);
const mang = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const chu = (x: unknown) => (typeof x === "string" ? x : x === undefined || x === null ? "" : JSON.stringify(x));
const gon = (x: unknown) => chu(x).normalize("NFC").replace(/\s+/g, " ").trim();
export const demTieng = (s: string) => s.split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length;
const trung = (ds: unknown[]) => [...new Set(ds.map(gon).filter((x, i, a) => a.indexOf(x) !== i))];
const cungBo = (a: unknown[], b: unknown[]) => JSON.stringify(a.map(chu).sort()) === JSON.stringify(b.map(chu).sort());

/** Danh sách bài lấy từ bảng B2 của tài liệu, không lấy từ file dữ liệu */
export function docB2(taiLieu = readFileSync("TAI_LIEU_WEB_HOC_TAP.md", "utf8")): MaBai[] {
  const b2 = taiLieu.replace(/\r/g, "").split(/^## /m).filter((x) => /^B2b?\./.test(x)).join("\n"); // B2b: phần mở rộng 24/12/2026
  return [...b2.matchAll(/^\| *(V[1-5]-\d\d) *\| *([^|]+?) *\|/gm)].map((k) => ({ ma: k[1], ten: k[2] })).sort((a, b) => a.ma.localeCompare(b.ma));
}

const mucTaiLieu = (taiLieu: string, ma: string) => taiLieu.replace(/\r/g, "").split(/^## /m).find((x) => x.startsWith(`${ma}.`)) ?? "";

/** Lớp của từng môn ở B3: "1–3" là lớp 1, 2, 3 */
export function docB3(taiLieu = readFileSync("TAI_LIEU_WEB_HOC_TAP.md", "utf8")): { mon: ChuMon; lop: number[] }[] {
  const b3 = mucTaiLieu(taiLieu, "B3");
  return (["A", "X", "K", "C"] as const).flatMap((mon) => {
    const k = new RegExp(`^\\| *${MON[mon].ten} *\\| *([1-5])(?:[–-]([1-5]))? *\\|`, "m").exec(b3);
    if (!k) return [];
    const tu = Number(k[1]), den = Number(k[2] ?? k[1]);
    return [{ mon, lop: Array.from({ length: den - tu + 1 }, (_, i) => tu + i) }];
  });
}

/** Mọi mã Tiếng Anh ở B4: mọi chủ đề mỗi lớp trong bảng, rồi hai bài ôn O1, O2 (B4: "mỗi lớp có thêm một bài ôn sau 4 chủ đề") */
export function docB4(taiLieu = readFileSync("TAI_LIEU_WEB_HOC_TAP.md", "utf8")): MaBai[] {
  const ds = [...mucTaiLieu(taiLieu, "B4").matchAll(/^\| *(A[1-5]-\d\d) *\| *([^|]+?) *\|/gm)].map((k) => ({ ma: k[1], ten: k[2] }));
  return [...new Set(ds.map((x) => x.ma[1]))].flatMap((l) => [
    ...ds.filter((x) => x.ma[1] === l),
    ...[1, 2].map((i) => ({ ma: `A${l}-O${i}`, ten: `Bài ôn ${i} lớp ${l}` })),
  ]);
}

/** Bài mẫu bắt buộc: hai bài đầu mỗi lớp. Tiếng Anh lấy mã ở B4, môn khác đánh số 01, 02. */
export function docBaiMau(taiLieu = readFileSync("TAI_LIEU_WEB_HOC_TAP.md", "utf8")): MaBai[] {
  const b4 = docB4(taiLieu);
  // B3b: phần mở rộng 24/12/2026 của ba môn
  const b3b = [...mucTaiLieu(taiLieu, "B3b").matchAll(/^\| *([XKC][1-5]-\d\d) *\| *([^|]+?) *\|/gm)].map((k) => ({ ma: k[1], ten: k[2] }));
  return docB3(taiLieu).flatMap(({ mon, lop }) => lop.flatMap((l) => (mon === "A"
    ? b4.filter((x) => x.ma[1] === String(l)).slice(0, 2)
    : [...[1, 2].map((i) => ({ ma: `${mon}${l}-0${i}`, ten: `${MON[mon].ten} lớp ${l}, bài mẫu ${i}` })), ...b3b.filter((x) => x.ma.startsWith(`${mon}${l}-`))])));
}

/** Các file phải có: Tiếng Việt lớp 1–5 và mỗi lớp có học của từng môn ở B3. File mở rộng "<môn>-lop-<lớp>-them.json" có thì đọc thêm. File khác không được đọc. */
export function docTep(thuMuc = "src/noi-dung", dsMon = docB3()): TepNoiDung[] {
  return [{ mon: "V" as ChuMon, lop: [1, 2, 3, 4, 5] }, ...dsMon].flatMap(({ mon, lop }) => lop.flatMap((l) => ["", "-them"].filter((d) => !d || existsSync(`${thuMuc}/${MON[mon].tep}-lop-${l}${d}.json`)).map((d) => ({ mon, l, d })))).map(({ mon, l, d }): TepNoiDung => {
    const ten = `${thuMuc}/${MON[mon].tep}-lop-${l}${d}.json`;
    try {
      return { mon, lop: l, duLieu: JSON.parse(readFileSync(ten, "utf8")) as unknown };
    } catch (e) {
      const loiDoc = (e as NodeJS.ErrnoException).code === "ENOENT" ? `chưa có file ${ten}` : `không đọc được file ${ten}: ${(e as Error).message}`;
      return { mon, lop: l, duLieu: { loiDoc } };
    }
  });
}

interface Cau { c: Vat; lop: number; mon: ChuMon; doc?: Vat }

function tach(tep: TepNoiDung[]) {
  const bai: { b: Vat; lop: number; mon: ChuMon }[] = [], doc: { d: Vat; lop: number; mon: ChuMon }[] = [], cau: Cau[] = [], loiTep: Loi[] = [];
  for (const { lop, duLieu, mon = "V" } of tep) {
    const ten = mon === "V" ? `lớp ${lop}` : `${MON[mon].tep} lớp ${lop}`;
    if (!laVat(duLieu) || !Array.isArray(duLieu.bai) || !Array.isArray(duLieu.baiDoc) || !Array.isArray(duLieu.cauHoi)) {
      loiTep.push({ ma: ten, loi: laVat(duLieu) && duLieu.loiDoc ? chu(duLieu.loiDoc) : "file phải có đủ ba mảng bai, baiDoc, cauHoi" });
      continue;
    }
    const docCuaTep = new Map<string, Vat>();
    for (const d of duLieu.baiDoc.filter(laVat)) { docCuaTep.set(chu(d.id), d); doc.push({ d, lop, mon }); }
    for (const b of duLieu.bai.filter(laVat)) bai.push({ b, lop, mon });
    for (const c of duLieu.cauHoi.filter(laVat)) cau.push({ c, lop, mon, doc: c.baiDoc === undefined ? undefined : docCuaTep.get(chu(c.baiDoc)) });
    if ([duLieu.bai, duLieu.baiDoc, duLieu.cauHoi].some((ds) => (ds as unknown[]).some((x) => !laVat(x)))) loiTep.push({ ma: ten, loi: "có phần tử không phải đối tượng" });
  }
  return { bai, doc, cau, loiTep };
}

/**
 * Câu viết câu: câu mẫu phải tự đạt luật chấm, mỗi tiêu chí đủ rộng (ít nhất 3 từ khoá, hoặc nhiều nhóm),
 * số từ tối thiểu và tối đa hợp lý so với câu mẫu. Không có câu viết câu nào thì không có gì để báo.
 */
export function loiVietCau(c: Vat): string[] {
  const ra: string[] = [];
  const kq = sCauHoi.safeParse({ ...c, baiDoc: undefined });
  if (!kq.success || kq.data.dang !== "viet-cau") return ra; // sai cấu trúc đã báo riêng
  const cau = kq.data, mau = gon(cau.dapAn), soTu = mau ? mau.split(/\s+/).length : 0;
  if (!mau) return ["câu viết câu thiếu câu mẫu"];
  const r = chamVietCau(cau, mau);
  if (!r.dung) ra.push(`câu mẫu tự chấm vẫn sai: ${r.nhanXet.filter((x) => !x.ok).map((x) => x.chu).join(" / ")}`);
  if (cau.toiThieuTu < 1) ra.push("toiThieuTu phải từ 1 trở lên");
  if (cau.toiThieuTu > soTu) ra.push(`toiThieuTu ${cau.toiThieuTu} lớn hơn số từ của câu mẫu (${soTu})`);
  if (cau.toiDaTu !== undefined && (cau.toiDaTu < cau.toiThieuTu || cau.toiDaTu < soTu)) ra.push(`toiDaTu ${cau.toiDaTu} nhỏ hơn toiThieuTu hoặc số từ của câu mẫu (${soTu})`);
  for (const tc of cau.tieuChi) {
    const tuKhoa = tc.nhom.flat().length;
    if (tuKhoa < 3 && tc.nhom.length < 2) ra.push(`tiêu chí “${tc.ten}” chỉ có ${tuKhoa} từ khoá, cần ít nhất 3 từ trong nhóm hoặc nhiều nhóm`);
    if (tc.nhom.some((n) => new Set(n.map((x) => x.normalize("NFC").toLowerCase())).size !== n.length)) ra.push(`tiêu chí “${tc.ten}” có từ khoá trùng nhau trong một nhóm`);
  }
  return ra;
}

/** Lỗi về đáp án và lựa chọn của một câu */
function loiDapAn(c: Vat): string[] {
  const ra: string[] = [];
  const luaChon = mang(c.luaChon), dapAn = c.dapAn, veTrai = mang(c.veTrai);
  if (["chon", "noi", "sap-xep"].includes(chu(c.dang))) {
    const t = trung(luaChon);
    if (t.length) ra.push(`lựa chọn trùng: ${t.join(", ")}`);
    if (luaChon.some((x) => !gon(x))) ra.push("có lựa chọn để trống");
  }
  if (c.dang === "chon" && !luaChon.includes(dapAn)) ra.push(`đáp án "${chu(dapAn)}" không nằm trong lựa chọn`);
  if (c.dang === "dung-sai" && typeof dapAn !== "boolean") ra.push("đáp án đúng/sai phải là true hoặc false");
  if (c.dang === "dien-so" && !docSo(chu(dapAn))) ra.push(`đáp án "${chu(dapAn)}" không phải số, bé không gõ được`);
  if (c.dang === "noi") {
    const da = mang(dapAn);
    if (veTrai.length !== da.length || veTrai.length !== luaChon.length) ra.push(`nối lệch số vế: ${veTrai.length} vế trái, ${luaChon.length} vế phải, ${da.length} đáp án`);
    if (trung(veTrai).length) ra.push(`vế trái trùng: ${trung(veTrai).join(", ")}`);
    if (da.some((x) => !luaChon.includes(x))) ra.push("đáp án không nằm trong lựa chọn");
    else if (trung(da).length) ra.push("hai vế trái cùng nối vào một vế phải");
  }
  if (c.dang === "viet-cau") ra.push(...loiVietCau(c));
  if (c.dang === "giai-toan" && !docSo(chu(dapAn).replace(/\s/g, ""))) ra.push(`đáp số "${chu(dapAn)}" của câu giải toán không phải số`);
  if (c.dang === "sap-xep" && !cungBo(mang(dapAn), luaChon)) ra.push("đáp án sắp xếp không phải hoán vị của lựa chọn");
  return ra;
}

const tranhLa = (x: unknown) => typeof x !== "string" || !Object.hasOwn(TEN_TRANH, x);
/** Chữ để so "lộ lời": bỏ hoa thường, dấu câu, ngoặc kép; dạng rút gọn như nhau */
const chiChu = (s: string) => ` ${chuanAnh(s).replace(/[^\p{L}\p{N}']+/gu, " ").trim()} `;

/** Luật riêng của một câu Tiếng Anh (C9c) */
function loiCauAnh(c: Vat, lop: number): string[] {
  const ra: string[] = [];
  const luaChon = mang(c.luaChon).map(chu), hinh = laVat(c.hinh) ? c.hinh : undefined;
  if (hinh?.loai === "tranh" && tranhLa(hinh.ma)) ra.push(`mã tranh không có trong TEN_TRANH: ${chu(hinh.ma)}`);
  let coHinhChon = false;
  if (c.hinhLuaChon !== undefined) {
    const h = laVat(c.hinhLuaChon) ? c.hinhLuaChon : {};
    const thieu = luaChon.filter((x) => !Object.hasOwn(h, x));
    if (thieu.length || !luaChon.length) ra.push(`hinhLuaChon thiếu tranh cho lựa chọn: ${thieu.join(", ")}`);
    else coHinhChon = true;
    const la = Object.values(h).filter(tranhLa);
    if (la.length) ra.push(`mã tranh không có trong TEN_TRANH: ${la.map(chu).join(", ")}`);
    const cung = trung(luaChon.filter((x) => Object.hasOwn(h, x)).map((x) => h[x]));
    if (cung.length) ra.push(`hai lựa chọn cùng một tranh: ${cung.join(", ")}`);
  }
  if (c.doc !== undefined) {
    const d = laVat(c.doc) ? c.doc : {};
    if (d.ngonNgu !== CHUAN_ANH.giong) ra.push(`giọng đọc là "${chu(d.ngonNgu)}", cả môn dùng ${CHUAN_ANH.giong}`);
    const loi = chiChu(chu(d.loi));
    if (loi.trim() && chiChu(chu(c.de)).includes(loi)) ra.push(`đề lộ lời câu nghe "${chu(d.loi)}"`);
  }
  if (lop <= 2) {
    const ngheChonHinh = c.dang === "chon" && c.doc !== undefined && coHinhChon;
    const nhinHinhChonTu = c.dang === "chon" && (hinh?.loai === "tranh" || hinh?.loai === "dem-vat");
    const noiVoiHinh = c.dang === "noi" && coHinhChon;
    if (!ngheChonHinh && !nhinHinhChonTu && !noiVoiHinh) ra.push(`lớp ${lop} chỉ dùng nghe chọn hình, nhìn hình chọn từ, nối từ với hình (câu này dạng ${chu(c.dang)})`);
  }
  return ra;
}

/** Luật của cả một bài Tiếng Anh (B4, C9c) */
function loiBaiAnh(ma: string, b: Vat | undefined, ds: Cau[]): string[] {
  const ra: string[] = [], lop = Number(ma[1]);
  if (ds.length < CHUAN_ANH.soCau) ra.push(`chỉ có ${ds.length} câu, cần ít nhất ${CHUAN_ANH.soCau}`);
  const nghe = ds.filter((x) => x.c.doc !== undefined).length;
  if (nghe < CHUAN_ANH.nghe) ra.push(`chỉ có ${nghe} câu nghe, cần ít nhất ${CHUAN_ANH.nghe}`);
  if (ds.length - nghe < CHUAN_ANH.khongNghe) ra.push(`chỉ có ${ds.length - nghe} câu không nghe, cần ít nhất ${CHUAN_ANH.khongNghe}`);
  for (const m of [1, 2, 3] as const) {
    const n = ds.filter((x) => x.c.mucDo === m).length;
    if (n < CHUAN_ANH.muc[m]) ra.push(`mức ${m} có ${n} câu, cần ít nhất ${CHUAN_ANH.muc[m]}`);
  }
  const theoMau = new Map<string, number>();
  for (const { c } of ds) theoMau.set(chu(c.mau), (theoMau.get(chu(c.mau)) ?? 0) + 1);
  for (const [mau, n] of theoMau) if (n < CHUAN_ANH.moiMau) ra.push(`mẫu "${mau}" chỉ có ${n} câu, cần ít nhất ${CHUAN_ANH.moiMau}`);
  // Đoạn đọc lớp 4–5: 30–80 từ, bài nào không phải bài ôn cũng phải có
  if (lop >= 4) {
    const [it, nhieu] = CHUAN_ANH.doanDoc;
    const doan = [...new Set(ds.flatMap((x) => (x.doc ? [x.doc] : [])))];
    for (const d of doan) {
      const n = demTieng(chu(d.chu));
      if (n < it || n > nhieu) ra.push(`đoạn đọc ${chu(d.id)} dài ${n} từ, cần ${it}–${nhieu}`);
    }
    if (!laBaiOn(ma) && !doan.length) ra.push(`lớp ${lop} thiếu đoạn đọc ${it}–${nhieu} từ (baiDoc)`);
  }
  if (!b) return ra;
  if (!laVat(b.tiengAnh)) return [...ra, "bài giảng thiếu tiengAnh (từ mới và mẫu câu)"];
  const tu = mang(b.tiengAnh.tu).filter(laVat);
  const [it, nhieu] = SO_TU_BAI_SO[ma] ?? SO_TU[lop], toiDa = laBaiOn(ma) ? SO_TU_ON_TOI_DA : nhieu;
  if (tu.length < it || tu.length > toiDa) ra.push(`có ${tu.length} từ mới, lớp ${lop} cần ${it}–${toiDa}`);
  const lap = trung(tu.map((t) => chu(t.en).toLowerCase()));
  if (lap.length) ra.push(`từ mới bị lặp: ${lap.join(", ")}`);
  for (const t of tu) {
    if (t.tranh !== undefined && tranhLa(t.tranh)) ra.push(`từ "${chu(t.en)}": mã tranh không có trong TEN_TRANH: ${chu(t.tranh)}`);
    if (lop <= 2 && t.tranh === undefined) ra.push(`từ "${chu(t.en)}" thiếu tranh (lớp 1–2 mọi từ có tranh)`);
  }
  for (const s of mang(b.baiGiang).filter(laVat)) if (laVat(s.hinh) && s.hinh.loai === "tranh" && tranhLa(s.hinh.ma)) ra.push(`bài giảng: mã tranh không có trong TEN_TRANH: ${chu(s.hinh.ma)}`);
  return ra;
}

/** maThem: mã hợp lệ nhưng chưa bắt buộc (phần còn lại của B4). Đã soạn thì kiểm như bài mẫu. */
export function kiemTraNoiDung(tep: TepNoiDung[], dsMa: MaBai[], maThem: MaBai[] = []): KetQua {
  const { bai, doc, cau, loiTep } = tach(tep);
  const loi: Loi[] = [...loiTep], canhBao: Loi[] = [];
  const them = (ma: string, x: string) => loi.push({ ma, loi: x });
  const nhac = (ma: string, x: string) => canhBao.push({ ma, loi: x });
  if (!dsMa.length) them("B2", "không đọc được mã bài nào ở mục B2 của tài liệu");
  const daSoan = new Set([...bai.map((x) => x.b.ma), ...cau.map((x) => x.c.maBai)]);
  const dsBang = [...dsMa, ...maThem.filter((x) => daSoan.has(x.ma) && !dsMa.some((y) => y.ma === x.ma))];
  const coMa = new Set([...dsMa, ...maThem].map((x) => x.ma));
  const mucCua = (ma: string) => (laMon(ma[0] ?? "") ? MON[ma[0] as ChuMon].muc : "B2");

  // id và mã bài trùng
  for (const id of trung(cau.map((x) => x.c.id))) them(chu(cau.find((x) => gon(x.c.id) === id)?.c.maBai), `id câu trùng: ${id}`);
  for (const id of trung(doc.map((x) => x.d.id))) them("bài đọc", `id bài đọc trùng: ${id}`);
  for (const ma of trung(bai.map((x) => x.b.ma))) them(ma, "id trùng: có hơn một bài giảng cùng mã");

  for (const { b, lop, mon } of bai) {
    const ma = chu(b.ma);
    if (!coMa.has(ma)) them(ma, `mã bài giảng không có ở mục ${mucCua(ma)}`);
    else if (ma[0] !== mon) them(ma, `bài giảng nằm trong file ${MON[mon].tep}`);
    const kq = sBaiHoc.safeParse(b);
    const saiBai = kq.success ? [] : kq.error.issues.filter((i) => i.path[0] !== "trangThai"); // trạng thái báo riêng bên dưới
    if (saiBai.length) them(ma, `bài giảng sai cấu trúc: ${saiBai.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
    if (b.lop !== lop || ma[1] !== String(lop)) them(ma, `bài giảng ghi lớp ${chu(b.lop)}, nằm ở file lớp ${lop}`);
    if (!TRANG_THAI.includes(b.trangThai)) them(ma, `trạng thái bài giảng là "${chu(b.trangThai)}", chỉ nhận "cho-duyet" hoặc "da-duyet"`);
    if (BAI_VIET_VAN.includes(ma) && !laVat(b.vietVan)) them(ma, "bài viết văn thiếu vietVan");
    for (const t of mang(b.baiTruoc)) if (!coMa.has(chu(t))) nhac(ma, `baiTruoc trỏ mã không có ở ${mucCua(ma)}: ${chu(t)}`);
  }

  for (const { d, lop, mon } of doc) {
    const ten = chu(d.id), dung = cau.filter((x) => x.doc === d);
    const ma = chu(dung[0]?.c.maBai) || "bài đọc";
    if (!gon(d.id) || !gon(d.tieuDe) || !gon(d.chu)) them(ma, `bài đọc ${ten} thiếu id, tiêu đề hoặc nội dung`);
    const n = demTieng(chu(d.chu));
    if (n > TIENG_TOI_DA[lop]) them(ma, `bài đọc ${ten} dài ${n} tiếng, lớp ${lop} không quá ${TIENG_TOI_DA[lop]}`);
    if (mon === "V" && lop === 1 && n < 30) nhac(ma, `bài đọc ${ten} chỉ ${n} tiếng, lớp 1 khoảng 30–60`);
    if (!dung.length) nhac(ma, `bài đọc ${ten} không có câu nào dùng`);
  }

  const deDaGap = new Map<string, string>(), cauDaGap = new Map<string, string>();
  for (const { c, lop, mon, doc: d } of cau) {
    const ma = chu(c.maBai), id = chu(c.id) || "(không id)";
    const loiCau = (x: string) => them(ma, `${id}: ${x}`);
    if (!coMa.has(ma)) loiCau(`mã bài không có ở mục ${mucCua(ma)}`);
    else if (ma[0] !== mon) loiCau(`câu của bài ${ma} nằm trong file ${MON[mon].tep}`);
    else if (ma[1] !== String(lop)) loiCau(`câu của bài ${ma} nằm ở file lớp ${lop}`);
    if (!bai.some((x) => x.b.ma === c.maBai)) loiCau(`không có bài giảng nào mang mã ${ma}`);
    if (c.baiDoc !== undefined && !d) loiCau(`trỏ bài đọc không có: ${chu(c.baiDoc)}`);
    if (BAI_DOC_HIEU.includes(ma) && c.baiDoc === undefined) nhac(ma, `${id}: bài đọc hiểu nhưng câu không kèm bài đọc`);
    const thieuGiaiThich = !mang(c.giaiThich).length || mang(c.giaiThich).some((x) => !gon(x));
    if (thieuGiaiThich) loiCau("thiếu giải thích");
    const kq = sCauHoi.safeParse({ ...c, baiDoc: d ? { tieuDe: d.tieuDe, chu: d.chu } : undefined });
    if (!kq.success) {
      // Lỗi của bài đọc và phần giải thích đã báo riêng ở trên
      const ds = kq.error.issues.filter((i) => i.path[0] !== "baiDoc" && i.path[0] !== "trangThai" && !(thieuGiaiThich && i.path[0] === "giaiThich"));
      if (ds.length) loiCau(`sai cấu trúc: ${ds.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
    }
    for (const x of loiDapAn(c)) loiCau(x);
    if (mon === "A") for (const x of loiCauAnh(c, lop)) loiCau(x);
    if (!TRANG_THAI.includes(c.trangThai)) loiCau(`trạng thái là "${chu(c.trangThai)}", chỉ nhận "cho-duyet" hoặc "da-duyet"`);

    // Đề trùng: bé thấy (và nghe) cùng đề, cùng hình, cùng bài đọc trong một bài. Trùng toàn bộ: xét mọi bài, không kể thứ tự lựa chọn.
    const de = gon(c.de).toLowerCase(), tieuDe = gon(d?.tieuDe);
    const khoaDe = JSON.stringify([ma, de, tieuDe, c.hinh, c.doc]);
    const toanBo = JSON.stringify([de, gon(d?.chu), c.hinh, c.doc, c.dang, mang(c.luaChon).map(gon).sort(), mang(c.veTrai).map(gon).sort(), c.dapAn]);
    if (cauDaGap.has(toanBo)) loiCau(`câu trùng toàn bộ với ${cauDaGap.get(toanBo)}`);
    else if (deDaGap.has(khoaDe)) loiCau(`đề trùng với ${deDaGap.get(khoaDe)}`);
    if (!cauDaGap.has(toanBo)) cauDaGap.set(toanBo, id);
    if (!deDaGap.has(khoaDe)) deDaGap.set(khoaDe, id);
  }

  const bang = dsBang.map(({ ma, ten }): DongBang => {
    const ds = cau.filter((x) => x.c.maBai === ma);
    const coBai = bai.some((x) => x.b.ma === ma);
    const muc = ([1, 2, 3] as const).map((m) => ds.filter((x) => x.c.mucDo === m).length) as DongBang["muc"];
    if (!coBai) them(ma, "thiếu bài giảng");
    if (!ds.length) them(ma, "thiếu câu hỏi");
    if (ma.startsWith("A")) {
      for (const x of loiBaiAnh(ma, bai.find((y) => y.b.ma === ma)?.b, ds)) them(ma, x);
      return { ma, ten, coBai, soCau: ds.length, muc, soLoi: 0 };
    }
    // Đủ ba mức và mỗi nhóm từ 2 câu là yêu cầu của Tiếng Việt. Bài mẫu chặng 3 chỉ cần đủ số câu.
    const toiThieu = ma.startsWith("V") ? SO_CAU_TOI_THIEU : SO_CAU_BAI_MAU;
    if (ds.length < toiThieu) them(ma, `chỉ có ${ds.length} câu, cần ít nhất ${toiThieu}`);
    if (ma.startsWith("V")) {
      for (const m of [1, 2, 3] as const) if (muc[m - 1] < TOI_THIEU_MUC[m]) them(ma, `mức ${m} có ${muc[m - 1]} câu, cần ít nhất ${TOI_THIEU_MUC[m]}`);
      const nhom = new Map<string, number>();
      for (const { c } of ds) { const k = `mức ${chu(c.mucDo)}, mẫu "${chu(c.mau)}"`; nhom.set(k, (nhom.get(k) ?? 0) + 1); }
      for (const [k, n] of nhom) if (n < CAU_MOI_NHOM) them(ma, `nhóm ${k} chỉ có ${n} câu, cần ít nhất ${CAU_MOI_NHOM}`);
    }
    return { ma, ten, coBai, soCau: ds.length, muc, soLoi: 0 };
  });
  for (const d of bang) d.soLoi = loi.filter((x) => x.ma === d.ma).length;
  const daDuyet = (ds: Vat[]) => ds.filter((x) => x.trangThai === "da-duyet").length;
  const duyet = { bai: daDuyet(bai.map((x) => x.b)), tongBai: bai.length, cau: daDuyet(cau.map((x) => x.c)), tongCau: cau.length };
  return { bang, loi, canhBao, duyet };
}

/** Ô CSV: bọc ngoặc kép; chữ bắt đầu bằng = + - @ được chèn dấu cách để Excel không hiểu là công thức */
function o(x: unknown): string {
  const s = chu(x);
  return `"${(/^[=+\-@\t\r]/.test(s) ? ` ${s}` : s).replaceAll('"', '""')}"`;
}

export const COT_CSV = ["Loại", "Môn", "Lớp", "Mã bài", "Mã", "Mức", "Dạng", "Nội dung", "Lựa chọn", "Đáp án", "Giải thích", "Gợi ý lỗi hay gặp", "Trạng thái", "Ghi chú của giáo viên"];

export function lapCsv(tep: TepNoiDung[]): string {
  const { bai, doc, cau } = tach(tep);
  const dong: { mon: ChuMon; lop: number; ma: string; o: unknown[] }[] = [];
  const ghiDong = (mon: ChuMon, loai: string, lop: number, ma: unknown, ...con: unknown[]) => dong.push({ mon, lop, ma: chu(ma), o: [loai, MON[mon].ten, lop, ma, ...con] });
  const ke = (ds: unknown[]) => ds.map(chu).join("\n");
  /** Tranh ghi kèm tên tiếng Việt để giáo viên biết bé nhìn thấy gì */
  const tranh = (ma: unknown) => `[tranh ${chu(ma)}: ${TEN_TRANH[chu(ma)] ?? "KHÔNG CÓ"}]`;
  for (const { b, lop, mon } of bai) {
    if (laVat(b.tiengAnh)) {
      const t = b.tiengAnh, dongAnh = (x: unknown) => (laVat(x) ? `${chu(x.en)} = ${chu(x.vi)}${x.tranh === undefined ? "" : ` ${tranh(x.tranh)}`}` : chu(x));
      ghiDong(mon, "Từ và mẫu câu", lop, b.ma, "", "", "", `Từ mới:\n${ke(mang(t.tu).map(dongAnh))}\nMẫu câu:\n${ke(mang(t.mau).map(dongAnh))}`, "", "", "", "", b.trangThai, "");
    }
    mang(b.baiGiang).filter(laVat).forEach((x, i) => ghiDong(mon, "Bài giảng", lop, b.ma, `bước ${i + 1}`, "", "", `${chu(x.tieuDe)}\n${chu(x.chu)}`, "", "", "", "", b.trangThai, ""));
    if (laVat(b.vietVan)) {
      const v = b.vietVan;
      ghiDong(mon, "Viết văn", lop, b.ma, "", "", "", `Đề bài: ${chu(v.deBai)}\nDàn ý:\n${ke(mang(v.danY))}\nCâu gợi ý:\n${ke(mang(v.goiY))}\nTự kiểm tra:\n${ke(mang(v.tuKiemTra))}`, "", "", "", "", b.trangThai, "");
    }
  }
  for (const { d, lop, mon } of doc) {
    const ma = [...new Set(cau.filter((x) => x.doc === d).map((x) => chu(x.c.maBai)))].join(", ");
    ghiDong(mon, "Bài đọc", lop, ma, d.id, "", "", `${chu(d.tieuDe)}\n${chu(d.chu)}`, "", "", "", "", "", "");
  }
  for (const { c, lop, mon } of cau) {
    const da = c.dang === "dung-sai" ? (c.dapAn ? "Đúng" : "Sai")
      : c.dang === "noi" ? ke(mang(c.veTrai).map((x, i) => `${chu(x)} → ${chu(mang(c.dapAn)[i])}`))
      : Array.isArray(c.dapAn) ? ke(c.dapAn) : [chu(c.dapAn), ...mang(c.chapNhan).map((x) => `cũng nhận: ${chu(x)}`)].join("\n");
    const h = laVat(c.hinhLuaChon) ? c.hinhLuaChon : undefined;
    const coTranh = (ds: unknown[]) => ke(ds.map((x) => (h && Object.hasOwn(h, chu(x)) ? `${chu(x)} ${tranh(h[chu(x)])}` : x)));
    const luaChon = c.dang === "noi" ? `Vế trái:\n${ke(mang(c.veTrai))}\nVế phải:\n${coTranh(mang(c.luaChon))}` : coTranh(mang(c.luaChon));
    const goiY = laVat(c.loiHayGap) ? ke(Object.entries(c.loiHayGap).map(([k, v]) => `${k}: ${chu(v)}`)) : "";
    let de = c.baiDoc === undefined ? chu(c.de) : `[Bài đọc ${chu(c.baiDoc)}] ${chu(c.de)}`;
    if (laVat(c.hinh) && c.hinh.loai === "tranh") de += `\n[Hình] ${tranh(c.hinh.ma)}`;
    // Bảng, biểu đồ: đáp án nằm trong hình nên giáo viên phải đọc được số liệu
    else if (laVat(c.hinh) && c.hinh.loai === "bang") de += `\n[Bảng]\n${[c.hinh.cot, ...mang(c.hinh.hang)].map((h) => mang(h).map(chu).join(" | ")).join("\n")}`;
    else if (laVat(c.hinh)) { const { loai, ...con } = c.hinh; de += `\n[Hình ${chu(loai)}] ${JSON.stringify(con)}`; }
    if (laVat(c.doc)) de += `\n[Máy đọc ${chu(c.doc.ngonNgu)}] ${chu(c.doc.loi)}`;
    ghiDong(mon, "Câu hỏi", lop, c.maBai, c.id, c.mucDo, c.dang, de, luaChon, da, ke(mang(c.giaiThich)), goiY, c.trangThai, "");
  }
  // Xếp theo môn, lớp rồi mã bài để giáo viên đọc liền một bài: bài giảng, viết văn, bài đọc, câu hỏi (sắp xếp giữ thứ tự cũ)
  const thuTu = Object.keys(MON);
  dong.sort((a, b) => thuTu.indexOf(a.mon) - thuTu.indexOf(b.mon) || a.lop - b.lop || a.ma.localeCompare(b.ma));
  return "\uFEFF" + [COT_CSV, ...dong.map((d) => d.o)].map((d) => d.map(o).join(",")).join("\r\n") + "\r\n";
}

export const COT_THU_AM = ["Mã bài", "Loại", "Lời", "Ngôn ngữ"];
/** Từ, mẫu câu và lời câu nghe cần thu âm (C9c). Không trùng dòng; chữ chỉ khác hoa thường hay khoảng trắng coi là một. */
export function lapCsvThuAm(tep: TepNoiDung[]): string {
  const { bai, cau } = tach(tep);
  const dong = new Map<string, string[]>();
  const ghi = (ma: unknown, loai: string, loi: unknown, ngonNgu: unknown) => {
    const d = [chu(ma), loai, gon(loi), chu(ngonNgu)];
    const khoa = JSON.stringify(d).toLowerCase();
    if (d[2] && !dong.has(khoa)) dong.set(khoa, d);
  };
  for (const { b } of bai) {
    if (!laVat(b.tiengAnh)) continue;
    for (const t of mang(b.tiengAnh.tu).filter(laVat)) ghi(b.ma, "từ", t.en, CHUAN_ANH.giong);
    for (const m of mang(b.tiengAnh.mau).filter(laVat)) ghi(b.ma, "mẫu câu", m.en, CHUAN_ANH.giong);
  }
  for (const { c } of cau) if (laVat(c.doc)) ghi(c.maBai, "câu nghe", c.doc.loi, c.doc.ngonNgu);
  const ds = [...dong.values()].sort((a, b) => a[0].localeCompare(b[0])); // cùng bài giữ thứ tự từ, mẫu câu, câu nghe
  return "\uFEFF" + [COT_THU_AM, ...ds].map((d) => d.map(o).join(",")).join("\r\n") + "\r\n";
}

if (process.argv[1]?.replaceAll("\\", "/").endsWith("/kiem-tra-noi-dung.ts")) {
  // Tiếng Anh bắt buộc đủ mọi mã ở B4 (chặng 5), môn khác còn ở mức bài mẫu
  const tep = docTep(), kq = kiemTraNoiDung(tep, [...docB2(), ...docB4(), ...docBaiMau().filter((x) => !x.ma.startsWith("A"))]);
  console.log("Mã bài  Bài giảng  Số câu  Mức 1/2/3  Số lỗi  Tên bài");
  for (const d of kq.bang) console.log(`${d.ma.padEnd(8)}${(d.coBai ? "có" : "THIẾU").padEnd(11)}${String(d.soCau).padStart(6)}  ${d.muc.join("/").padEnd(11)}${String(d.soLoi).padStart(6)}  ${d.ten}`);
  if (kq.loi.length) console.log(`\nLỖI (${kq.loi.length}):\n${kq.loi.map((x) => `  ${x.ma}: ${x.loi}`).join("\n")}`);
  if (kq.canhBao.length) console.log(`\nCẢNH BÁO, không chặn (${kq.canhBao.length}):\n${kq.canhBao.map((x) => `  ${x.ma}: ${x.loi}`).join("\n")}`);
  for (const [ten, lap] of [["duyet-noi-dung.csv", lapCsv], ["can-thu-am.csv", lapCsvThuAm]] as const) {
    try {
      writeFileSync(ten, lap(tep), "utf8");
      console.log(`\nĐã xuất ${ten}`);
    } catch (e) {
      console.error(`\nKhông ghi được ${ten} (đang mở trong Excel?): ${(e as Error).message}`);
      process.exitCode = 1;
    }
  }
  console.log(`Đã duyệt: ${kq.duyet.bai}/${kq.duyet.tongBai} bài giảng, ${kq.duyet.cau}/${kq.duyet.tongCau} câu hỏi.`);
  console.log(`Tổng: ${kq.bang.length} mã bài, ${kq.bang.reduce((s, d) => s + d.soCau, 0)} câu, ${kq.loi.length} lỗi. Máy chỉ kiểm tra cấu trúc, chưa phải giáo viên duyệt.`);
  if (kq.loi.length) process.exitCode = 1;
}
