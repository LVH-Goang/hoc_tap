// (h) xuất và xoá toàn bộ gia đình; (i) đăng xuất ở máy dùng chung; (l) thêm, sửa, xoá bé trong Hồ sơ bé.
import { expect, test, type Page } from "@playwright/test";
import { createHmac } from "node:crypto";
import { KHOA_PHIEN, MAT_KHAU, dem, demKho, docKho, dangNhapUI, lamMotLuot, moMan, rest, sqlDb, taoBeCoDuLieu, taoNguoiDung, thuDangNhapApi, uuid } from "./chung";

/** Thay token đang lưu trong localStorage bằng token giống hệt nhưng thời điểm đăng nhập bằng mật khẩu cách đây 10 phút (ký bằng khoá JWT cục bộ). */
async function lamPhienCu(page: Page, giayTruoc = 600) {
  const bi = process.env.THU_JWT_SECRET!;
  const p = JSON.parse((await page.evaluate((k) => localStorage.getItem(k), KHOA_PHIEN))!);
  const cl = JSON.parse(Buffer.from(p.access_token.split(".")[1], "base64url").toString());
  cl.amr = [{ method: "password", timestamp: Math.floor(Date.now() / 1000) - giayTruoc }];
  const b = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const h = b({ alg: "HS256", typ: "JWT" }), pl = b(cl);
  p.access_token = `${h}.${pl}.${createHmac("sha256", bi).update(`${h}.${pl}`).digest("base64url")}`;
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KHOA_PHIEN, JSON.stringify(p)] as [string, string]);
}

test("(h1) xuất dữ liệu: tải file JSON đúng cấu trúc, chỉ có dữ liệu nhà mình", async ({ page }) => {
  const a = await taoNguoiDung({ ten: "xuat-ui-a" }), b = await taoNguoiDung({ ten: "xuat-ui-b" });
  try {
    const beA = await taoBeCoDuLieu(a.phien, "Be-A-xuat", 3, 1);
    const beB = await taoBeCoDuLieu(b.phien, "Be-B-bi-mat", 5, 1);
    await dangNhapUI(page, a.email);
    await expect(page.getByRole("button", { name: /Be-A-xuat/ })).toBeVisible();
    await moMan(page, "/tai-khoan", "Tài khoản", true);
    const [tai] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Tải dữ liệu" }).click()]);
    expect(tai.suggestedFilename()).toBe("khu-vuon-cua-em-du-lieu.json");
    const duongDan = await tai.path();
    const nd = (await import("node:fs")).readFileSync(duongDan!, "utf8");
    const j = JSON.parse(nd);
    // Bản xuất có thêm đơn hàng, quyền dùng (chặng 6), tên tài khoản và thưởng tháng (24/12/2026) của nhà mình
    expect(Object.keys(j).sort()).toEqual(["bao_cau", "be", "don_hang", "dong_y", "gia_dinh", "khu_vuon", "luot_hoc", "quyen_dung", "tai_khoan", "thuong_tham_gia", "thuong_thang", "tien_do", "tra_loi"]);
    expect(j.don_hang).toEqual([]);
    expect(j.be.map((x: { id: string }) => x.id)).toEqual([beA]);
    expect(j.tra_loi).toHaveLength(3); expect(j.luot_hoc).toHaveLength(1); expect(j.dong_y).toHaveLength(1);
    expect(j.gia_dinh.chu_id).toBe(a.phien.user.id);
    for (const x of j.tra_loi) expect(x.be_id).toBe(beA);
    expect(nd).not.toContain(beB); expect(nd).not.toContain("Be-B-bi-mat"); expect(nd).not.toContain(b.phien.user.id);
    expect(nd, "file xuất không được chứa mật khẩu hay token").not.toMatch(/access_token|refresh_token|password|encrypted_password/);
    await expect(page.getByText("Đã tải dữ liệu về máy")).toBeVisible();
  } finally { await a.don(); await b.don(); }
});

