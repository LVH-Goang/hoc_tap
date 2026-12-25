// (k) chỉ dùng bàn phím: đăng nhập, rồi thêm bé, có vòng focus nhìn thấy được ở mọi bước.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { MAT_KHAU, moMan, taoNguoiDung } from "./chung";

/** Nhấn Tab tới khi phần tử đang focus khớp `muc` (tối đa 60 lần). Trả lỗi nếu không tới được. */
async function tabToi(page: Page, muc: Locator, mota: string) {
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    if (await muc.evaluate((e) => e === document.activeElement).catch(() => false)) {
      // vòng focus phải nhìn thấy: có outline hoặc box-shadow khác không
      const thay = await muc.evaluate((e) => { const cs = getComputedStyle(e); const co = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow !== "none" && cs.boxShadow !== ""); return co; });
      expect(thay, `“${mota}” đang focus nhưng không có vòng focus nhìn thấy`).toBe(true);
      return;
    }
  }
  throw new Error(`Tab 60 lần mà không tới được “${mota}”`);
}

test("(k) chỉ bàn phím: đăng nhập rồi thêm bé, mọi bước có vòng focus", async ({ page }) => {
  test.setTimeout(120_000);
  const u = await taoNguoiDung({ ten: "ban-phim" });
  try {
    await moMan(page, "/dang-nhap", "Phụ huynh đăng nhập");
    await page.locator("main").press("Home").catch(() => {});
    await tabToi(page, page.getByLabel("Email"), "Email");
    await page.keyboard.type(u.email);
    await tabToi(page, page.getByLabel("Mật khẩu", { exact: true }), "Mật khẩu");
    await page.keyboard.type(MAT_KHAU);
    await tabToi(page, page.getByRole("button", { name: "Đăng nhập" }), "nút Đăng nhập");
    await page.keyboard.press("Enter");
    // Tài khoản mới chưa có bé: sau đăng nhập web mở thẳng form "Thêm bé"
    await expect(page.getByRole("heading", { name: "Thêm bé", level: 1 })).toBeVisible({ timeout: 15_000 });
    await tabToi(page, page.getByRole("radio", { name: "Lớp 1" }), "ô chọn Lớp 1");
    await page.keyboard.press("ArrowRight"); // sang Lớp 2 bằng phím mũi tên
    await expect(page.getByRole("radio", { name: "Lớp 2" })).toBeChecked();
    await tabToi(page, page.getByLabel(/Biệt danh/), "ô Biệt danh");
    await page.keyboard.type("Mầm");
    await tabToi(page, page.getByRole("button", { name: /Lưu/ }), "nút Lưu");
    await page.keyboard.press("Enter");
    await expect(page.getByText(/^Mầm · Lớp 2$/)).toBeVisible();
  } finally { await u.don(); }
});

// ---- (k2) đăng ký, xác minh, đồng ý chỉ bằng bàn phím
import { docMa, donDep, emailMoi, taoBeCoDuLieu } from "./chung";

test("(k2) chỉ bàn phím: đăng ký, nhập mã xác minh, tick ô đồng ý bằng Space, bấm tiếp tục", async ({ page }) => {
  test.setTimeout(120_000);
  const email = emailMoi("ban-phim2");
  try {
    await moMan(page, "/dang-ky", "Tạo tài khoản phụ huynh");
    await tabToi(page, page.getByLabel("Email"), "Email");
    await page.keyboard.type(email);
    await tabToi(page, page.getByLabel("Mật khẩu", { exact: true }), "Mật khẩu");
    await page.keyboard.type(MAT_KHAU);
    await tabToi(page, page.getByRole("button", { name: "Tạo tài khoản" }), "nút Tạo tài khoản");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Nhập mã xác minh", level: 1 })).toBeVisible({ timeout: 15_000 });
    const { ma } = await docMa(email);
    await tabToi(page, page.getByLabel("Mã số"), "ô Mã số");
    await page.keyboard.type(ma);
    await tabToi(page, page.getByRole("button", { name: "Xác minh" }), "nút Xác minh");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Cho phép lưu dữ liệu học của bé", level: 1 })).toBeVisible({ timeout: 15_000 });
    const o = page.getByRole("checkbox", { name: /Tôi là phụ huynh và đồng ý/ });
    const nut = page.getByRole("button", { name: "Đồng ý và tiếp tục" });
    await expect(nut).toBeDisabled();
    await tabToi(page, o, "ô đồng ý");
    await page.keyboard.press("Space");
    await expect(o).toBeChecked();
    await expect(nut).toBeEnabled();
    await tabToi(page, nut, "nút Đồng ý và tiếp tục");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Cho phép lưu dữ liệu học của bé" })).toBeHidden({ timeout: 15_000 });
  } finally { await donDep(email).catch(() => {}); }
});

test("(k3) hộp hỏi xoá bé: mở bằng phím, nút an toàn được chọn sẵn, Esc đóng, focus quay lại nút đã mở, bé còn nguyên", async ({ page }) => {
  test.setTimeout(120_000);
  const u = await taoNguoiDung({ ten: "ban-phim3" });
  try {
    await taoBeCoDuLieu(u.phien, "Mít", 2, 4);
    const { datPhien } = await import("./chung");
    await datPhien(page, u.phien);
    // Máy mới chưa có bé: kéo từ tài khoản về bằng "Đồng bộ ngay"
    await moMan(page, "/tai-khoan", "Tài khoản", true);
    await page.getByRole("button", { name: "Đồng bộ ngay" }).click();
    await expect(page.getByText("Đã đồng bộ xong.")).toBeVisible();
    await page.evaluate(() => { history.pushState(null, "", "/ho-so-be"); dispatchEvent(new PopStateEvent("popstate")); });
    await expect(page.getByRole("heading", { name: "Hồ sơ của các bé", level: 1 })).toBeVisible();
    const nutXoa = page.getByRole("button", { name: /^Xoá bé Mít · Lớp [1-5]$/ });
    await tabToi(page, nutXoa, "nút Xoá bé Mít");
    await page.keyboard.press("Enter");
    const hop = page.getByRole("dialog", { name: /^Xoá bé Mít · Lớp [1-5]\?$/ });
    await expect(hop).toBeVisible();
    await expect(page.getByRole("button", { name: "Giữ bé lại" }), "nút an toàn phải được chọn sẵn").toBeFocused();
    // Tab không thoát khỏi hộp (trình duyệt có thể đưa focus ra khỏi trang, nhưng không được dừng ở phần tử nằm ngoài hộp)
    for (let i = 0; i < 6; i++) { await page.keyboard.press("Tab"); expect(await page.evaluate(() => (document.activeElement === document.body || !!document.activeElement?.closest("dialog")))).toBe(true); }
    await page.keyboard.press("Escape");
    await expect(hop).toBeHidden();
    await expect(nutXoa, "focus phải quay lại nút đã mở hộp").toBeFocused();
    await expect(page.getByText(/^Mít · Lớp [1-5]$/)).toBeVisible();
  } finally { await u.don(); }
});
