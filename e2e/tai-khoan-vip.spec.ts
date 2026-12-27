import { expect, test, type Page } from "@playwright/test";
import { baiCuaLop } from "../src/noi-dung";
import { diToi, taoBe, timTran, moDanhMuc } from "./chung";

/** Quản trị cấp tài khoản không cần email và tích VIP cho nhà được học hết (bản giả lập, không mạng). */
const KHOA = baiCuaLop(3, "toan")[5];
const manKhoa = (page: Page) => page.getByRole("heading", { name: "Bài này cần gói học" });

async function vaoTaiKhoan(page: Page, email = "quan-tri@mau.local") {
  if (page.url() === "about:blank") await page.goto("/quan-tri"); else await diToi(page, "/quan-tri");
  await page.getByLabel("Email hoặc tên đăng nhập").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill("mat-khau-mau-123");
  await page.getByLabel("Mã 6 chữ số").fill("123456");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await page.waitForURL(/\/quan-tri\/(noi-dung|tong-quan)/);
}
const moMucTaiKhoan = async (page: Page) => { await moDanhMuc(page); await page.getByRole("link", { name: "Tài khoản", exact: true }).click(); await expect(page.getByRole("heading", { name: "Tài khoản phụ huynh" })).toBeVisible(); };
const anh = async (page: Page, ten: string) => { if (process.env.CHUP) await page.screenshot({ path: `anh-chup/vip-${ten}.png` }); };

test("tích VIP thì bài khoá mở ra, màn gói không mời mua; bỏ tích thì khoá lại", async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem("gia-lap-khoa-goi", "1"); localStorage.setItem("gia-lap-tai-khoan", "1"); });
  await taoBe(page, 3);
  await diToi(page, `/bai/${KHOA.ma}`); await expect(manKhoa(page)).toBeVisible();
  await vaoTaiKhoan(page); await moMucTaiKhoan(page);
  const o = page.getByRole("checkbox", { name: "VIP cho phu-huynh@mau.local" });
  await o.check(); await expect(o).toBeEnabled();
  await diToi(page, `/bai/${KHOA.ma}`); await expect(page.locator("main.bai-giang")).toBeVisible();
  await vaoTaiKhoan(page).catch(() => {}); await diToi(page, "/quan-tri/tai-khoan");
  await expect(o).toBeChecked(); await o.uncheck(); await expect(o).toBeEnabled();
  await page.evaluate(() => dispatchEvent(new Event("online"))); // như khi máy có mạng lại: hỏi lại quyền
  await diToi(page, `/bai/${KHOA.ma}`); await expect(manKhoa(page)).toBeVisible();
});

test("cấp tài khoản: gõ tên có dấu được sửa, tên trùng bị báo, mật khẩu hiện một lần, đặt lại được, sang Cấp gói có sẵn mã nhà", async ({ page }) => {
  await vaoTaiKhoan(page); await moMucTaiKhoan(page);
  const ten = page.getByLabel("Tên đăng nhập"), tao = page.getByRole("button", { name: "Tạo tài khoản" }), hop = page.getByRole("dialog");
  await tao.click(); await expect(page.getByText("Từ 3 đến 30 chữ, bắt đầu bằng chữ hoặc số")).toBeVisible();
  await ten.fill("Mẹ Bống 3A"); await expect(ten).toHaveValue("mebong3a");
  await page.getByLabel("Ghi chú (không bắt buộc)").fill("mẹ Lan, Zalo");
  await page.getByRole("checkbox", { name: /Cho học VIP/ }).check();
  await tao.click();
  await expect(hop.getByRole("heading", { name: "Đã tạo tài khoản" })).toBeVisible(); await expect(hop).toContainText("mebong3a"); await expect(hop).toContainText(/\w{4}-\w{4}-\w{4}/);
  await hop.getByRole("button", { name: "Đóng", exact: true }).last().click(); await expect(hop).toHaveCount(0);
  await expect(page.locator("main")).not.toContainText(/\w{4}-khu2-/);
  await expect(page.getByRole("checkbox", { name: "VIP cho mebong3a" })).toBeChecked();
  await ten.fill("mebong3a"); await tao.click(); await expect(page.getByText("Tên này đã có người dùng. Chọn tên khác nhé.")).toBeVisible();
  await page.getByLabel("Tìm theo tên, email hoặc ghi chú").fill("lan");
  await expect(page.getByRole("list", { name: "1 tài khoản" })).toBeVisible();
  await page.getByRole("button", { name: "Đặt lại mật khẩu" }).click(); await hop.getByRole("button", { name: "Đặt lại mật khẩu" }).click();
  await expect(hop.getByRole("heading", { name: "Mật khẩu mới" })).toBeVisible(); await hop.getByRole("button", { name: "Đóng", exact: true }).last().click();
  await page.getByRole("link", { name: "Cấp gói" }).click(); await expect(page.getByLabel("Mã gia đình")).toHaveValue("gia-dinh-mebong3a");
});

test("giáo viên không có mục Tài khoản, mở thẳng cũng bị đưa về Nội dung", async ({ page }) => {
  await vaoTaiKhoan(page, "giao-vien@mau.local");
  await expect(page.getByRole("link", { name: "Tài khoản", exact: true })).toHaveCount(0);
  await diToi(page, "/quan-tri/tai-khoan"); await expect(page).toHaveURL(/\/quan-tri\/noi-dung$/);
});

for (const rong of [360, 390, 768, 1280]) test(`màn Tài khoản không tràn ở ${rong}px`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); await page.setViewportSize({ width: rong, height: 800 });
  await vaoTaiKhoan(page); await moMucTaiKhoan(page);
  await page.getByLabel("Tên đăng nhập").fill("phuhuynhcotendaigioihan30chuuu"); await page.getByLabel("Ghi chú (không bắt buộc)").fill("Nhà bác Nguyễn Thị Phương Thảo, nhắn qua Zalo buổi tối, đã gửi giấy hướng dẫn");
  await page.getByRole("checkbox", { name: /Cho học VIP/ }).check(); await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(page.getByRole("dialog")).toBeVisible(); await anh(page, `hop-${rong}`);
  const loi = (await timTran(page)).map((l) => `hộp: ${l}`);
  await page.getByRole("dialog").getByRole("button", { name: "Đóng", exact: true }).last().click(); await expect(page.getByRole("checkbox", { name: /VIP cho phuhuynh/ })).toBeVisible();
  await page.evaluate(() => scrollTo(0, 0)); await anh(page, `ds-${rong}`);
  loi.push(...(await timTran(page)).map((l) => `danh sách: ${l}`)); expect(loi).toEqual([]);
});
