// Vòng bảy: H1 (đăng xuất và xoá máy không được làm mất bé học thử trong im lặng), M1 (chưa từng đồng ý thì phải qua màn chính sách),
// M2 ("Để sau, giữ trên máy"), M3 (mục Đồng bộ nói rõ bé đang học thử).
import { expect, test, type BrowserContext, type Page, type Route } from "@playwright/test";
import { ORIGIN_SB, dangNhapUI, dem, docKho, lamMotLuot, rest, taoBeCoDuLieu, taoNguoiDung, quaCong } from "./chung";

const CHUYEN = "Chuyển tiến độ học thử vào tài khoản?";
const chanSupabase = async (ctx: BrowserContext) => {
  const h = (r: Route) => r.abort("connectionrefused");
  const khop = (u: URL) => u.origin === ORIGIN_SB;
  await ctx.route(khop, h);
  return () => ctx.unroute(khop, h);
};
const toi = async (page: Page, duong: string, tieuDe: string) => {
  await page.evaluate((h) => { history.pushState(null, "", h); dispatchEvent(new PopStateEvent("popstate")); }, duong); await quaCong(page);
  await expect(page.getByRole("heading", { name: tieuDe, exact: true, level: 1 })).toBeVisible({ timeout: 20_000 });
};
const taiKhoan = (page: Page) => toi(page, "/tai-khoan", "Tài khoản");
async function hocThu(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: "Học thử ngay" }).click();
  await page.getByRole("radio", { name: "Lớp 1" }).check({ force: true });
  await page.getByLabel(/Biệt danh/).fill("Thu");
  await page.getByRole("button", { name: "Vào vườn" }).click();
  await page.waitForURL(/\/vuon/);
  await lamMotLuot(page, "T1-01");
}
const tenBe = async (page: Page) => (await docKho(page, "be")).map((b) => b.bietDanh).sort();
const cauCuaThu = async (page: Page) => {
  const id = (await docKho(page, "be")).find((b) => b.bietDanh === "Thu")?.id;
  return (await docKho(page, "traLoi")).filter((x) => x.beId === id).length;
};
/** Học thử rồi đăng nhập tài khoản đã đồng ý, chọn "Để sau, giữ trên máy" */
async function hocThuDangNhapDeSau(page: Page, email: string) {
  await hocThu(page);
  await dangNhapUI(page, email);
  await expect(page.getByRole("heading", { name: CHUYEN })).toBeVisible({ timeout: 25_000 });
  await page.getByRole("button", { name: "Để sau, giữ trên máy" }).click();
  await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?", level: 1 })).toBeVisible({ timeout: 20_000 });
}
const moDangXuatXoa = async (page: Page) => {
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await page.getByRole("button", { name: "Đăng xuất và xoá dữ liệu trên máy" }).click();
};
const hopHocThu = (page: Page) => page.getByRole("dialog", { name: "Bé học thử chưa vào tài khoản" });

test("(M2, M3) 'Để sau, giữ trên máy' giữ nguyên bé học thử, không gì lên máy chủ; mục Đồng bộ nói bé đang học thử và có link chuyển", async ({ page }) => {
  test.setTimeout(300_000);
  const u = await taoNguoiDung({ ten: "de-sau" });
  try {
    await taoBeCoDuLieu(u.phien, "Na", 1, 2);
    const cau0 = await dem(u.phien, "tra_loi");
    await hocThuDangNhapDeSau(page, u.email);
    await expect(page.getByRole("button", { name: /Thu/ })).toBeVisible();
    await page.waitForTimeout(5000);
    expect(await cauCuaThu(page)).toBe(10);
    expect(await dem(u.phien, "be")).toBe(1);
    expect(await dem(u.phien, "tra_loi")).toBe(cau0);
    await taiKhoan(page);
    const muc = page.getByRole("region", { name: "Đồng bộ" });
    await expect(muc.getByText(/Bé Thu\s·\sLớp 1 đang học thử, chưa nằm trong tài khoản\./)).toBeVisible({ timeout: 15_000 });
    await expect(muc, "bé của tài khoản không bị gọi là học thử").not.toContainText("Na");
    await muc.getByRole("link", { name: "Chuyển vào tài khoản" }).click();
    await expect(page.getByRole("heading", { name: CHUYEN })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("list", { name: "Các bé trên máy này" })).toContainText("Thu");
  } finally { await u.don(); }
});

