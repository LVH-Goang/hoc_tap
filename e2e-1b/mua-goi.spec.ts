import { createHmac } from "node:crypto";
import { expect, test } from "@playwright/test";
import { SB, datPhien, fetchTin, sqlDb, taoBeThu, taoNguoiDung, MAT_KHAU } from "./chung";
import { dangODauCong, moCong } from "../e2e/chung";

/** Mua gói thật từ đầu đến cuối trên máy này: web, Edge Function, cơ sở dữ liệu. Chỉ phần ngân hàng là do test đóng vai SePay. */
const KHOA_BAO = process.env.THU_KHOA_BAO!;
async function sePayBao(noiDung: string, tien: number, id: number) {
  const than = JSON.stringify({ id, transferType: "in", transferAmount: tien, code: null, content: `MB.1.${noiDung}.CK` }), gio = String(Math.floor(Date.now() / 1000));
  const r = await fetchTin(`${SB}/functions/v1/thong-bao-thanh-toan`, { method: "POST", body: than,
    headers: { "content-type": "application/json", "X-SePay-Timestamp": gio, "X-SePay-Signature": `sha256=${createHmac("sha256", KHOA_BAO).update(`${gio}.${than}`).digest("hex")}` } });
  return { ma: r.status, than: await r.text() };
}

test("khách gặp bài khoá, đăng nhập thì về lại trang gói, trả tiền, bài mở, tải lại vẫn mở", async ({ page }) => {
  const u = await taoNguoiDung({ ten: "mua" }), idGd = Date.now();
  const goiMang: string[] = []; page.on("request", (r) => { if (r.url().startsWith(SB)) goiMang.push(r.url()); });
  try {
    await taoBeThu(page, 3);
    await page.goto("/bai/T3-06/lam");
    await expect(page.getByRole("heading", { name: "Bài này cần gói học" })).toBeVisible();
    expect(goiMang, "chưa đăng nhập thì không gọi mạng").toEqual([]);
    await page.getByRole("link", { name: /Dành cho ba mẹ/ }).click();
    await expect(page.getByRole("heading", { name: /Dành cho phụ huynh|Phụ huynh đăng nhập/, level: 1 })).toBeVisible();
    if (await dangODauCong(page)) await moCong(page);
    await page.getByLabel("Email").fill(u.email);
    await page.getByLabel("Mật khẩu", { exact: true }).fill(MAT_KHAU);
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    // Máy có bé học thử: web hỏi chuyển tiến độ trước
    await page.getByRole("button", { name: "Để sau, giữ trên máy" }).click({ timeout: 30_000 });
    await expect(page.getByRole("heading", { name: /Các gói học|Dành cho phụ huynh/, level: 1 }), "đăng nhập xong phải về lại trang gói học").toBeVisible({ timeout: 20_000 });
    if (await dangODauCong(page)) await moCong(page);
    await page.getByRole("button", { name: /Trả bằng mã QR: 69\s000/ }).click();
    const ck = page.getByRole("region", { name: "Không quét được mã?" });
    await expect(ck).toContainText("MB Bank", { timeout: 30_000 }); await expect(ck).toContainText("0123456789");
    const noiDung = /KV[0-9A-F]{10}/.exec(await ck.innerText())![0];
    expect(await sePayBao(noiDung, 69000, idGd)).toEqual({ ma: 200, than: '{"success":true}' });
    await expect(page.getByText("Gói đã mở")).toBeVisible({ timeout: 20_000 }); // màn QR tự hỏi và tự chuyển
    for (const lan of ["ngay sau khi trả", "sau khi tải lại"]) { await page.goto("/bai/T3-06"); await expect(page.locator("main.bai-giang"), lan).toBeVisible({ timeout: 15_000 }); }
    await page.goto("/don-hang"); await quaCongNeuCo(); await expect(page.getByText("Đã thanh toán")).toBeVisible();
  } finally {
    sqlDb(`delete from public.giao_dich where ma_giao_dich = 'SEPAY-${idGd}';`);
    await u.don();
  }
  async function quaCongNeuCo() { await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible(); if (await dangODauCong(page)) await moCong(page); }
});

