import type { BaoCaoQuanTri, CauBiBao, ChiTietNha, DongNhatKy, DsThuong, GoiQuanTri, MatKhauMoi, MayMoi, MayXacThuc, TaiKhoanPh, ThongBaoPh, ThongBaoQuanTri, ThuongCuaToi, TongQuanQuanTri } from "./thanh-toan";
import { emailTuChuGo } from "./ten-dang-nhap";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { dichLoiBang, khachPhuHuynh } from "./tai-khoan-supabase";
import type { KetQuaApi, LoiApi, MaLoi } from "./tai-khoan";
import { khoanKhongGanDon, LoiXuLyKhoan } from "./thanh-toan";
import type {
  BaiChoDuyet, DichVuQuanTri, DichVuThanhToan, DonHang, DonQuanTri, DonVuaTao, Goi, QuyenDung, VaiTroQuanTri,
} from "./thanh-toan";

/**
 * Dịch vụ thanh toán và quản trị thật, nói chuyện với Supabase (hợp đồng ở thanh-toan.ts, C14, C15).
 * Số tiền, hạn gói, trạng thái đơn luôn do máy chủ quyết; nơi này chỉ hiển thị.
 *
 * Quy tắc cứng (quy tắc 7): chưa đăng nhập thì KHÔNG có yêu cầu mạng nào. getSession chỉ đọc bộ nhớ máy.
 * Phụ huynh dùng chung client với tài khoản (khachPhuHuynh), quản trị dùng client riêng lưu theo tab (sessionStorage)
 * nên đóng tab là hết phiên quản trị và không đè phiên phụ huynh.
 * Không ghi email, mã đơn, số tiền vào log. Không lưu số thẻ hay thông tin ngân hàng.
 */

const sLoi = z.object({ ma: z.string(), thongBao: z.string(), thuLai: z.boolean() });
const sLoiBoc = z.object({ ok: z.literal(false), loi: sLoi });
const sTrangThai = z.enum(["cho-tra", "da-tra", "het-han", "cho-kiem-tra"]);
const sDon = z.object({
  id: z.string(), goiId: z.string(), tenGoi: z.string(), soTien: z.number(), trangThai: sTrangThai,
  taoLuc: z.string(), hetHanThanhToanLuc: z.string(), goiHetHanLuc: z.string().optional(), hoanLuc: z.string().optional(),
});
const sDonQuanTri = sDon.extend({ giaDinhId: z.string(), lyDoChoKiemTra: z.string().optional(), maDon: z.string().optional(), maGiaoDich: z.string().optional() });
const sKhoanLa = z.object({ id: z.string(), maGiaoDich: z.string(), maDon: z.string(), soTien: z.number(), lyDoChoKiemTra: z.string(), nhanLuc: z.string(), daXuLy: z.boolean() });
const sGoi = z.object({
  id: z.string(), ma: z.enum(["mien-phi", "thang", "nam"]), ten: z.string(), gia: z.number(), so_ngay: z.number(),
  hoan_tien: z.string(), mo_ta: z.array(z.string()),
});
const sBai = z.object({
  maBai: z.string(), phienBan: z.number(), tieuDe: z.string(),
  trangThai: z.enum(["cho-duyet", "da-duyet", "tra-lai"]), ghiChu: z.string().optional(),
});
const sTaiKhoan = z.object({ id: z.string(), ten: z.string(), coTen: z.boolean(), tuDangKy: z.boolean(), vip: z.boolean(), ghiChu: z.string(), lienHe: z.string(), giaDinhId: z.string(), taoLuc: z.string(), goiHetHanLuc: z.string().optional(), khoa: z.boolean() });
const sMatKhauMoi = z.object({ id: z.string(), ten: z.string(), matKhau: z.string(), maKhoiPhuc: z.string() });
const sThuong = z.object({ ok: z.literal(true), thang: z.string(),
  be: z.array(z.object({ beId: z.string(), ten: z.string(), conVat: z.string(), lop: z.number(), ma: z.number().optional(), soNgay: z.number(), soNgayTruoc: z.number() })),
  daTrao: z.array(z.object({ thang: z.string(), lop: z.number(), ten: z.string(), ma: z.number(), cuaToi: z.boolean(), moi: z.boolean() })) });
const so = z.number(), sSoBai = z.object({ ma: z.string(), luot: so, dung: so, cau: so }).array();
const sBaoCao = z.object({ ok: z.literal(true), soNha: so, nhaMoi: so, beTheoLop: z.object({ lop: so, so, dangHoc: so }).array(), theoNgay: z.object({ ngay: z.string(), be: so, luot: so }).array(),
  baiNhieu: sSoBai, baiKho: sSoBai, vip: so, conGoi: so, sapHet: so, choXuLy: so, thu: z.object({ thang: z.string(), tien: so, don: so }).array() });
