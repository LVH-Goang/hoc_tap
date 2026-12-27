import { expect, test, type Page } from "@playwright/test";
import { cauDangLam, diToi, dienTraLoi, docKho, moCong, moDanhMuc, taoBe, timTran } from "./chung";

/** Phụ huynh báo câu sai, người duyệt xem và đánh dấu; cài mã xác thực trên web (bản giả lập, không mạng). */
const coTaiKhoan = (page: Page) => page.addInitScript(() => localStorage.setItem("gia-lap-tai-khoan", "1"));
const anh = async (page: Page, ten: string) => { if (process.env.CHUP) await page.screenshot({ path: `anh-chup/bc-${ten}.png`, fullPage: true }); };
async function vao(page: Page, email = "giao-vien@mau.local") {
  await diToi(page, "/quan-tri");
  await page.getByLabel("Email hoặc tên đăng nhập").fill(email); await page.getByLabel("Mật khẩu", { exact: true }).fill("mat-khau-mau-123"); await page.getByLabel("Mã 6 chữ số").fill("123456");
  await page.getByRole("button", { name: "Đăng nhập" }).click(); await expect(page.locator(".tt-qt-thanh")).toBeAttached();
}
const muc = async (page: Page, ten: string) => { await moDanhMuc(page); await page.getByRole("navigation", { name: "Khu quản trị" }).getByRole("link", { name: ten, exact: true }).click(); };
const nutBao = (page: Page) => page.getByRole("link", { name: "Ba mẹ thấy câu này sai?" });
/** Làm sai hai lần để tới phần xem cách làm */
async function saiHaiLan(page: Page, ma: string) {
  await page.goto(`/bai/${ma}/lam`);
  const c = await cauDangLam(page);
  for (let i = 0; i < 2; i++) { await dienTraLoi(page, c, false); await page.getByRole("button", { name: "Trả lời", exact: true }).click(); }
  await expect(page.getByText("Cùng xem cách làm")).toBeVisible();
  return c;
}

test("báo từ lúc xem cách làm: qua cổng PIN, thiếu ý thì nhắc, gửi xong quay lại đúng câu, giáo viên thấy", async ({ page }) => {
  await coTaiKhoan(page); await taoBe(page, 3, "Bí Mật"); const c = await saiHaiLan(page, "T3-04");
  await nutBao(page).click(); await moCong(page);
  await expect(page.getByRole("heading", { name: "Báo câu sai" })).toBeVisible(); await expect(page.locator(".bcs-cau")).toContainText("Em trả lời");
  const gui = page.getByRole("button", { name: "Gửi cho người soạn" });
  await gui.click(); await expect(page.locator("#bcs-loi")).toHaveText("Chọn một ý"); await expect(page.getByRole("radio").first()).toBeFocused();
  await page.getByRole("radio", { name: "Chuyện khác" }).check(); await gui.click(); await expect(page.getByText("Ghi vài chữ để người soạn biết sai chỗ nào")).toBeVisible();
  await page.getByLabel("Ghi rõ giúp").fill("Đáp án thiếu đơn vị"); await anh(page, "gui"); await gui.click();
  await expect(page.getByRole("heading", { name: "Đã gửi, cảm ơn ba mẹ!" })).toBeVisible(); await anh(page, "da-gui");
  await page.getByRole("button", { name: "Quay lại chỗ bé đang học" }).click();
  await expect(page).toHaveURL(/\/bai\/T3-04\/lam$/); await expect(page.getByText("Cùng xem cách làm")).toBeVisible(); expect((await cauDangLam(page)).id).toBe(c.id);

  await vao(page); await muc(page, "Câu bị báo");
  const dong = page.getByRole("list", { name: "Các câu bị báo" }).locator("> li").filter({ hasText: "Đáp án thiếu đơn vị" });
  await expect(dong).toContainText("T3-04"); await expect(dong).toContainText("1 nhà báo"); await expect(page.locator("main")).not.toContainText("Bí Mật");
  await dong.getByText("Xem câu này trong bản web đang chạy").click(); await expect(dong.locator(".dk-de-cau")).toBeVisible();
});

