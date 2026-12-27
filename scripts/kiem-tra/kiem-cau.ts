import { type BaiHoc, type CauHoi, sCauHoi } from "../../src/kieu";
import { KhongDoc, PhepHong, type Phep, type Q, bang, cacSo, docGiaTri, giaTri, laDonViDo, laQ, menhDe, nguyen, q, tinh, viet } from "./dai-so";
import { chamGiaiToan, tinhBieuThuc } from "../../src/luyen-tap/cham-tu-luan";
import { khopHinh } from "./khop-hinh";
import { type De, type KetQua, type LoiGiai, type May, chieuXep, chonMot, taoDe, taoMay, xepTheo } from "./loi-giai";
import { LOP_1 } from "./lop-1";
import { LOP_2 } from "./lop-2";
import { LOP_3 } from "./lop-3";
import { LOP_4 } from "./lop-4";
import { LOP_5 } from "./lop-5";
import { PHAM_VI } from "./pham-vi";
import { MO_RONG_123 } from "./mo-rong-123";
import { MO_RONG_45 } from "./mo-rong-45";

/** mã bài → tên mẫu → cách giải riêng */
export const LOI_GIAI: Record<string, LoiGiai> = { ...LOP_1, ...LOP_2, ...LOP_3, ...LOP_4, ...LOP_5, ...MO_RONG_123, ...MO_RONG_45 };

const thongBao = (e: unknown) => (e instanceof Error ? e.message : String(e));
const trung = (ds: readonly unknown[]) => new Set(ds).size !== ds.length;

/** Một lựa chọn (hoặc đáp án điền) có đúng là kết quả máy tính ra không */
function khop(chu: string, kq: number | Q | string): boolean {
  if (typeof kq === "string") return chu === kq;
  const v = docGiaTri(chu);
  if (!v) throw new KhongDoc(`“${chu}” không phải số`);
  return bang(v, laQ(kq) ? kq : q(kq));
}

/** Thế x vào dấu "?" ở dòng cuối của đề rồi xét mệnh đề đúng hay sai */
function theVao(d: De, x: string, phep?: Phep[]): boolean {
  const dau = /^[<>=]$/.test(x);
  if (d.cuoi.split("?").length !== 2 || dau === /[=<>]/.test(d.cuoi)) throw new KhongDoc(`mẫu chưa có lời giải riêng và “${d.cuoi}” không phải phép tính có một dấu ?`);
  const du = /^(\d+) dư (\d+)$/.exec(x);
  if (du) {
    const k = /^([\d ]+) : (\d+) = \?$/.exec(d.cuoi);
    if (!k) throw new KhongDoc(`“${d.cuoi}” không phải phép chia có dư`);
    const a = tinh(k[1]).v.t, b = BigInt(k[2]);
    phep?.push({ p: ":", a: q(a), b: q(b), kq: q(a, b) });
    return BigInt(du[1]) * b + BigInt(du[2]) === a && BigInt(du[2]) < b;
  }
  return menhDe(d.cuoi.replace("?", x), phep);
}