const sDsThuong = z.object({ ok: z.literal(true), daHet: z.boolean(),
  ungVien: z.array(z.object({ beId: z.string(), ten: z.string(), lop: z.number(), ma: z.number(), soNgay: z.number(), taiKhoan: z.string(), lienHe: z.string(), daThuong: z.number() })),
  daTrao: z.array(z.object({ lop: z.number(), beId: z.string(), ten: z.string(), ma: z.number(), soNgay: z.number() })) });
const sOk = z.object({ ok: z.literal(true) });
const sNhatKy = z.object({ id: z.string(), luc: z.string(), ten: z.string(), hanhDong: z.string(), ve: z.string(), lyDo: z.string().optional() });
const sChiTietNha = z.object({ ok: z.literal(true), taiKhoan: sTaiKhoan, dangNhapLuc: z.string().optional(),
  be: z.object({ lop: so, luot30: so, hocLuc: z.string().optional() }).array(), don: sDonQuanTri.array(), nhatKy: sNhatKy.array() });
const sLyDoBao = z.enum(["dap-an-sai", "de-kho-hieu", "hinh-sai", "khac"]);
const sCauBiBao = z.object({ maBai: z.string(), mau: z.string(), mucDo: z.union([z.literal(1), z.literal(2), z.literal(3)]), hat: so, de: z.string(), dapAn: z.string(), traLoi: z.string(), soNha: so, luc: z.string(),
  ids: z.string().array(), y: z.object({ lyDo: sLyDoBao, ghiChu: z.string() }).array(), ketQua: z.enum(["da-sua", "khong-sai"]).optional(), xuLyLuc: z.string().optional() });
const sTongQuan = z.object({ ok: z.literal(true), tienCho: so, cauBao: so, baiCho: so, sapHet: so, thuong: z.object({ thang: z.string(), khoiCho: so.array() }),
  nhaMoi7: so, beHocHomNay: so, luotHomNay: so, thuThangNay: so, taiKhoanKhoa: so, moiNhat: z.object({ ten: z.string(), taoLuc: z.string() }).array() });
const sGoiQuanTri = z.object({ id: z.string(), ma: z.enum(["mien-phi", "thang", "nam"]), ten: z.string(), gia: so, soNgay: so, hoanTien: z.string(), moTa: z.string().array(), dangBan: z.boolean(), daBan: so });
const sThongBao = z.object({ id: z.string(), tieuDe: z.string(), noiDung: z.string(), dangLuc: z.string(), hetHanLuc: z.string(), daNgung: z.boolean() });
const sTinPh = z.object({ id: z.string(), tieu_de: z.string(), noi_dung: z.string(), dang_luc: z.string() });
const sVaiTro = z.enum(["quan-tri", "giao-vien"]);

const MA_LOI: readonly string[] = ["HET_PHIEN", "KHONG_CO_QUYEN", "CHUA_DONG_Y", "DU_LIEU_SAI", "QUA_NHIEU", "HET_GOI", "SAI_SO_TIEN", "LOI_MAY_CHU"];
const loiApi = (ma: MaLoi, thongBao: string, thuLai = false): LoiApi => ({ ma, thongBao, thuLai });
const loiLa = loiApi("LOI_MAY_CHU", "Máy chủ trả dữ liệu lạ.", false);
const loiMatMang = loiApi("LOI_MAY_CHU", "Đang không có mạng hoặc máy chủ chưa trả lời.", true);
const loiChuaDangNhap = loiApi("HET_PHIEN", "Phụ huynh cần đăng nhập lại.");
const loiChungQuanTri = loiApi("KHONG_CO_QUYEN", "Email, mật khẩu hoặc mã hai lớp chưa đúng.");

/** Mã lỗi lạ từ máy chủ thì coi là lỗi máy chủ, không cho lọt chuỗi tuỳ ý vào giao diện */
const chuanLoi = (l: { ma: string; thongBao: string; thuLai: boolean }): LoiApi =>
  ({ ma: (MA_LOI.includes(l.ma) ? l.ma : "LOI_MAY_CHU") as MaLoi, thongBao: l.thongBao, thuLai: l.thuLai });

function doiJwt(token: string): Record<string, unknown> | null {
  try {
    const p = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(p.padEnd(Math.ceil(p.length / 4) * 4, "=")));
  } catch { return null; }
}

/** Lỗi của hàm chức năng (Edge) về LoiApi */
async function doiLoiHam(e: unknown): Promise<LoiApi> {
  const ngu = (e as { context?: unknown }).context;
  if (ngu instanceof Response) {
    try {
      const k = sLoi.safeParse(await ngu.json());
      if (k.success) return chuanLoi(k.data);
    } catch { /* thân không phải JSON */ }
    return ngu.status === 401 ? loiChuaDangNhap : loiApi("LOI_MAY_CHU", "Máy chủ gặp lỗi, thử lại sau.", true);
  }
  return loiMatMang;
}

