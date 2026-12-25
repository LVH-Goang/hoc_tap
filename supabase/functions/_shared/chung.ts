// Phần dùng chung của các Edge Function: CORS chặt, kiểm tra phiên, lỗi đúng dạng C15.
// Không ghi email, biệt danh, mã đăng nhập hay khoá vào log.
import { createClient, type SupabaseClient, type User } from "npm:@supabase/supabase-js@2";

export type MaLoi = "HET_PHIEN" | "KHONG_CO_QUYEN" | "CHUA_DONG_Y" | "DU_LIEU_SAI" | "QUA_NHIEU" | "HET_GOI" | "SAI_SO_TIEN" | "LOI_MAY_CHU";

const MAC_DINH_TEN_MIEN = "http://localhost:5173,http://localhost:4317";

/** Tên miền được phép gọi, đọc từ biến môi trường TEN_MIEN_CHO_PHEP (ngăn cách bằng dấu phẩy) */
export function tenMienChoPhep(): string[] {
  return (Deno.env.get("TEN_MIEN_CHO_PHEP") ?? MAC_DINH_TEN_MIEN)
    .split(",").map((s) => s.trim().replace(/\/+$/, "")).filter(Boolean);
}

export interface NguCanh {
  req: Request;
  /** Máy khách đã chứng thực qua getUser */
  nguoiDung: User;
  token: string;
  /** Client chạy bằng quyền người gọi (RLS áp dụng) */
  khachNguoiDung: SupabaseClient;
}

export class LoiHam extends Error {
  constructor(public ma: MaLoi, public thongBao: string, public thuLai: boolean, public ma_http: number) { super(ma); }
}

const THONG_BAO: Record<MaLoi, string> = {
  HET_PHIEN: "Phụ huynh cần đăng nhập lại.",
  KHONG_CO_QUYEN: "Không có quyền với yêu cầu này.",
  CHUA_DONG_Y: "Phụ huynh cần đồng ý lưu dữ liệu trước.",
  DU_LIEU_SAI: "Dữ liệu gửi lên không đúng.",
  QUA_NHIEU: "Gọi quá nhanh, chờ một lát rồi thử lại.",
  HET_GOI: "Gói học đã hết hạn.",
  SAI_SO_TIEN: "Số tiền không khớp với đơn.",
  LOI_MAY_CHU: "Máy chủ gặp lỗi, thử lại sau.",
};
const HTTP: Record<MaLoi, number> = { HET_PHIEN: 401, KHONG_CO_QUYEN: 403, CHUA_DONG_Y: 403, DU_LIEU_SAI: 400, QUA_NHIEU: 429, HET_GOI: 403, SAI_SO_TIEN: 400, LOI_MAY_CHU: 500 };

export const loi = (ma: MaLoi, thongBao?: string, thuLai = ma === "QUA_NHIEU" || ma === "LOI_MAY_CHU") =>
  new LoiHam(ma, thongBao ?? THONG_BAO[ma], thuLai, HTTP[ma]);

function tieuDeCors(origin: string | null): Record<string, string> {
  const h: Record<string, string> = { "Vary": "Origin", "Cache-Control": "no-store", "Content-Type": "application/json; charset=utf-8" };
  if (origin) {
    h["Access-Control-Allow-Origin"] = origin;
    h["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    h["Access-Control-Allow-Headers"] = "authorization, content-type, apikey, x-client-info";
    h["Access-Control-Max-Age"] = "600";
  }
  return h;
}

export const traLoi = (gt: unknown, trangThai: number, tieuDe: Record<string, string>) =>
  new Response(JSON.stringify(gt), { status: trangThai, headers: tieuDe });

export const traLoiLoi = (e: LoiHam, tieuDe: Record<string, string>) =>
  traLoi({ ma: e.ma, thongBao: e.thongBao, thuLai: e.thuLai }, e.ma_http, tieuDe);

/** Giải mã phần giữa của JWT. Chỉ gọi sau khi getUser đã xác nhận token là thật. */
export function doiJwt(token: string): Record<string, unknown> {
  const phan = token.split(".")[1] ?? "";
  const b64 = phan.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(phan.length / 4) * 4, "=");
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))));
}

