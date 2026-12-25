// Vòng sáu (C13b): bé học thử không bao giờ tự lên tài khoản. Đăng nhập tài khoản cũ trên máy có bé học thử thì được hỏi chuyển tiến độ;
// chỉ "Chuyển vào tài khoản" mới đưa lên; sửa hồ sơ bé học thử (bật/tắt loa) không biến nó thành bé của tài khoản.
import { expect, test, type Page } from "@playwright/test";
import { dangNhapUI, dem, docCaiDat, docKho, lamMotLuot, taoBeCoDuLieu, taoNguoiDung, quaCong } from "./chung";

const TIEU_DE = "Chuyển tiến độ học thử vào tài khoản?";
/** Học thử một lượt với bé "Thu" khi chưa đăng nhập */
async function hocThu(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: "Học thử ngay" }).click();
  await page.getByRole("radio", { name: "Lớp 1" }).check({ force: true });
  await page.getByLabel(/Biệt danh/).fill("Thu");
  await page.getByRole("button", { name: "Vào vườn" }).click();
  await page.waitForURL(/\/vuon/);
  await lamMotLuot(page, "T1-01");
}

test("(N1) tài khoản cũ đăng nhập trên máy có bé học thử: được hỏi chuyển tiến độ, máy chủ chưa có bé học thử; 'Chuyển' thì lên", async ({ page }) => {
  test.setTimeout(300_000);
  const u = await taoNguoiDung({ ten: "dn-cu-hoc-thu" });
  try {
    await taoBeCoDuLieu(u.phien, "Na", 1, 2);
    const cau0 = await dem(u.phien, "tra_loi");
    await hocThu(page);
    await dangNhapUI(page, u.email);
    await expect(page.getByRole("heading", { name: TIEU_DE }), "đăng nhập tài khoản cũ mà còn bé học thử phải hỏi chuyển tiến độ").toBeVisible({ timeout: 25_000 });
    await expect(page.getByRole("list", { name: "Các bé trên máy này" })).toContainText("Thu");
    await expect(page.getByRole("list", { name: "Các bé trên máy này" })).not.toContainText("Na");
    await page.waitForTimeout(5000); // quá thời gian gom của hàng đợi nền
    expect(await dem(u.phien, "be"), "bé học thử chưa được lên máy chủ khi chưa chọn").toBe(1);
    expect(await dem(u.phien, "tra_loi")).toBe(cau0);

    await page.getByRole("button", { name: "Chuyển vào tài khoản" }).click();
    await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?", level: 1 })).toBeVisible({ timeout: 20_000 });
    await expect.poll(() => dem(u.phien, "be"), { timeout: 30_000 }).toBe(2);
    await expect.poll(() => dem(u.phien, "tra_loi"), { timeout: 30_000 }).toBe(cau0 + 10);
  } finally { await u.don(); }
});

test("(N1b) tài khoản cũ đăng nhập trên máy có bé học thử rồi chọn 'Không chuyển, xoá': bé học thử mất, không có gì lên máy chủ, bé của tài khoản còn", async ({ page }) => {
  test.setTimeout(300_000);
  const u = await taoNguoiDung({ ten: "dn-cu-khong-chuyen" });
  try {
    await taoBeCoDuLieu(u.phien, "Na", 1, 2);
    const cau0 = await dem(u.phien, "tra_loi");
    await hocThu(page);
    await dangNhapUI(page, u.email);
    await expect(page.getByRole("heading", { name: TIEU_DE })).toBeVisible({ timeout: 25_000 });
    await page.getByRole("button", { name: "Không chuyển" }).click();
    await page.getByRole("dialog", { name: "Xoá tiến độ học thử trên máy này?" }).getByRole("button", { name: "Xoá tiến độ trên máy" }).click();
    await expect(page.getByRole("heading", { name: "Hồ sơ của các bé", level: 1 })).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => (await docKho(page, "be")).map((b) => b.bietDanh), { timeout: 20_000 }).toEqual(["Na"]);
    expect(await dem(u.phien, "be")).toBe(1);
    expect(await dem(u.phien, "tra_loi"), "bé học thử bị xoá không được lên máy chủ").toBe(cau0);
    expect((await docKho(page, "traLoi")).every((x) => x.daGui === true), "không còn câu chưa gửi của bé học thử").toBe(true);
  } finally { await u.don(); }
});

test("(V3) bé học thử bấm nút loa sau khi đăng nhập: vẫn là bé học thử (không chủ), máy chủ không có, màn chuyển tiến độ vẫn liệt kê", async ({ page }) => {
  test.setTimeout(300_000);
  const u = await taoNguoiDung({ ten: "loa-hoc-thu" });
  try {
    await taoBeCoDuLieu(u.phien, "Na", 1, 2);
    await hocThu(page);
    await dangNhapUI(page, u.email);
    await expect(page.getByRole("heading", { name: TIEU_DE })).toBeVisible({ timeout: 25_000 });
    await page.getByRole("button", { name: "Không chuyển" }).click();
    await page.getByRole("dialog", { name: "Xoá tiến độ học thử trên máy này?" }).getByRole("button", { name: "Giữ lại tiến độ" }).click();
    await page.evaluate(() => { history.pushState(null, "", "/"); dispatchEvent(new PopStateEvent("popstate")); });
    await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?", level: 1 })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: /Thu/ }).click(); await page.waitForURL(/\/vuon/);
    const idThu = (await docKho(page, "be")).find((b) => b.bietDanh === "Thu")!.id as string;
    const loa = page.getByRole("button", { name: /âm thanh/ });
    const truoc = await loa.getAttribute("aria-pressed");
    await loa.click();
    await expect(loa).not.toHaveAttribute("aria-pressed", truoc ?? "");
    await page.waitForTimeout(5000);
    expect(await docCaiDat(page, `beChu:${idThu}`) ?? "", "bé học thử không nhận chủ khi chỉ sửa").toBe("");
    expect(await docCaiDat(page, `beCho:${idThu}`) ?? "").toBe("");
    expect(await dem(u.phien, "be"), "bé học thử không lên máy chủ").toBe(1);
    await page.evaluate(() => { history.pushState(null, "", "/chuyen-tien-do"); dispatchEvent(new PopStateEvent("popstate")); });
    await quaCong(page); // màn này nay cũng sau cổng PIN
    await expect(page.getByRole("list", { name: "Các bé trên máy này" })).toContainText("Thu");
  } finally { await u.don(); }
});