/** Tính đáp án chỉ từ đề. Trả về lỗi, hoặc chuỗi rỗng nếu đáp án ghi trong câu là đúng và duy nhất. */
function kiemDapAn(c: CauHoi, d: De, t: May): string {
  const kq: KetQua | undefined = LOI_GIAI[c.maBai]?.[c.mau]?.(d, t);
  switch (c.dang) {
    case "chon": {
      if (typeof kq === "boolean" || Array.isArray(kq) || (typeof kq === "object" && !laQ(kq))) throw new KhongDoc("lời giải không hợp dạng chọn");
      const dung = chonMot(d, (x) => {
        if (kq !== undefined) return khop(x, kq);
        try { return theVao(d, x); } catch (e) { if (e instanceof PhepHong) return false; throw e; }
      });
      if (kq === undefined) theVao(d, dung, t.phep);
      return dung === c.dapAn ? "" : `máy chọn “${dung}”, câu ghi “${c.dapAn}”`;
    }
    case "dien-so": {
      if (kq === undefined) return theVao(d, c.dapAn, t.phep) ? "" : `thế ${c.dapAn} vào “${d.cuoi}” thì sai`;
      if (typeof kq !== "number" && !laQ(kq)) throw new KhongDoc("lời giải không ra số");
      return khop(c.dapAn, kq) ? "" : `máy tính ra ${laQ(kq) ? viet(kq) : kq}, câu ghi ${c.dapAn}`;
    }
    case "dien-tu": throw new KhongDoc("Toán không có dạng điền từ");
    case "viet-cau": throw new KhongDoc("Toán không có dạng viết câu");
    case "giai-toan": {
      // Đáp số tính lại bằng chính phép giải của mẫu. Không có lời giải riêng thì máy không có gì để tính: coi là lỗi, không bỏ qua.
      if (kq === undefined) throw new KhongDoc(`mẫu giai-toan “${c.mau}” chưa có lời giải riêng trong scripts/kiem-tra/lop-${c.maBai[1]}.ts`);
      if (typeof kq !== "number" && !laQ(kq)) throw new KhongDoc("lời giải không ra số");
      return khop(c.dapAn, kq) ? "" : `máy tính ra ${laQ(kq) ? viet(kq) : kq}, câu ghi ${c.dapAn}`;
    }
    case "dung-sai": {
      const v = kq ?? menhDe(d.cuoi, t.phep);
      if (typeof v !== "boolean") throw new KhongDoc("lời giải không ra đúng hay sai");
      return v === c.dapAn ? "" : `máy thấy câu này ${v ? "đúng" : "sai"}, câu ghi ${c.dapAn ? "đúng" : "sai"}`;
    }
    case "noi": {
      if (kq !== undefined && !Array.isArray(kq)) throw new KhongDoc("lời giải không hợp dạng nối");
      const vp = d.veTrai.map((v, i) => {
        const k = kq ? null : tinh(v, t.phep);
        const dung = d.luaChon.filter((x) => {
          if (!k) return khop(x, kq![i]);
          const y = giaTri(x);
          if (!y) throw new KhongDoc(`vế phải “${x}” không phải số`);
          return y.chieu === k.chieu && bang(y.v, k.v);
        });
        if (dung.length !== 1) throw new Error(`“${v}” khớp với ${dung.length} vế phải`);
        return dung[0];
      });
      return vp.every((x, i) => x === c.dapAn[i]) ? "" : `máy nối ${vp.join(" | ")}, câu ghi ${c.dapAn.join(" | ")}`;
    }
    case "sap-xep": {
      if (kq !== undefined && !Array.isArray(kq)) throw new KhongDoc("lời giải không ra thứ tự");
      const so = (x: string) => { const v = giaTri(x); if (!v) throw new KhongDoc(`“${x}” không có giá trị để xếp`); return v; };
      if (!kq && trung([...new Set(d.luaChon.map((x) => so(x).chieu))].map(() => 0))) throw new KhongDoc("các thẻ khác loại đơn vị");
      const xep = kq ?? xepTheo(d, (x) => so(x).v, chieuXep(d));
      return xep.every((x, i) => x === c.dapAn[i]) ? "" : `máy xếp ${xep.join("; ")}, câu ghi ${c.dapAn.join("; ")}`;
    }
    case "dong-ho": {
      if (typeof kq !== "object" || !("gio" in kq)) throw new KhongDoc("lời giải không ra giờ");
      if (kq.gio < 1 || kq.gio > 12 || kq.phut % c.buocPhut) return `không đặt được ${kq.gio} giờ ${kq.phut} phút trên đồng hồ`;
      return kq.gio === c.dapAn.gio && kq.phut === c.dapAn.phut ? "" : `đề nói ${kq.gio}:${kq.phut}, câu ghi ${c.dapAn.gio}:${c.dapAn.phut}`;
    }
  }
}