export function khachDichVu(): SupabaseClient {
  const url = Deno.env.get("SUPABASE_URL"), khoa = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SECRET_KEY");
  if (!url || !khoa) throw loi("LOI_MAY_CHU");
  return createClient(url, khoa, { auth: { persistSession: false, autoRefreshToken: false } });
}

/**
 * Khung chung: chặn tên miền lạ, trả lời OPTIONS, chỉ nhận POST, chứng thực phiên, bắt lỗi.
 * Yêu cầu không có Origin (công cụ chạy trên máy chủ, curl) vẫn phải có phiên hợp lệ mới qua được.
 */
export function phucVu(ten: string, xuLy: (nc: NguCanh) => Promise<unknown>) {
  Deno.serve(async (req) => {
    const origin = req.headers.get("origin");
    if (origin && !tenMienChoPhep().includes(origin.replace(/\/+$/, ""))) {
      return traLoiLoi(loi("KHONG_CO_QUYEN"), { "Content-Type": "application/json; charset=utf-8", "Vary": "Origin" });
    }
    const tieuDe = tieuDeCors(origin);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: tieuDe });
    try {
      if (req.method !== "POST") throw loi("DU_LIEU_SAI", "Chỉ nhận yêu cầu POST.", false);
      const token = /^Bearer\s+(.+)$/i.exec(req.headers.get("authorization") ?? "")?.[1];
      const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY");
      if (!url || !anon) throw loi("LOI_MAY_CHU");
      if (!token) throw loi("HET_PHIEN");
      const khachNguoiDung = createClient(url, anon, {
        global: { headers: { Authorization: `Bearer ${token}` } },
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data, error } = await khachNguoiDung.auth.getUser(token);
      if (error || !data.user) throw loi("HET_PHIEN");
      const kq = await xuLy({ req, nguoiDung: data.user, token, khachNguoiDung });
      return traLoi(kq, 200, tieuDe);
    } catch (e) {
      if (e instanceof LoiHam) return traLoiLoi(e, tieuDe);
      // Chỉ ghi tên hàm và loại lỗi, không ghi nội dung (có thể chứa dữ liệu của bé)
      console.error(`[${ten}] lỗi không lường trước: ${e instanceof Error ? e.name : "khong-ro"}`);
      return traLoiLoi(loi("LOI_MAY_CHU"), tieuDe);
    }
  });
}

/** Giới hạn tần suất theo người dùng bằng hàm ap_gioi_han của cơ sở dữ liệu */
export async function gioiHan(nc: NguCanh, khoa: "xuat" | "xoa" | "tao_don" | "xem_don" | "quan_tri"): Promise<void> {
  const { data, error } = await nc.khachNguoiDung.rpc("ap_gioi_han", { p_khoa: khoa });
  if (error) throw loi("LOI_MAY_CHU");
  if (data === null) throw loi("HET_PHIEN");
  if (data !== true) throw loi("QUA_NHIEU");
}

/**
 * Khung cho API KHÔNG cần đăng nhập (chỉ thong-bao-thanh-toan, vì cổng thanh toán gọi tới, C15).
 * Cổng gọi từ máy chủ nên không có Origin: yêu cầu có Origin (từ trình duyệt) bị từ chối, không trả tiêu đề CORS.
 * Chỉ nhận POST, thân tối đa toiDaByte. Đưa cả tiêu đề và thân gốc cho hàm xử lý, vì có bên ký trên đúng chuỗi đã gửi. Hàm xử lý bắt buộc tự kiểm tra chữ ký trước khi làm bất cứ việc gì.
 */
