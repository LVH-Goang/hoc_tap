import { createHmac } from "node:crypto";
import { spawnSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";
import { dienTraLoi, moCong } from "../e2e/chung";
import { ANON, MAT_KHAU, SB, cauDangLam, dangNhapApi, dangNhapUI, fetchTin, rest, taoNguoiDung, uuid, type Phien } from "./chung";

/** Quản trị đăng nhập thật bằng hai lớp: mật khẩu và mã TOTP tính như ứng dụng xác thực trên điện thoại. */
const sql = (cau: string) => {
  const r = spawnSync("docker", ["exec", "-i", "supabase_db_hoc_tap", "psql", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-qAt"], { input: cau, encoding: "utf8" });
  expect(r.status, r.stderr).toBe(0);
};
function maTotp(biMat: string, buoc = 0) {
  const bit = [...biMat.replace(/=+$/, "")].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const khoa = Buffer.from(bit.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const dem = Buffer.alloc(8); dem.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000) + buoc));
  const h = createHmac("sha1", khoa).update(dem).digest(), o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
async function auth(p: Phien, duong: string, than: unknown) {
  const r = await fetchTin(`${SB}/auth/v1/${duong}`, { method: "POST", headers: { apikey: ANON, authorization: `Bearer ${p.access_token}`, "content-type": "application/json" }, body: JSON.stringify(than) });
  expect(r.status, duong).toBeLessThan(300);
  return (await r.json()) as { id: string; totp?: { secret: string } };
}
async function vao(page: Page, email: string, ma: string) {
  await page.getByLabel("Email hoặc tên đăng nhập").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(MAT_KHAU);
  await page.getByLabel(/Mã 6 chữ số/).fill(ma);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
}

test("quản trị vào được bằng mật khẩu và mã TOTP thật; mã sai thì không vào", async ({ page }) => {
  const u = await taoNguoiDung({ ten: "quan-tri" });
  try {
    const f = await auth(u.phien, "factors", { factor_type: "totp", friendly_name: "thu" });
    const c = await auth(u.phien, `factors/${f.id}/challenge`, {});
    await auth(u.phien, `factors/${f.id}/verify`, { challenge_id: c.id, code: maTotp(f.totp!.secret) });
    sql(`insert into public.vai_tro_quan_tri (user_id, vai_tro) values ('${u.phien.user.id}', 'quan-tri');`);

    await page.goto("/quan-tri");
    const dung = maTotp(f.totp!.secret);
    await vao(page, u.email, dung === "000000" ? "111111" : "000000");
    await expect(page.getByText("Email, mật khẩu hoặc mã chưa đúng")).toBeVisible();
    await expect(page).toHaveURL(/\/quan-tri$/);

    await vao(page, u.email, maTotp(f.totp!.secret));
    await expect(page).toHaveURL(/\/quan-tri\/tong-quan$/, { timeout: 20_000 });
    await page.getByRole("link", { name: "Đơn hàng và gói" }).click();
    await expect(page.getByRole("heading", { name: "Cấp hoặc gia hạn gói" })).toBeVisible();
  } finally {
    sql(`delete from public.vai_tro_quan_tri where user_id = '${u.phien.user.id}';`);
    await u.don();
  }
});

const khoaTrenMan = async (page: Page) => { await page.getByText("Không quét được?").click(); return (await page.locator(".mx-khoa").innerText()).replace(/\s/g, ""); };
const xacNhan = async (page: Page, ma: string) => { await page.getByLabel("Mã 6 chữ số").fill(ma); await page.getByRole("button", { name: "Xác nhận" }).click(); };

test("cài mã lần đầu trên web, thêm máy hai, đăng nhập bằng máy nào cũng được, gỡ máy cũ bằng mã của máy còn lại", async ({ page, browser }) => {
  test.setTimeout(240_000);
  const u = await taoNguoiDung({ ten: "cai-ma" }), uid = u.phien.user.id;
  const batDau = async (p: Page) => {
    await p.goto("/quan-tri"); await p.getByRole("button", { name: "Chưa cài mã xác thực?" }).click();
    await p.getByLabel("Email hoặc tên đăng nhập").fill(u.email); await p.getByLabel("Mật khẩu", { exact: true }).fill(MAT_KHAU); await p.getByRole("button", { name: "Tiếp tục cài mã" }).click();
  };
  const biTuChoi = (p: Page) => expect(p.getByText(/chưa đúng, hoặc tài\skhoản này đã cài mã rồi/)).toBeVisible();
  try {
    await batDau(page); await biTuChoi(page); // phụ huynh thường không cài được
    sql(`insert into public.vai_tro_quan_tri (user_id, vai_tro) values ('${uid}', 'quan-tri');`);

    await batDau(page); const khoaBo = await khoaTrenMan(page); await page.getByRole("button", { name: "Bỏ, không cài" }).click(); // bỏ dở rồi làm lại được
    await batDau(page); const may1 = await khoaTrenMan(page); expect(may1).not.toBe(khoaBo);
    const dung = maTotp(may1); await xacNhan(page, dung === "000000" ? "111111" : "000000"); await expect(page.getByText(/Mã chưa đúng/)).toBeVisible();
    await xacNhan(page, maTotp(may1)); await expect(page).toHaveURL(/\/quan-tri\/tong-quan$/, { timeout: 20_000 });

    // Đã có mã thì mật khẩu không đủ để cài lại, kể cả gọi thẳng Auth
    const ctx2 = await browser.newContext({ baseURL: new URL(page.url()).origin, locale: "vi-VN" }), la = await ctx2.newPage(); await batDau(la); await biTuChoi(la);
    const lop1 = await dangNhapApi(u.email), ds1 = (await (await fetchTin(`${SB}/auth/v1/user`, { headers: { apikey: ANON, authorization: `Bearer ${lop1.access_token}` } })).json()) as { factors: { id: string }[] }; // phiên mới, chỉ có mật khẩu
    for (const [viec, duong, method, than] of [["thêm", "factors", "POST", JSON.stringify({ factor_type: "totp", friendly_name: "ke-gian" })], ["gỡ", `factors/${ds1.factors[0].id}`, "DELETE", undefined]] as const) {
      const r = await fetchTin(`${SB}/auth/v1/${duong}`, { method, headers: { apikey: ANON, authorization: `Bearer ${lop1.access_token}`, "content-type": "application/json" }, body: than });
      expect(((await r.json()) as { error_code?: string }).error_code, `phiên một lớp không ${viec} được máy`).toBe("insufficient_aal");
    }

    await page.getByRole("link", { name: "Mã xác thực", exact: true }).click(); await expect(page.getByText("Mới có một điện thoại.")).toBeVisible();
    await page.getByLabel("Tên điện thoại").fill("Máy dự phòng"); await page.getByRole("button", { name: "Tiếp tục" }).click();
    const may2 = await khoaTrenMan(page); await xacNhan(page, maTotp(may2));
    const ds = page.getByRole("list", { name: "Điện thoại đang dùng" }).getByRole("listitem"); await expect(ds).toHaveCount(2);

    // Máy tính khác: vào bằng mã của máy thứ hai
    await la.goto("/quan-tri"); await vao(la, u.email, maTotp(may2)); await expect(la).toHaveURL(/tong-quan$/, { timeout: 20_000 }); await ctx2.close();

    await page.getByRole("button", { name: "Gỡ Điện thoại đầu tiên" }).click(); const hop = page.getByRole("dialog");
    const go = async (ma: string) => { await hop.getByLabel("Mã trên điện thoại còn giữ").fill(ma); await hop.getByRole("button", { name: "Gỡ điện thoại này" }).click(); };
    await go(maTotp(may1)); await expect(hop.getByText(/không phải máy đang gỡ/)).toBeVisible();
    await go(maTotp(may2)); await expect(ds).toHaveCount(1); await expect(ds).toContainText("Máy dự phòng");
    await page.getByRole("link", { name: "Nhật ký", exact: true }).click(); await expect(page.getByText("Gỡ điện thoại xác thực").first()).toBeVisible(); // phiên vẫn đủ hai lớp sau khi gỡ

    await page.getByRole("button", { name: "Đăng xuất" }).click(); await expect(page).toHaveURL(/\/quan-tri$/);
    await vao(page, u.email, maTotp(may1)); await expect(page.getByText("Email, mật khẩu hoặc mã chưa đúng")).toBeVisible(); // máy đã gỡ
    await vao(page, u.email, maTotp(may2)); await expect(page).toHaveURL(/tong-quan$/, { timeout: 20_000 });
  } finally {
    sql(`delete from public.vai_tro_quan_tri where user_id = '${uid}';`);
    await u.don();
  }
});

test("phụ huynh báo câu từ Sổ câu sai, giáo viên thấy và đánh dấu xong", async ({ page, browser }) => {
  test.setTimeout(180_000);
  const ph = await taoNguoiDung({ ten: "bao-cau" }), gv = await taoNguoiDung({ ten: "gv-bao" }), loi = `Ghi chú thử ${uuid().slice(0, 8)}`;
  try {
    expect((await rest(ph.phien, "be", { method: "POST", body: JSON.stringify({ id: uuid(), biet_danh: "Mầm Bí Mật", con_vat: "meo", lop: 3 }) })).status).toBe(201);
    await dangNhapUI(page, ph.email); await page.getByRole("button", { name: /Mầm Bí Mật/ }).click(); await page.waitForURL(/\/vuon/);
    await page.goto("/bai/T3-01/lam"); await dienTraLoi(page, await cauDangLam(page), false); await page.getByRole("button", { name: "Trả lời", exact: true }).click(); await page.waitForTimeout(500);
    await page.goto("/so-cau-sai"); await page.getByRole("link", { name: "Ba mẹ thấy câu này sai?" }).first().click(); await moCong(page);
    await page.getByRole("radio", { name: "Đề khó hiểu hoặc sai chữ" }).check(); await page.getByLabel(/Ghi thêm/).fill(loi); await page.getByRole("button", { name: "Gửi cho người soạn" }).click();
    await expect(page.getByRole("heading", { name: "Đã gửi, cảm ơn ba mẹ!" })).toBeVisible();

    const f = await auth(gv.phien, "factors", { factor_type: "totp", friendly_name: "thu" }), c = await auth(gv.phien, `factors/${f.id}/challenge`, {});
    await auth(gv.phien, `factors/${f.id}/verify`, { challenge_id: c.id, code: maTotp(f.totp!.secret) });
    sql(`insert into public.vai_tro_quan_tri (user_id, vai_tro) values ('${gv.phien.user.id}', 'giao-vien');`);
    const ctx = await browser.newContext({ baseURL: new URL(page.url()).origin, locale: "vi-VN" }), p = await ctx.newPage(); await p.goto("/quan-tri"); await vao(p, gv.email, maTotp(f.totp!.secret));
    await p.getByRole("link", { name: "Câu bị báo", exact: true }).click();
    const dong = p.getByRole("list", { name: "Các câu bị báo" }).locator("> li").filter({ hasText: loi }); await expect(dong).toContainText("T3-01"); await expect(p.locator("main")).not.toContainText("Bí Mật");
    await dong.getByText("Xem câu này trong bản web đang chạy").click(); await expect(dong.locator(".dk-de-cau")).toBeVisible();
    await dong.getByRole("button", { name: "Câu không sai" }).click(); await p.getByRole("dialog").getByRole("button", { name: "Đánh dấu" }).click(); await expect(dong).toHaveCount(0);
    await p.getByRole("button", { name: "Đã xem xong" }).click(); await expect(dong).toContainText("Câu không sai"); await ctx.close();
  } finally {
    sql(`delete from public.vai_tro_quan_tri where user_id = '${gv.phien.user.id}';`);
    await ph.don(); await gv.don();
  }
});