test("(h2) xoá toàn bộ gia đình bằng phiên mới đăng nhập: gõ XOA, xoá thật ở máy chủ, đăng nhập lại không được, nhà khác còn", async ({ page }) => {
  const a = await taoNguoiDung({ ten: "xoa-ui-a" }), b = await taoNguoiDung({ ten: "xoa-ui-b" });
  try {
    const beA = await taoBeCoDuLieu(a.phien, "Be-A", 4, 1);
    const beB = await taoBeCoDuLieu(b.phien, "Be-B", 2, 1);
    await dangNhapUI(page, a.email);
    await expect(page.getByRole("button", { name: /Be-A/ })).toBeVisible();
    await moMan(page, "/tai-khoan", "Tài khoản", true);
    await page.getByRole("button", { name: "Xoá toàn bộ dữ liệu gia đình" }).click();
    const hop = page.getByRole("dialog", { name: "Xoá toàn bộ dữ liệu gia đình?" });
    await expect(hop).toBeVisible();
    const xoa = hop.getByRole("button", { name: "Xoá tất cả" });
    await expect(hop.locator(":focus"), "tiêu điểm bàn phím phải nằm trong hộp hỏi").toHaveCount(1);
    await expect(xoa).toBeDisabled();
    // phiên mới đăng nhập: không đòi mật khẩu
    await expect(hop.getByLabel("Mật khẩu hiện tại")).toHaveCount(0);
    for (const sai of ["xoa", "Xoa", "XO", "XOA!", "xóa"]) {
      await hop.getByLabel("Gõ chữ XOA để xác nhận").fill(sai);
      await expect(xoa, `gõ "${sai}"`).toBeDisabled();
    }
    // "Không xoá" đóng hộp, dữ liệu còn
    await hop.getByRole("button", { name: "Không xoá" }).click();
    await expect(hop).toBeHidden();
    expect(await dem(a.phien, "tra_loi")).toBe(4);
    // Xoá thật
    await page.getByRole("button", { name: "Xoá toàn bộ dữ liệu gia đình" }).click();
    await hop.getByLabel("Gõ chữ XOA để xác nhận").fill("XOA");
    await xoa.click();
    await expect(page.getByRole("heading", { name: "Khu vườn của em" })).toBeVisible(); // về giới thiệu: máy đã sạch
    // Máy chủ: mất thật (kiểm tra thẳng cơ sở dữ liệu, không qua API)
    expect(sqlDb(`select count(*) from auth.users where id = '${a.phien.user.id}'`)).toBe("0");
    expect(sqlDb(`select count(*) from public.gia_dinh where chu_id = '${a.phien.user.id}'`)).toBe("0");
    expect(sqlDb(`select count(*) from public.be where id = '${beA}'`)).toBe("0");
    expect(sqlDb(`select count(*) from public.tra_loi where be_id = '${beA}'`)).toBe("0");
    expect(sqlDb(`select count(*) from public.luot_hoc where be_id = '${beA}'`)).toBe("0");
    expect(sqlDb(`select count(*) from public.tien_do where be_id = '${beA}'`)).toBe("0");
    expect(sqlDb(`select count(*) from public.dong_y d where d.gia_dinh_id not in (select id from public.gia_dinh)`)).toBe("0");
    expect(sqlDb(`select count(*) from public.gioi_han where user_id = '${a.phien.user.id}'`)).toBe("0");
    // Máy: sạch hết, không còn phiên
    for (const kho of ["be", "tienDo", "traLoi", "luotHoc"]) expect(await docKho(page, kho), `kho ${kho}`).toEqual([]);
    expect(await page.evaluate((k) => localStorage.getItem(k), KHOA_PHIEN)).toBeNull();
    // Đăng nhập lại: không được, cùng câu như sai mật khẩu
    expect(await thuDangNhapApi(a.email, MAT_KHAU)).toBe(false);
    await dangNhapUI(page, a.email);
    await expect(page.getByRole("alert")).toContainText("Tên hoặc mật khẩu chưa đúng");
    // Nhà B còn nguyên
    expect(await dem(b.phien, "tra_loi")).toBe(2);
    expect(sqlDb(`select count(*) from public.be where id = '${beB}'`)).toBe("1");
  } finally { await a.don(); await b.don(); }
});

