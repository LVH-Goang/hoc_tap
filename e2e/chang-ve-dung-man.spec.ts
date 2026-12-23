import { expect, test, type Page } from "@playwright/test";
import { moHetLuong, taoBe } from "./chung";

// Thoát bài (×, Nghỉ) luôn đưa bé về Vườn, bất kể bé vào bài từ đâu.
const MA = "T3-10";
const linkBai = (page: Page) => page.locator(`a[href$="/bai/${MA}"]`);

test("từ Vườn bấm một bài rồi bấm × thì về Vườn", async ({ page }) => {
  await taoBe(page, 3);
  await moHetLuong(page);
  await linkBai(page).click();
  await expect(page).toHaveURL(new RegExp(`#/bai/${MA}$`));
  await page.getByRole("link", { name: "Về vườn" }).click();
  await expect(page).toHaveURL(/#\/vuon$/);
});

test("từ đường cũ /mon/toan bấm một bài rồi bấm × thì cũng về Vườn", async ({ page }) => {
  await taoBe(page, 3);
  await page.goto("/#/mon/toan");
  await page.locator(`a[href$="/bai/${MA}"], button.luong`).first().waitFor();
  if (await page.locator("button.luong").count()) await moHetLuong(page);
  await linkBai(page).click();
  await page.getByRole("link", { name: "Về vườn" }).click();
  await expect(page).toHaveURL(/#\/vuon$/);
});

test("đang làm bài, bấm Nghỉ thì về Vườn; mở thẳng link bài rồi × cũng về Vườn", async ({ page }) => {
  await taoBe(page, 3);
  await page.goto(`/#/bai/${MA}/lam`);
  await page.getByRole("link", { name: "Nghỉ, về vườn" }).click();
  await expect(page).toHaveURL(/#\/vuon$/);
  await page.goto(`/#/bai/${MA}`);
  await page.reload();
  await page.getByRole("link", { name: "Về vườn" }).click();
  await expect(page).toHaveURL(/#\/vuon$/);
});
