/**
 * Đề nhập lưu trên Supabase (hợp đồng ở de-nhap.ts). Màn hình nhập `dichVuDeNhap`; null nghĩa là build không có Supabase.
 *
 * Tệp này nhập tĩnh được: thư viện Supabase chỉ nạp khi gọi hàm. Chưa đăng nhập thì không có yêu cầu mạng nào (quy tắc 7):
 * danhSach trả [], các hàm còn lại ném LoiDeNhap.
 * Phụ huynh đọc bằng đúng client của tài khoản (khachPhuHuynh). Lưu và xoá dùng phiên quản trị của tab này.
 * Màn phụ huynh phải đợi dịch vụ tài khoản sẵn sàng (useTaiKhoan().san) rồi mới gọi, và gọi lại khi phiên đổi.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { sCauHoi } from "../kieu";
import { CAU_TOI_DA_MOI_DE, type DeNhap } from "../luyen-tap/de-nhap";
import type { DeDaLuu, DichVuDeNhap } from "./de-nhap";
import type { LoiApi, MaLoi } from "./tai-khoan";

/** `message` là câu tiếng Việt hiện được cho người dùng */
export class LoiDeNhap extends Error {
  constructor(readonly ma: MaLoi, thongBao: string, readonly thuLai = false) {
    super(thongBao);
    this.name = "LoiDeNhap";
  }
}
const nem = (l: LoiApi) => new LoiDeNhap(l.ma, l.thongBao, l.thuLai);
const chuaDangNhap = () => new LoiDeNhap("HET_PHIEN", "Phụ huynh cần đăng nhập lại.");
const matMang = () => new LoiDeNhap("LOI_MAY_CHU", "Đang không có mạng hoặc máy chủ chưa trả lời.", true);
const duLieuLa = () => new LoiDeNhap("LOI_MAY_CHU", "Máy chủ trả dữ liệu lạ.");

const sMon = z.enum(["toan", "tieng-viet", "tieng-anh", "tu-nhien-xa-hoi", "khoa-hoc", "tin-hoc"]);
const sLop = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]);
const sHang = z.object({ id: z.string(), ten: z.string(), mon: sMon, lop: sLop, so_cau: z.number(), tao_luc: z.string() });
const sDe = z.object({ ten: z.string(), mon: sMon, lop: sLop, cau: z.array(sCauHoi).min(1).max(CAU_TOI_DA_MOI_DE) });
const sTraLoi = z.union([
  z.object({ ok: z.literal(true) }),
  z.object({ ok: z.literal(false), loi: z.object({ ma: z.string(), thongBao: z.string(), thuLai: z.boolean() }) }),
]);
const MA_LOI: readonly string[] = ["HET_PHIEN", "KHONG_CO_QUYEN", "DU_LIEU_SAI", "QUA_NHIEU", "LOI_MAY_CHU"];

/** Khoá lưu phiên quản trị, phải trùng storageKey trong thanh-toan-supabase.ts */
const KHOA_QUAN_TRI = "khu-vuon-quan-tri";

/**
 * Mã phiên quản trị của tab này, null nếu chưa đăng nhập quản trị. Chỉ đọc bộ nhớ máy.
 * Không tạo client đăng nhập thứ hai: việc làm mới phiên là của client quản trị ở thanh-toan-supabase.ts.
 * Phiên hết hạn thì máy chủ từ chối và người dùng được báo đăng nhập lại.
 */
function maPhienQuanTri(): string | null {
  try {
    const k = z.object({ access_token: z.string().min(1) }).safeParse(JSON.parse(sessionStorage.getItem(KHOA_QUAN_TRI) ?? "null"));
    return k.success ? k.data.access_token : null;
  } catch { return null; }
}

function taoDeNhapSupabase(url: string, khoaCongKhai: string): DichVuDeNhap {
  let mayQuanTri: Promise<SupabaseClient> | null = null;
  async function khachQuanTri(): Promise<SupabaseClient | null> {
    if (!maPhienQuanTri()) return null;
    mayQuanTri ??= import("@supabase/supabase-js").then(({ createClient }) =>
      createClient(url, khoaCongKhai, { accessToken: async () => maPhienQuanTri() }));
    return mayQuanTri;
  }

  /** Phụ huynh đang đăng nhập thì dùng phiên đó, không thì phiên quản trị; không có cả hai thì null */
  async function khachDoc(): Promise<SupabaseClient | null> {
    const may = (await import("./tai-khoan-supabase")).khachPhuHuynh();
    try { if (may && (await may.auth.getSession()).data.session) return may; } catch { /* đọc phiên lỗi: thử phiên quản trị */ }
    return khachQuanTri();
  }

  /** Chạy một yêu cầu; lỗi mạng và lỗi máy chủ đổi thành LoiDeNhap */
  async function goi<T extends { error: { code?: string; message?: string } | null; status: number; data: unknown }>(yc: () => PromiseLike<T>): Promise<unknown> {
    const { dichLoiBang } = await import("./tai-khoan-supabase");
    let r: T;
    try { r = await yc(); } catch { throw matMang(); }
    if (r.error) throw nem(dichLoiBang(r.error, r.status).loi);
    return r.data;
  }

  async function goiQuanTri(ten: "quan_tri_luu_de" | "quan_tri_xoa_de", tham: Record<string, unknown>): Promise<void> {
    const may = await khachQuanTri();
    if (!may) throw chuaDangNhap();
    const k = sTraLoi.safeParse(await goi(() => may.rpc(ten, tham)));
    if (!k.success) throw duLieuLa();
    if (!k.data.ok) {
      const l = k.data.loi;
      throw new LoiDeNhap((MA_LOI.includes(l.ma) ? l.ma : "LOI_MAY_CHU") as MaLoi, l.thongBao, l.thuLai);
    }
  }

  return {
    async danhSach(lop) {
      const may = await khachDoc();
      if (!may) return [];
      const data = await goi(() => {
        let q = may.from("de_nhap").select("id, ten, mon, lop, so_cau, tao_luc");
        if (lop) q = q.eq("lop", lop);
        return q.order("tao_luc", { ascending: false }).order("lop").order("mon");
      });
      const k = z.array(sHang).safeParse(data);
      if (!k.success) throw duLieuLa();
      return k.data.map((d): DeDaLuu => ({ id: d.id, ten: d.ten, mon: d.mon, lop: d.lop, soCau: d.so_cau, taoLuc: d.tao_luc }));
    },

    async layDe(id) {
      const may = await khachDoc();
      if (!may) throw chuaDangNhap();
      if (!z.string().uuid().safeParse(id).success) return null;
      const data = await goi(() => may.from("de_nhap").select("ten, mon, lop, cau").eq("id", id).maybeSingle());
      if (data === null) return null;
      const k = sDe.safeParse(data);
      if (!k.success) throw new LoiDeNhap("DU_LIEU_SAI", "Đề này bị hỏng, người quản trị cần nhập lại.");
      return k.data satisfies DeNhap;
    },

    async luu(ds) {
      if (ds.length) await goiQuanTri("quan_tri_luu_de", { p_de: ds });
    },

    async xoa(id) {
      await goiQuanTri("quan_tri_xoa_de", { p_id: id });
    },
  };
}

const URL_MAY = import.meta.env.VITE_SUPABASE_URL as string | undefined, KHOA_CONG_KHAI = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const dichVuDeNhap: DichVuDeNhap | null = URL_MAY && KHOA_CONG_KHAI ? taoDeNhapSupabase(URL_MAY, KHOA_CONG_KHAI) : null;