test("bé bấm nhầm thì về đúng câu đang xem, không phải gõ PIN; xem cách làm của câu tương tự cũng vậy", async ({ page }) => {
  await coTaiKhoan(page); await taoBe(page, 3); await saiHaiLan(page, "T3-04");
  const ve = async (nut: () => Promise<void>) => { await nutBao(page).click(); await expect(page.getByRole("heading", { name: "Dành cho phụ huynh", level: 1 })).toBeVisible(); await nut(); await expect(page).toHaveURL(/\/bai\/T3-04\/lam$/); await expect(page.getByText("Cùng xem cách làm")).toBeVisible(); };
  const nhamCong = () => page.getByRole("button", { name: "Con bấm nhầm, quay lại học tiếp" }).click(), nutTren = () => page.getByRole("link", { name: "Quay lại", exact: true }).click();
  await nutBao(page).click(); await expect(page.getByRole("button", { name: "Con bấm nhầm, quay lại học tiếp" })).toBeVisible(); await anh(page, "cong"); await page.goBack();
  await ve(nhamCong); await ve(nutTren);
  await page.waitForTimeout(400); await page.getByRole("button", { name: "Làm câu tương tự" }).click(); await expect(page.getByText("Câu tương tự", { exact: true })).toBeVisible();
  const c = await cauDangLam(page); for (let i = 0; i < 2; i++) { await dienTraLoi(page, c, false); await page.getByRole("button", { name: "Trả lời", exact: true }).click(); }
  await expect(page.getByText("Cùng xem cách làm")).toBeVisible(); await ve(nhamCong);
  await page.waitForTimeout(400); await page.getByRole("button", { name: "Câu tiếp" }).click(); await expect(page.getByText("Cùng xem cách làm")).toHaveCount(0); await expect(page.getByRole("img", { name: "Câu 2 trên 10" })).toBeVisible();
});

test("báo từ Sổ câu sai; vào thẳng địa chỉ mà không có câu thì về góc phụ huynh", async ({ page }) => {
  await coTaiKhoan(page); await taoBe(page, 2); await page.goto("/bai/T2-01/lam");
  await dienTraLoi(page, await cauDangLam(page), false); await page.getByRole("button", { name: "Trả lời", exact: true }).click();
  await expect.poll(async () => (await docKho(page, "traLoi")).length).toBe(1);
  await page.goto("/so-cau-sai"); await nutBao(page).click(); await moCong(page);
  await page.getByRole("radio", { name: "Đáp án sai" }).check(); await page.getByRole("button", { name: "Gửi cho người soạn" }).click();
  await page.getByRole("button", { name: "Quay lại chỗ bé đang học" }).click(); await expect(page).toHaveURL(/\/so-cau-sai$/);
  await page.goto("/phu-huynh/bao-cau"); await moCong(page); await expect(page).toHaveURL(/\/phu-huynh$/);
});

test("chưa nối máy chủ thì không có nút báo câu, địa chỉ cũng không mở", async ({ page }) => {
  await taoBe(page, 3); await saiHaiLan(page, "T3-04"); await expect(nutBao(page)).toHaveCount(0);
  await page.goto("/phu-huynh/bao-cau"); await expect(page).toHaveURL(/\/$/);
});

test("xử lý câu bị báo: chép đủ thông tin, đánh dấu xong thì rời danh sách, có trong nhật ký và tổng quan", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/quan-tri"); await vao(page, "quan-tri@mau.local");
  await page.getByRole("link", { name: /2\s*câu phụ huynh báo sai/ }).click(); await expect(page).toHaveURL(/\/cau-bao$/);
  const dong = page.getByRole("list", { name: "Các câu bị báo" }).locator("> li"); await expect(dong).toHaveCount(2); await expect(dong.first(), "nhiều nhà báo xếp trước").toContainText("3 nhà báo");
  await dong.first().getByRole("button", { name: "Chép cho người soạn" }).click(); await expect(dong.first().getByRole("button", { name: "Đã chép" })).toBeVisible();
  const chu = await page.evaluate(() => navigator.clipboard.readText()); for (const x of ["bài T3-04", "mẫu nhanLon", "số sinh đề 12345", "7 × 7 = ?", "Đáp án của web: 49", "Bé trả lời: 42", "Bé tưởng phải viết cả phép tính."]) expect(chu).toContain(x);
  for (const [i, de] of [[0, "7 × 7 = ?"], [1, "Bạn Kim Chi"]] as const) { await dong.nth(i).getByText("Xem câu này trong bản web đang chạy").click(); await expect(dong.nth(i).locator(".dk-de-cau")).toContainText(de); }
  await anh(page, "ds-mo");
  await dong.first().getByRole("button", { name: "Đã sửa" }).click(); const hop = page.getByRole("dialog"); await expect(hop).toContainText("Nút này không tự sửa câu");
  await hop.getByRole("button", { name: "Để nguyên" }).click(); await expect(dong).toHaveCount(2);
  await dong.first().getByRole("button", { name: "Đã sửa" }).click(); await hop.getByLabel("Ghi chú (không bắt buộc)").fill("Đổi lời đề"); await hop.getByRole("button", { name: "Đánh dấu" }).click();
  await expect(page.getByText("Bài T3-04: đã đánh dấu “Đã sửa”.")).toBeVisible(); await expect(dong).toHaveCount(1);
  await page.getByRole("button", { name: "Đã xem xong" }).click(); await expect(dong).toHaveCount(1); await expect(dong).toContainText("T3-04"); await expect(dong.getByRole("button", { name: "Đã sửa" })).toHaveCount(0);
  await muc(page, "Nhật ký"); await expect(page.getByRole("listitem").filter({ hasText: "Xem xong câu bị báo: T3-04" })).toContainText("Đổi lời đề");
});

