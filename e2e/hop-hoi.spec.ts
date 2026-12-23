/**
 * Hộp hỏi (HopHoi trong src/thanh-phan/PhuHuynh.tsx): tiêu đề và chân cố định, chỉ phần thân cuộn, Esc đóng.
 * Dùng bảng hồ sơ của bé (bấm tên bé) trên màn hình thấp để thân hộp chắc chắn dài hơn khung.
 */
import { expect, test, type Locator, type Page } from "@playwright/test";
import { nutHoSo, taoBe } from "./chung";

const hop = (page: Page) => page.getByRole("dialog");
const moHopHoSo = async (page: Page) => {
  await nutHoSo(page).click();
  await expect(hop(page)).toBeVisible();
};
const khung = async (l: Locator) => { const k = await l.boundingBox(); if (!k) throw new Error("phần tử không có khung hình"); return k; };
/** Phần tử cuộn được gần nhất bên trong hộp quanh một phần tử */
const cuonQuanh = (l: Locator) => l.evaluate((e) => { for (let x = e.parentElement; x; x = x.parentElement) { const s = getComputedStyle(x); if (/auto|scroll/.test(s.overflowY) && x.scrollHeight > x.clientHeight + 1) { x.setAttribute("data-thu-cuon", ""); return true; } if (x.tagName === "DIALOG") break; } return false; });

test("hộp hỏi trên màn hình thấp: tiêu đề và nút Xong đứng yên, chỉ thân hộp cuộn", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 360 });
  await taoBe(page, 3, "Bi");
  await moHopHoSo(page);
  const tieu = hop(page).getByRole("heading", { level: 2 }), xong = hop(page).getByRole("button", { name: "Xong", exact: true });
  const cuoi = hop(page).getByText("Góc phụ huynh mở bằng mã PIN 4 số. Mã này chỉ để bé không vào nhầm.");
  await expect(tieu).toBeVisible(); await expect(xong).toBeVisible();
  // Hộp nằm trọn trong khung hình
  const kHop = await khung(hop(page));
  expect(kHop.y).toBeGreaterThanOrEqual(-1); expect(kHop.y + kHop.height).toBeLessThanOrEqual(360 + 1);
  // Phần thân thấp hơn nội dung nên phải cuộn được; hộp không tự cuộn cả khối
  expect(await cuonQuanh(cuoi), "thân hộp phải cuộn được khi màn hình thấp").toBe(true);
  expect(await hop(page).evaluate((d) => d.scrollHeight <= d.clientHeight + 1), "cả hộp bị cuộn, không riêng thân").toBe(true);
  const [t0, x0, y0] = [await khung(tieu), await khung(xong), await page.evaluate(() => scrollY)];
  expect(x0.y + x0.height).toBeLessThanOrEqual(360 + 1);
  // Cuộn thân xuống cuối: tiêu đề và Xong không nhúc nhích, mục cuối hiện ra
  await page.locator("[data-thu-cuon]").evaluate((e) => { e.scrollTop = e.scrollHeight; });
  await expect(cuoi).toBeInViewport();
  const [t1, x1] = [await khung(tieu), await khung(xong)];
  expect(Math.abs(t1.y - t0.y), "tiêu đề trôi theo thân").toBeLessThanOrEqual(1);
  expect(Math.abs(x1.y - x0.y), "nút Xong trôi theo thân").toBeLessThanOrEqual(1);
  await expect(tieu).toBeInViewport(); await expect(xong).toBeInViewport();
  // Cuộn lên đầu: mục đầu thân hiện lại
  await page.locator("[data-thu-cuon]").evaluate((e) => { e.scrollTop = 0; });
  await expect(hop(page).getByRole("link", { name: "Đổi hồ sơ" })).toBeInViewport();
  // Cuộn trong hộp không kéo trang phía sau
  expect(await page.evaluate(() => scrollY), "trang phía sau bị cuộn theo").toBe(y0);
});

test("hộp hỏi: Esc đóng hộp và giữ nguyên trang, mở lại được; Xong cũng đóng", async ({ page }) => {
  await taoBe(page, 3, "Bi");
  const url = page.url();
  await moHopHoSo(page);
  await page.keyboard.press("Escape");
  await expect(hop(page)).toHaveCount(0);
  expect(page.url()).toBe(url);
  await expect(nutHoSo(page)).toBeVisible();
  await moHopHoSo(page);
  await hop(page).getByRole("button", { name: "Xong", exact: true }).click();
  await expect(hop(page)).toHaveCount(0);
  // Mở rồi đóng nhiều lần vẫn gọn: không có hai hộp chồng nhau
  for (let i = 0; i < 3; i++) { await moHopHoSo(page); await expect(hop(page)).toHaveCount(1); await page.keyboard.press("Escape"); await expect(hop(page)).toHaveCount(0); }
});

test("hộp hỏi trên màn hình cao: không có thanh cuộn thừa, tiêu đề, thân và Xong đều thấy", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await taoBe(page, 3, "Bi");
  await moHopHoSo(page);
  await expect(hop(page).getByRole("heading", { level: 2 })).toBeInViewport();
  await expect(hop(page).getByRole("button", { name: "Xong", exact: true })).toBeInViewport();
  await expect(hop(page).getByRole("link", { name: "Góc phụ huynh" })).toBeInViewport();
});

test("nút hồ sơ ở đầu trang có tên đọc được, không thừa dấu chấm giữa", async ({ page }) => {
  await taoBe(page, 3, "Bi");
  await expect(nutHoSo(page)).toHaveAccessibleName("Hồ sơ của Bi, Lớp 3");
});