const bangChu = (a: string, b: string) => { const x = docGiaTri(a), y = docGiaTri(b); return !!x && !!y && bang(x, y); };
const hoanVi = (a: readonly string[], b: readonly string[]) => [...a].sort().join("\n") === [...b].sort().join("\n");

/** Lựa chọn không trùng, đáp án nằm trong lựa chọn, đáp án điền đúng kiểu, gợi ý lỗi sai không trúng đáp án đúng */
function kiemCauTruc(c: CauHoi): string[] {
  const loi: string[] = [];
  if ("luaChon" in c) {
    if (trung(c.luaChon)) loi.push(`lựa chọn trùng chữ: ${c.luaChon.join(" | ")}`);
    const gt = c.luaChon.map(giaTri);
    gt.forEach((a, i) => gt.forEach((b, j) => {
      if (i < j && a && b && a.chieu === b.chieu && bang(a.v, b.v) && c.luaChon[i] !== c.luaChon[j]) loi.push(`hai lựa chọn bằng nhau về giá trị: ${c.luaChon[i]} và ${c.luaChon[j]}`);
    }));
  }
  switch (c.dang) {
    case "chon":
      if (c.luaChon.filter((x) => x === c.dapAn).length !== 1) loi.push(`đáp án “${c.dapAn}” không nằm đúng một lần trong lựa chọn`);
      for (const x of Object.keys(c.loiHayGap ?? {})) {
        if (!c.luaChon.includes(x)) loi.push(`gợi ý cho “${x}” mà không có lựa chọn đó`);
        if (x === c.dapAn) loi.push(`đáp án đúng “${x}” lại bị coi là lỗi hay gặp`);
      }
      break;
    case "noi":
      if (trung(c.veTrai)) loi.push("vế trái trùng nhau");
      if (c.veTrai.length !== c.luaChon.length || !hoanVi(c.luaChon, c.dapAn)) loi.push("đáp án câu nối không dùng đủ các lựa chọn");
      break;
    case "sap-xep":
      if (!hoanVi(c.luaChon, c.dapAn)) loi.push("đáp án câu sắp xếp không dùng đủ các lựa chọn");
      if (c.luaChon.join() === c.dapAn.join()) loi.push("các thẻ đã nằm sẵn đúng thứ tự");
      break;
    case "dien-so": {
      const kieu = c.dapAn.includes("{") ? "phan-so" : c.dapAn.includes(",") ? "thap-phan" : "nguyen", v = docGiaTri(c.dapAn);
      if (!v || /\p{L}/u.test(c.dapAn)) loi.push(`đáp án “${c.dapAn}” không phải một số`);
      if (kieu !== c.kieuSo) loi.push(`kieuSo là ${c.kieuSo} mà đáp án là ${c.dapAn}`);
      if (c.toiGian && v && viet(v) !== c.dapAn) loi.push(`đáp án ${c.dapAn} chưa tối giản`);
      if (/phân số còn thiếu|kết quả là phân số/.test(c.de) && kieu !== "phan-so") loi.push(`đề bảo viết phân số mà đáp án là ${c.dapAn}`);
      for (const x of Object.keys(c.loiHayGap ?? {})) if (bangChu(x, c.dapAn)) loi.push(`đáp án đúng “${x}” lại bị coi là lỗi hay gặp`);
    }
  }
  return loi;
}


/**
 * Dòng phép tính mẫu của câu giải toán, rút từ lời giải thích: "Số cây: 12 + 5 = 17." cho "12 + 5 = 17".
 */
