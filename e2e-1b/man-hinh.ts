// Mười màn hình 1B (C13b, mã g1..g10 theo đúng số thứ tự trong bảng) và màn hỏi chuyển tiến độ (g8b, một bước của luồng lần đầu).
// Mỗi màn có hai trạng thái: bình thường và lỗi. Dùng chung cho test tràn ngang và chụp ảnh.
import { expect, type Browser, type BrowserContext, type Page } from "@playwright/test";
import {
  KHOA_PHIEN, MAT_KHAU, ANON, SB, dangNhapApi, dangKyApi, docMa, donDep, emailMoi, fetchTin, moMan, rest, taoBeCoDuLieu, taoNguoiDung, xacMinhApi,
  type Phien,
} from "./chung";

export interface Nguon {
  email: string;
  phien: Phien;
  /** Phiên khôi phục mật khẩu (đã xác minh bằng mã qua API) */
  phienKhoiPhuc: Phien;
  don: () => Promise<void>;
}

/** Một người dùng đã đồng ý, có hai bé (Na lớp 2, Mít lớp 4) kèm dữ liệu học, và một phiên khôi phục mật khẩu để vào màn hình đặt mật khẩu mới */
export async function taoNguon(): Promise<Nguon> {
  const u = await taoNguoiDung({ ten: "man-hinh" });
  await taoBeCoDuLieu(u.phien, "Na", 3, 2);
  await taoBeCoDuLieu(u.phien, "Mít", 4, 4);
  // phiên khôi phục: gửi mã khôi phục, xác minh bằng API
  const r = await fetchTin(`${SB}/auth/v1/recover`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ email: u.email }) });
  expect(r.status).toBe(200);
  const { ma } = await docMa(u.email, u.daDung);
  const phienKhoiPhuc = await xacMinhApi(u.email, ma, "recovery");
  return { email: u.email, phien: await dangNhapApi(u.email), phienKhoiPhuc, don: u.don };
}

export const KHOA_KHOI_PHUC = "khu-vuon-khoi-phuc-mat-khau";

