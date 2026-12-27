import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { diToi, moCong, moDanhMuc, taoBe, timTran } from "./chung";

/** Quản trị mở rộng: tổng quan, chi tiết nhà, khoá, xoá, hoàn tiền, giá gói, thông báo, nhật ký (bản giả lập, không mạng). */
async function vao(page: Page, email = "quan-tri@mau.local") {
  if (page.url() === "about:blank") await page.goto("/quan-tri"); else await diToi(page, "/quan-tri");
  await page.getByLabel("Email hoặc tên đăng nhập").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill("mat-khau-mau-123");
  await page.getByLabel("Mã 6 chữ số").fill("123456");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await page.waitForURL(email.startsWith("giao-vien") ? /\/noi-dung$/ : /\/tong-quan$/);
}
const muc = async (page: Page, ten: string) => { await moDanhMuc(page); await page.getByRole("navigation", { name: "Khu quản trị" }).getByRole("link", { name: ten, exact: true }).click(); };
const anh = async (page: Page, ten: string) => { if (process.env.CHUP) await page.screenshot({ path: `anh-chup/qt2-${ten}.png`, fullPage: true }); };

test("tổng quan: nêu việc đang chờ và bấm vào là tới đúng chỗ", async ({ page }) => {
  await vao(page);
  await expect(page.getByRole("heading", { name: "Việc cần làm" })).toBeVisible();
  await page.getByRole("link", { name: /khoản tiền chờ xử lý/ }).click(); await expect(page).toHaveURL(/\/quan-tri\/don$/);
  await muc(page, "Tổng quan"); await page.getByRole("link", { name: /nhà sắp hết gói/ }).click();
  await expect(page.getByRole("button", { name: "Sắp hết gói" })).toHaveAttribute("aria-pressed", "true");
});

test("xoá tài khoản: gõ sai tên hoặc thiếu lý do thì không xoá; đủ thì mất khỏi danh sách và có trong nhật ký", async ({ page }) => {
  await vao(page); await muc(page, "Tài khoản");
  const nut = page.getByRole("button", { name: "Xoá phu-huynh@mau.local" }), hop = page.getByRole("dialog", { name: "Xoá hẳn tài khoản này?" });
  await nut.click(); await hop.getByRole("button", { name: "Xoá hẳn" }).click();
  await expect(hop.getByText("Tên chưa khớp")).toBeVisible(); await expect(hop.getByText(/Ghi lý do ít nhất/)).toBeVisible();
  await hop.getByLabel("Gõ lại phu-huynh@mau.local để xác nhận").fill("phu-huynh"); await hop.getByLabel("Lý do (bắt buộc)").fill("Phụ huynh nhắn xin xoá");
  await hop.getByRole("button", { name: "Xoá hẳn" }).click(); await expect(hop.getByText("Tên chưa khớp")).toBeVisible();
  await hop.getByRole("button", { name: "Để nguyên" }).click(); await expect(nut).toBeVisible();
  await nut.click(); await expect(hop.getByLabel("Lý do (bắt buộc)"), "mở lại thì ô trống").toHaveValue("");
  await hop.getByLabel("Gõ lại phu-huynh@mau.local để xác nhận").fill("phu-huynh@mau.local"); await hop.getByLabel("Lý do (bắt buộc)").fill("Phụ huynh nhắn xin xoá");
  await hop.getByRole("button", { name: "Xoá hẳn" }).click();
  await expect(page.getByText("Đã xoá tài khoản phu-huynh@mau.local.")).toBeVisible(); await expect(nut).toHaveCount(0);
  await muc(page, "Nhật ký"); const dong = page.getByRole("listitem").filter({ hasText: "Xoá tài khoản: phu-huynh@mau.local" });
  await expect(dong).toContainText("Phụ huynh nhắn xin xoá");
});