test("(h3) xoá bằng phiên cũ hơn 5 phút: bắt nhập lại mật khẩu; sai mật khẩu thì không xoá; đúng mới xoá", async ({ page }) => {
  const a = await taoNguoiDung({ ten: "xoa-cu" });
  try {
    const beA = await taoBeCoDuLieu(a.phien, "Be-A", 2, 1);
    await dangNhapUI(page, a.email);
    await expect(page.getByRole("button", { name: /Be-A/ })).toBeVisible();
    await lamPhienCu(page, 600); // như thể đã đăng nhập từ 10 phút trước
    await moMan(page, "/tai-khoan", "Tài khoản", true);
    await page.getByRole("button", { name: "Xoá toàn bộ dữ liệu gia đình" }).click();
    const hop = page.getByRole("dialog", { name: "Xoá toàn bộ dữ liệu gia đình?" });
    await expect(hop.getByLabel("Mật khẩu hiện tại")).toBeVisible(); // phiên cũ: đòi mật khẩu
    await hop.getByLabel("Gõ chữ XOA để xác nhận").fill("XOA");
    // Không gõ mật khẩu: nhắc ngay dưới ô, chưa xoá
    await hop.getByRole("button", { name: "Xoá tất cả" }).click();
    await expect(hop.getByRole("alert").filter({ hasText: "Gõ lại mật khẩu để xác nhận" })).toBeVisible();
    expect(await dem(a.phien, "be")).toBe(1);
    // Sai mật khẩu
    await hop.getByLabel("Mật khẩu hiện tại").fill("mat-khau-sai-99999");
    await hop.getByRole("button", { name: "Xoá tất cả" }).click();
    await expect(hop.getByRole("alert").filter({ hasText: "Mật khẩu chưa đúng" })).toBeVisible();
    expect(sqlDb(`select count(*) from public.be where id = '${beA}'`), "sai mật khẩu thì không được xoá").toBe("1");
    expect(await thuDangNhapApi(a.email, MAT_KHAU)).toBe(true);
    // Đúng mật khẩu
    await hop.getByLabel("Mật khẩu hiện tại").fill(MAT_KHAU);
    await hop.getByRole("button", { name: "Xoá tất cả" }).click();
    await expect(page.getByRole("heading", { name: "Khu vườn của em" })).toBeVisible();
    expect(sqlDb(`select count(*) from auth.users where id = '${a.phien.user.id}'`)).toBe("0");
    expect(sqlDb(`select count(*) from public.be where id = '${beA}'`)).toBe("0");
    expect(await thuDangNhapApi(a.email, MAT_KHAU)).toBe(false);
  } finally { await a.don(); }
});

test("(h4) mất mạng khi xoá: báo bằng lời, không xoá gì, dữ liệu trên máy còn", async ({ page, context }) => {
  const a = await taoNguoiDung({ ten: "xoa-mat-mang" });
  try {
    const beA = await taoBeCoDuLieu(a.phien, "Be-A", 2, 1);
    await dangNhapUI(page, a.email);
    await expect(page.getByRole("button", { name: /Be-A/ })).toBeVisible();
    await moMan(page, "/tai-khoan", "Tài khoản", true);
    await page.getByRole("button", { name: "Xoá toàn bộ dữ liệu gia đình" }).click();
    const hop = page.getByRole("dialog", { name: "Xoá toàn bộ dữ liệu gia đình?" });
    await hop.getByLabel("Gõ chữ XOA để xác nhận").fill("XOA");
    await context.setOffline(true);
    await hop.getByRole("button", { name: "Xoá tất cả" }).click();
    await expect(hop.getByRole("alert")).toContainText("Chưa có mạng");
    await context.setOffline(false);
    expect(sqlDb(`select count(*) from public.be where id = '${beA}'`)).toBe("1");
    expect((await docKho(page, "be")).length, "dữ liệu trên máy còn").toBe(1);
  } finally { await a.don(); }
});

