import { emailTuChuGo, tenTuEmail } from "./ten-dang-nhap";
import { createClient, isAuthRetryableFetchError, type AuthChangeEvent, type Session, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { taoDongCo, type KetQuaMay, type MayChu, type DieuKien } from "./dong-bo";
import type { Json } from "./kieu-csdl";
import type { Be } from "./kieu-luu";
import {
  MAT_KHAU_TOI_THIEU,
  type BaoCaoBe, type DichVuTaiKhoan, type DongY, type DuLieuGiaDinh, type KetQuaApi, type KetQuaDangNhap, type LoiApi, type LoiDangNhap,
  type MaLoi, type PhienPhuHuynh,
} from "./tai-khoan";

/**
 * Dịch vụ tài khoản thật, nói chuyện với Supabase. Chỉ được nạp khi build có VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY.
 *
 * Quy tắc cứng (quy tắc 7): chưa đăng nhập thì KHÔNG có yêu cầu mạng nào. Tạo client và đọc phiên từ localStorage không gọi mạng
 * khi chưa có phiên. Mọi lỗi đăng nhập đều dịch về LoiDangNhap, không bao giờ cho biết email có tồn tại hay không.
 * Không ghi email, biệt danh, mã vào log.
 */

const KHOA_LUU = "khu-vuon-xac-thuc";
const KHOA_KHOI_PHUC = "khu-vuon-khoi-phuc-mat-khau";
/** Dấu "đã đăng nhập và chưa tự thoát" (không chứa thông tin cá nhân), dùng chung giữa các tab, còn lại sau khi tải lại trang */
const KHOA_CO_PHIEN = "khu-vuon-co-phien";

/** null: không đọc được localStorage */
function docDauPhien(): boolean | null {
  try { return localStorage.getItem(KHOA_CO_PHIEN) === "1"; } catch { return null; }
}
function datDauPhien(co: boolean) {
  try { co ? localStorage.setItem(KHOA_CO_PHIEN, "1") : localStorage.removeItem(KHOA_CO_PHIEN); } catch { /* không có localStorage */ }
}

const sLoi = z.object({ ma: z.string(), thongBao: z.string(), thuLai: z.boolean() });
const sKetQuaGui = z.object({
  daNhan: z.number(), trung: z.number(),
  loi: z.array(z.object({ id: z.string().nullable().transform((x) => x ?? ""), ma: z.string() })),
  tienDo: z.array(z.object({ maBai: z.string(), trangThai: z.string(), onLai: z.string().nullable() })),
});
const sLuotMay = z.object({ id: z.string(), beId: z.string(), maBai: z.string(), batDau: z.string(), ketThuc: z.string(), soCau: z.number(), soDung: z.number() });
const sTraLoiMay = z.object({
  id: z.string(), beId: z.string(), luotId: z.string(), maBai: z.string(), mau: z.string(),
  mucDo: z.union([z.literal(1), z.literal(2), z.literal(3)]), hatGiong: z.number(), dapAnBe: z.string(), dung: z.boolean(),
  lanThu: z.number(), tuongTu: z.boolean(), luc: z.string(), ngay: z.string(), giay: z.number(),
});
const sThayDoi = z.object({
  luotHoc: z.array(sLuotMay), traLoi: z.array(sTraLoiMay),
  tienDoMay: z.array(z.object({ mayId: z.string(), duLieu: z.unknown(), capNhat: z.string() })),
  conTroMoi: z.number(), conCon: z.boolean(),
});
const sBaoCao = z.object({ gioHoc: z.number(), soCau: z.number(), soDung: z.number(), baiVung: z.array(z.string()), baiCanLuyen: z.array(z.string()) });
const sHangBe = z.object({
  id: z.string(), biet_danh: z.string(), con_vat: z.string(), lop: z.number().int().min(1).max(5),
  am_thanh: z.boolean(), phut_moi_ngay: z.number().nullable(),
});

/** Khách (client) của phụ huynh đang dùng, để dịch vụ thanh toán dùng chung đúng một phiên (không tạo client thứ hai cùng khoá lưu) */
let khachHienTai: SupabaseClient | null = null;
export const khachPhuHuynh = (): SupabaseClient | null => khachHienTai;

const loiApi = (ma: MaLoi, thongBao: string, thuLai = false): LoiApi => ({ ma, thongBao, thuLai });
const loiLa = loiApi("LOI_MAY_CHU", "Máy chủ trả dữ liệu lạ.", false);
const loiMatMang = loiApi("LOI_MAY_CHU", "Đang không có mạng hoặc máy chủ chưa trả lời.", true);

interface LoiTho { code?: string | null; message?: string; name?: string; status?: number | null }

/** Lỗi do mất mạng: fetch ném TypeError, supabase-js gói lại với status 0 hoặc không có mã */
function laMatMang(e: LoiTho, status?: number | null): boolean {
  const s = status ?? e.status ?? 0;
  if (s === 0 && !e.code) return true;
  return /failed to fetch|networkerror|load failed|network request failed|fetch failed/i.test(e.message ?? "");
}

/** Lỗi đăng nhập chỉ là tạm thời (mất mạng, máy chủ xác thực trả 5xx): thư viện vẫn giữ phiên trong máy, web cũng phải giữ */
const loiTamThoi = (e: LoiTho) => laMatMang(e, e.status) || isAuthRetryableFetchError(e) || e.status === 429;

/** Dịch lỗi PostgREST/RPC về LoiApi (C15) */
export function dichLoiBang(e: LoiTho, status?: number | null): { loi: LoiApi; matMang: boolean } {
  const s = status ?? e.status ?? 0;
  if (laMatMang(e, s)) return { loi: loiMatMang, matMang: true };
  const nhan = e.message ?? "";
  if (s === 401 || e.code === "session_not_found" || /session missing/i.test(nhan) || e.code === "PGRST301" || e.code === "PGRST303" || /jwt/i.test(nhan)) return { loi: loiApi("HET_PHIEN", "Phụ huynh cần đăng nhập lại."), matMang: false };
  if (s === 429 || e.code === "PT429" || nhan === "QUA_NHIEU") return { loi: loiApi("QUA_NHIEU", "Gọi quá nhanh, chờ một lát rồi thử lại.", true), matMang: false };
  if (e.code === "42501" || s === 403) return { loi: loiApi("KHONG_CO_QUYEN", "Không có quyền với dữ liệu này."), matMang: false };
  if (s === 400 || nhan === "DU_LIEU_SAI" || /^(22|23)/.test(e.code ?? "")) return { loi: loiApi("DU_LIEU_SAI", "Dữ liệu gửi lên không đúng."), matMang: false };
  return { loi: loiApi("LOI_MAY_CHU", "Máy chủ gặp lỗi, thử lại sau.", true), matMang: false };
}

function doiJwt(token: string): Record<string, unknown> | null {
  try {
    const p = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(decodeURIComponent(atob(p.padEnd(Math.ceil(p.length / 4) * 4, "=")).split("").map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0")).join("")));
  } catch { return null; }
}

function dichLoiAuth(e: LoiTho, kieu: "dang-nhap" | "dang-ky" | "mat-khau" | "chung"): LoiDangNhap {
  const ma = e.code ?? "";
  const s = e.status ?? 0;
  if (laMatMang(e, s)) return "MAT_MANG";
  if (ma === "weak_password" || (kieu !== "dang-nhap" && ma === "same_password")) return "MAT_KHAU_YEU";
  if (ma === "over_request_rate_limit" || ma === "over_email_send_rate_limit" || ma === "over_sms_send_rate_limit" || s === 429) return "QUA_NHIEU";
  if (ma === "email_not_confirmed") return "EMAIL_CHUA_XAC_MINH";
  if (ma === "user_banned") return "BI_KHOA"; // quản trị khoá tài khoản
  if (s >= 500) return "LOI_MAY_CHU";
  return "SAI_THONG_TIN";
}

export function taoDichVuSupabase(url: string, khoaCongKhai: string): DichVuTaiKhoan {
  const may: SupabaseClient = createClient(url, khoaCongKhai, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: KHOA_LUU, flowType: "implicit" },
  });
  khachHienTai = may;

  // ------------------------------------------------------------------ Phiên
  let session: Session | null = null;
  let hetPhien = false;        // phiên mất mà không phải do phụ huynh bấm thoát
  let dangThoat = false;
  let lanThoat = 0;            // số lần phụ huynh đã tự thoát, để yêu cầu gửi trước đó không bị coi là hết phiên
  let khoiPhuc = (() => { try { return sessionStorage.getItem(KHOA_KHOI_PHUC) === "1"; } catch { return false; } })();
  const datKhoiPhuc = (v: boolean) => { khoiPhuc = v; try { v ? sessionStorage.setItem(KHOA_KHOI_PHUC, "1") : sessionStorage.removeItem(KHOA_KHOI_PHUC); } catch { /* không có sessionStorage */ } };
  let dongYCache: { uid: string; co: boolean } | null = null; // kèm chủ: câu trả lời của người trước không dùng cho người sau
  /** Chỉ nhớ khi người hỏi vẫn là người đang đăng nhập (câu trả lời về muộn sau khi đổi tài khoản thì bỏ) */
  const nhoDongY = (uid: string | undefined, co: boolean) => { if (uid && session?.user.id === uid) dongYCache = { uid, co }; };
  const nguoiNghePhien = new Set<(p: PhienPhuHuynh | null) => void>();

  function suyPhien(s: Session | null): PhienPhuHuynh | null {
    if (!s) return null;
    const jwt = doiJwt(s.access_token);
    const amr = Array.isArray(jwt?.amr) ? (jwt!.amr as { method?: string; timestamp?: number }[]) : [];
    const mk = amr.filter((m) => m.method === "password" && typeof m.timestamp === "number").map((m) => m.timestamp as number);
    const dangNhapLuc = mk.length ? Math.max(...mk) : typeof jwt?.iat === "number" ? (jwt.iat as number) : Math.floor(Date.now() / 1000);
    return {
      id: s.user.id,
      email: s.user.email ?? "",
      tenDangNhap: tenTuEmail(s.user.email ?? "") ?? undefined,
      daXacMinhEmail: Boolean(s.user.email_confirmed_at),
      khoiPhucMatKhau: khoiPhuc || amr.some((m) => m.method === "recovery"),
      dangNhapLuc,
    };
  }
  const baoPhien = () => { const p = suyPhien(session); for (const cb of [...nguoiNghePhien]) { try { cb(p); } catch { /* người nghe lỗi */ } } };

  may.auth.onAuthStateChange((sk: AuthChangeEvent, s) => {
    const cu = session;
    session = s;
    if (s && sk !== "TOKEN_REFRESHED") datDauPhien(true); // lúc đang tự thoát, thư viện có thể làm mới token trước SIGNED_OUT
    if (sk === "INITIAL_SESSION") return;
    if (sk === "TOKEN_REFRESHED") {
      // Mở web lúc mất mạng với token đã hết hạn thì chưa có phiên; khi có mạng thư viện chỉ báo sự kiện này.
      if (cu && !hetPhien) return;
      hetPhien = false;
      baoPhien();
      dongCo.dieuKienDoi();
      return;
    }
    if (sk === "SIGNED_OUT") {
      dongYCache = null; datKhoiPhuc(false);
      // Phiên mất mà không do phụ huynh: hết hạn hoặc bị thu hồi. Tự thoát (ở tab nào cũng vậy) thì dấu đã được xoá trước.
      if (!dangThoat) hetPhien = docDauPhien() ?? cu !== null;
    } else if (sk === "SIGNED_IN" || sk === "PASSWORD_RECOVERY") { // đặt lại mật khẩu cũng là một phiên mới
      // Thư viện phát SIGNED_IN mỗi lần quay lại tab với đúng phiên cũ: khi đó không xoá cờ hết phiên
      if (!cu || cu.access_token !== s?.access_token) hetPhien = false;
      if (!cu || cu.user.id !== s?.user.id) dongYCache = null;
    }
    baoPhien();
    dongCo.dieuKienDoi();
  });

  /** Đọc phiên từ localStorage. Không gọi mạng nếu chưa có phiên. */
  async function docPhien(): Promise<Session | null> {
    try {
      const { data, error } = await may.auth.getSession();
      // Token hết hạn mà mất mạng hoặc máy chủ xác thực đang lỗi: thư viện trả phiên rỗng kèm lỗi, nhưng phiên vẫn còn trong máy. Giữ phiên đang có, nếu không
      // bé của chính mình bị coi là của tài khoản khác (đăng xuất-xoá sẽ không xoá gì).
      if (!data.session && error && loiTamThoi(error)) return session;
      session = data.session;
      if (session) { if (!dangThoat) datDauPhien(true); }
      else if (!dangThoat && docDauPhien()) hetPhien = true; // phiên đã lưu bị bỏ lúc mở web
    } catch { /* đọc lỗi thì giữ phiên đang có; đăng xuất thật đi qua onAuthStateChange */ }
    return session;
  }

  /**
   * Thử làm mới phiên một lần khi máy chủ báo hết hạn. Chỉ ghi nhận hết phiên khi bị từ chối hẳn;
   * mất mạng hay máy chủ lỗi thì thử lại sau.
   */
  async function lamMoiPhien(): Promise<"duoc" | "tu-choi" | "tam-thoi"> {
    const truoc = session; // bị từ chối thì thư viện xoá phiên trước khi trả về
    const thoat = lanThoat;
    const daThoat = () => dangThoat || thoat !== lanThoat;
    if (!truoc && !hetPhien) return "tam-thoi"; // đã thoát trong lúc yêu cầu đang chờ máy chủ
    try {
      const { data, error } = await may.auth.refreshSession();
      if (daThoat() || docDauPhien() === false) return "tam-thoi"; // tự thoát ở tab này hoặc tab khác
      if (error && loiTamThoi(error)) return "tam-thoi";
      if (error || !data.session) { if (truoc && (!session || session.access_token === truoc.access_token)) hetPhien = true; return "tu-choi"; }
      if (truoc && data.session.user.id !== truoc.user.id) return "tam-thoi"; // vừa đổi tài khoản: không gửi lại bằng phiên của người khác
      session = data.session;
      return "duoc";
    } catch { return "tam-thoi"; }
  }

  // ------------------------------------------------------------------ Đồng ý
  async function dongYDaCo(): Promise<boolean | null> {
    const uid = session?.user.id;
    if (!uid) return null;
    if (dongYCache?.uid === uid) return dongYCache.co;
    const kq = await goiBang(() => may.from("dong_y").select("dong_y").order("id", { ascending: false }).limit(1) as never);
    if (!kq.ok || session?.user.id !== uid) return null;
    const co = (kq.gt as { dong_y?: boolean }[] | null)?.[0]?.dong_y === true;
    nhoDongY(uid, co);
    return co;
  }

  // ------------------------------------------------------------------ Gọi máy chủ có làm mới phiên
  async function goiRpc<T>(ten: string, goi: unknown, sch: z.ZodType<T>): Promise<KetQuaMay<T>> {
    const uid = session?.user.id;
    for (let lan = 0; lan < 2; lan++) {
      const { data, error, status } = await may.rpc(ten as never, { goi: goi as Json } as never);
      if (error) {
        const d = dichLoiBang(error as LoiTho, status);
        if (d.loi.ma === "HET_PHIEN") {
          if (lan === 0) {
            const kq = await lamMoiPhien();
            if (kq === "duoc") continue;
            if (kq === "tam-thoi") return { ok: false, loi: loiMatMang, matMang: true };
          } else hetPhien = true; // đã làm mới được mà máy chủ vẫn từ chối
        }
        return { ok: false, loi: d.loi, matMang: d.matMang };
      }
      const tho = data as { ok?: boolean; loi?: unknown } | null;
      if (tho && tho.ok === false) {
        const l = sLoi.safeParse(tho.loi);
        if (!l.success) return { ok: false, loi: loiLa };
        if (l.data.ma === "CHUA_DONG_Y") nhoDongY(uid, false);
        if (l.data.ma === "HET_PHIEN") hetPhien = true;
        return { ok: false, loi: l.data as LoiApi };
      }
      const k = sch.safeParse(tho);
      return k.success ? { ok: true, gt: k.data } : { ok: false, loi: loiLa };
    }
    return { ok: false, loi: loiLa };
  }

  /** cuaUid: yêu cầu mang token của người này. Đã đổi người thì không làm mới phiên, không gọi lại, không đánh dấu hết phiên cho người mới. */
  async function goiBang<T>(f: () => PromiseLike<{ data: T | null; error: LoiTho | null; status: number }>, cuaUid?: string): Promise<KetQuaMay<T | null>> {
    for (let lan = 0; lan < 2; lan++) {
      const { data, error, status } = await f();
      if (error) {
        const d = dichLoiBang(error, status);
        if (d.loi.ma === "HET_PHIEN" && (!cuaUid || session?.user.id === cuaUid)) {
          if (lan === 0) {
            const kq = await lamMoiPhien();
            if (kq === "duoc") continue;
            if (kq === "tam-thoi") return { ok: false, loi: loiMatMang, matMang: true };
          } else hetPhien = true; // đã làm mới được mà máy chủ vẫn từ chối
        }
        return { ok: false, loi: d.loi, matMang: d.matMang };
      }
      return { ok: true, gt: data };
    }
    return { ok: false, loi: loiLa };
  }

  const mayChu: MayChu = {
    dongBo: (goi) => goiRpc("dong_bo_hoc_tap", goi, sKetQuaGui),
    layThayDoi: (a) => goiRpc("lay_thay_doi", a, sThayDoi) as Promise<KetQuaMay<never>>,
    async dsBe() {
      const kq = await goiBang(() => may.from("be").select("id,biet_danh,con_vat,lop,am_thanh,phut_moi_ngay").order("tao_luc").order("id") as never);
      if (!kq.ok) return kq;
      const ds: Be[] = [];
      for (const h of (kq.gt as unknown[] | null) ?? []) {
        const k = sHangBe.safeParse(h);
        if (k.success) ds.push({ id: k.data.id, bietDanh: k.data.biet_danh, conVat: k.data.con_vat, lop: k.data.lop as Be["lop"], amThanh: k.data.am_thanh, ...(k.data.phut_moi_ngay !== null ? { phutMoiNgay: k.data.phut_moi_ngay } : {}) });
      }
      return { ok: true, gt: ds };
    },
    async luuBe(be) {
      const phut = be.phutMoiNgay === undefined ? null : Math.round(be.phutMoiNgay);
      const kq = await goiBang(() => may.from("be").upsert({
        id: be.id, biet_danh: be.bietDanh.trim(), con_vat: be.conVat, lop: be.lop, am_thanh: be.amThanh,
        phut_moi_ngay: phut !== null && phut >= 1 && phut <= 1440 ? phut : null,
      }, { onConflict: "id" }) as never);
      return kq.ok ? { ok: true, gt: undefined } : kq;
    },
    async xoaBe(beId) {
      const kq = await goiBang(() => may.from("be").delete().eq("id", beId) as never);
      return kq.ok ? { ok: true, gt: undefined } : kq;
    },
  };

  const dongCo = taoDongCo({
    mayChu,
    daDangNhapNhanh: () => session !== null,
    taiKhoanId: () => session?.user.id ?? null,
    async dieuKien(): Promise<DieuKien> {
      if (!session) { await docPhien(); }
      if (!session) return hetPhien ? "het-phien" : "chua-dang-nhap";
      if (hetPhien) return "het-phien";
      const dy = await dongYDaCo();
      if (hetPhien) return "het-phien";
      if (dy === null) return "chua-ro"; // không đọc được việc đồng ý (mất mạng...): không gửi gì, không báo lỗi to
      return dy ? "san-sang" : "chua-dong-y";
    },
    dangOnline: () => (typeof navigator === "undefined" || navigator.onLine !== false),
    ngheOnline(cb) { if (typeof addEventListener !== "function") return () => {}; addEventListener("online", cb); return () => removeEventListener("online", cb); },
    datGio: (viec, ms) => setTimeout(viec, ms),
    huyGio: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
    bayGio: () => new Date(),
  });

  // Đọc phiên đã lưu (không gọi mạng khi chưa có) để trạng thái đồng bộ đúng ngay từ đầu
  void docPhien().then(() => dongCo.dieuKienDoi());

  // ------------------------------------------------------------------ Dịch vụ
  const ok = <T>(gt: T): { ok: true; gt: T } => ({ ok: true, gt });
  const sai = (loi: LoiDangNhap): { ok: false; loi: LoiDangNhap } => ({ ok: false, loi });
  const sach = (e: string) => e.trim().toLowerCase();
  const maHopLe = (m: string) => /^\d{6}$/.test(m.trim());

  async function giuaMang<T>(f: () => Promise<T>): Promise<T | "MAT_MANG"> {
    try { return await f(); } catch (e) { return laMatMang(e as LoiTho) ? "MAT_MANG" : (e as never); }
  }

  /** Edge cho người chưa đăng nhập (dang-ky, quen-mat-khau). Gọi thẳng bằng fetch với khoá công khai vì chưa có phiên để gửi kèm. */
  async function goiKhach(ham: string, than: Record<string, string>): Promise<KetQuaDangNhap<{ maKhoiPhuc: string }>> {
    let r: Response;
    try { r = await fetch(`${url}/functions/v1/${ham}`, { method: "POST", headers: { apikey: khoaCongKhai, "content-type": "application/json" }, body: JSON.stringify(than) }); }
    catch { return sai("MAT_MANG"); }
    const d = (await r.json().catch(() => null)) as { ma?: string; thongBao?: string; maKhoiPhuc?: string } | null;
    if (r.ok && typeof d?.maKhoiPhuc === "string") return ok({ maKhoiPhuc: d.maKhoiPhuc });
    if (d?.thongBao === "TEN_DA_CO" || d?.thongBao === "MAT_KHAU_YEU") return sai(d.thongBao);
    return sai(d?.ma === "QUA_NHIEU" ? "QUA_NHIEU" : d?.ma === "DU_LIEU_SAI" ? "SAI_THONG_TIN" : "LOI_MAY_CHU");
  }

  /** Nhập lại mật khẩu hiện tại trước việc nhạy cảm. Sai thì SAI_THONG_TIN, không lộ gì thêm. null = đúng. */
  async function xacThucLai(matKhauHienTai: string): Promise<LoiDangNhap | null> {
    const email = session?.user.email;
    if (!email) return "SAI_THONG_TIN";
    if (!matKhauHienTai) return "SAI_THONG_TIN";
    const r = await giuaMang(() => may.auth.signInWithPassword({ email, password: matKhauHienTai }));
    if (r === "MAT_MANG") return "MAT_MANG";
    if (r.error) { const l = dichLoiAuth(r.error, "dang-nhap"); return l === "EMAIL_CHUA_XAC_MINH" ? "SAI_THONG_TIN" : l; }
    return null;
  }

  /** Lỗi của các hàm chức năng (Edge) về dạng LoiApi */
  async function doiLoiHam(e: unknown): Promise<LoiApi> {
    const ngu = (e as { context?: unknown }).context;
    if (ngu instanceof Response) {
      try {
        const k = sLoi.safeParse(await ngu.json());
        if (k.success) return k.data as LoiApi;
      } catch { /* thân không phải JSON */ }
      return ngu.status === 401 ? loiApi("HET_PHIEN", "Phụ huynh cần đăng nhập lại.") : loiApi("LOI_MAY_CHU", "Máy chủ gặp lỗi, thử lại sau.", true);
    }
    return loiMatMang;
  }

  async function goiHam<T>(ten: string, than: unknown, sch: z.ZodType<T>): Promise<KetQuaApi<T>> {
    for (let lan = 0; lan < 2; lan++) {
      const { data, error } = await may.functions.invoke(ten, { body: than as Record<string, unknown> });
      if (error) {
        const l = await doiLoiHam(error);
        if (lan === 0 && l.ma === "HET_PHIEN" && session) {
          const kq = await lamMoiPhien();
          if (kq === "duoc") continue;
          if (kq === "tam-thoi") return { ok: false, loi: loiMatMang };
        }
        return { ok: false, loi: l };
      }
      const k = sch.safeParse(data);
      return k.success ? ok(k.data) : { ok: false, loi: loiLa };
    }
    return { ok: false, loi: loiLa };
  }

  return {
    coBackend: true,

    async phien() { await docPhien(); return suyPhien(session); },
    ngheDoiPhien(cb) { nguoiNghePhien.add(cb); return () => { nguoiNghePhien.delete(cb); }; },

    async dangKy(email, matKhau, lienHe = "") {
      if (matKhau.length < MAT_KHAU_TOI_THIEU) return sai("MAT_KHAU_YEU");
      if (!email.includes("@")) {
        const r = await goiKhach("dang-ky", { ten: sach(email), matKhau, lienHe: lienHe.trim() });
        if (!r.ok) return r;
        const vao = await this.dangNhap(email, matKhau);
        return vao.ok ? ok({ canXacMinh: false, maKhoiPhuc: r.gt.maKhoiPhuc }) : vao;
      }
      const r = await giuaMang(() => may.auth.signUp({ email: sach(email), password: matKhau }));
      if (r === "MAT_MANG") return sai("MAT_MANG");
      if (r.error) {
        const l = dichLoiAuth(r.error, "dang-ky");
        // Email đã có tài khoản: trả như đăng ký thường để không lộ email có tồn tại
        if (l === "SAI_THONG_TIN") return ok({ canXacMinh: true });
        return sai(l);
      }
      return ok({ canXacMinh: !r.data.session });
    },

    async dangNhap(email, matKhau) {
      const r = await giuaMang(() => may.auth.signInWithPassword({ email: emailTuChuGo(email), password: matKhau }));
      if (r === "MAT_MANG") return sai("MAT_MANG");
      if (r.error) return sai(dichLoiAuth(r.error, "dang-nhap"));
      hetPhien = false; datKhoiPhuc(false);
      return ok(undefined);
    },

    async guiLaiMaXacMinh(email) {
      const r = await giuaMang(() => may.auth.resend({ type: "signup", email: sach(email) }));
      if (r === "MAT_MANG") return sai("MAT_MANG");
      // Giới hạn tần suất của GoTrue thường chỉ áp cho email có thật: nuốt đi để không lộ email có tài khoản hay không.
      // Màn hình đã có đếm ngược 60 giây của riêng nó.
      if (r.error) { const l = dichLoiAuth(r.error, "chung"); if (l === "LOI_MAY_CHU") return sai(l); }
      return ok(undefined);
    },

    async xacMinhMa(email, ma, loai) {
      if (!maHopLe(ma)) return sai("SAI_THONG_TIN");
      const type = loai === "dang-ky" ? "signup" : loai === "khoi-phuc" ? "recovery" : "email_change";
      const r = await giuaMang(() => may.auth.verifyOtp({ email: sach(email), token: ma.trim(), type }));
      if (r === "MAT_MANG") return sai("MAT_MANG");
      if (r.error) return sai(dichLoiAuth(r.error, "chung"));
      if (loai === "khoi-phuc") { datKhoiPhuc(true); await docPhien(); baoPhien(); }
      return ok(undefined);
    },

    async quenMatKhau(email) {
      const r = await giuaMang(() => may.auth.resetPasswordForEmail(sach(email)));
      if (r === "MAT_MANG") return sai("MAT_MANG");
      // Như guiLaiMaXacMinh: lỗi tần suất không được lộ email có tồn tại
      return ok(undefined);
    },

    async datMatKhauMoi(matKhauMoi, dangXuatMayKhac) {
      if (matKhauMoi.length < MAT_KHAU_TOI_THIEU) return sai("MAT_KHAU_YEU");
      const r = await giuaMang(() => may.auth.updateUser({ password: matKhauMoi }));
      if (r === "MAT_MANG") return sai("MAT_MANG");
      if (r.error) return sai(dichLoiAuth(r.error, "mat-khau"));
      datKhoiPhuc(false);
      if (dangXuatMayKhac) { await giuaMang(() => may.auth.signOut({ scope: "others" })); }
      await docPhien(); baoPhien();
      return ok(undefined);
    },

    async doiEmail(emailMoi, matKhauHienTai) {
      const x = await xacThucLai(matKhauHienTai);
      if (x) return sai(x);
      const r = await giuaMang(() => may.auth.updateUser({ email: sach(emailMoi) }));
      if (r === "MAT_MANG") return sai("MAT_MANG");
      if (r.error) {
        const l = dichLoiAuth(r.error, "chung");
        if (l === "QUA_NHIEU" || l === "LOI_MAY_CHU") return sai(l);
        if (l === "SAI_THONG_TIN" && r.error.code !== "email_exists") return sai(l);
        // email_exists: vẫn trả ok để không lộ email có tồn tại
      }
      return ok(undefined);
    },

    datLaiBangMa: (ten, ma, matKhauMoi) => goiKhach("quen-mat-khau", { viec: "dat-lai", ten: sach(ten), ma: ma.trim(), matKhau: matKhauMoi }),
    xinMaKhoiPhuc: (ten, matKhau) => goiKhach("quen-mat-khau", { viec: "ma-moi", ten, matKhau }),

    async doiMatKhau(matKhauMoi, matKhauHienTai) {
      if (matKhauMoi.length < MAT_KHAU_TOI_THIEU) return sai("MAT_KHAU_YEU");
      const x = await xacThucLai(matKhauHienTai);
      if (x) return sai(x);
      const r = await giuaMang(() => may.auth.updateUser({ password: matKhauMoi }));
      if (r === "MAT_MANG") return sai("MAT_MANG");
      if (r.error) return sai(dichLoiAuth(r.error, "mat-khau"));
      return ok(undefined);
    },

    beCuaTaiKhoanKhac: (kho) => dongCo.beCuaTaiKhoanKhac(kho),
    beCuaTaiKhoanNay: (kho) => dongCo.beCuaTaiKhoanNay(kho),

    async dangXuat() {
      dangThoat = true; lanThoat++; datDauPhien(false);
      try { await may.auth.signOut({ scope: "local" }); } catch { /* mất mạng cũng phải thoát được trên máy này */ }
      session = null; hetPhien = false; dongYCache = null; datKhoiPhuc(false);
      dangThoat = false;
      baoPhien();
      dongCo.dieuKienDoi();
    },

    async dongYHienTai() {
      if (!(await docPhien())) return { ok: false, loi: loiApi("HET_PHIEN", "Phụ huynh cần đăng nhập lại.") };
      const uid = session?.user.id;
      const kq = await goiBang(() => may.from("dong_y").select("phien_ban,dong_y,luc").order("id", { ascending: false }).limit(1) as never);
      if (!kq.ok) return { ok: false, loi: kq.loi };
      const h = ((kq.gt as unknown as { phien_ban: string; dong_y: boolean; luc: string }[] | null) ?? [])[0];
      nhoDongY(uid, h ? h.dong_y === true : false);
      return ok<DongY | null>(h ? { phienBan: h.phien_ban, dongY: h.dong_y, luc: h.luc } : null);
    },

    async ghiDongY(phienBan, dongY) {
      const luc = await docPhien();
      if (!luc) return { ok: false, loi: loiApi("HET_PHIEN", "Phụ huynh cần đăng nhập lại.") };
      // Chụp token cùng uid: thư viện đọc phiên lúc gửi, đổi tài khoản chen vào thì câu đồng ý bị ghi cho nhà khác
      const uid = luc.user.id;
      let token = luc.access_token;
      const kq = await goiBang(() => {
        if (session?.user.id === uid) token = session.access_token; // lượt thử lại sau khi làm mới phiên
        return may.from("dong_y").insert({ phien_ban: phienBan, dong_y: dongY }).setHeader("Authorization", `Bearer ${token}`) as never;
      }, uid);
      if (!kq.ok) return { ok: false, loi: kq.loi };
      nhoDongY(uid, dongY);
      dongCo.dieuKienDoi();
      return ok(undefined);
    },

    async dsBe() {
      if (!(await docPhien())) return { ok: false, loi: loiApi("HET_PHIEN", "Phụ huynh cần đăng nhập lại.") };
      const kq = await mayChu.dsBe();
      return kq.ok ? ok(kq.gt) : { ok: false, loi: kq.loi };
    },
    luuBe: (be, moi) => dongCo.luuBe(be, moi),
    xoaBe: (beId) => dongCo.xoaBe(beId),
    xepXoaBe: (kho, beId) => dongCo.xepXoaBe(kho, beId),

    baoDuLieuMoi: (kho, beId) => dongCo.baoDuLieuMoi(kho, beId),
    dongBoNgay: (kho, beId) => dongCo.dongBoNgay(kho, beId),
    demChuaGui: (kho) => dongCo.demChuaGui(kho),
    chuyenTienDoThu: (kho) => dongCo.chuyenTienDoThu(kho),
    trangThaiDongBo: () => dongCo.trangThai(),
    ngheDongBo: (cb) => dongCo.nghe(cb),

    async baoCao(beId, tuNgay, denNgay, muiGio) {
      if (!(await docPhien())) return { ok: false, loi: loiApi("HET_PHIEN", "Phụ huynh cần đăng nhập lại.") };
      const kq = await goiRpc<BaoCaoBe>("bao_cao_be", { beId, tuNgay, denNgay, muiGio }, sBaoCao);
      return kq.ok ? ok(kq.gt) : { ok: false, loi: kq.loi };
    },

    async xuatDuLieu() {
      if (!(await docPhien())) return { ok: false, loi: loiApi("HET_PHIEN", "Phụ huynh cần đăng nhập lại.") };
      const kq = await goiHam<DuLieuGiaDinh>("xuat-du-lieu", {}, z.object({
        gia_dinh: z.unknown().optional(), be: z.array(z.unknown()), luot_hoc: z.array(z.unknown()), tra_loi: z.array(z.unknown()),
        tien_do: z.array(z.unknown()), dong_y: z.array(z.unknown()), khu_vuon: z.array(z.unknown()).optional(),
        don_hang: z.array(z.unknown()).optional(), quyen_dung: z.array(z.unknown()).optional(), tai_khoan: z.array(z.unknown()).optional(), thuong_tham_gia: z.array(z.unknown()).optional(), thuong_thang: z.array(z.unknown()).optional(), bao_cau: z.array(z.unknown()).optional(), // chặng 6; thiếu ở đây thì zod bỏ khỏi file tải về
      }) as z.ZodType<DuLieuGiaDinh>);
      return kq;
    },

    async xoaGiaDinh(cauXacNhan) {
      if (!(await docPhien())) return { ok: false, loi: loiApi("HET_PHIEN", "Phụ huynh cần đăng nhập lại.") };
      const kq = await goiHam("xoa-gia-dinh", { cauXacNhan }, z.object({ ok: z.literal(true) }));
      if (!kq.ok) return kq;
      // Người dùng đã bị xoá trên máy chủ: bỏ phiên ở máy này
      dangThoat = true; lanThoat++; datDauPhien(false);
      try { await may.auth.signOut({ scope: "local" }); } catch { /* đã xoá rồi, thoát cục bộ là đủ */ }
      session = null; dongYCache = null; dangThoat = false;
      baoPhien();
      dongCo.dieuKienDoi();
      return ok(undefined);
    },
  };
}