export async function mayMoi(browser: Browser, rong: number, cao: number, phien?: Phien, khoiPhuc = false): Promise<{ ctx: BrowserContext; page: Page }> {
  const ctx = await browser.newContext({ baseURL: "http://localhost:4318", locale: "vi-VN", viewport: { width: rong, height: cao }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  if (phien) {
    const het = phien.expires_at ?? Math.floor(Date.now() / 1000) + (phien.expires_in ?? 3600);
    await page.addInitScript(([khoa, gt, kp, co]) => {
      if (!localStorage.getItem(khoa as string)) localStorage.setItem(khoa as string, gt as string);
      if (co) sessionStorage.setItem(kp as string, "1");
    }, [KHOA_PHIEN, JSON.stringify({ ...phien, expires_at: het, token_type: "bearer" }), KHOA_KHOI_PHUC, khoiPhuc] as const);
  }
  return { ctx, page };
}

export interface Man {
  ma: string;
  ten: string;
  /** Cần phiên đăng nhập? "khoi-phuc" = phiên khôi phục mật khẩu */
  phien: "khong" | "thuong" | "khoi-phuc";
  /** Đưa trang tới màn hình ở trạng thái bình thường */
  binhThuong: (page: Page, ng: Nguon) => Promise<void>;
  /** Từ trạng thái bình thường, gây ra lỗi và chờ lỗi hiện */
  loi: (page: Page, ng: Nguon) => Promise<void>;
  /** Mô tả lỗi giả lập, để ghi vào báo cáo */
  moTaLoi: string;
}

const TIEU_DE = { dk: "Tạo tài khoản phụ huynh", dn: "Phụ huynh đăng nhập", xm: "Nhập mã xác minh", qmk: "Quên mật khẩu", dmk: "Đặt mật khẩu mới", dy: "Cho phép lưu dữ liệu học của bé", hs: "Hồ sơ của các bé", ctd: "Chuyển tiến độ học thử vào tài khoản?" };

export const MAN_HINH: Man[] = [
  {
    ma: "g1", ten: "Giới thiệu", phien: "khong", moTaLoi: "mất mạng (màn hình này không có ô nhập nên chỉ chụp lại lúc offline)",
    binhThuong: async (page) => { await page.goto("/"); await expect(page.getByRole("link", { name: "Phụ huynh đăng nhập" })).toBeVisible(); },
    loi: async (page) => { await page.context().setOffline(true); await page.waitForTimeout(300); await expect(page.getByRole("link", { name: "Học thử ngay" })).toBeVisible(); },
  },
  {
    ma: "g2", ten: "Đăng ký", phien: "khong", moTaLoi: "email sai dạng và mật khẩu ngắn: hai lỗi cùng lúc",
    binhThuong: async (page) => { await moMan(page, "/dang-ky", TIEU_DE.dk); await page.getByLabel("Email").fill("be.yeu@thu.local"); },
    loi: async (page) => {
      // Từ 24/12/2026 đăng ký bằng tên: chữ không có @ là tên hợp lệ, nên phải là email viết thiếu mới sai dạng
      await page.getByLabel("Email").fill("khong-phai@email"); await page.getByLabel("Mật khẩu", { exact: true }).fill("ngan");
      await page.getByRole("button", { name: "Tạo tài khoản" }).click(); await expect(page.getByRole("alert")).toHaveCount(2);
    },
  },
  {
    ma: "g3", ten: "Đăng nhập", phien: "khong", moTaLoi: "sai mật khẩu (máy chủ thật trả từ chối)",
    binhThuong: async (page, ng) => { await moMan(page, "/dang-nhap", TIEU_DE.dn); await page.getByLabel("Email").fill(ng.email); },
    loi: async (page) => {
      await page.getByLabel("Mật khẩu", { exact: true }).fill("mat-khau-sai-12345"); await page.getByRole("button", { name: "Đăng nhập" }).click();
      await expect(page.getByRole("alert")).toContainText("Tên hoặc mật khẩu chưa đúng");
    },
  },
  {
    ma: "g4", ten: "Nhập mã xác minh", phien: "khong", moTaLoi: "nhập mã sai",
    binhThuong: async (page) => {
      const email = emailMoi("xm"); (page as unknown as { __xm?: string }).__xm = email;
      await moMan(page, "/dang-ky", TIEU_DE.dk);
      await page.getByLabel("Email").fill(email); await page.getByLabel("Mật khẩu", { exact: true }).fill(MAT_KHAU);
      await page.getByRole("button", { name: "Tạo tài khoản" }).click();
      await expect(page.getByRole("heading", { name: TIEU_DE.xm })).toBeVisible();
    },
    loi: async (page) => {
      await page.getByLabel("Mã số").fill("000000"); await page.getByRole("button", { name: "Xác minh" }).click();
      await expect(page.getByRole("alert")).toContainText("Mã chưa đúng hoặc đã hết hạn");
    },
  },
  {
    ma: "g5", ten: "Quên mật khẩu", phien: "khong", moTaLoi: "bước 2 nhập mã sai",
    binhThuong: async (page) => { await moMan(page, "/quen-mat-khau", TIEU_DE.qmk); await page.getByLabel("Email").fill(emailMoi("qmk")); }, // email chưa đăng ký: máy chủ vẫn trả cùng một câu
    loi: async (page) => {
      await page.getByRole("button", { name: "Gửi mã" }).click();
      await expect(page.getByRole("heading", { name: "Nhập mã để đặt mật khẩu mới" })).toBeVisible();
      await page.getByLabel("Mã số").fill("123456"); await page.getByRole("button", { name: "Tiếp tục" }).click();
      await expect(page.getByRole("alert")).toContainText("Mã chưa đúng hoặc đã hết hạn");
    },
  },
  {
    ma: "g6", ten: "Đặt mật khẩu mới", phien: "khoi-phuc", moTaLoi: "mật khẩu mới quá ngắn",
    binhThuong: async (page) => { await moMan(page, "/dat-mat-khau", TIEU_DE.dmk); },
    loi: async (page) => { await page.getByLabel("Mật khẩu mới").fill("ngan"); await page.getByRole("button", { name: "Lưu mật khẩu mới" }).click(); await expect(page.getByRole("alert")).toContainText("ít nhất 10 ký tự"); },
  },
  {
    ma: "g7", ten: "Đồng ý lưu dữ liệu", phien: "thuong", moTaLoi: "máy chủ trả lỗi 500 khi ghi đồng ý",
    binhThuong: async (page) => { await moMan(page, "/dong-y", TIEU_DE.dy); },
    loi: async (page) => {
      await page.route("**/rest/v1/dong_y*", (r) => r.request().method() === "POST" ? r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ message: "boom" }) }) : r.continue());
      await page.getByRole("checkbox", { name: /Tôi là phụ huynh và đồng ý/ }).check(); await page.getByRole("button", { name: "Đồng ý và tiếp tục" }).click();
      await expect(page.getByRole("alert")).toBeVisible();
    },
  },
  {
    ma: "g8", ten: "Hồ sơ bé", phien: "thuong", moTaLoi: "bấm Lưu khi chưa chọn lớp và chưa đặt biệt danh",
    binhThuong: async (page) => {
      // Máy này chưa có bé: kéo bé từ tài khoản về bằng "Đồng bộ ngay" như phụ huynh sẽ làm
      await moMan(page, "/tai-khoan", "Tài khoản", true); await page.getByRole("button", { name: "Đồng bộ ngay" }).click(); await expect(page.getByText("Đã đồng bộ xong.")).toBeVisible();
      await page.evaluate(() => { history.pushState(null, "", "/ho-so-be"); dispatchEvent(new PopStateEvent("popstate")); }); await expect(page.getByRole("heading", { name: TIEU_DE.hs })).toBeVisible(); await expect(page.getByText(/^Mít · Lớp [1-5]$/)).toBeVisible();
    },
    loi: async (page) => {
      await page.getByRole("button", { name: "Thêm bé" }).click(); await expect(page.getByRole("heading", { name: "Thêm bé" })).toBeVisible();
      await page.getByRole("button", { name: "Lưu" }).click(); await expect(page.getByRole("alert")).toHaveCount(2);
    },
  },
  {
    ma: "g9", ten: "Chọn bé", phien: "thuong", moTaLoi: "mất mạng (màn này không có ô nhập; máy báo mất mạng, hai bé vẫn chọn được)",
    binhThuong: async (page) => {
      // Máy này chưa có bé: kéo bé từ tài khoản về như phụ huynh sẽ làm, rồi về màn chọn bé
      await moMan(page, "/tai-khoan", "Tài khoản", true); await page.getByRole("button", { name: "Đồng bộ ngay" }).click(); await expect(page.getByText("Đã đồng bộ xong.")).toBeVisible();
      await page.evaluate(() => { history.pushState(null, "", "/"); dispatchEvent(new PopStateEvent("popstate")); });
      await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?" })).toBeVisible();
      await expect(page.getByRole("button", { name: /Na\s*Lớp 2/ })).toBeVisible();
      await expect(page.getByRole("button", { name: /Mít\s*Lớp 4/ })).toBeVisible();
    },
    loi: async (page) => {
      await page.context().setOffline(true);
      await expect(page.getByRole("status").filter({ hasText: "Máy đang không có mạng" })).toBeVisible();
      await expect(page.getByRole("button", { name: /Mít\s*Lớp 4/ })).toBeVisible();
    },
  },
  {
    ma: "g8b", ten: "Chuyển tiến độ học thử", phien: "thuong", moTaLoi: "máy chủ lỗi 500 khi chuyển",
    binhThuong: async (page) => {
      // Bé học thử là bé tạo khi CHƯA đăng nhập; tạo lúc đã đăng nhập thì là bé của tài khoản, không được hỏi chuyển.
      // (Trước 24/12/2026 test tạo lúc đã đăng nhập và chỉ qua nhờ lỗi: tải lại trang ngay thì bé mất chủ.) Phiên được mayMoi đặt lại ở lần tải trang sau.
      await page.goto("/gioi-thieu"); await page.evaluate((k) => localStorage.setItem(k, "null"), KHOA_PHIEN);
      await page.goto("/be-moi"); await page.getByRole("radio", { name: "Lớp 1" }).check({ force: true });
      await page.getByLabel(/Biệt danh/).fill("Bé học thử"); await page.getByRole("button", { name: "Vào vườn" }).click(); await page.waitForURL(/\/vuon/);
      await page.evaluate((k) => localStorage.removeItem(k), KHOA_PHIEN);
      await moMan(page, "/chuyen-tien-do", TIEU_DE.ctd);
    },
    loi: async (page) => {
      await page.route("**/rest/v1/be*", (r) => ["POST", "PATCH", "PUT"].includes(r.request().method()) ? r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ message: "boom" }) }) : r.continue());
      await page.getByRole("button", { name: "Chuyển vào tài khoản" }).click(); await expect(page.getByRole("alert")).toBeVisible();
    },
  },
  {
    ma: "g10", ten: "Tài khoản", phien: "thuong", moTaLoi: "mất mạng rồi bấm Đồng bộ ngay và Tải dữ liệu (chỉ còn một chỗ báo)",
    binhThuong: async (page) => { await moMan(page, "/tai-khoan", "Tài khoản", true); },
    loi: async (page) => {
      await page.context().setOffline(true);
      await page.getByRole("button", { name: "Đồng bộ ngay" }).click(); await expect(page.getByText("Máy đang không có mạng", { exact: false })).toHaveCount(1);
      await page.getByRole("button", { name: "Tải dữ liệu" }).click(); await page.waitForTimeout(600);
      await expect(page.getByText("Máy đang không có mạng", { exact: false }), "lúc mất mạng chỉ báo một chỗ").toHaveCount(1);
      await expect(page.getByRole("alert").filter({ hasText: /Chưa có mạng/ }), "không lặp lại câu mất mạng trong từng mục").toHaveCount(0);
    },
  },
];

/** Dọn email đăng ký dở của màn hình g4: xác minh bằng API rồi xoá */
export async function donXacMinh(email: string) {
  try { const { ma } = await docMa(email); await xacMinhApi(email, ma); } catch { /* không có thư thì thôi */ }
  await donDep(email);
}
export const emailXacMinh = (page: Page) => (page as unknown as { __xm?: string }).__xm;

void rest; void dangKyApi;
