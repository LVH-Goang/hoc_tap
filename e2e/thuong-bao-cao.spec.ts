import { expect, test, type Page } from "@playwright/test";
import { datPinLanDau, diToi, moCong, moDanhMuc, taoBe, timTran } from "./chung";

/** Báo cáo quản trị, thưởng tháng (quản trị và phụ huynh), giấy khen tháng. Bản giả lập, không mạng. */
const RONG = [360, 390, 768, 1280];
const anh = async (page: Page, ten: string) => { if (process.env.CHUP) await page.screenshot({ path: `anh-chup/th-${ten}.png`, fullPage: true }); };
async function vaoQuanTri(page: Page, email = "quan-tri@mau.local") {
  if (page.url() === "about:blank") await page.goto("/quan-tri"); else await diToi(page, "/quan-tri");
  await page.getByLabel("Email hoặc tên đăng nhập").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill("mat-khau-mau-123");
  await page.getByLabel("Mã 6 chữ số").fill("123456");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await page.waitForURL(/\/quan-tri\/(noi-dung|tong-quan)/);
}
async function vaoPhuHuynh(page: Page) {
  await page.addInitScript(() => localStorage.setItem("gia-lap-tai-khoan", "1"));
  await taoBe(page, 3);
  await diToi(page, "/thuong-thang");
  await datPinLanDau(page);
  await expect(page.getByRole("heading", { name: "Thưởng tháng", level: 1 })).toBeVisible();
}

test("phụ huynh cho bé tham gia, quản trị trao thưởng, phụ huynh thấy tin vui", async ({ page }) => {
  await vaoPhuHuynh(page);
  const o = page.getByRole("checkbox", { name: "Cho Mèo Con tham gia thưởng tháng" });
  await expect(o).not.toBeChecked(); await o.check();
  await expect(page.getByText("Nhiều bé cùng tên Mèo Con")).toBeVisible();
  const ma = await page.locator(".th-ma").textContent(); expect(ma).toMatch(/^\d{4}$/);
  await vaoQuanTri(page); await moDanhMuc(page); await page.getByRole("link", { name: "Thưởng tháng", exact: true }).click();
  await page.getByRole("button", { name: `Trao thưởng cho Mèo Con ${ma}` }).click();
  const hop = page.getByRole("dialog"); await expect(hop).toContainText("phu-huynh@mau.local");
  await hop.getByRole("button", { name: "Trao thưởng" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Đã trao cho Mèo Con" })).toBeVisible();
  await expect(page.getByRole("region", { name: /Lớp 3/ })).toContainText("Đã trao");
  await expect(page.getByRole("region", { name: /Lớp 3/ }).getByRole("button")).toHaveCount(0);
  await anh(page, "qt-da-trao");
  await diToi(page, "/phu-huynh");
  await moCong(page);
  await expect(page.getByText("Bé nhà mình được thưởng!")).toBeVisible();
  await page.getByRole("region", { name: "Tin thưởng tháng" }).getByRole("link", { name: "Xem" }).click();
  await expect(page.getByRole("heading", { name: "Bé nhà mình được thưởng!" })).toBeVisible();
  await anh(page, "ph-duoc-thuong");
});

test("tháng này chưa hết: xem được, không có nút trao", async ({ page }) => {
  await vaoQuanTri(page); await diToi(page, "/quan-tri/thuong");
  await page.getByRole("button", { name: /^Tháng/ }).last().click();
  await expect(page.getByText(/chưa hết\. Xem trước được/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Trao thưởng/ })).toHaveCount(0);
});

test("giáo viên không vào được Báo cáo và Thưởng tháng", async ({ page }) => {
  await vaoQuanTri(page, "giao-vien@mau.local");
  await moDanhMuc(page); // mục ẩn sau nút ba gạch: không mở thì "không thấy link" là đúng vô nghĩa
  await expect(page.getByRole("link", { name: "Câu bị báo", exact: true })).toBeVisible();
  for (const ten of ["Báo cáo", "Thưởng tháng"]) await expect(page.getByRole("link", { name: ten, exact: true })).toHaveCount(0);
  for (const d of ["bao-cao", "thuong"]) { await diToi(page, `/quan-tri/${d}`); await expect(page).toHaveURL(/\/quan-tri\/noi-dung$/); }
});

for (const rong of RONG) test(`các màn mới không tràn ở ${rong}px`, async ({ page }) => {
  await page.setViewportSize({ width: rong, height: rong < 700 ? 800 : 900 });
  await vaoPhuHuynh(page); await page.getByRole("checkbox", { name: "Cho Mèo Con tham gia thưởng tháng" }).check(); await expect(page.locator(".th-ma")).toBeVisible();
  expect(await timTran(page)).toEqual([]); await anh(page, `ph-${rong}`);
  await vaoQuanTri(page);
  await diToi(page, "/quan-tri/bao-cao"); await expect(page.getByRole("heading", { name: "Tổng quan" })).toBeVisible();
  await expect(page.locator("main")).not.toContainText("Mèo Con");
  expect(await timTran(page)).toEqual([]); await anh(page, `bao-cao-${rong}`);
  await diToi(page, "/quan-tri/thuong"); await expect(page.getByRole("heading", { name: "Lớp 5" })).toBeVisible();
  expect(await timTran(page)).toEqual([]); await anh(page, `qt-${rong}`);
});
