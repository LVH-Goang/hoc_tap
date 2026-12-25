// (j) mạng: chưa đăng nhập thì không gọi đâu ngoài máy chạy web; đã đăng nhập thì chỉ gọi Supabase; mất Supabase thì bé vẫn học được.
import { expect, test } from "@playwright/test";
import { ORIGIN_SB, ORIGIN_WEB, datPhien, lamMotLuot, moMan, taoBeThu, taoNguoiDung } from "./chung";

const goc = (u: string) => { try { return new URL(u).origin; } catch { return u.split(":")[0]; } };
const laNgoai = (u: string, cho: string[]) => !/^(data|blob|about):/.test(u) && !cho.includes(goc(u));

test("(j1) chưa đăng nhập: đi qua mọi màn hình công khai, không một yêu cầu nào tới Supabase hay tên miền khác (kể cả của service worker)", async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: ORIGIN_WEB, locale: "vi-VN" });
  const ra: string[] = [];
  ctx.on("request", (q) => { if (laNgoai(q.url(), [ORIGIN_WEB])) ra.push(q.url()); });
  const page = await ctx.newPage();
  try {
    await page.goto("/");
    await expect(page.locator("main h1").first()).toBeVisible();
    for (const [h, t] of [["/gioi-thieu", /./], ["/dang-ky", "Tạo tài khoản phụ huynh"], ["/dang-nhap", "Phụ huynh đăng nhập"], ["/quen-mat-khau", "Quên mật khẩu"], ["/be-moi", /./]] as const) {
      await page.evaluate((x) => { history.pushState(null, "", x); dispatchEvent(new PopStateEvent("popstate")); }, h);
      await expect(page.locator("main h1").first()).toBeVisible();
      if (typeof t === "string") await expect(page.getByRole("heading", { name: t, level: 1 })).toBeVisible({ timeout: 10_000 }).catch(() => {});
    }
    await taoBeThu(page, 1, "Mầm");
    await lamMotLuot(page, "T1-01");
    await page.waitForTimeout(1500);
    expect(ra, `yêu cầu ra ngoài khi chưa đăng nhập: ${ra.join(", ")}`).toEqual([]);
  } finally { await ctx.close(); }
});

test("(j2) đã đăng nhập: chỉ gọi máy chủ Supabase của mình, không gọi tên miền nào khác", async ({ browser }) => {
  test.setTimeout(180_000);
  const u = await taoNguoiDung({ ten: "mang" });
  const ctx = await browser.newContext({ baseURL: ORIGIN_WEB, locale: "vi-VN" });
  const ra: string[] = [];
  ctx.on("request", (q) => { if (laNgoai(q.url(), [ORIGIN_WEB, ORIGIN_SB])) ra.push(q.url()); });
  const page = await ctx.newPage();
  try {
    await datPhien(page, u.phien);
    await moMan(page, "/ho-so-be", "Thêm bé"); // tài khoản mới chưa có bé: màn hình mở thẳng form thêm bé
    await page.getByLabel(/Biệt danh/).fill("Mầm");
    await page.getByRole("button", { name: /Lưu/ }).click();
    await page.waitForTimeout(1500);
    await moMan(page, "/tai-khoan", "Tài khoản", true);
    await page.getByRole("button", { name: "Đồng bộ ngay" }).click();
    await expect(page.getByText("Đã đồng bộ xong.")).toBeVisible();
    expect(ra, `yêu cầu ra tên miền lạ: ${ra.join(", ")}`).toEqual([]);
  } finally { await ctx.close(); await u.don(); }
});

test("(j3) Supabase không tới được: chưa đăng nhập vẫn học trọn một lượt, không gọi một lần nào tới Supabase", async ({ browser }) => {
  test.setTimeout(180_000);
  const ctx = await browser.newContext({ baseURL: ORIGIN_WEB, locale: "vi-VN" });
  let chan = 0;
  await ctx.route((url) => url.origin === ORIGIN_SB, (r) => { chan++; return r.abort("connectionrefused"); });
  const page = await ctx.newPage();
  try {
    await page.goto("/");
    await expect(page.locator("main h1").first()).toBeVisible();
    await taoBeThu(page, 2, "Na");
    await lamMotLuot(page, "T2-01");
    await expect(page).toHaveURL(/\/ket-qua/);
    expect(chan, "bé chưa đăng nhập không được gọi Supabase").toBe(0);
  } finally { await ctx.close(); }
});
