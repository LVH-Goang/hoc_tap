/** C9d: Kế hoạch hôm nay, Bài kiểm tra đầu vào, Sổ câu sai */
import { expect, test } from "@playwright/test";
import { cauDangLam, docKho, dienTraLoi, taoBe, timTran } from "./chung";

const keHoach = (page: import("@playwright/test").Page) => page.getByRole("region", { name: "Kế hoạch hôm nay" });

test("kế hoạch hôm nay: bé mới có hai việc, học xong một bài thì đánh dấu và giữ nguyên trò chơi", async ({ page }) => {
  test.setTimeout(90_000);
  await taoBe(page, 3);
  const kh = keHoach(page);
  await expect(kh.getByLabel("Xong 0 trên 2 việc")).toBeVisible();
  const viec = kh.getByRole("listitem");
  await expect(viec).toHaveCount(2);
  const tro = await viec.nth(1).locator("b").textContent();
  await viec.nth(0).getByRole("link").click();
  await expect(page).toHaveURL(/\/bai\/[TVAXC]3-/);
  const ma = page.url().split("/bai/")[1];
  await page.goto(`/bai/${ma}/lam`);
  for (let i = 0; i < 10; i++) {
    await dienTraLoi(page, await cauDangLam(page), true);
    await page.getByRole("button", { name: "Trả lời", exact: true }).click();
    await page.getByRole("button", { name: /Câu tiếp|Xem kết quả|Xong/ }).click({ delay: 400 });
  }
  await expect(page).toHaveURL(/ket-qua/);
  await page.goto("/vuon");
  await expect(kh.getByLabel("Xong 1 trên 2 việc")).toBeVisible();
  await expect(viec.nth(0)).toContainText("Xong rồi");
  await page.reload();
  await expect(kh.getByLabel("Xong 1 trên 2 việc")).toBeVisible();
  await expect(viec.nth(1).locator("b")).toHaveText(tro!);
});

test("bài đầu vào: bỏ trống hết vẫn nộp được, gợi ý bài lớp dưới, Vườn theo gợi ý đó", async ({ page }) => {
  await taoBe(page, 3);
  await keHoach(page).getByRole("link", { name: /Chưa biết học từ đâu/ }).click();
  await page.getByRole("button", { name: /^Toán/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Bài kiểm tra đầu vào" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Bật giờ" })).toBeVisible();
  await page.getByRole("button", { name: "Nộp bài" }).filter({ visible: true }).first().click();
  await page.getByRole("button", { name: "Nộp luôn" }).click();
  await expect(page.getByRole("heading", { name: "Mình biết bắt đầu từ đâu rồi!" })).toBeVisible();
  await expect(page.getByText("Bài của lớp 2, ôn lại cho chắc")).toBeVisible();
  const bai = await page.getByRole("link", { name: "Học bài này" }).getAttribute("href");
  expect(bai).toMatch(/\/bai\/T2-/);
  await page.goto("/vuon");
  await expect(page.getByRole("region", { name: "Học tiếp" })).toContainText("Bài lớp 2");
  await expect(page.getByRole("region", { name: "Học tiếp" }).getByRole("link")).toHaveAttribute("href", bai!);
  await expect(keHoach(page).getByRole("link", { name: /Chưa biết học từ đâu/ })).toHaveCount(0);
});

test("sổ câu sai: trống thì nói rõ; sai một câu thì hiện đúng câu trả lời và đáp án", async ({ page }) => {
  await taoBe(page, 2);
  await page.goto("/so-cau-sai");
  await expect(page.getByRole("heading", { name: "Sổ đang trống" })).toBeVisible();
  await page.goto("/bai/T2-01/lam");
  await dienTraLoi(page, await cauDangLam(page), false);
  await page.getByRole("button", { name: "Trả lời", exact: true }).click();
  await expect.poll(async () => (await docKho(page, "traLoi")).length).toBe(1);
  await page.goto("/on-tap");
  await page.getByRole("link", { name: /Sổ câu sai/ }).click();
  const cau = page.locator(".cau-sai .dk-chua > li");
  await expect(cau).toHaveCount(1);
  await expect(cau).toContainText("Cần xem lại");
  await expect(cau).toContainText("Em trả lời");
  await expect(cau).toContainText("Đáp án");
  await cau.getByText("Cách làm").click();
  await expect(cau.locator(".dk-buoc li").first()).toBeVisible();
});

for (const rong of [360, 768, 1280]) test(`ba màn mới không tràn ngang ở ${rong}px`, async ({ page }) => {
  await page.setViewportSize({ width: rong, height: 800 });
  await taoBe(page, 5);
  for (const d of ["/vuon", "/kiem-tra-dau-vao", "/so-cau-sai", "/on-tap"]) {
    await page.goto(d);
    await expect(page.locator("main h1")).toBeVisible();
    expect(await timTran(page), d).toEqual([]);
  }
});
