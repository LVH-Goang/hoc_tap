// (e) hai máy cùng một tài khoản học lúc mất mạng rồi có mạng; (f) hết phiên; (g) chưa đồng ý thì không gửi gì.
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { MAT_KHAU, beDangHoc, dem, demKho, docKho, ghiYeuCau, lamMotLuot, moMan, ORIGIN_WEB, rest, taoNguoiDung, uuid, quaCong } from "./chung";

async function mayMoi(browser: Browser, email: string): Promise<{ ctx: BrowserContext; page: Page }> {
  const ctx = await browser.newContext({ baseURL: "http://localhost:4318", locale: "vi-VN", viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await moMan(page, "/dang-nhap", "Phụ huynh đăng nhập");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(MAT_KHAU);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?" })).toBeVisible();
  await page.getByRole("button", { name: /Mầm/ }).click();
  await page.waitForURL(/\/vuon/);
  return { ctx, page };
}
const dongBoNgayTrongTaiKhoan = async (page: Page) => {
  await page.evaluate(() => { history.pushState(null, "", "/tai-khoan"); dispatchEvent(new PopStateEvent("popstate")); }); await quaCong(page);
  await expect(page.getByRole("heading", { name: "Tài khoản", exact: true, level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Đồng bộ ngay" }).click();
  await expect(page.getByText("Đã đồng bộ xong.")).toBeVisible();
};

test("(e) hai máy cùng tài khoản học lúc mất mạng rồi có mạng: đủ cả hai bộ câu trả lời, không mất, không nhân đôi, mỗi máy kéo được phần của máy kia", async ({ browser }) => {
  test.setTimeout(300_000);
  const u = await taoNguoiDung({ ten: "hai-may" });
  const beId = uuid();
  expect((await rest(u.phien, "be", { method: "POST", body: JSON.stringify({ id: beId, biet_danh: "Mầm", con_vat: "meo", lop: 1 }) })).status).toBe(201);
  const m1 = await mayMoi(browser, u.email), m2 = await mayMoi(browser, u.email);
  try {
    expect(await beDangHoc(m1.page)).toBe(beId); expect(await beDangHoc(m2.page)).toBe(beId); // cùng một mã bé trên cả hai máy
    // Cả hai mất mạng; mỗi máy học một bài khác nhau; bé học bình thường, không treo chờ máy chủ
    await m1.ctx.setOffline(true); await m2.ctx.setOffline(true);
    const t0 = Date.now();
    await lamMotLuot(m1.page, "T1-01");
    await lamMotLuot(m2.page, "T1-02");
    // Mỗi câu vẫn nhanh: cả hai lượt (20 câu) trong vài chục giây, dù mất mạng
    expect(Date.now() - t0, "học lúc mất mạng không được chờ máy chủ").toBeLessThan(120_000);
    const sau1 = await demKho(m1.page, "traLoi"), sau2 = await demKho(m2.page, "traLoi");
    expect(sau1.tong).toBe(10); expect(sau2.tong).toBe(10);
    expect(sau1.chuaGui).toBe(10); expect(sau2.chuaGui).toBe(10);
    // Máy chủ chưa có gì
    expect(await dem(u.phien, "tra_loi")).toBe(0);
    // Vào Tài khoản lúc mất mạng: trạng thái nói rõ đang chờ mạng, không treo
    await m1.page.evaluate(() => { history.pushState(null, "", "/tai-khoan"); dispatchEvent(new PopStateEvent("popstate")); }); await quaCong(m1.page);
    await expect(m1.page.getByText(/Chưa có mạng|đang chờ/i).first()).toBeVisible();

    // Có mạng trở lại: mỗi máy tự gửi phần của mình
    await m1.ctx.setOffline(false); await m2.ctx.setOffline(false);
    await expect.poll(() => dem(u.phien, "tra_loi"), { timeout: 60_000, message: "máy chủ nhận đủ 20 câu từ hai máy" }).toBe(20);
    expect(await dem(u.phien, "luot_hoc")).toBe(2);
    expect((await rest(u.phien, "tra_loi?select=ma_bai")).json as unknown[]).toHaveLength(20);
    const baiTrenMayChu = ((await rest(u.phien, "tra_loi?select=ma_bai")).json as { ma_bai: string }[]).map((x) => x.ma_bai).sort();
    expect(baiTrenMayChu.filter((b) => b === "T1-01")).toHaveLength(10);
    expect(baiTrenMayChu.filter((b) => b === "T1-02")).toHaveLength(10);
    await expect.poll(async () => (await demKho(m1.page, "traLoi")).chuaGui, { timeout: 30_000 }).toBe(0);
    await expect.poll(async () => (await demKho(m2.page, "traLoi")).chuaGui, { timeout: 30_000 }).toBe(0);

    // Mỗi máy kéo phần của máy kia (đồng bộ ngay), không nhân đôi
    await dongBoNgayTrongTaiKhoan(m1.page); await dongBoNgayTrongTaiKhoan(m2.page);
    await dongBoNgayTrongTaiKhoan(m1.page); // lần hai
    for (const m of [m1, m2]) {
      const tl = await docKho(m.page, "traLoi"), lh = await docKho(m.page, "luotHoc");
      expect(tl, "mỗi máy có đủ 20 câu").toHaveLength(20); expect(lh).toHaveLength(2);
      expect(new Set(tl.map((x) => x.id)).size).toBe(20);
      expect(tl.filter((x) => x.maBai === "T1-01")).toHaveLength(10); expect(tl.filter((x) => x.maBai === "T1-02")).toHaveLength(10);
      const td = (await docKho(m.page, "tienDo")).find((x) => x.beId === beId);
      expect(td.bai["T1-01"]?.soLuot ?? 0, "tiến độ gộp: bài T1-01").toBeGreaterThanOrEqual(1);
      expect(td.bai["T1-02"]?.soLuot ?? 0, "tiến độ gộp: bài T1-02").toBeGreaterThanOrEqual(1);
    }
    expect(await dem(u.phien, "tra_loi"), "sau đồng bộ lặp vẫn 20").toBe(20);
    expect(await dem(u.phien, "luot_hoc")).toBe(2);
    // Máy chủ tính tiến độ cho cả hai bài
    expect(await dem(u.phien, "tien_do")).toBe(2);
  } finally { await m1.ctx.close(); await m2.ctx.close(); await u.don(); }
});

test("(e2) hai máy cùng học cùng một bài lúc mất mạng: không mất câu nào, lượt học của hai máy là hai lượt riêng", async ({ browser }) => {
  test.setTimeout(300_000);
  const u = await taoNguoiDung({ ten: "hai-may-cung-bai" });
  const beId = uuid();
  await rest(u.phien, "be", { method: "POST", body: JSON.stringify({ id: beId, biet_danh: "Mầm", con_vat: "meo", lop: 1 }) });
  const m1 = await mayMoi(browser, u.email), m2 = await mayMoi(browser, u.email);
  try {
    await m1.ctx.setOffline(true); await m2.ctx.setOffline(true);
    await lamMotLuot(m1.page, "T1-01"); await lamMotLuot(m2.page, "T1-01");
    await m1.ctx.setOffline(false); await m2.ctx.setOffline(false);
    await expect.poll(() => dem(u.phien, "tra_loi"), { timeout: 60_000 }).toBe(20);
    expect(await dem(u.phien, "luot_hoc")).toBe(2);
    await dongBoNgayTrongTaiKhoan(m1.page);
    expect((await docKho(m1.page, "traLoi"))).toHaveLength(20);
    expect(await dem(u.phien, "tra_loi")).toBe(20);
  } finally { await m1.ctx.close(); await m2.ctx.close(); await u.don(); }
});

test("(f) hết phiên: bé vẫn học, góc phụ huynh báo cần đăng nhập lại, không gọi máy chủ dồn dập", async ({ page }) => {
  test.setTimeout(180_000);
  const u = await taoNguoiDung({ ten: "het-phien" });
  const beId = uuid();
  await rest(u.phien, "be", { method: "POST", body: JSON.stringify({ id: beId, biet_danh: "Mầm", con_vat: "meo", lop: 1 }) });
  try {
    await moMan(page, "/dang-nhap", "Phụ huynh đăng nhập");
    await page.getByLabel("Email").fill(u.email);
    await page.getByLabel("Mật khẩu", { exact: true }).fill(MAT_KHAU);
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    await page.getByRole("button", { name: /Mầm/ }).click();
    await page.waitForURL(/\/vuon/);
    await lamMotLuot(page, "T1-01");
    await expect.poll(() => dem(u.phien, "tra_loi"), { timeout: 30_000 }).toBe(10); // đồng bộ bình thường khi còn phiên

    // Phiên bị thu hồi: máy chủ trả 401 cho mọi yêu cầu có token, và làm mới token cũng bị từ chối
    let goiRpc = 0;
    await page.route("**/rest/v1/**", async (route) => { if (route.request().url().includes("/rpc/")) goiRpc++; await route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ code: "PGRST303", message: "JWT expired" }) }); });
    await page.route("**/auth/v1/token**", (route) => route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ error: "invalid_grant", error_code: "refresh_token_not_found", error_description: "Invalid Refresh Token: Refresh Token Not Found" }) }));
    // Bé học tiếp một bài khác
    await lamMotLuot(page, "T1-02");
    await expect(page.getByRole("heading", { name: /Đúng \d+ trên 10 câu/ })).toBeVisible(); // không treo, không báo lỗi cho bé
    await expect(page.getByRole("alert")).toHaveCount(0);
    await page.waitForTimeout(5000); // chờ hết thời gian gom 3 giây của hàng đợi, đồng bộ thử và gặp 401
    // Góc phụ huynh: báo cần đăng nhập lại, bằng lời
    await page.evaluate(() => { history.pushState(null, "", "/tai-khoan"); dispatchEvent(new PopStateEvent("popstate")); }); await quaCong(page);
    await expect(page.getByRole("heading", { name: "Tài khoản", exact: true, level: 1 })).toBeVisible();
    await expect(page.getByText("Cần đăng nhập lại", { exact: false }).first()).toBeVisible();
    const truoc = goiRpc;
    await page.waitForTimeout(8000);
    expect(goiRpc - truoc, "sau khi hết phiên không được gọi máy chủ dồn dập").toBeLessThanOrEqual(1);
    expect(goiRpc, "tổng số lần thử khi hết phiên").toBeLessThanOrEqual(4);
    // Dữ liệu của bài thứ hai vẫn nằm trên máy, chưa gửi
    const sau = await demKho(page, "traLoi");
    expect(sau.tong).toBe(20); expect(sau.chuaGui).toBe(10);
    // Bé vẫn vào vườn được
    await page.evaluate(() => { history.pushState(null, "", "/vuon"); dispatchEvent(new PopStateEvent("popstate")); });
    await expect(page.getByRole("navigation", { name: "Thanh chính" })).toBeVisible();
  } finally { await u.don(); }
});

