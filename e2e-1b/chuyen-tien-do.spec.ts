// (d) Học thử trước khi đăng ký rồi đăng ký: hỏi chuyển tiến độ; chuyển xong số câu trên máy chủ đúng, chạy lại không nhân đôi;
// chọn không chuyển thì hỏi xác nhận rồi xoá tiến độ trên máy.
import { expect, test, type Page } from "@playwright/test";
import { MAT_KHAU, dangNhapApi, demKho, dem, docKho, docMa, donDep, emailMoi, ghiYeuCau, lamMotLuot, moMan, ORIGIN_SB, ORIGIN_WEB, rest } from "./chung";

/** Học thử một lượt (chưa đăng nhập), rồi đăng ký bằng giao diện tới màn hình chuyển tiến độ */
async function hocThuRoiDangKy(page: Page, email: string) {
  await page.goto("/");
  await expect(page).toHaveURL(/\/gioi-thieu$/);
  await page.getByRole("link", { name: "Học thử ngay" }).click();
  await expect(page.getByRole("heading", { name: "Chào bạn mới!" })).toBeVisible(); // màn thêm bé có tiêu đề riêng
  await page.getByRole("radio", { name: "Lớp 1" }).check({ force: true });
  await page.getByLabel(/Biệt danh/).fill("Sao");
  await page.getByRole("button", { name: "Vào vườn" }).click();
  await page.waitForURL(/\/vuon/);
  await lamMotLuot(page, "T1-01");
  await moMan(page, "/dang-ky", "Tạo tài khoản phụ huynh");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(MAT_KHAU);
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(page.getByRole("heading", { name: "Nhập mã xác minh" })).toBeVisible();
  await page.getByLabel("Mã số").fill((await docMa(email)).ma);
  await page.getByRole("button", { name: "Xác minh" }).click();
  await expect(page.getByRole("heading", { name: "Cho phép lưu dữ liệu học của bé" })).toBeVisible();
  await page.getByRole("checkbox", { name: /Tôi là phụ huynh và đồng ý/ }).check();
  await page.getByRole("button", { name: "Đồng ý và tiếp tục" }).click();
  await expect(page.getByRole("heading", { name: "Chuyển tiến độ học thử vào tài khoản?" })).toBeVisible();
}

test("(d1) học thử khi chưa đăng nhập: không yêu cầu mạng nào ra ngoài máy, kể cả tới Supabase", async ({ page }) => {
  const ghi = ghiYeuCau(page);
  await page.goto("/");
  await page.getByRole("link", { name: "Học thử ngay" }).click();
  await page.getByRole("radio", { name: "Lớp 1" }).check({ force: true });
  await page.getByRole("button", { name: "Vào vườn" }).click();
  await page.waitForURL(/\/vuon/);
  await lamMotLuot(page, "T1-01");
  await page.waitForTimeout(4000); // quá thời gian gom 3 giây của hàng đợi đồng bộ
  expect(ghi.raNgoai(ORIGIN_WEB), "yêu cầu ra ngoài khi học thử").toEqual([]);
  expect((await demKho(page, "traLoi")).chuaGui, "câu trả lời còn chờ trên máy").toBeGreaterThanOrEqual(10);
});

test("(d1b) chuyển tiến độ: máy chủ có đúng số câu và lượt, chạy lại không nhân đôi", async ({ page }) => {
  const email = emailMoi("chuyen-b");
  try {
    await hocThuRoiDangKy(page, email);
    const soCau = (await demKho(page, "traLoi")).tong, soLuot = (await demKho(page, "luotHoc")).tong;
    expect(soCau).toBeGreaterThanOrEqual(10); expect(soLuot).toBe(1);
    await expect(page.getByRole("list", { name: "Các bé trên máy này" })).toContainText("Sao");
    await page.getByRole("button", { name: "Chuyển vào tài khoản" }).click();
    await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?" })).toBeVisible();
    const p = await dangNhapApi(email);
    await expect.poll(() => dem(p, "tra_loi"), { message: "số câu trên máy chủ" }).toBe(soCau);
    expect(await dem(p, "luot_hoc")).toBe(soLuot);
    expect(await dem(p, "be")).toBe(1);
    expect((await rest(p, "be?select=biet_danh,lop")).json).toEqual([{ biet_danh: "Sao", lop: 1 }]);
    expect(await dem(p, "tien_do")).toBe(1); // bài T1-01 đã có tiến độ tính ở máy chủ
    // Máy trên máy: mọi dòng đã đánh dấu đã gửi
    expect((await demKho(page, "traLoi")).chuaGui).toBe(0);

    // Chạy lại: đánh dấu tất cả là chưa gửi rồi bấm "Đồng bộ ngay" -> máy chủ báo trùng, số dòng không đổi
    await page.evaluate(() => new Promise<void>((ok, loi) => {
      const y = indexedDB.open("khu-vuon-hoc-tap"); y.onerror = () => loi(y.error);
      y.onsuccess = () => {
        const g = y.result.transaction(["traLoi", "luotHoc"], "readwrite");
        for (const t of ["traLoi", "luotHoc"]) { const c = g.objectStore(t).openCursor(); c.onsuccess = () => { if (c.result) { c.result.update({ ...c.result.value, daGui: false }); c.result.continue(); } }; }
        g.oncomplete = () => { y.result.close(); ok(); };
      };
    }));
    expect((await demKho(page, "traLoi")).chuaGui).toBe(soCau);
    await moMan(page, "/tai-khoan", "Tài khoản", true);
    await page.getByRole("button", { name: "Đồng bộ ngay" }).click();
    await expect(page.getByText("Đã đồng bộ xong.")).toBeVisible();
    expect(await dem(p, "tra_loi"), "gửi lại cùng mã không được nhân đôi").toBe(soCau);
    expect(await dem(p, "luot_hoc")).toBe(soLuot);
    expect((await demKho(page, "traLoi")).chuaGui).toBe(0);
    // Bấm lần nữa
    await page.getByRole("button", { name: "Đồng bộ ngay" }).click();
    await expect(page.getByText("Đã đồng bộ xong.")).toBeVisible();
    expect(await dem(p, "tra_loi")).toBe(soCau);
    // Cũng không nhân đôi ở phía máy: kéo về máy rồi đếm
    expect((await demKho(page, "traLoi")).tong).toBe(soCau);
  } finally { await donDep(email); }
});