test("(H1) còn bé học thử: 'Đăng xuất và xoá dữ liệu trên máy' phải hỏi, chưa bấm 'Vẫn xoá' thì không xoá gì", async ({ page }) => {
  test.setTimeout(300_000);
  const u = await taoNguoiDung({ ten: "xoa-may-hoc-thu" });
  try {
    await taoBeCoDuLieu(u.phien, "Na", 1, 2);
    await hocThuDangNhapDeSau(page, u.email);
    await taiKhoan(page);
    await moDangXuatXoa(page);
    await expect(hopHocThu(page)).toBeVisible({ timeout: 20_000 });
    await expect(hopHocThu(page)).toContainText("Thu");
    await expect(hopHocThu(page).getByRole("button", { name: "Chuyển vào tài khoản" })).toBeFocused();
    expect(await tenBe(page)).toEqual(["Na", "Thu"]);
    // Ở lại: còn nguyên, vẫn đăng nhập
    await hopHocThu(page).getByRole("button", { name: "Ở lại" }).click();
    await expect(hopHocThu(page)).toBeHidden();
    expect(await cauCuaThu(page)).toBe(10);
    // Esc cũng không xoá
    await moDangXuatXoa(page);
    await expect(hopHocThu(page)).toBeVisible({ timeout: 20_000 });
    await page.keyboard.press("Escape");
    await expect(hopHocThu(page)).toBeHidden();
    expect(await tenBe(page)).toEqual(["Na", "Thu"]);
    // Chuyển vào tài khoản: đã đồng ý nên đi màn chuyển tiến độ, chưa xoá gì
    await moDangXuatXoa(page);
    await hopHocThu(page).getByRole("button", { name: "Chuyển vào tài khoản" }).click();
    await expect(page.getByRole("heading", { name: CHUYEN })).toBeVisible({ timeout: 20_000 });
    expect(await cauCuaThu(page)).toBe(10);
    // Vẫn xoá: máy sạch, đăng xuất, máy chủ chỉ có bé của tài khoản
    await taiKhoan(page);
    await moDangXuatXoa(page);
    await hopHocThu(page).getByRole("button", { name: "Vẫn xoá, bỏ dữ liệu của bé" }).click();
    await expect.poll(() => tenBe(page), { timeout: 20_000 }).toEqual([]);
    expect(await dem(u.phien, "be")).toBe(1);
  } finally { await u.don(); }
});

test("(H1b) vừa còn phần chưa gửi của bé tài khoản vừa còn bé học thử: không được xoá bé học thử mà chưa nói tên bé", async ({ page, context }) => {
  test.setTimeout(300_000);
  const u = await taoNguoiDung({ ten: "xoa-may-ca-hai" });
  try {
    await taoBeCoDuLieu(u.phien, "Na", 1, 2);
    await hocThuDangNhapDeSau(page, u.email);
    const bo = await chanSupabase(context);
    await page.getByRole("button", { name: /Na/ }).click(); await page.waitForURL(/\/vuon/);
    await lamMotLuot(page, "T2-01");
    await taiKhoan(page);
    await moDangXuatXoa(page);
    const hop1 = page.getByRole("dialog", { name: "Còn phần chưa gửi lên tài khoản" });
    await expect(hop1).toBeVisible({ timeout: 20_000 });
    const daNeuTen = (await hop1.innerText()).includes("Thu");
    await hop1.getByRole("button", { name: /^Vẫn xoá, bỏ \d+ phần chưa gửi$/ }).click();
    if (!daNeuTen) {
      // Hộp đầu không nhắc bé Thu, vậy phải còn một bước hỏi nữa trước khi xoá
      await expect(hopHocThu(page), "phải hỏi về bé học thử trước khi xoá").toBeVisible({ timeout: 10_000 });
      expect(await tenBe(page), "chưa bấm 'Vẫn xoá, bỏ dữ liệu của bé' thì chưa được xoá gì").toContain("Thu");
    }
    await bo();
  } finally { await u.don(); }
});

test("(M1) tài khoản chưa từng đồng ý: mục Đồng bộ dẫn tới màn chính sách, không ghi đồng ý bằng một nút; hộp học thử cũng dẫn tới đó", async ({ page }) => {
  test.setTimeout(300_000);
  const u = await taoNguoiDung({ ten: "chua-dong-y", dongY: false });
  try {
    await hocThu(page);
    await dangNhapUI(page, u.email);
    await expect(page.getByRole("heading", { name: "Cho phép lưu dữ liệu học của bé" })).toBeVisible({ timeout: 25_000 });
    await page.getByRole("button", { name: "Để sau" }).click();
    await taiKhoan(page);
    const muc = page.getByRole("region", { name: "Đồng bộ" });
    const link = muc.getByRole("link", { name: "Xem chính sách và đồng ý" });
    await expect(link).toBeVisible({ timeout: 15_000 });
    await expect(muc.getByRole("button", { name: "Bật lại đồng bộ" })).toHaveCount(0);
    await expect(muc.getByRole("button", { name: "Dừng đồng bộ" })).toHaveCount(0);
    // M3 khi chưa đồng ý: link chuyển đi qua màn chính sách
    await expect(muc.getByRole("link", { name: "Chuyển vào tài khoản" })).toHaveAttribute("href", /\/dong-y$/);
    // H1 khi chưa đồng ý: "Chuyển vào tài khoản" đi màn chính sách, không xoá gì
    await moDangXuatXoa(page);
    await hopHocThu(page).getByRole("button", { name: "Chuyển vào tài khoản" }).click();
    await expect(page.getByRole("heading", { name: "Cho phép lưu dữ liệu học của bé" })).toBeVisible({ timeout: 20_000 });
    expect(await cauCuaThu(page)).toBe(10);
    await taiKhoan(page);
    await muc.getByRole("link", { name: "Xem chính sách và đồng ý" }).click();
    await expect(page.getByRole("heading", { name: "Cho phép lưu dữ liệu học của bé" })).toBeVisible();
    expect((await rest(u.phien, "dong_y?select=*")).json, "chưa đánh dấu ô đồng ý thì không có dòng đồng ý nào").toEqual([]);
    expect(await dem(u.phien, "be")).toBe(0);
  } finally { await u.don(); }
});