test("bài trả phí nằm ở máy chủ: sửa máy không lấy được, có VIP thì tải về, mất mạng vẫn học, bỏ VIP thì khoá", async ({ page, context }) => {
  const u = await taoNguoiDung({ ten: "vip" });
  const nha = `(select id from public.gia_dinh where chu_id = (select id from auth.users where email = '${u.email}'))`;
  const goiMang: string[] = []; page.on("request", (r) => { if (r.url().startsWith(SB)) goiMang.push(r.url()); });
  const loiTrang: string[] = []; page.on("pageerror", (e) => loiTrang.push(e.message));
  const soLanTai = () => goiMang.filter((x) => x.endsWith("/noi-dung-tra-phi")).length;
  try {
    await taoBeThu(page, 3);
    await page.goto("/bai/V3-05"); await expect(page.getByRole("heading", { name: "Bài này cần gói học" })).toBeVisible();
    // Bài miễn phí, đề kiểm tra, trò chơi và phiếu vẫn mở được khi thiếu nội dung trả phí
    await page.goto("/bai/V3-01"); await expect(page.locator("main.bai-giang")).toBeVisible();
    for (const mon of ["tieng-viet", "tieng-anh", "tu-nhien-xa-hoi", "tin-hoc"]) {
      await page.goto(`/de-kiem-tra?mon=${mon}`); await page.getByRole("button", { name: /Đề nhanh/ }).click();
      if (mon !== "tieng-viet") await page.getByRole("button", { name: "Làm đề mới" }).click(); // đề môn trước còn dở
      await expect(page).toHaveURL(/de-kiem-tra\/lam/); await expect(page.locator("main h1, main h2").first()).toBeVisible();
    }
    await page.goto("/tro-choi"); const lienKet = page.locator('a[href^="/tro-choi/"]'); await expect(lienKet.first()).toBeVisible();
    const tro = await lienKet.evaluateAll((ds) => ds.map((a) => a.getAttribute("href")!));
    expect(tro.length).toBeGreaterThan(3);
    for (const t of tro) { await page.goto(t); await expect(page.locator("main")).toBeVisible(); await expect(page.getByText(/trục trặc|Có lỗi/)).toHaveCount(0); }

    // Tự ghi "còn gói" vào máy: khoá giao diện mở nhưng không có nội dung, và không gọi máy chủ vì chưa đăng nhập
    await page.evaluate(() => localStorage.setItem("goi-da-mua", new Date(Date.now() + 9e9).toISOString()));
    for (const d of ["/bai/V3-05", "/bai/V3-05/lam"]) { await page.goto(d); await expect(page.getByRole("heading", { name: "Chưa lấy được bài" })).toBeVisible({ timeout: 15_000 }); }
    if (process.env.CHUP) await page.screenshot({ path: "anh-chup/khoa-chua-lay.png" });
    await expect(page.getByRole("link", { name: /Dành cho ba mẹ: đăng nhập/ })).toBeVisible();
    expect(goiMang, "chưa đăng nhập thì không gọi mạng").toEqual([]);
    await page.evaluate(() => localStorage.removeItem("goi-da-mua"));

    // Đăng nhập nhưng chưa có gói: máy chủ không gửi
    await datPhien(page, u.phien); await page.goto("/bai/V3-05");
    await expect(page.getByRole("heading", { name: "Bài này cần gói học" })).toBeVisible({ timeout: 20_000 }); expect(soLanTai()).toBe(0);
    // Quản trị tích VIP: máy tải nội dung một lần, tự mở bài
    sqlDb(`insert into public.vip (gia_dinh_id) values (${nha});`);
    await page.goto("/bai/V3-05"); await expect(page.locator("main.bai-giang")).toBeVisible({ timeout: 40_000 });
    await expect(page.locator("main.bai-giang")).toContainText("Đọc hết đoạn"); expect(soLanTai()).toBe(1);
    await page.goto("/bai/V3-08/lam"); await expect(page.locator(".khung-bai")).toBeVisible({ timeout: 20_000 });
    expect(soLanTai(), "máy đã có thì không tải lại").toBe(1);
    // Máy còn bản nội dung cũ hơn web (thiếu một bài): bài khác vẫn học được, rồi máy tự lấy bản mới
    await page.evaluate(() => new Promise<void>((ok, hong) => { const yc = indexedDB.open("khu-vuon-noi-dung"); yc.onerror = () => hong(yc.error); yc.onsuccess = () => {
      const b = yc.result.transaction("goi", "readwrite").objectStore("goi"), doc = b.get("hien-tai"); doc.onsuccess = () => {
        const g = doc.result; g.phienBan = "cu"; g.tep["tieng-viet-lop-3"].bai = g.tep["tieng-viet-lop-3"].bai.filter((x: { ma: string }) => x.ma !== "V3-05"); b.put(g, "hien-tai").onsuccess = () => { yc.result.close(); ok(); }; }; }; }));
    await page.evaluate(() => sessionStorage.clear());
    await page.goto("/bai/V3-04"); await expect(page.locator("main.bai-giang")).toContainText("So sánh là gì");
    await page.goto("/bai/V3-05"); await expect(page.locator("main.bai-giang")).toContainText("Đọc hết đoạn", { timeout: 30_000 });
    // Mất mạng vẫn học
    await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true); await page.goto("/bai/A3-06"); await expect(page.locator("main")).toBeVisible();
    await expect(page.getByText(/Chưa lấy được bài|cần gói học/)).toHaveCount(0); await context.setOffline(false);
    // Bỏ VIP: khoá lại
    sqlDb(`delete from public.vip where gia_dinh_id = ${nha};`);
    await page.goto("/vuon"); await expect.poll(() => page.evaluate(() => localStorage.getItem("goi-da-mua")), { timeout: 20_000 }).toBeNull();
    await page.goto("/bai/V3-05"); await expect(page.getByRole("heading", { name: "Bài này cần gói học" })).toBeVisible({ timeout: 20_000 });
    expect(loiTrang).toEqual([]);
  } finally { await context.setOffline(false); await u.don(); }
});