/** Gọi hàm trong cơ sở dữ liệu (RPC), kiểm kết quả bằng zod, đổi lỗi về dạng C15 */
async function goiRpc<T, U>(may: SupabaseClient, ten: string, tham: Record<string, unknown> | undefined, sch: z.ZodType<T>, lay: (d: T) => U): Promise<KetQuaApi<U>> {
  let r;
  try { r = await may.rpc(ten, tham); } catch { return { ok: false, loi: loiMatMang }; }
  if (r.error) return { ok: false, loi: dichLoiBang(r.error, r.status).loi };
  const boc = sLoiBoc.safeParse(r.data);
  if (boc.success) return { ok: false, loi: chuanLoi(boc.data.loi) };
  const k = sch.safeParse(r.data);
  return k.success ? { ok: true, gt: lay(k.data) } : { ok: false, loi: loiLa };
}

async function goiHam<T>(may: SupabaseClient, ten: string, than: Record<string, unknown>, sch: z.ZodType<T>): Promise<KetQuaApi<T>> {
  let r;
  try { r = await may.functions.invoke(ten, { body: than }); } catch { return { ok: false, loi: loiMatMang }; }
  if (r.error) return { ok: false, loi: await doiLoiHam(r.error) };
  const k = sch.safeParse(r.data);
  return k.success ? { ok: true, gt: k.data } : { ok: false, loi: loiLa };
}

/** Có phiên đã lưu trên máy không (đọc bộ nhớ, không gọi mạng khi chưa có phiên) */
async function coPhien(may: SupabaseClient): Promise<boolean> {
  try { return Boolean((await may.auth.getSession()).data.session); } catch { return false; }
}