export function dongMauGiaiToan(giaiThich: string[]): string[] {
  const ra: string[] = [];
  // dấu hai chấm dính vào chữ là của câu văn ("Bước 1: …"), phép chia viết cách hai bên
  for (const s of giaiThich.flatMap((x) => x.split(/(?<=\S):\s/))) for (const k of s.matchAll(/[\d(][\d\s,+−×:()=]*=[\d\s,+−×:()=]*/g)) {
    const d = k[0].replace(/[\s,:(]+$/, "").trim();
    if (/\d\s*$/.test(d) && d.split("=").length >= 2 && !d.split("=").some((x) => !x.trim())) ra.push(d);
  }
  return ra;
}

/** Câu giải toán: lời giải thích có phép tính đọc được và đúng, bước cần có nằm trong lời giải mẫu, lời giải mẫu tự được chấm đúng */
export function kiemGiaiToan(c: CauHoi): string[] {
  if (c.dang !== "giai-toan") return [];
  const loi: string[] = [], dong = dongMauGiaiToan(c.giaiThich);
  if (!dong.length) loi.push("giải thích không có dòng phép tính nào đọc được (dạng 12 + 5 = 17)");
  for (const d of dong) {
    const ve = d.split("=").map((x) => tinhBieuThuc(x));
    if (ve.some((x) => x === null)) { loi.push(`dòng mẫu “${d}” máy không đọc được hoặc chia cho 0`); continue; }
    const v = ve as NonNullable<(typeof ve)[number]>[];
    if (v.some((x) => x.t !== v[0].t || x.m !== v[0].m)) loi.push(`dòng mẫu sai số học: “${d}”`);
  }
  const rutRa = dong;
  for (const can of c.ketQuaCan ?? []) {
    const cv = tinhBieuThuc(can);
    if (!cv) { loi.push(`ketQuaCan “${can}” không phải số`); continue; }
    const co = rutRa.some((d) => { const k = tinhBieuThuc(d.split("=").at(-1) ?? ""); return !!k && k.t === cv.t && k.m === cv.m; });
    if (!co) loi.push(`ketQuaCan “${can}” không có ở dòng mẫu nào: ${rutRa.join(" ; ") || "(không có dòng)"}`);
  }
  const kq = chamGiaiToan(c, [...rutRa, c.dapAn]);
  if (!kq.dung) loi.push(`lời giải mẫu tự chấm vẫn SAI: ${kq.nhanXet.filter((x) => !x.ok).map((x) => x.chu).join(" / ")}`);
  const sai = chamGiaiToan(c, [...rutRa, `${c.dapAn.replace(/[^\d,]/g, "") || "0"}1`]);
  if (sai.dung) loi.push("đáp số sai mà máy vẫn chấm đúng");
  return loi;
}

/** Trường của hình chỉ để vẽ, bé không đọc thành chữ */
const KHONG_PHAI_CHU = ["loai", "vat", "kieu", "hinh", "danhDau", "mat"];
const chuHinh = (x: unknown): string[] => (typeof x === "string" ? [x] : Array.isArray(x) ? x.flatMap(chuHinh) : x && typeof x === "object" ? Object.entries(x).filter(([k]) => !KHONG_PHAI_CHU.includes(k)).flatMap(([, v]) => chuHinh(v)) : []);
const soHinh = (x: unknown): Q[] => (typeof x === "number" && Number.isInteger(x) && x >= 0 ? [q(x)] : typeof x === "string" ? cacSo(x) : Array.isArray(x) ? x.flatMap(soHinh) : x && typeof x === "object" ? Object.values(x).flatMap(soHinh) : []);

const CACH_VIET: [RegExp, string][] = [
  [/\d\.\d/, "dấu chấm giữa số"],
  [/[*÷·]/, "dấu phép tính lạ"],
  [/\d\s*[xX]\s*[\d(?]/, "chữ x thay dấu ×"],
  [/(?<!km|m)\/|\/(?!giờ|giây)/, "dấu / ngoài phân số"],
  [/[\d)?]\s*[-–—]\s*[\d(?]|(^|\s)[-–]\d/, "dấu trừ không phải −"],
  [/(?<![Nn]ăm )(?<![\d,])\d{4,}/, "số từ bốn chữ số chưa ngăn hàng nghìn"],
  [/(?<!\d)\d{1,3} \d{3}(?!\d)/, "ngăn hàng nghìn bằng dấu cách thường"],
  [/NaN|undefined|null|Infinity|\[object|\$\{/, "chữ lỗi của máy"],
  [/[{}]/, "ngoặc nhọn hỏng"],
];
/** Cách viết số và dấu kiểu Việt Nam trong mọi chữ bé nhìn thấy, kể cả lời giải thích và gợi ý */
function kiemCachViet(c: CauHoi): string[] {
  const ds = [c.de, ...("luaChon" in c ? c.luaChon : []), ...("veTrai" in c ? c.veTrai : []), ...(typeof c.dapAn === "string" ? [c.dapAn] : []), ...c.giaiThich, ...Object.values(c.loiHayGap ?? {}), ...chuHinh(c.hinh)];
  return soatCachViet(ds);
}
const soatCachViet = (ds: string[]): string[] => ds.flatMap((s) => {
    const b = s.replace(/\{[\d?]+\/[\d?]+\}/g, "1");
    return CACH_VIET.flatMap(([r, ten]) => { const k = r.exec(b); return k ? [`${ten}: “${k[0]}” trong “${s.replace(/\n/g, " ⏎ ")}”`] : []; });
  });

/** Các đẳng thức trong lời giải thích phải đúng: "(12 + 5) × 2 = 34". Đoạn máy không đọc được thì không xét. */
const kiemGiaiThich = (c: CauHoi): string[] => soatDangThuc(c.giaiThich);
function soatDangThuc(doan: string[]): string[] {
  const loi: string[] = [];
  // dấu hai chấm dính vào số là của câu văn ("chia cho 7: …"), phép chia viết cách hai bên
  for (const s of doan.flatMap((x) => x.split(/(?<=\S):\s/))) for (const k of s.matchAll(/[\d{(][\d  ,{}/+−×:()=]*=[\d  ,{}/+−×:()=]*/g)) {
    if (/^(dư|%)/.test(s.slice(k.index + k[0].length))) continue;
    const ve = k[0].replace(/[\s,:(]+$/, "").split("=").flatMap((x) => { try { return [tinh(x).v]; } catch { return []; } });
    // "? + 2 000 = 7 000": vế đầu thiếu phần chưa biết nên bỏ ra, vẫn so các vế sau với nhau
    if (/[+−×:]\s*$/.test(s.slice(0, k.index))) ve.shift();
    if (ve.slice(1).some((x, i) => !bang(x, ve[i]))) loi.push(`giải thích có đẳng thức sai: “${k[0].trim()}”`);
  }
  return loi;
}

const CACH_GOI: Record<string, RegExp> = {
  cm: /xăng-ti-mét/, km: /ki-lô-mét/, m: /(?<!-)mét(?! vuông)/, kg: /ki-lô-gam|cân/, g: /(?<!-)gam/, "%": /phần trăm/, "°C": /độ C/, "độ": /°/, "km/giờ": /ki-lô-mét trên giờ|km.+giờ/,
};
/** Đơn vị của đáp án phải là đơn vị đề nhắc tới; diện tích phải có ², thể tích phải có ³ */
function kiemDonVi(c: CauHoi): string[] {
  const dapAn = typeof c.dapAn === "string" ? c.dapAn : "", v = docGiaTri(dapAn);
  const dv = c.dang === "dien-so" || c.dang === "giai-toan" ? c.donVi : c.dang === "chon" && v ? dapAn.replace(/^[\d ,]*(\{.*?\})?/, "").trim() : "";
  if (!dv || !v) return [];
  const loi: string[] = [], thay = [c.de, ...chuHinh(c.hinh), c.hinh?.loai === "tien" ? "đồng" : ""].join(" "), goc = dv.replace(/[²³]$/, "");
  if (!new RegExp(`(?<!\\p{L})${goc}(?!\\p{L})`, "u").test(thay) && !CACH_GOI[goc]?.test(thay)) loi.push(`đơn vị “${dv}” không có trong đề`);
  const hoi = c.de.split(/(?<=[.?])\s+/).filter((x) => x.includes("?")).at(-1) ?? "";
  if (/^(mm|cm|dm|m|km)$/.test(goc)) {
    const bac = /[Tt]hể tích|mét khối/.test(hoi) ? "³" : /[Dd]iện tích|mét vuông|rộng bao nhiêu/.test(hoi) ? "²" : "";
    if (dv !== goc + bac) loi.push(`đơn vị “${dv}” không hợp câu hỏi “${hoi}”`);
  }
  // đếm người, cây, quyển thì không thể ra nửa
  const chiaNhoDuoc = c.maBai === "T4-20" && (dv === "cái bánh" || (dv === "thanh" && /sô-cô-la/.test(c.de)));
  if (!nguyen(v) && !laDonViDo(dv) && !chiaNhoDuoc) loi.push(`${dapAn} ${dv} không phải số nguyên`);
  return loi;
}

/** Phạm vi theo mục B1, xét trên số trong đề, hình, đáp án và các phép tính bé phải làm */
function kiemPhamVi(c: CauHoi, d: De, t: May): string[] {
  const luat = PHAM_VI[c.maBai];
  if (!luat) return [`chưa có luật phạm vi cho ${c.maBai}`];
  const so = [...d.s, ...soHinh(c.hinh), ...(typeof c.dapAn === "string" ? cacSo(c.dapAn) : []), ...t.phep.map((x) => x.kq)];
  const x = { d, phep: t.phep, buoc: t.buoc, so, luaChon: [...d.luaChon, ...d.veTrai].flatMap(cacSo) };
  return [...new Set(luat.flatMap((f) => f(x)))].map((y) => `VƯỢT PHẠM VI: ${y}`);
}

/**
 * Kiểm tra một câu hỏi Toán. Trả về danh sách lỗi, rỗng là câu tốt.
 * Đáp án được tính lại từ đề, hình và lựa chọn; trường dapAn chỉ dùng để so ở bước cuối.
 */
export function kiemTraCau(tho: unknown): string[] {
  const p = sCauHoi.safeParse(tho);
  if (!p.success) return [`sai cấu trúc: ${p.error.issues.map((x) => `${x.path.join(".")} ${x.message}`).join("; ")}`];
  const c = p.data, d = taoDe(c), t = taoMay();
  const loi = [...kiemCauTruc(c), ...kiemCachViet(c), ...kiemGiaiThich(c), ...kiemDonVi(c), ...kiemGiaiToan(c), ...khopHinh(d)];
  try {
    const x = kiemDapAn(c, d, t);
    if (x) loi.push(`SAI ĐÁP ÁN: ${x}`);
  } catch (e) {
    loi.push(`${e instanceof KhongDoc ? "KHÔNG ĐỌC ĐƯỢC" : e instanceof PhepHong ? "PHÉP TÍNH HỎNG" : "ĐỀ HỎNG"}: ${thongBao(e)}`);
  }
  return [...loi, ...kiemPhamVi(c, d, t)];
}

/** Bài giảng: cách viết số, và mọi đẳng thức viết trong chữ phải đúng */
export function kiemTraBaiGiang(bai: BaiHoc): string[] {
  return bai.baiGiang.flatMap((b, i) => {
    const chu = [b.tieuDe, ...b.chu.split("\n")];
    return [...soatCachViet([...chu, ...chuHinh(b.hinh)]), ...soatDangThuc(chu)].map((x) => `bài giảng bước ${i + 1}: ${x}`);
  });
}
