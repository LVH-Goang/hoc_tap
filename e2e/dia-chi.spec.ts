import { expect, test } from "@playwright/test";
import { taoBe } from "./chung";

test("địa chỉ không có dấu #: mở thẳng, tải lại, nút quay lại và địa chỉ kiểu cũ đều đúng màn hình", async ({ page }) => {
  await taoBe(page, 3);
  await expect(page).toHaveURL("/vuon");
  await page.goto("/bai/T3-10");
  await expect(page.getByRole("link", { name: "Làm bài luôn" })).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL("/bai/T3-10");
  await page.getByRole("link", { name: "Làm bài luôn" }).click();
  await expect(page).toHaveURL("/bai/T3-10/lam");
  await page.goBack();
  await expect(page).toHaveURL("/bai/T3-10");
  // Địa chỉ cũ đã lưu
  await page.goto("about:blank"); await page.goto("/#/on-tap");
  await expect(page).toHaveURL("/on-tap");
  // Không được đưa sang trang khác
  await page.goto("about:blank"); await page.goto("/#//trang-la.invalid");
  await expect(page.locator("main")).toBeVisible();
  expect(new URL(page.url()).host).toBe("localhost:4317");
  await page.goto("/khong-co-trang-nay");
  await expect(page).toHaveURL("/");
});
