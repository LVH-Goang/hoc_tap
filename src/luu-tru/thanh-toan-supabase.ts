import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { dichLoiBang, khachPhuHuynh } from "./tai-khoan-supabase";
import type { KetQuaApi, LoiApi, MaLoi } from "./tai-khoan";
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
  taoLuc: z.string(), hetHanThanhToanLuc: z.string(), goiHetHanLuc: z.string().optional(),
});
const sDonQuanTri = sDon.extend({ giaDinhId: z.string(), lyDoChoKiemTra: z.string().optional() });
const sGoi = z.object({
  id: z.string(), ma: z.enum(["mien-phi", "thang", "nam"]), ten: z.string(), gia: z.number(), so_ngay: z.number(),
  hoan_tien: z.string(), mo_ta: z.array(z.string()),
});
const sBai = z.object({
  maBai: z.string(), phienBan: z.number(), tieuDe: z.string(),
  trangThai: z.enum(["cho-duyet", "da-duyet", "tra-lai"]), ghiChu: z.string().optional(),
});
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

    async quyenDung() {
      const may = await khachDaDangNhap();
      if (!may) return chuaDn();
      const s = z.object({ ok: z.literal(true), conGoi: z.boolean(), hetHanLuc: z.string().optional(), sapHet: z.boolean() });
      return goiRpc(may, "quyen_dung_cua_toi", undefined, s, (d): QuyenDung => ({ conGoi: d.conGoi, hetHanLuc: d.hetHanLuc, sapHet: d.sapHet }));
    },

    async taoDon(goiId, khoaChongLap) {
      const may = await khachDaDangNhap();
      if (!may) return chuaDn();
      const s = z.object({ don: sDon, maDon: z.string(), noiDungQR: z.string(), soTaiKhoanHienThi: z.string() });
      return goiHam<DonVuaTao>(may, "tao-don-hang", { goiId, khoaChongLap }, s);
    },

    async trangThaiDon(donId) {
      const may = await khachDaDangNhap();
      if (!may) return chuaDn();
      return goiRpc(may, "trang_thai_don", { goi: { donId } }, z.object({ ok: z.literal(true), don: sDon }), (d): DonHang => d.don);
    },

    async lichSuDon() {
      const may = await khachDaDangNhap();
      if (!may) return chuaDn();
      return goiRpc(may, "lich_su_don", undefined, z.object({ ok: z.literal(true), don: z.array(sDon) }), (d): DonHang[] => d.don);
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
      const huy = async () => { try { await may.auth.signOut(); } catch { /* bỏ qua */ } };
      if (!/^\d{6}$/.test(maHaiLop.trim())) return { ok: false, loi: loiChungQuanTri };
      try {
        const r1 = await may.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: matKhau });
        if (r1.error) {
          const l = dichLoiBang(r1.error, r1.error.status).loi;
          return { ok: false, loi: l.ma === "LOI_MAY_CHU" || l.ma === "QUA_NHIEU" ? l : loiChungQuanTri };
        }
        const dsYeuTo = await may.auth.mfa.listFactors();
        const yeuTo = dsYeuTo.data?.totp.find((f) => f.status === "verified");
        if (dsYeuTo.error || !yeuTo) { await huy(); return { ok: false, loi: loiChungQuanTri }; }
        const r2 = await may.auth.mfa.challengeAndVerify({ factorId: yeuTo.id, code: maHaiLop.trim() });
        if (r2.error) { await huy(); return { ok: false, loi: loiChungQuanTri }; }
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
      try { await mayQuanTri.auth.signOut(); } catch { /* bỏ qua: phiên theo tab */ }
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
      return goiRpc(may, "quan_tri_ds_don", { goi: { chiChoXuLy } }, z.object({ ok: z.literal(true), don: z.array(sDonQuanTri) }), (d): DonQuanTri[] => d.don);
    },

    async capGoi(giaDinhId, goiId, lyDo) {
      const may = await khachQuanTriDaDangNhap();
      if (!may) return chuaDn();
      return goiHam(may, "quan-tri-cap-goi", { giaDinhId, goiId, lyDo }, z.object({ hetHanLuc: z.string() }));
    },
  };

  return { thanhToan, quanTri };
}