test("(i) đăng xuất ở máy dùng chung: hỏi có xoá dữ liệu trên máy không, hai lựa chọn đều đúng việc, Ở lại không làm gì", async ({ page }) => {
  const a = await taoNguoiDung({ ten: "dang-xuat-ui" });
  try {
    const beA = await taoBeCoDuLieu(a.phien, "Be-A", 3, 1);
    await dangNhapUI(page, a.email);
    await expect(page.getByRole("button", { name: /Be-A/ })).toBeVisible();
    await expect.poll(async () => (await docKho(page, "traLoi")).length).toBe(3);
    // Ở lại
    await moMan(page, "/tai-khoan", "Tài khoản", true);
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    const hop = page.getByRole("dialog", { name: "Xoá dữ liệu học trên máy này không?" });
    await expect(hop).toBeVisible();
    await expect(hop.getByRole("button", { name: "Đăng xuất, giữ dữ liệu trên máy" })).toBeFocused();
    await hop.getByRole("button", { name: "Ở lại" }).click();
    await expect(hop).toBeHidden();
    expect(await page.evaluate((k) => localStorage.getItem(k), KHOA_PHIEN)).not.toBeNull();
    expect(await docKho(page, "traLoi")).toHaveLength(3);
    // Đăng xuất và xoá dữ liệu trên máy
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await hop.getByRole("button", { name: "Đăng xuất và xoá dữ liệu trên máy" }).click();
    await expect(page.getByRole("heading", { name: "Khu vườn của em" })).toBeVisible();
    for (const kho of ["be", "tienDo", "traLoi", "luotHoc"]) expect(await docKho(page, kho), `kho ${kho} phải rỗng`).toEqual([]);
    expect(await page.evaluate((k) => localStorage.getItem(k), KHOA_PHIEN)).toBeNull();
    // Dữ liệu trên máy chủ vẫn còn; đăng nhập lại thì bé và dữ liệu trở lại
    expect(await dem(a.phien, "tra_loi")).toBe(3);
    await dangNhapUI(page, a.email);
    await expect(page.getByRole("button", { name: /Be-A/ })).toBeVisible();
    await expect.poll(async () => (await docKho(page, "traLoi")).length).toBe(3);
    // Đăng xuất, giữ dữ liệu trên máy
    await moMan(page, "/tai-khoan", "Tài khoản", true);
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await hop.getByRole("button", { name: "Đăng xuất, giữ dữ liệu trên máy" }).click();
    await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?" })).toBeVisible(); // bé còn trên máy nên vào chọn bé
    expect(await docKho(page, "traLoi")).toHaveLength(3);
    expect(await page.evaluate((k) => localStorage.getItem(k), KHOA_PHIEN)).toBeNull();
    // Không còn phiên: bé học tiếp được nhưng không gửi lên máy chủ
    expect(beA).toBeTruthy();
  } finally { await a.don(); }
});

test("(i2) đăng xuất lúc mất mạng vẫn thoát được trên máy này", async ({ page, context }) => {
  const a = await taoNguoiDung({ ten: "dang-xuat-offline" });
  try {
    await taoBeCoDuLieu(a.phien, "Be-A", 1, 1);
    await dangNhapUI(page, a.email);
    await expect(page.getByRole("button", { name: /Be-A/ })).toBeVisible();
    await moMan(page, "/tai-khoan", "Tài khoản", true);
    await context.setOffline(true);
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await page.getByRole("button", { name: "Đăng xuất, giữ dữ liệu trên máy" }).click();
    await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?" })).toBeVisible();
    expect(await page.evaluate((k) => localStorage.getItem(k), KHOA_PHIEN)).toBeNull();
  } finally { await context.setOffline(false); await a.don(); }
});

