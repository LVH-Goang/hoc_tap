import { expect, test } from "@playwright/test";
import { cauDangLam, dienTraLoi, docKho, taoBe } from "./chung";

for (const lop of [1, 3, 5]) test(`lớp ${lop}: chọn lớp, học bài, làm 10 câu, xem kết quả`, async ({ page }) => {
  await taoBe(page, lop);
  await page.getByRole("link", { name: "Bắt đầu học" }).click();
  const buoc = page.getByRole("img", { name: /^Bước 1 trên/ });
  await expect(buoc).toBeVisible();
  const so = Number((await buoc.getAttribute("aria-label"))!.match(/(\d+)$/)![1]);
  for (let i = 1; i < so; i++) { await page.getByRole("button", { name: "Tiếp", exact: true }).click(); await expect(page.getByRole("img", { name: `Bước ${i + 1} trên ${so}` })).toBeVisible(); }
  await page.getByRole("button", { name: "Vào luyện tập" }).click();
  for (let i = 0; i < 10; i++) {
    await expect(page.getByRole("img", { name: `Câu ${i + 1} trên 10` })).toBeVisible();
    const c = await cauDangLam(page), tra = () => page.getByRole("button", { name: "Trả lời" }).click();
    if (i === 3) { // sai một lần: có gợi ý, được thử lại
      await dienTraLoi(page, c, false); await tra(); await expect(page.getByText("Thử lại nhé")).toBeVisible();
      await dienTraLoi(page, c, true); await tra(); await expect(page.getByText("Con sửa được rồi!")).toBeVisible();
    } else if (i === 5) { // sai hai lần: xem cách làm rồi làm câu tương tự
      await dienTraLoi(page, c, false); await tra(); await dienTraLoi(page, c, false); await tra();
      await expect(page.getByText("Cùng xem cách làm")).toBeVisible(); await page.waitForTimeout(400);
      await page.getByRole("button", { name: "Làm câu tương tự" }).click(); await expect(page.getByText("Câu tương tự")).toBeVisible();
      await dienTraLoi(page, await cauDangLam(page), true); await tra(); await expect(page.getByText("Đúng rồi!")).toBeVisible();
    } else { await dienTraLoi(page, c, true); await tra(); await expect(page.getByText("Đúng rồi!")).toBeVisible(); }
    await page.waitForTimeout(400);
    await page.getByRole("button", { name: i === 9 ? "Xem kết quả" : "Câu tiếp" }).click();
  }
  await expect(page.getByRole("heading", { name: "Đúng 8 trên 10 câu" })).toBeVisible();
  // Dữ liệu lâu dài: 10 câu + 3 lần làm lại + 1 câu tương tự, một lượt, đều có mã UUID và giờ UTC
  const tl = await docKho(page, "traLoi"), lh = await docKho(page, "luotHoc");
  expect(tl).toHaveLength(13); expect(tl.filter((x) => x.lanThu === 1 && !x.tuongTu)).toHaveLength(10); expect(tl.filter((x) => x.tuongTu)).toHaveLength(1);
  for (const x of tl) { expect(x.id).toMatch(/^[0-9a-f-]{36}$/); expect(x.luc).toMatch(/Z$/); expect(x.luotId).toBe(lh[0].id); }
  expect(lh).toHaveLength(1); expect(lh[0]).toMatchObject({ soCau: 10, soDung: 8 });
  await page.getByRole("link", { name: "Về vườn" }).click();
  await expect(page.getByText("Vườn hôm nay đã đủ nước!")).toBeVisible();
});

test("thanh chính chỉ có mục đã làm; lớp 3 tìm và lọc được bài", async ({ page }) => {
  await taoBe(page, 3);
  const thanh = page.getByRole("navigation", { name: "Thanh chính" });
  await expect(thanh.getByRole("link")).toHaveText(["Vườn", "Bài học"]);
  await thanh.getByRole("link", { name: "Bài học" }).click();
  const bai = page.locator(".luong-bai li"); const tong = 13; await expect(bai).toHaveCount(tong); // đợi màn hình vẽ xong rồi mới đếm
  await page.getByLabel("Tìm bài").fill("chu vi"); await expect(bai).toHaveCount(1);
  await page.getByLabel("Tìm bài").fill("phan so"); await expect(bai.first()).toContainText("phân số");
  await page.getByLabel("Tìm bài").fill("khủng long"); await expect(page.getByText("Không có bài nào như vậy.")).toBeVisible();
  await page.getByRole("button", { name: "Xem tất cả bài" }).click(); await expect(bai).toHaveCount(tong);
  await page.locator(".loc label", { hasText: "Vững" }).click(); await expect(bai).toHaveCount(0);
  await page.locator(".loc label", { hasText: "Mới" }).click(); await expect(bai).toHaveCount(tong);
});
test("lớp 1 không có ô tìm bài", async ({ page }) => { await taoBe(page, 1); await page.goto("/#/mon/toan"); await expect(page.locator(".luong-bai li")).toHaveCount(9); await expect(page.getByLabel("Tìm bài")).toHaveCount(0); });
