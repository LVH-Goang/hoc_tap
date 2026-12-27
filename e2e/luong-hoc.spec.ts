import { expect, test } from "@playwright/test";
import { cauDangLam, dienTraLoi, docKho, moHetLuong, taoBe } from "./chung";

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

test("thanh chính chỉ có mục đã làm; lớp 3 mở hết bài ngay ở Vườn", async ({ page }) => {
  await taoBe(page, 3);
  const thanh = page.getByRole("navigation", { name: "Thanh chính" });
  await expect(thanh.getByRole("link")).toHaveText(["Vườn", "Ôn tập", "Trò chơi", "Công cụ"]); // Ôn tập thêm vào thanh chính theo yêu cầu người dùng; chưa có câu cần ôn nên không có chấm đỏ
  await moHetLuong(page);
  await expect(page.locator(".bai-luong li")).toHaveCount(17); // 17 bài Toán lớp 3 (đợt 26/12 thêm T3-15, T3-16, T3-17), đợi màn hình vẽ xong rồi mới đếm
  await page.locator("li[data-mo]").filter({ has: page.locator("button.xem-ca") }).first().locator("button.luong").click(); // gập một luống có hơn 3 bài (luống ít bài vốn không có nút "Thu gọn")
  await expect(page.locator(".bai-luong li")).not.toHaveCount(17);
});
test("lớp 1 mở hết các luống thấy đủ 12 bài", async ({ page }) => { await taoBe(page, 1); await moHetLuong(page); await expect(page.locator(".bai-luong li")).toHaveCount(12); }); // đợt 26/12 thêm T1-10, T1-11, T1-12