test("chi tiết nhà: không có tên bé; khoá rồi mở lại; hoàn tiền trừ gói; sửa ghi chú", async ({ page }) => {
  await vao(page); await diToi(page, "/quan-tri/don");
  await page.getByRole("checkbox", { name: "Chỉ hiện đơn cần xử lý" }).uncheck(); await page.getByRole("link", { name: "Xem nhà, hoàn tiền" }).click();
  await expect(page.getByRole("heading", { name: "nhabong" })).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/Mèo Con|Bống|Tôm/); await expect(page.getByText("Bé 1, lớp 1")).toBeVisible();
  await page.getByRole("button", { name: "Khoá tài khoản" }).click(); let hop = page.getByRole("dialog");
  await hop.getByLabel("Lý do (bắt buộc)").fill("Dùng chung cho cả lớp"); await hop.getByRole("button", { name: "Khoá tài khoản" }).click();
  await expect(page.getByText("Đang khoá", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Mở khoá" }).click(); await expect(page.getByText("Đang khoá", { exact: true })).toHaveCount(0);
  await expect(page.getByText(/^Đến .*còn \d+ ngày$/)).toBeVisible();
  await page.getByRole("button", { name: "Hoàn tiền" }).click(); hop = page.getByRole("dialog"); await expect(hop).toContainText("Web không tự chuyển tiền");
  await hop.getByLabel("Lý do (bắt buộc)").fill("Xin hoàn trong 7 ngày đầu"); await hop.getByRole("button", { name: "Đã hoàn tiền" }).click();
  await expect(page.getByText("Đã hoàn tiền", { exact: true })).toBeVisible(); await expect(page.getByText(/^Đến .*còn \d+ ngày$/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Hoàn tiền" })).toHaveCount(0);
  await page.getByLabel("Số liên hệ").fill("0901 234 567"); await page.getByRole("button", { name: "Lưu", exact: true }).click(); await expect(page.getByText("Đã lưu ghi chú.")).toBeVisible();
  await expect(page.getByLabel("Số liên hệ")).toHaveValue("0901 234 567");
});

test("đổi giá thì phụ huynh thấy giá mới; ngừng bán thì gói biến mất", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("gia-lap-tai-khoan", "1"));
  await taoBe(page, 3); await vao(page); await muc(page, "Giá gói học");
  const thang = page.getByRole("form", { name: "Gói tháng" }), luu = thang.getByRole("button", { name: "Lưu thay đổi" }), hop = page.getByRole("dialog");
  await expect(luu).toBeDisabled(); await thang.getByLabel("Giá (đồng)").fill("500"); await luu.click(); await expect(thang.getByText(/Từ 1\s000\sđ đến/)).toBeVisible();
  await thang.getByLabel("Giá (đồng)").fill("79000"); await luu.click(); await expect(hop).toContainText(/79\s000\sđ/); await hop.getByRole("button", { name: "Lưu" }).click();
  await expect(thang.getByText("Đã lưu. Phụ huynh thấy ngay.")).toBeVisible();
  const nam = page.getByRole("form", { name: "Gói năm" }); await nam.getByRole("checkbox", { name: /Đang bán/ }).uncheck(); await nam.getByRole("button", { name: "Lưu thay đổi" }).click(); await hop.getByRole("button", { name: "Lưu" }).click();
  await expect(nam.getByText("Ngừng bán", { exact: true })).toBeVisible();
  await diToi(page, "/goi"); await moCong(page); await expect(page.locator("main")).toContainText(/79\s000/); await expect(page.locator("main")).not.toContainText("Gói năm");
});

test("thông báo: đăng, phụ huynh thấy ở góc phụ huynh, đọc rồi không hiện lại; gỡ thì mất", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("gia-lap-tai-khoan", "1"));
  await taoBe(page, 3); await vao(page); await muc(page, "Thông báo");
  const dang = async (t: string) => { await page.getByLabel("Tiêu đề").fill(t); await page.getByLabel("Nội dung", { exact: true }).fill("Web bảo trì từ 22 giờ đến 23 giờ."); await page.getByRole("button", { name: "Đăng tin" }).click(); await expect(page.getByRole("button", { name: `Gỡ tin ${t}` })).toBeVisible(); };
  await page.getByRole("button", { name: "Đăng tin" }).click(); await expect(page.getByText("Gõ nội dung tin")).toBeVisible();
  await dang("Bảo trì tối nay"); await dang("Bài mới lớp 3");
  await diToi(page, "/vuon"); await expect(page.locator("main")).not.toContainText("Bảo trì tối nay");
  await diToi(page, "/phu-huynh"); await moCong(page);
  const tin = page.getByRole("region", { name: "Tin của ban quản trị" }); await expect(tin).toContainText("Bảo trì tối nay"); await anh(page, "tin-phu-huynh");
  await tin.getByRole("button", { name: "Đã đọc tin Bảo trì tối nay" }).click(); await expect(tin).not.toContainText("Bảo trì tối nay");
  await diToi(page, "/vuon"); await diToi(page, "/phu-huynh"); await expect(tin).toContainText("Bài mới lớp 3"); await expect(tin).not.toContainText("Bảo trì tối nay");
});