test("(d2) chọn không chuyển: hỏi xác nhận, giữ lại thì còn nguyên, xoá thì mất ở máy và không lên máy chủ", async ({ page }) => {
  const email = emailMoi("khong-chuyen");
  try {
    await hocThuRoiDangKy(page, email);
    expect((await demKho(page, "traLoi")).tong).toBeGreaterThanOrEqual(10);
    await page.getByRole("button", { name: "Không chuyển" }).click();
    const hop = page.getByRole("dialog", { name: "Xoá tiến độ học thử trên máy này?" });
    await expect(hop).toBeVisible();
    await expect(hop.getByRole("button", { name: "Giữ lại tiến độ" })).toBeFocused(); // nút an toàn được chọn sẵn
    await hop.getByRole("button", { name: "Giữ lại tiến độ" }).click();
    await expect(hop).toBeHidden();
    expect((await demKho(page, "traLoi")).tong, "giữ lại thì còn nguyên").toBeGreaterThanOrEqual(10);
    // Esc cũng chỉ đóng hộp, không xoá
    await page.getByRole("button", { name: "Không chuyển" }).click();
    await expect(hop).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(hop).toBeHidden();
    expect((await demKho(page, "traLoi")).tong).toBeGreaterThanOrEqual(10);
    // Xoá thật
    await page.getByRole("button", { name: "Không chuyển" }).click();
    await hop.getByRole("button", { name: "Xoá tiến độ trên máy" }).click();
    await expect(page.getByRole("heading", { name: "Thêm bé" })).toBeVisible(); // sang hồ sơ bé trống
    for (const kho of ["be", "tienDo", "traLoi", "luotHoc"]) expect(await docKho(page, kho), `kho ${kho} phải rỗng`).toEqual([]);
    const p = await dangNhapApi(email);
    expect(await dem(p, "be")).toBe(0); expect(await dem(p, "tra_loi")).toBe(0); expect(await dem(p, "luot_hoc")).toBe(0);
  } finally { await donDep(email); }
});

test("(d3) sau khi đăng ký và chuyển, đăng nhập ở máy khác thấy bé và tiến độ đã chuyển", async ({ page, browser }) => {
  const email = emailMoi("chuyen-may2");
  try {
    await hocThuRoiDangKy(page, email);
    const soCau = (await demKho(page, "traLoi")).tong;
    await page.getByRole("button", { name: "Chuyển vào tài khoản" }).click();
    await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?" })).toBeVisible();
    const p = await dangNhapApi(email);
    await expect.poll(() => dem(p, "tra_loi")).toBe(soCau);
    const ctx2 = await browser.newContext({ baseURL: "http://localhost:4318", locale: "vi-VN" });
    try {
      const m2 = await ctx2.newPage();
      await moMan(m2, "/dang-nhap", "Phụ huynh đăng nhập");
      await m2.getByLabel("Email").fill(email);
      await m2.getByLabel("Mật khẩu", { exact: true }).fill(MAT_KHAU);
      await m2.getByRole("button", { name: "Đăng nhập" }).click();
      await expect(m2.getByRole("button", { name: /Sao/ })).toBeVisible();
      await expect.poll(async () => (await demKho(m2, "traLoi")).tong, { message: "máy 2 kéo đủ câu trả lời về" }).toBe(soCau);
      void ORIGIN_SB;
    } finally { await ctx2.close(); }
  } finally { await donDep(email); }
});