export function phucVuCongKhai(ten: string, toiDaByte: number, xuLy: (than: unknown, tieuDe: Headers, thanGoc: string) => Promise<{ trangThai: number; gt: unknown }>) {
  Deno.serve(async (req) => {
    const tieuDe = { "Cache-Control": "no-store", "Content-Type": "application/json; charset=utf-8" };
    try {
      if (req.headers.get("origin")) throw loi("KHONG_CO_QUYEN");
      if (req.method !== "POST") throw loi("DU_LIEU_SAI", "Chỉ nhận yêu cầu POST.", false);
      const chu = await req.text();
      if (new TextEncoder().encode(chu).length > toiDaByte) throw loi("DU_LIEU_SAI");
      let than: unknown;
      try { than = JSON.parse(chu); } catch { throw loi("DU_LIEU_SAI"); }
      const kq = await xuLy(than, req.headers, chu);
      return traLoi(kq.gt, kq.trangThai, tieuDe);
    } catch (e) {
      if (e instanceof LoiHam) return traLoiLoi(e, tieuDe);
      console.error(`[${ten}] lỗi không lường trước: ${e instanceof Error ? e.name : "khong-ro"}`);
      return traLoiLoi(loi("LOI_MAY_CHU"), tieuDe);
    }
  });
}

/** Khung cho khách chưa đăng nhập gọi từ web (chỉ dang-ky): bắt buộc có Origin đúng tên miền, chỉ POST, thân có giới hạn. Hàm xử lý phải tự giới hạn lượt. */
export function phucVuKhach(ten: string, toiDaByte: number, xuLy: (than: unknown, req: Request) => Promise<unknown>) {
  Deno.serve(async (req) => {
    const origin = req.headers.get("origin");
    if (!origin || !tenMienChoPhep().includes(origin.replace(/\/+$/, ""))) {
      return traLoiLoi(loi("KHONG_CO_QUYEN"), { "Content-Type": "application/json; charset=utf-8", "Vary": "Origin" });
    }
    const tieuDe = tieuDeCors(origin);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: tieuDe });
    try {
      if (req.method !== "POST") throw loi("DU_LIEU_SAI", "Chỉ nhận yêu cầu POST.", false);
      const chu = await req.text();
      if (new TextEncoder().encode(chu).length > toiDaByte) throw loi("DU_LIEU_SAI");
      let than: unknown;
      try { than = JSON.parse(chu); } catch { throw loi("DU_LIEU_SAI"); }
      return traLoi(await xuLy(than, req), 200, tieuDe);
    } catch (e) {
      if (e instanceof LoiHam) return traLoiLoi(e, tieuDe);
      console.error(`[${ten}] lỗi không lường trước: ${e instanceof Error ? e.name : "khong-ro"}`);
      return traLoiLoi(loi("LOI_MAY_CHU"), tieuDe);
    }
  });
}

/** Đổi kết quả { ok:false, loi } của hàm trong cơ sở dữ liệu thành LoiHam (đúng dạng C15). Kết quả ok thì trả lại nguyên. */
export function gopKetQuaRpc<T extends Record<string, unknown>>(data: unknown): T {
  const d = data as { ok?: boolean; loi?: { ma?: string; thongBao?: string; thuLai?: boolean } } | null;
  if (!d || typeof d !== "object") throw loi("LOI_MAY_CHU");
  if (d.ok === false && d.loi) {
    const ma = (d.loi.ma ?? "LOI_MAY_CHU") as MaLoi;
    const biet = ["HET_PHIEN", "KHONG_CO_QUYEN", "CHUA_DONG_Y", "DU_LIEU_SAI", "QUA_NHIEU", "HET_GOI", "SAI_SO_TIEN", "LOI_MAY_CHU"];
    throw loi(biet.includes(ma) ? ma : "LOI_MAY_CHU", d.loi.thongBao, d.loi.thuLai ?? false);
  }
  return d as T;
}