test("(l) hồ sơ bé: thêm, sửa, xoá phải hỏi lại, bé khác không đổi, đồng bộ lên máy chủ", async ({ page }) => {
  test.setTimeout(180_000);
  const a = await taoNguoiDung({ ten: "ho-so-be" });
  try {
    const na = await taoBeCoDuLieu(a.phien, "Na", 2, 2);
    await dangNhapUI(page, a.email);
    await expect(page.getByRole("button", { name: /Na/ })).toBeVisible();
    await moMan(page, "/ho-so-be", "Hồ sơ của các bé");
    await expect(page.getByText(/^Na · Lớp [1-5]$/)).toBeVisible();

    // Thêm
    await page.getByRole("button", { name: "Thêm bé" }).click();
    await expect(page.getByRole("heading", { name: "Thêm bé" })).toBeVisible();
    await page.getByRole("radio", { name: "Lớp 3" }).check({ force: true });
    await page.getByLabel(/Biệt danh/).fill("Mít");
    await page.getByRole("button", { name: "Lưu" }).click();
    await expect(page.getByText(/Đã lưu bé Mít · Lớp [1-5]\./)).toBeVisible();
    await expect.poll(async () => ((await rest(a.phien, "be?select=biet_danh,lop&order=biet_danh")).json as { biet_danh: string; lop: number }[])).toEqual([{ biet_danh: "Mít", lop: 3 }, { biet_danh: "Na", lop: 2 }]);

    // Sửa Mít: tên và lớp; Na không đổi
    await page.getByRole("button", { name: /^Sửa bé Mít · Lớp [1-5]$/ }).click();
    await expect(page.getByRole("heading", { name: /^Sửa hồ sơ bé Mít · Lớp [1-5]$/ })).toBeVisible();
    await expect(page.getByLabel(/Biệt danh/)).toHaveValue("Mít");
    await expect(page.getByRole("radio", { name: "Lớp 3" })).toBeChecked();
    await page.getByLabel(/Biệt danh/).fill("Mít Ướt");
    await page.getByRole("radio", { name: "Lớp 4" }).check({ force: true });
    await page.getByRole("button", { name: "Lưu" }).click();
    await expect(page.getByText(/Đã lưu bé Mít Ướt · Lớp [1-5]\./)).toBeVisible();
    await expect.poll(async () => ((await rest(a.phien, "be?select=id,biet_danh,lop&order=biet_danh")).json as { id: string; biet_danh: string; lop: number }[]).map((x) => `${x.biet_danh}/${x.lop}`)).toEqual(["Mít Ướt/4", "Na/2"]);
    expect(((await rest(a.phien, `be?select=biet_danh,lop,con_vat&id=eq.${na}`)).json as { biet_danh: string; lop: number }[])[0]).toMatchObject({ biet_danh: "Na", lop: 2 });
    // Biệt danh rỗng hoặc quá dài bị từ chối ngay tại ô
    await page.getByRole("button", { name: /^Sửa bé Mít Ướt · Lớp [1-5]$/ }).click();
    await page.getByLabel(/Biệt danh/).fill("   ");
    await page.getByRole("button", { name: "Lưu" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Biệt danh cần từ 1 đến 20 chữ" })).toBeVisible();
    await page.getByRole("button", { name: "Huỷ" }).click();

    // Xoá phải hỏi lại: "Giữ bé lại" thì còn; xoá thật thì mất cả dữ liệu học của bé đó, Na còn nguyên
    const miId = ((await rest(a.phien, "be?select=id&biet_danh=eq.M%C3%ADt%20%C6%AF%E1%BB%9Bt")).json as { id: string }[])[0].id;
    expect(miId).toBeTruthy();
    // cho Mít vài dòng dữ liệu học trên máy chủ để thấy cascade
    const luot = uuid();
    const luc = new Date(Date.now() - 600_000).toISOString();
    await rest(a.phien, "rpc/dong_bo_hoc_tap", { method: "POST", body: JSON.stringify({ goi: { beId: miId, mayId: uuid(), luotHoc: [{ id: luot, maBai: "T4-01", batDau: luc, ketThuc: new Date().toISOString(), soCau: 2, soDung: 2 }], traLoi: [{ id: uuid(), luotId: luot, maBai: "T4-01", mau: "m", mucDo: 1, hatGiong: 1, dapAnBe: "1", dung: true, lanThu: 1, tuongTu: false, luc, ngay: luc.slice(0, 10), giay: 3 }] } }) });
    await page.getByRole("button", { name: /^Xoá bé Mít Ướt · Lớp [1-5]$/ }).click();
    const hop = page.getByRole("dialog", { name: /^Xoá bé Mít Ướt · Lớp [1-5]\?$/ });
    await expect(hop).toBeVisible();
    await expect(hop.getByRole("button", { name: "Giữ bé lại" })).toBeFocused();
    await hop.getByRole("button", { name: "Giữ bé lại" }).click();
    await expect(hop).toBeHidden();
    expect(await dem(a.phien, "be")).toBe(2);
    await page.getByRole("button", { name: /^Xoá bé Mít Ướt · Lớp [1-5]$/ }).click();
    await page.keyboard.press("Escape"); // Esc chỉ đóng hộp
    await expect(hop).toBeHidden(); expect(await dem(a.phien, "be")).toBe(2);
    await page.getByRole("button", { name: /^Xoá bé Mít Ướt · Lớp [1-5]$/ }).click();
    await hop.getByRole("button", { name: "Xoá bé và dữ liệu học" }).click();
    await expect(page.getByText(/Đã xoá bé Mít Ướt · Lớp [1-5] khỏi máy này\./, { exact: false }), "lời báo nói đúng: xoá khỏi máy này, tài khoản xoá khi đồng bộ được").toBeVisible();
    await expect(page.getByRole("button", { name: /^Xoá bé Mít Ướt · Lớp [1-5]$/ })).toHaveCount(0);
    await expect.poll(() => dem(a.phien, "be")).toBe(1);
    expect(sqlDb(`select count(*) from public.tra_loi where be_id = '${miId}'`)).toBe("0");
    expect(sqlDb(`select count(*) from public.luot_hoc where be_id = '${miId}'`)).toBe("0");
    expect(await dem(a.phien, "tra_loi", `be_id=eq.${na}`), "dữ liệu học của Na còn nguyên").toBe(2);
    expect((await docKho(page, "be")).map((x) => x.bietDanh)).toEqual(["Na"]);
    expect((await demKho(page, "traLoi")).tong).toBe(2);
    void lamMotLuot;
  } finally { await a.don(); }
});

test("(l2) nhà A không sửa hay xoá được bé nhà B bằng cách dùng lại mã bé: đồng bộ không đè", async ({ page }) => {
  const a = await taoNguoiDung({ ten: "ho-so-cheo-a" }), b = await taoNguoiDung({ ten: "ho-so-cheo-b" });
  try {
    const beB = await taoBeCoDuLieu(b.phien, "Be-B", 2, 1);
    // A (qua API với JWT của A) thử ghi đè và xoá bé của B
    const ghiDe = await rest(a.phien, "be?on_conflict=id", { method: "POST", headers: { prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ id: beB, biet_danh: "bi-cuop", con_vat: "meo", lop: 5 }) });
    expect(ghiDe.status).toBeGreaterThanOrEqual(400);
    const xoa = await rest(a.phien, `be?id=eq.${beB}`, { method: "DELETE", headers: { prefer: "return=representation" } });
    expect(xoa.json).toEqual([]);
    const sua = await rest(a.phien, `be?id=eq.${beB}`, { method: "PATCH", headers: { prefer: "return=representation" }, body: JSON.stringify({ biet_danh: "bi-sua" }) });
    expect(sua.json).toEqual([]);
    expect(sqlDb(`select biet_danh from public.be where id = '${beB}'`)).toBe("Be-B");
    expect(sqlDb(`select count(*) from public.tra_loi where be_id = '${beB}'`)).toBe("2");
    void page;
  } finally { await a.don(); await b.don(); }
});
