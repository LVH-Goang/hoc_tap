declare const Deno: { env: { get(k: string): string | undefined } };
// Tên đăng nhập và mật khẩu của tài khoản cấp sẵn. Quy ước tên phải khớp src/luu-tru/ten-dang-nhap.ts (tests/tai-khoan-cap.test.ts so hai bên).
export const MIEN_TEN = "phu-huynh.invalid";
export const DANG_TEN = /^[a-z0-9][a-z0-9._-]{2,29}$/;
export const emailCuaTen = (ten: string) => `${ten}@${MIEN_TEN}`;

/** 10 ký tự như web (MAT_KHAU_TOI_THIEU), tối đa 72 byte của máy chủ đăng nhập, không trùng hay chứa trọn tên đăng nhập, không lặp một chữ */
export const matKhauDuoc = (mk: string, ten: string): boolean =>
  mk.length >= 10 && new TextEncoder().encode(mk).length <= 72 && !mk.toLowerCase().includes(ten) && new Set(mk).size >= 4;

/** Bỏ chữ dễ đọc nhầm (0 o 1 l i): mật khẩu hay được đọc qua điện thoại hoặc chép tay */
const CHU = "abcdefghjkmnpqrstuvwxyz23456789";
/** Ba nhóm bốn chữ, ví dụ k7mw-p3xd-9hqa: khoảng 59 bit, đủ cho đăng nhập có giới hạn tần suất */
export function taoMatKhau(): string {
  const ra: string[] = [];
  while (ra.length < 12) {
    // Bỏ byte ở phần lẻ để chữ nào cũng có khả năng như nhau
    for (const b of crypto.getRandomValues(new Uint8Array(24))) if (b < 256 - (256 % CHU.length) && ra.length < 12) ra.push(CHU[b % CHU.length]);
  }
  return [0, 4, 8].map((i) => ra.slice(i, i + 4).join("")).join("-");
}

/** Mã khôi phục: cùng độ dài với mật khẩu máy tạo, viết hoa cho dễ đọc, ví dụ K7MW-P3XD-9HQA */
export const taoMaKhoiPhuc = (): string => taoMatKhau().toUpperCase();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
/** Bỏ qua hoa thường, dấu gạch và khoảng trắng khi so mã. Ghép tên để hai nhà trùng mã cũng khác bản băm. */
export const bamMa = async (ten: string, ma: string): Promise<string> =>
  hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${ten}:${ma.toLowerCase().replace(/[^a-z0-9]/g, "")}`)));

/** Băm có khoá: cơ sở dữ liệu chỉ thấy "cùng một nơi", không suy ngược ra địa chỉ mạng được */
export async function bamNoi(req: Request, viec = ""): Promise<string> {
  const noi = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "khong-ro";
  const khoa = await crypto.subtle.importKey("raw", new TextEncoder().encode(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "thieu"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", khoa, new TextEncoder().encode(viec + noi)));
}