test("(g) chưa đồng ý hoặc đã rút đồng ý: không có yêu cầu đồng bộ nào ra máy chủ", async ({ page }) => {
  test.setTimeout(240_000);
  const u = await taoNguoiDung({ ten: "chua-dong-y", dongY: false });
  try {
    const ghi = ghiYeuCau(page);
    await moMan(page, "/dang-nhap", "Phụ huynh đăng nhập");
    await page.getByLabel("Email").fill(u.email);
    await page.getByLabel("Mật khẩu", { exact: true }).fill(MAT_KHAU);
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    await expect(page.getByRole("heading", { name: "Cho phép lưu dữ liệu học của bé" })).toBeVisible();
    await page.getByRole("button", { name: "Để sau" }).click();
    // Học thử như bé chưa có tài khoản
    await page.getByRole("radio", { name: "Lớp 1" }).check({ force: true });
    await page.getByRole("button", { name: "Vào vườn" }).click();
    await page.waitForURL(/\/vuon/);
    // lamMotLuot tải lại trang (địa chỉ web không còn dấu #): đợi máy ghi xong bé đang chọn, như người dùng bấm sau một nhịp
    await expect.poll(() => beDangHoc(page), { message: "bé vừa tạo phải được nhớ là bé đang học" }).toBeTruthy();
    await lamMotLuot(page, "T1-01");
    await page.waitForTimeout(5000);
    const dongBo = (q: { url: string; method: string }) => /\/rpc\/(dong_bo_hoc_tap|lay_thay_doi)|\/rest\/v1\/(be|tra_loi|luot_hoc|tien_do|tien_do_may)\b/.test(q.url) && q.method !== "OPTIONS" && !(q.method === "GET" && q.url.includes("dong_y"));
    expect(ghi.ds.filter(dongBo), "yêu cầu đồng bộ khi chưa đồng ý").toEqual([]);
    // Trạng thái nói rõ chưa đồng bộ
    await page.evaluate(() => { history.pushState(null, "", "/tai-khoan"); dispatchEvent(new PopStateEvent("popstate")); }); await quaCong(page);
    await expect(page.getByText("Chưa đồng ý lưu dữ liệu", { exact: false })).toBeVisible();
    expect(await dem(u.phien, "tra_loi")).toBe(0);
    // Bật đồng ý rồi tắt (rút) đồng ý: sau khi rút không gửi nữa
    // M1: tài khoản chưa từng đồng ý không còn nút "Bật lại đồng bộ" (ghi đồng ý bằng một nút); đồng ý phải qua màn chính sách
    await page.getByRole("link", { name: "Xem chính sách và đồng ý" }).click();
    await page.getByRole("checkbox", { name: /Tôi là phụ huynh và đồng ý/ }).check();
    await page.getByRole("button", { name: "Đồng ý và tiếp tục" }).click();
    // Máy còn bé học thử nên được hỏi chuyển tiến độ; để sau để bé vẫn là học thử
    await page.getByRole("button", { name: "Để sau, giữ trên máy" }).click();
    await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?", level: 1 }).or(page.getByRole("heading", { name: "Khu vườn của em" })).first()).toBeVisible();
    await page.evaluate(() => { history.pushState(null, "", "/tai-khoan"); dispatchEvent(new PopStateEvent("popstate")); }); await quaCong(page);
    await page.getByRole("button", { name: "Dừng đồng bộ" }).click();
    await expect(page.getByText("Đã dừng đồng bộ.", { exact: false })).toBeVisible();
    const moc = ghi.ds.length;
    await lamMotLuot(page, "T1-02");
    await page.waitForTimeout(5000);
    expect(ghi.ds.slice(moc).filter(dongBo), "yêu cầu đồng bộ sau khi rút đồng ý").toEqual([]);
    // Máy chủ không có câu nào: bé chưa học gì lúc đồng ý lần đầu, nên 0 là đáp án đúng, không phải "tối đa 10"
    expect(await dem(u.phien, "tra_loi"), "bé học thử khi chưa đồng ý hoặc đã rút: máy chủ không được có câu nào").toBe(0);
    expect(ghi.raNgoai(ORIGIN_WEB).every((q) => q.url.startsWith("http://127.0.0.1:54321"))).toBe(true);
  } finally { await u.don(); }
});