test("cài mã lần đầu: tài khoản đã có mã thì không cài lại được; quét, gõ sai rồi gõ đúng thì vào", async ({ page }) => {
  await page.goto("/quan-tri"); await page.getByRole("button", { name: "Chưa cài mã xác thực?" }).click(); await expect(page.getByLabel("Mã 6 chữ số")).toHaveCount(0);
  const dien = async (e: string) => { await page.getByLabel("Email hoặc tên đăng nhập").fill(e); await page.getByLabel("Mật khẩu", { exact: true }).fill("mat-khau-mau-123"); await page.getByRole("button", { name: "Tiếp tục cài mã" }).click(); };
  await dien("quan-tri@mau.local"); await expect(page.getByText(/chưa đúng, hoặc tài\skhoản này đã cài mã rồi/)).toBeVisible();
  await dien("giao-vien-moi@mau.local"); await expect(page.getByRole("img", { name: /Mã QR để quét/ })).toBeVisible(); await anh(page, "cai-lan-dau");
  await page.getByText("Không quét được?").click(); await expect(page.locator(".mx-khoa")).toContainText("JBSW Y3DP");
  const o = page.getByLabel("Mã 6 chữ số"); await page.getByRole("button", { name: "Xác nhận" }).click(); await expect(page.getByText("Gõ đủ 6 chữ số đang hiện trên điện thoại")).toBeVisible();
  await o.fill("000000"); await page.getByRole("button", { name: "Xác nhận" }).click(); await expect(page.getByText(/Mã chưa đúng/)).toBeVisible();
  await o.fill("123456"); await page.getByRole("button", { name: "Xác nhận" }).click(); await expect(page).toHaveURL(/\/quan-tri\/noi-dung$/);
});

test("đổi điện thoại: máy cuối cùng không gỡ được, thêm máy mới rồi gỡ máy cũ bằng mã của máy còn giữ", async ({ page }) => {
  await page.goto("/quan-tri"); await vao(page, "quan-tri@mau.local"); await muc(page, "Mã xác thực");
  await expect(page.getByText("Mới có một điện thoại.")).toBeVisible(); await expect(page.getByRole("button", { name: /^Gỡ/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Tiếp tục" }).click(); await expect(page.getByText("Đặt tên để sau này biết là máy nào")).toBeVisible();
  await page.getByLabel("Tên điện thoại").fill("Máy mới"); await page.getByRole("button", { name: "Tiếp tục" }).click(); await expect(page.getByRole("heading", { name: "Cài mã cho Máy mới" })).toBeFocused();
  await page.getByLabel("Mã 6 chữ số").fill("123456"); await page.getByRole("button", { name: "Xác nhận" }).click();
  const ds = page.getByRole("list", { name: "Điện thoại đang dùng" }).getByRole("listitem"); await expect(ds).toHaveCount(2); await anh(page, "hai-may");
  await page.getByRole("button", { name: "Gỡ Điện thoại đầu tiên" }).click(); const hop = page.getByRole("dialog");
  await hop.getByLabel("Mã trên điện thoại còn giữ").fill("111111"); await hop.getByRole("button", { name: "Gỡ điện thoại này" }).click(); await expect(hop.getByText(/không phải máy đang gỡ/)).toBeVisible(); await expect(ds).toHaveCount(2);
  await hop.getByLabel("Mã trên điện thoại còn giữ").fill("123456"); await hop.getByRole("button", { name: "Gỡ điện thoại này" }).click();
  await expect(ds).toHaveCount(1); await expect(ds).toContainText("Máy mới");
  await muc(page, "Nhật ký"); await expect(page.getByText("Gỡ điện thoại xác thực")).toBeVisible();
});

for (const rong of [360, 768, 1280]) test(`báo câu và cài mã không tràn ở ${rong}px`, async ({ page }) => {
  await coTaiKhoan(page); await page.emulateMedia({ reducedMotion: "reduce" }); await page.setViewportSize({ width: rong, height: 800 });
  const loi: string[] = [], xem = async (ten: string) => { await page.waitForTimeout(150); loi.push(...(await timTran(page)).map((l) => `${ten}: ${l}`)); await anh(page, `${ten}-${rong}`); };
  await taoBe(page, 3); await saiHaiLan(page, "T3-10"); await xem("lam-bai"); await nutBao(page).click(); await moCong(page); await xem("bao");
  await page.goto("/so-cau-sai"); await expect(nutBao(page)).toBeVisible(); await xem("so");
  await vao(page, "quan-tri@mau.local"); await muc(page, "Câu bị báo"); await page.getByText("Xem câu này trong bản web đang chạy").first().click(); await xem("ds");
  await muc(page, "Mã xác thực"); await xem("may"); await page.getByLabel("Tên điện thoại").fill("Máy mới"); await page.getByRole("button", { name: "Tiếp tục" }).click(); await expect(page.getByRole("img", { name: /Mã QR/ })).toBeVisible(); await xem("cai");
  expect(loi).toEqual([]);
});