export function taoThanhToanSupabase(url: string, khoaCongKhai: string): { thanhToan: DichVuThanhToan; quanTri: DichVuQuanTri } {
  // ------------------------------------------------------------------ Phụ huynh
  /** Client của phụ huynh nếu đã đăng nhập, ngược lại null (không gọi mạng) */
  async function khachDaDangNhap(): Promise<SupabaseClient | null> {
    const may = khachPhuHuynh();
    return may && (await coPhien(may)) ? may : null;
  }
  const chuaDn = <T>(): KetQuaApi<T> => ({ ok: false, loi: loiChuaDangNhap });

  /** Mã KV đọc thẳng từ bảng (RLS chỉ cho thấy đơn nhà mình). Hỏng thì thôi, màn hình dùng mã đơn nội bộ. */
  async function themMaDon(may: SupabaseClient, ds: DonHang[]): Promise<DonHang[]> {
    if (!ds.length) return ds;
    try {
      const k = z.array(z.object({ id: z.string(), ma_don: z.string() })).safeParse((await may.from("don_hang").select("id, ma_don").in("id", ds.map((d) => d.id))).data);
      const ma = new Map(k.success ? k.data.map((x) => [x.id, x.ma_don]) : []);
      return ds.map((d) => ({ ...d, maDon: ma.get(d.id) }));
    } catch { return ds; }
  }

  const thanhToan: DichVuThanhToan = {
    coBackend: true,

    async dsGoi() {
      const may = await khachDaDangNhap();
      if (!may) return chuaDn();
      let r;
      try { r = await may.from("goi").select("id, ma, ten, gia, so_ngay, hoan_tien, mo_ta").eq("dang_ban", true).order("gia", { ascending: true }); }
      catch { return { ok: false, loi: loiMatMang }; }
      if (r.error) return { ok: false, loi: dichLoiBang(r.error, r.status).loi };
      const k = z.array(sGoi).safeParse(r.data);
      if (!k.success) return { ok: false, loi: loiLa };
      const ds: Goi[] = k.data.map((g) => ({ id: g.id, ma: g.ma, ten: g.ten, gia: g.gia, soNgay: g.so_ngay, hoanTien: g.hoan_tien, moTa: g.mo_ta }));
      return { ok: true, gt: ds };
    },

    async noiDungTraPhi(phienBan) {
      const may = await khachDaDangNhap();
      if (!may) return chuaDn();
      const s = z.union([z.object({ moi: z.literal(false) }), z.object({ moi: z.literal(true), phienBan: z.string(), tep: z.record(z.string(), z.unknown()) })]);
      const k = await goiHam(may, "noi-dung-tra-phi", { phienBan }, s);
      return k.ok ? { ok: true, gt: k.gt.moi ? { phienBan: k.gt.phienBan, tep: k.gt.tep } : null } : k;
    },
    async quyenDung() {
      const may = await khachDaDangNhap();
      if (!may) return chuaDn();
      const s = z.object({ ok: z.literal(true), conGoi: z.boolean(), vip: z.boolean().optional(), hetHanLuc: z.string().optional(), sapHet: z.boolean() });
      return goiRpc(may, "quyen_dung_cua_toi", undefined, s, (d): QuyenDung => ({ conGoi: d.conGoi, vip: d.vip, hetHanLuc: d.hetHanLuc, sapHet: d.sapHet }));
    },

    async taoDon(goiId, khoaChongLap) {
      const may = await khachDaDangNhap();
      if (!may) return chuaDn();
      const s = z.object({ don: sDon, maDon: z.string(), noiDungQR: z.string(), soTaiKhoanHienThi: z.string(),
        chuyenKhoan: z.object({ nganHang: z.string(), soTaiKhoan: z.string(), tenNhan: z.string(), noiDung: z.string() }).optional() });
      return goiHam<DonVuaTao>(may, "tao-don-hang", { goiId, khoaChongLap }, s);
    },

    async trangThaiDon(donId) {
      const may = await khachDaDangNhap();
      if (!may) return chuaDn();
      return goiRpc(may, "trang_thai_don", { goi: { donId } }, z.object({ ok: z.literal(true), don: sDon }), (d): DonHang => d.don).then(async (k) => (k.ok && k.gt.trangThai !== "cho-tra" ? { ok: true, gt: (await themMaDon(may, [k.gt]))[0] } : k));
    },

    async lichSuDon() {
      const may = await khachDaDangNhap();
      if (!may) return chuaDn();
      return goiRpc(may, "lich_su_don", undefined, z.object({ ok: z.literal(true), don: z.array(sDon) }), (d): DonHang[] => d.don).then(async (k) => (k.ok ? { ok: true, gt: await themMaDon(may, k.gt) } : k));
    },

    async thongBao() {
      const may = await khachDaDangNhap();
      if (!may) return chuaDn();
      let r;
      // Chính sách của bảng chỉ cho thấy tin còn hạn và chưa gỡ
      try { r = await may.from("thong_bao").select("id, tieu_de, noi_dung, dang_luc").order("dang_luc", { ascending: false }).limit(3); }
      catch { return { ok: false, loi: loiMatMang }; }
      if (r.error) return { ok: false, loi: dichLoiBang(r.error, r.status).loi };
      const k = z.array(sTinPh).safeParse(r.data);
      return k.success ? { ok: true, gt: k.data.map((t): ThongBaoPh => ({ id: t.id, tieuDe: t.tieu_de, noiDung: t.noi_dung, dangLuc: t.dang_luc })) } : { ok: false, loi: loiLa };
    },

    async thuongCuaToi() {
      const may = await khachDaDangNhap();
      return may ? goiRpc(may, "thuong_cua_toi", undefined, sThuong, ({ thang, be, daTrao }): ThuongCuaToi => ({ thang, be, daTrao })) : chuaDn();
    },
    async datThamGiaThuong(beId, co) {
      const may = await khachDaDangNhap();
      return may ? goiRpc(may, "thuong_dat_tham_gia", { p_be: beId, p_co: co }, z.object({ ok: z.literal(true), ma: z.number().optional() }), (d) => ({ ma: d.ma })) : chuaDn();
    },
    async guiBaoCau(cau) {
      const may = await khachDaDangNhap();
      return may ? goiRpc(may, "gui_bao_cau", { goi: cau }, sOk, () => undefined) : chuaDn();
    },
  };

  // ------------------------------------------------------------------ Quản trị
  let mayQuanTri: SupabaseClient | null = null;
  /** Tạo lúc cần. Tạo client không gọi mạng. Phiên lưu theo tab nên đóng tab là phải đăng nhập lại. */
  function khachQuanTri(): SupabaseClient {
    if (!mayQuanTri) {
      let luu: Storage | undefined;
      try { luu = window.sessionStorage; } catch { luu = undefined; }
      mayQuanTri = createClient(url, khoaCongKhai, {
        auth: { persistSession: Boolean(luu), storage: luu, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "khu-vuon-quan-tri" },
      });
    }
    return mayQuanTri;
  }
  async function khachQuanTriDaDangNhap(): Promise<SupabaseClient | null> {
    const may = khachQuanTri();
    return (await coPhien(may)) ? may : null;
  }

  async function vaiTroHienTai(may: SupabaseClient): Promise<VaiTroQuanTri | null> {
    const phien = (await may.auth.getSession()).data.session;
    // Phiên chưa qua lớp xác thực thứ hai thì không phải quản trị (máy chủ cũng kiểm lại ở mọi hàm)
    if (!phien || doiJwt(phien.access_token)?.aal !== "aal2") return null;
    try {
      const r = await may.rpc("vai_tro_hien_tai");
      if (r.error) return null;
      const k = sVaiTro.safeParse(r.data);
      return k.success ? k.data : null;
    } catch { return null; }
  }

  /** Xin Auth một khoá mới cho điện thoại. Dọn trước những lần cài bỏ dở, nếu không Auth báo trùng tên. */
  async function dangKyMay(may: SupabaseClient, ten: string, taiKhoan: string): Promise<KetQuaApi<MayMoi>> {
    const ds = await may.auth.mfa.listFactors();
    if (ds.error) return { ok: false, loi: dichLoiBang(ds.error, ds.error.status).loi };
    for (const f of ds.data.all) if (f.status !== "verified") await may.auth.mfa.unenroll({ factorId: f.id });
    const r = await may.auth.mfa.enroll({ factorType: "totp", friendlyName: ten, issuer: "Khu vuon" });
    if (r.error) {
      if (r.error.code === "mfa_factor_name_conflict") return { ok: false, loi: loiApi("DU_LIEU_SAI", "Tên này đã dùng cho điện thoại khác.") };
      if (r.error.code === "too_many_enrolled_mfa_factors") return { ok: false, loi: loiApi("DU_LIEU_SAI", "Đã có quá nhiều điện thoại. Gỡ bớt máy cũ trước.") };
      return { ok: false, loi: dichLoiBang(r.error, r.error.status).loi };
    }
    const khoa = r.data.totp.secret;
    return { ok: true, gt: { id: r.data.id, ten, khoa, maQR: `otpauth://totp/KhuVuon:${encodeURIComponent(taiKhoan)}?secret=${khoa}&issuer=KhuVuon` } };
  }
  const tenHien = (email: string | undefined) => (email ?? "").replace(/@phu-huynh\.invalid$/, "").slice(0, 60);
  /** Trả "dung", lỗi mạng hay lỗi gõ quá nhiều, hoặc null nếu mã sai. Mã đúng với một trong các điện thoại thì xong. Người dùng không phải chọn đang cầm máy nào. */
  async function thuMa(may: SupabaseClient, dsId: string[], ma: string): Promise<"dung" | LoiApi | null> {
    let loiMay: LoiApi | null = null;
    for (const factorId of dsId) {
      const r = await may.auth.mfa.challengeAndVerify({ factorId, code: ma });
      if (!r.error) return "dung";
      if (!r.error.status || r.error.status >= 500 || r.error.status === 429) loiMay = r.error.status === 429 ? loiApi("QUA_NHIEU", "Gõ mã nhiều lần quá. Đợi một phút rồi thử lại.", true) : loiMatMang;
    }
    return loiMay;
  }
  const maSai = loiApi("DU_LIEU_SAI", "Mã chưa đúng. Đợi mã mới hiện trên điện thoại rồi gõ lại nhé.");

  const quanTri: DichVuQuanTri = {
    coBackend: true,

    async dsGoi() {
      const may = await khachQuanTriDaDangNhap();
      if (!may) return chuaDn();
      let r;
      try { r = await may.from("goi").select("id, ma, ten, gia, so_ngay, hoan_tien, mo_ta").eq("dang_ban", true).order("gia", { ascending: true }); }
      catch { return { ok: false, loi: loiMatMang }; }
      if (r.error) return { ok: false, loi: dichLoiBang(r.error, r.status).loi };
      const k = z.array(sGoi).safeParse(r.data);
      if (!k.success) return { ok: false, loi: loiLa };
      return { ok: true, gt: k.data.map((g) => ({ id: g.id, ma: g.ma, ten: g.ten, gia: g.gia, soNgay: g.so_ngay, hoanTien: g.hoan_tien, moTa: g.mo_ta })) };
    },

    async vaiTro() {
      const may = await khachQuanTriDaDangNhap();
      return may ? vaiTroHienTai(may) : null;
    },

    async dangNhap(email, matKhau, maHaiLop) {
      const may = khachQuanTri();
      // "local": mặc định của Supabase là đăng xuất mọi máy, khi đó ai biết mật khẩu mà không có mã cũng đẩy được quản trị ra ngoài
      const huy = async () => { try { await may.auth.signOut({ scope: "local" }); } catch { /* bỏ qua */ } };
      if (!/^\d{6}$/.test(maHaiLop.trim())) return { ok: false, loi: loiChungQuanTri };
      try {
        const r1 = await may.auth.signInWithPassword({ email: emailTuChuGo(email), password: matKhau });
        if (r1.error) {
          const l = dichLoiBang(r1.error, r1.error.status).loi;
          return { ok: false, loi: l.ma === "LOI_MAY_CHU" || l.ma === "QUA_NHIEU" ? l : loiChungQuanTri };
        }
        const dsYeuTo = await may.auth.mfa.listFactors();
        const yeuTo = (dsYeuTo.data?.totp ?? []).filter((f) => f.status === "verified").map((f) => f.id);
        if (dsYeuTo.error || !yeuTo.length) { await huy(); return { ok: false, loi: loiChungQuanTri }; }
        const r2 = await thuMa(may, yeuTo, maHaiLop.trim());
        if (r2 !== "dung") { await huy(); return { ok: false, loi: r2 ?? loiChungQuanTri }; }
        const vt = await vaiTroHienTai(may);
        if (!vt) { await huy(); return { ok: false, loi: loiChungQuanTri }; }
        return { ok: true, gt: vt };
      } catch {
        await huy();
        return { ok: false, loi: loiMatMang };
      }
    },

    async dangXuat() {
      if (!mayQuanTri) return;
      try { await mayQuanTri.auth.signOut({ scope: "local" }); } catch { /* bỏ qua: phiên theo tab */ }
    },

    async batDauCaiMa(email, matKhau) {
      const may = khachQuanTri();
      const huy = async () => { try { await may.auth.signOut({ scope: "local" }); } catch { /* bỏ qua */ } };
      try {
        const r1 = await may.auth.signInWithPassword({ email: emailTuChuGo(email), password: matKhau });
        if (r1.error) {
          const l = dichLoiBang(r1.error, r1.error.status).loi;
          return { ok: false, loi: l.ma === "LOI_MAY_CHU" || l.ma === "QUA_NHIEU" ? l : loiChungQuanTri };
        }
        const duoc = await may.rpc("can_cai_ma");
        if (duoc.error || duoc.data !== true) { await huy(); return { ok: false, loi: duoc.error ? dichLoiBang(duoc.error, duoc.status).loi : loiChungQuanTri }; }
        const k = await dangKyMay(may, "Điện thoại đầu tiên", tenHien(r1.data.user.email));
        if (!k.ok) await huy();
        return k;
      } catch { await huy(); return { ok: false, loi: loiMatMang }; }
    },

    async xacNhanMay({ id, ten }, ma) {
      const may = await khachQuanTriDaDangNhap();
      if (!may) return chuaDn();
      if (!/^\d{6}$/.test(ma)) return { ok: false, loi: maSai };
      try {
        const kq = await thuMa(may, [id], ma);
        if (kq !== "dung") return { ok: false, loi: kq ?? maSai };
        const vt = await vaiTroHienTai(may);
        if (!vt) return { ok: false, loi: loiChungQuanTri };
        await may.rpc("quan_tri_ghi_ma", { p_viec: "them", p_ten: ten });
        return { ok: true, gt: vt };
      } catch { return { ok: false, loi: loiMatMang }; }
    },

    async dsMayXacThuc() {
      const may = await khachQuanTriDaDangNhap();
      if (!may) return chuaDn();
      try {
        const r = await may.auth.mfa.listFactors();
        if (r.error) return { ok: false, loi: dichLoiBang(r.error, r.error.status).loi };
        return { ok: true, gt: r.data.totp.filter((f) => f.status === "verified").map((f): MayXacThuc => ({ id: f.id, ten: f.friendly_name || "Điện thoại", themLuc: f.created_at })).sort((a, b) => a.themLuc.localeCompare(b.themLuc)) };
      } catch { return { ok: false, loi: loiMatMang }; }
    },

    async themMay(ten) {
      const may = await khachQuanTriDaDangNhap();
      if (!may) return chuaDn();
      try { return await dangKyMay(may, ten, tenHien((await may.auth.getSession()).data.session?.user.email)); } catch { return { ok: false, loi: loiMatMang }; }
    },

    async goMay(id, maConLai) {
      const may = await khachQuanTriDaDangNhap();
      if (!may) return chuaDn();
      if (!/^\d{6}$/.test(maConLai)) return { ok: false, loi: maSai };
      try {
        const ds = await may.auth.mfa.listFactors();
        if (ds.error) return { ok: false, loi: dichLoiBang(ds.error, ds.error.status).loi };
        const xacNhan = ds.data.totp.filter((f) => f.status === "verified"), bo = xacNhan.find((f) => f.id === id), con = xacNhan.filter((f) => f.id !== id);
        if (!bo) return { ok: false, loi: loiApi("DU_LIEU_SAI", "Không tìm thấy điện thoại này.") };
        if (!con.length) return { ok: false, loi: loiApi("DU_LIEU_SAI", "Đây là điện thoại duy nhất. Thêm điện thoại mới trước rồi mới gỡ máy này.") };
        // Xác nhận bằng máy còn giữ: phiên này chuyển sang máy đó, nên gỡ máy cũ xong vẫn đủ hai lớp
        const kq = await thuMa(may, con.map((f) => f.id), maConLai);
        if (kq !== "dung") return { ok: false, loi: kq ?? loiApi("DU_LIEU_SAI", "Mã chưa đúng. Đợi mã mới hiện trên điện thoại còn giữ rồi gõ lại, không phải máy đang gỡ.") };
        const r = await may.auth.mfa.unenroll({ factorId: id });
        if (r.error) return { ok: false, loi: dichLoiBang(r.error, r.error.status).loi };
        await may.rpc("quan_tri_ghi_ma", { p_viec: "go", p_ten: bo.friendly_name || "Điện thoại" });
        return { ok: true, gt: undefined };
      } catch { return { ok: false, loi: loiMatMang }; }
    },

    async dsBaoCau(daXong) {
      const may = await khachQuanTriDaDangNhap();
      return may ? goiRpc(may, "quan_tri_ds_bao_cau", { p_da_xong: daXong }, z.object({ ok: z.literal(true), cau: sCauBiBao.array() }), (d): CauBiBao[] => d.cau) : chuaDn();
    },
    async xuLyBaoCau(ids, ketQua, ghiChu) {
      const may = await khachQuanTriDaDangNhap();
      return may ? goiRpc(may, "quan_tri_xu_ly_bao_cau", { p_ids: ids, p_ket_qua: ketQua, p_ghi_chu: ghiChu }, sOk, () => undefined) : chuaDn();
    },

    async dsBai(tuKhoa) {
      const may = await khachQuanTriDaDangNhap();
      if (!may) return chuaDn();
      return goiRpc(may, "quan_tri_ds_bai", { goi: { tuKhoa } }, z.object({ ok: z.literal(true), bai: z.array(sBai) }), (d): BaiChoDuyet[] => d.bai);
    },

    async duyetBai(maBai, phienBan, quyetDinh, ghiChu) {
      const may = await khachQuanTriDaDangNhap();
      if (!may) return chuaDn();
      return goiRpc(may, "quan_tri_duyet_bai", { goi: { maBai, phienBan, quyetDinh, ghiChu } },
        z.object({ ok: z.literal(true), bai: sBai }), (d): BaiChoDuyet => d.bai);
    },

    async dsDon(chiChoXuLy) {
      const may = await khachQuanTriDaDangNhap();
      if (!may) return chuaDn();
      return goiRpc(may, "quan_tri_ds_don", { goi: { chiChoXuLy } }, z.object({ ok: z.literal(true), don: z.array(sDonQuanTri), khoanKhongGanDon: z.array(sKhoanLa) }),
        (d): DonQuanTri[] => [...d.don, ...d.khoanKhongGanDon.map(khoanKhongGanDon)].sort((a, b) => b.taoLuc.localeCompare(a.taoLuc)));
    },

    async capGoi(giaDinhId, goiId, lyDo) {
      const may = await khachQuanTriDaDangNhap();
      if (!may) return chuaDn();
      return goiHam(may, "quan-tri-cap-goi", { giaDinhId, goiId, lyDo }, z.object({ hetHanLuc: z.string() }));
    },

    async xuLyKhoan(maGiaoDich, lyDo) {
      const may = await khachQuanTriDaDangNhap();
      if (!may) throw new LoiXuLyKhoan(loiChuaDangNhap);
      const kq = await goiRpc(may, "quan_tri_xu_ly_khoan", { p_ma_giao_dich: maGiaoDich, p_ly_do: lyDo }, z.object({ ok: z.literal(true) }), () => undefined);
      if (!kq.ok) throw new LoiXuLyKhoan(kq.loi);
    },

    async dsTaiKhoan(tuKhoa, loc = "tat-ca") {
      const may = await khachQuanTriDaDangNhap();
      if (!may) return chuaDn();
      return goiRpc(may, "quan_tri_ds_tai_khoan", { goi: { tuKhoa, loc } }, z.object({ ok: z.literal(true), taiKhoan: z.array(sTaiKhoan) }), (d): TaiKhoanPh[] => d.taiKhoan);
    },

    async taoTaiKhoan(ten, ghiChu, vip) {
      const may = await khachQuanTriDaDangNhap();
      if (!may) return chuaDn();
      return goiHam<MatKhauMoi>(may, "quan-tri-tai-khoan", { viec: "tao", ten, ghiChu, vip }, sMatKhauMoi);
    },

    async datLaiMatKhau(id) {
      const may = await khachQuanTriDaDangNhap();
      if (!may) return chuaDn();
      return goiHam<MatKhauMoi>(may, "quan-tri-tai-khoan", { viec: "dat-lai", id }, sMatKhauMoi);
    },

    async datVip(giaDinhId, vip) {
      const may = await khachQuanTriDaDangNhap();
      if (!may) return chuaDn();
      return goiRpc(may, "quan_tri_dat_vip", { p_gia_dinh: giaDinhId, p_vip: vip }, z.object({ ok: z.literal(true) }), () => undefined);
    },

    async tongQuan() {
      const may = await khachQuanTriDaDangNhap();
      return may ? goiRpc(may, "quan_tri_tong_quan", undefined, sTongQuan, ({ ok: _ok, ...d }): TongQuanQuanTri => d) : chuaDn();
    },

    async chiTietNha(giaDinhId) {
      const may = await khachQuanTriDaDangNhap();
      return may ? goiRpc(may, "quan_tri_chi_tiet_nha", { p_gia_dinh: giaDinhId }, sChiTietNha, ({ ok: _ok, ...d }): ChiTietNha => d) : chuaDn();
    },

    async suaGhiChu(id, ghiChu, lienHe) {
      const may = await khachQuanTriDaDangNhap();
      return may ? goiRpc(may, "quan_tri_sua_ghi_chu", { p_user: id, p_ghi_chu: ghiChu, p_lien_he: lienHe }, sOk, () => undefined) : chuaDn();
    },

    async datKhoa(id, khoa, lyDo) {
      const may = await khachQuanTriDaDangNhap();
      if (!may) return chuaDn();
      const k = await goiHam(may, "quan-tri-tai-khoan", { viec: khoa ? "khoa" : "mo-khoa", id, lyDo }, sOk);
      return k.ok ? { ok: true, gt: undefined } : k;
    },

    async xoaTaiKhoan(id, tenXacNhan, lyDo) {
      const may = await khachQuanTriDaDangNhap();
      if (!may) return chuaDn();
      const k = await goiHam(may, "quan-tri-tai-khoan", { viec: "xoa", id, tenXacNhan, lyDo }, sOk);
      return k.ok ? { ok: true, gt: undefined } : k;
    },

    async hoanTien(donId, lyDo) {
      const may = await khachQuanTriDaDangNhap();
      return may ? goiRpc(may, "quan_tri_hoan_tien", { p_don: donId, p_ly_do: lyDo }, z.object({ ok: z.literal(true), hetHanLuc: z.string().optional() }), (d) => ({ hetHanLuc: d.hetHanLuc })) : chuaDn();
    },

    async dsGoiQuanTri() {
      const may = await khachQuanTriDaDangNhap();
      return may ? goiRpc(may, "quan_tri_ds_goi", undefined, z.object({ ok: z.literal(true), goi: sGoiQuanTri.array() }), (d): GoiQuanTri[] => d.goi) : chuaDn();
    },

    async suaGoi(goiId, { gia, soNgay, hoanTien, moTa, dangBan }) {
      const may = await khachQuanTriDaDangNhap();
      return may ? goiRpc(may, "quan_tri_sua_goi", { p_goi: goiId, p_sua: { gia, soNgay, hoanTien, moTa, dangBan } }, z.object({ ok: z.literal(true), goi: sGoiQuanTri }), (d): GoiQuanTri => d.goi) : chuaDn();
    },

    async dsThongBao() {
      const may = await khachQuanTriDaDangNhap();
      return may ? goiRpc(may, "quan_tri_ds_thong_bao", undefined, z.object({ ok: z.literal(true), thongBao: sThongBao.array() }), (d): ThongBaoQuanTri[] => d.thongBao) : chuaDn();
    },

    async dangThongBao(tieuDe, noiDung, soNgay) {
      const may = await khachQuanTriDaDangNhap();
      return may ? goiRpc(may, "quan_tri_dang_thong_bao", { p_tieu_de: tieuDe, p_noi_dung: noiDung, p_so_ngay: soNgay }, z.object({ ok: z.literal(true), thongBao: sThongBao }), (d): ThongBaoQuanTri => d.thongBao) : chuaDn();
    },

    async goThongBao(id) {
      const may = await khachQuanTriDaDangNhap();
      return may ? goiRpc(may, "quan_tri_go_thong_bao", { p_id: id }, sOk, () => undefined) : chuaDn();
    },

    async nhatKy(nhom, truocId) {
      const may = await khachQuanTriDaDangNhap();
      return may ? goiRpc(may, "quan_tri_nhat_ky", { p_nhom: nhom, p_truoc: truocId ?? null }, z.object({ ok: z.literal(true), dong: sNhatKy.array(), con: z.boolean() }),
        (d): { dong: DongNhatKy[]; con: boolean } => ({ dong: d.dong, con: d.con })) : chuaDn();
    },

    async baoCao() {
      const may = await khachQuanTriDaDangNhap();
      return may ? goiRpc(may, "quan_tri_bao_cao", undefined, sBaoCao, ({ ok: _ok, ...d }): BaoCaoQuanTri => d) : chuaDn();
    },

    async dsThuong(thang) {
      const may = await khachQuanTriDaDangNhap();
      return may ? goiRpc(may, "quan_tri_ds_thuong", { p_thang: `${thang}-01` }, sDsThuong, ({ daHet, ungVien, daTrao }): DsThuong => ({ daHet, ungVien, daTrao })) : chuaDn();
    },

    async traoThuong(thang, beId) {
      const may = await khachQuanTriDaDangNhap();
      return may ? goiRpc(may, "quan_tri_trao_thuong", { p_thang: `${thang}-01`, p_be: beId }, z.object({ ok: z.literal(true), hetHanLuc: z.string() }), (d) => ({ hetHanLuc: d.hetHanLuc })) : chuaDn();
    },
  };

  return { thanhToan, quanTri };
}