test("tải Excel: có dấu tiếng Việt, đúng cột", async ({ page }) => {
  await vao(page); await muc(page, "Tài khoản");
  const [tep] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Tải về Excel" }).click()]);
  const chu = readFileSync((await tep.path())!).toString("utf16le"); expect(chu).toContain("Tên đăng nhập"); expect(chu).toContain("phu-huynh@mau.local");
});

test("giáo viên không thấy và không vào được các mục mới", async ({ page }) => {
  await vao(page, "giao-vien@mau.local");
  // Giáo viên có ba mục: duyệt nội dung, câu bị báo sai, và mã xác thực của chính mình
  await moDanhMuc(page);
  await expect(page.getByRole("navigation", { name: "Khu quản trị" }).getByRole("link")).toHaveText(["Nội dung", "Câu bị báo", "Mã xác thực"]);
  for (const d of ["tong-quan", "nha/gia-dinh-mau-3", "goi", "thong-bao", "nhat-ky"]) { await diToi(page, `/quan-tri/${d}`); await expect(page).toHaveURL(/\/quan-tri\/noi-dung$/); }
});

for (const rong of [360, 390, 768, 1280]) test(`các màn quản trị mới không tràn ở ${rong}px`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); await page.setViewportSize({ width: rong, height: 800 }); await vao(page);
  const loi: string[] = [];
  for (const [d, chu] of [["tong-quan", "Việc cần làm"], ["tai-khoan", "Cấp tài khoản mới"], ["nha/gia-dinh-mau-3", "nhabong"], ["don", "Cấp hoặc gia hạn gói"], ["goi", "Gói tháng"], ["thong-bao", "Đăng tin mới"], ["nhat-ky", "Nhật ký"], ["cau-bao", "Câu bị báo sai"], ["ma-xac-thuc", "Thêm điện thoại"]]) {
    await diToi(page, `/quan-tri/${d}`); await expect(page.getByRole("heading", { name: chu, exact: true }).first()).toBeVisible(); await page.waitForTimeout(150);
    loi.push(...(await timTran(page)).map((l) => `${d}: ${l}`)); await anh(page, `${d.split("/")[0]}-${rong}`);
  }
  await diToi(page, "/quan-tri/nha/gia-dinh-mau-3"); await page.getByRole("button", { name: "Xoá tài khoản" }).click(); await expect(page.getByRole("dialog")).toBeVisible();
  loi.push(...(await timTran(page)).map((l) => `hộp xoá: ${l}`)); if (process.env.CHUP) await page.screenshot({ path: `anh-chup/qt2-xoa-${rong}.png` });
  expect(loi).toEqual([]);
});
