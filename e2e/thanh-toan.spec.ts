import { expect, test, type Page } from "@playwright/test";
import { diToi, giaLap, moDanhMuc, timTran } from "./chung";

/**
 * Chặng 6 trên trình duyệt: trang quản trị và các màn hình tiền (C13b mục 15 đến 17, C14).
 *
 * Cần bản build có VITE_THANH_TOAN_GIA_LAP=1: `npm run test:e2e` đã build sẵn như vậy (scripts/build-gia-lap.mjs).
 * Thiếu cờ này thì không có màn quản trị và spec hỏng ngay ở test đầu tiên: đó là chủ ý, không dùng skip để giấu.
 *  - Luồng trả tiền của phụ huynh do tests/thanh-toan-gia-lap.test.ts (logic) phủ; ở đây chỉ thử trang quản trị.
 *  - Tài khoản mẫu và mã hai lớp của bản giả lập viết thẳng ở đây, không nhập từ src/.
 */
const QUAN_TRI = { email: "quan-tri@mau.local", matKhau: "mat-khau-mau-123", ma: "123456" };
const GIAO_VIEN = { email: "giao-vien@mau.local", matKhau: "mat-khau-mau-123", ma: "123456" };

async function dangNhap(page: Page, t: { email: string; matKhau: string; ma: string }) {
  await page.goto("/quan-tri");
  await expect(page.getByRole("heading", { name: "Khu quản trị" }), "bản build chưa bật VITE_THANH_TOAN_GIA_LAP=1 hoặc trang quản trị chưa nối").toBeVisible();
  await page.getByLabel("Email").fill(t.email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(t.matKhau);
  await page.getByLabel("Mã 6 chữ số").fill(t.ma);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  // Quản trị viên vào thẳng Tổng quan (24/12/2026); giáo viên vẫn vào Nội dung
  await page.waitForURL(t === GIAO_VIEN ? /\/quan-tri\/noi-dung/ : /\/quan-tri\/tong-quan/);
}

test.describe("quản trị: đăng nhập hai lớp", () => {
  test("trang đăng nhập có đủ nhãn và đúng vai trò", async ({ page }) => {
    await page.goto("/quan-tri");
    await expect(page.getByRole("heading", { name: "Khu quản trị" })).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Mật khẩu", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Mã 6 chữ số")).toBeVisible();
    await expect(page.getByRole("button", { name: "Đăng nhập" })).toBeEnabled();
  });

  test("chưa đăng nhập mà mở thẳng trang nội dung hay đơn hàng thì bị đưa về trang đăng nhập", async ({ page }) => {
    for (const duong of ["noi-dung", "don"]) {
      await page.goto(`/quan-tri/${duong}`);
      await page.waitForURL(/\/quan-tri$/);
      await expect(page.getByRole("heading", { name: "Khu quản trị" })).toBeVisible();
      await expect(page.getByText(/Gia đình|gia-dinh-mau/)).toHaveCount(0);
    }
  });

  test("sai mật khẩu hoặc sai mã: chỉ báo chung, giữ lại email, xoá mật khẩu và mã, không vào được", async ({ page }) => {
    await page.goto("/quan-tri");
    for (const [mk, ma] of [["sai-mat-khau-999", QUAN_TRI.ma], [QUAN_TRI.matKhau, "000000"]]) {
      await page.getByLabel("Email").fill(QUAN_TRI.email);
      await page.getByLabel("Mật khẩu", { exact: true }).fill(mk);
      await page.getByLabel("Mã 6 chữ số").fill(ma);
      await page.getByRole("button", { name: "Đăng nhập" }).click();
      await expect(page.getByText("Email, mật khẩu hoặc mã chưa đúng")).toBeVisible();
      await expect(page.getByLabel("Email")).toHaveValue(QUAN_TRI.email);
      await expect(page.getByLabel("Mật khẩu", { exact: true })).toHaveValue("");
      await expect(page.getByLabel("Mã 6 chữ số")).toHaveValue("");
      expect(page.url()).toMatch(/\/quan-tri$/);
    }
  });

  test("thiếu mã hai lớp thì báo ngay dưới ô, không gửi đi", async ({ page }) => {
    await page.goto("/quan-tri");
    await page.getByLabel("Email").fill(QUAN_TRI.email);
    await page.getByLabel("Mật khẩu", { exact: true }).fill(QUAN_TRI.matKhau);
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    await expect(page.getByText("Mã gồm 6 chữ số trong ứng dụng xác thực")).toBeVisible();
    expect(page.url()).toMatch(/\/quan-tri$/);
  });

  test("làm trọn việc đăng nhập chỉ bằng bàn phím", async ({ page }) => {
    await page.goto("/quan-tri");
    await page.getByLabel("Email").focus();
    await page.keyboard.type(QUAN_TRI.email);
    await page.keyboard.press("Tab");
    await page.keyboard.type(QUAN_TRI.matKhau);
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("Tab");
      if (await page.evaluate(() => /Mã 6 chữ số/.test((document.activeElement as HTMLInputElement | null)?.labels?.[0]?.textContent ?? ""))) break;
    }
    await page.keyboard.type(QUAN_TRI.ma);
    await page.keyboard.press("Enter");
    await page.waitForURL(/\/quan-tri\/tong-quan/);
  });
});

test.describe("quản trị viên", () => {
  test("thấy hai mục Nội dung và Đơn hàng và gói; đăng xuất thì mất quyền", async ({ page }) => {
    await dangNhap(page, QUAN_TRI);
    await moDanhMuc(page);
    const thanh = page.getByRole("navigation", { name: "Khu quản trị" });
    await expect(thanh.getByRole("link", { name: "Nội dung" })).toBeVisible();
    await expect(thanh.getByRole("link", { name: "Đơn hàng và gói" })).toBeVisible();
    await thanh.getByRole("button", { name: "Đăng xuất" }).click();
    await page.waitForURL(/\/quan-tri$/);
    await diToi(page, "/quan-tri/don");
    await page.waitForURL(/\/quan-tri$/);
  });

  test("đơn chờ xử lý hiện lý do; không hiện kết quả học của bé", async ({ page }) => {
    await dangNhap(page, QUAN_TRI);
    await moDanhMuc(page); await page.getByRole("link", { name: "Đơn hàng và gói" }).click();
    await expect(page.getByRole("heading", { name: "Cấp hoặc gia hạn gói" })).toBeVisible();
    await expect(page.getByText("Vì sao chờ kiểm tra:")).toBeVisible();
    await expect(page.getByText(/Số tiền nhận .* khác số tiền đơn/)).toBeVisible();
    await expect(page.getByText(/tiến độ|bé học|điểm|câu đúng|dapAn/i)).toHaveCount(0);
  });

  test("cấp gói không có lý do hoặc lý do quá ngắn thì không mở hộp xác nhận", async ({ page }) => {
    await dangNhap(page, QUAN_TRI);
    await diToi(page, "/quan-tri/don");
    await page.getByLabel("Mã gia đình").fill("gia-dinh-mau-2");
    await page.getByRole("button", { name: "Cấp gói", exact: true }).click();
    await expect(page.getByText(/Ghi lý do ít nhất/)).toBeVisible();
    await page.getByLabel(/Lý do/).fill("ngắn");
    await page.getByRole("button", { name: "Cấp gói", exact: true }).click();
    await expect(page.getByText(/Ghi lý do ít nhất/)).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByText(/^Đã cấp /)).toHaveCount(0);
  });

  test("cấp gói đủ lý do: hỏi lại, bấm Chưa cấp thì không cấp; bấm Cấp gói thì báo đã cấp và đơn chờ biến mất", async ({ page }) => {
    await dangNhap(page, QUAN_TRI);
    await diToi(page, "/quan-tri/don");
    await expect(page.getByText("Vì sao chờ kiểm tra:")).toBeVisible();
    await page.getByRole("button", { name: "Cấp gói cho gia đình này" }).first().click();
    await page.getByLabel(/Lý do/).fill("Đã đối chiếu sao kê, khách chuyển thiếu tiền");
    await page.getByRole("button", { name: "Cấp gói", exact: true }).click();
    const hop = page.getByRole("dialog");
    await expect(hop.getByRole("heading", { name: "Cấp gói cho gia đình này?" })).toBeVisible();
    await expect(hop.getByText("Đã đối chiếu sao kê, khách chuyển thiếu tiền")).toBeVisible();
    await hop.getByRole("button", { name: "Chưa cấp" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByText(/^Đã cấp /)).toHaveCount(0);
    await page.getByRole("button", { name: "Cấp gói", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Cấp gói", exact: true }).click();
    await expect(page.getByText(/^Đã\scấp\sGói\s.*\scho\sgia\sđình\s.*,\shết\shạn\sngày\s/)).toBeVisible();
    await expect(page.getByText("Không có đơn hoặc khoản tiền nào cần xử lý.")).toBeVisible();
  });

  test("khoản tiền không khớp đơn: lý do ngắn bị từ chối và không ghi gì; đủ lý do thì đánh dấu xong, không cấp gói cho ai", async ({ page }) => {
    await dangNhap(page, QUAN_TRI);
    // Cổng báo có tiền về với một mã đơn không có thật
    expect(await giaLap(page, 'return g.giaLapCongTraSoTien("DON-LA-01", 75000, "GD-LA-01");')).toBe("cho-kiem-tra");
    await moDanhMuc(page); await page.getByRole("link", { name: "Đơn hàng và gói" }).click();
    const khoan = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Khoản tiền không khớp đơn nào" }) });
    await expect(khoan).toHaveCount(1);
    await expect(khoan).toContainText(/75\s000\sđ/);
    await expect(khoan).toContainText("DON-LA-01"); await expect(khoan).toContainText("GD-LA-01");
    await expect(khoan).toContainText("Không tìm thấy mã đơn.");
    await expect(khoan.getByRole("button", { name: "Cấp gói cho gia đình này" })).toHaveCount(0);

    const hop = page.getByRole("dialog", { name: "Đánh dấu khoản tiền đã xử lý?" });
    const lyDo = hop.getByLabel("Lý do (bắt buộc)"), xong = hop.getByRole("button", { name: "Đã xử lý xong" });
    const nhatKy = () => giaLap(page, 'return g.nhatKy().filter((x) => x.hanhDong === "xu-ly-khoan").map((x) => ({ doiTuong: x.doiTuong, lyDo: x.chiTiet.lyDo }));');
    await khoan.getByRole("button", { name: "Đánh dấu đã xử lý" }).click();
    for (const ngan of ["", "ngắn", "Đã xử lý.", "         a         "]) { // trống, 4 ký tự, 9 ký tự, toàn khoảng trắng
      await lyDo.fill(ngan); await xong.click();
      await expect(hop.getByText(/Ghi\slý\sdo\sít\snhất\s10\schữ\scái/), `lý do "${ngan}"`).toBeVisible();
      await expect(lyDo).toBeFocused();
      expect(await nhatKy(), `lý do "${ngan}" không được ghi nhật ký`).toEqual([]);
    }
    // Đổi ý thì khoản vẫn nằm đó
    await hop.getByRole("button", { name: "Chưa xử lý" }).click();
    await expect(hop).toBeHidden(); await expect(khoan).toHaveCount(1);

    const DU = "Khách ghi sai mã đơn, đã gọi xác nhận";
    await khoan.getByRole("button", { name: "Đánh dấu đã xử lý" }).click();
    await expect(lyDo, "mở lại thì ô lý do phải trống").toHaveValue("");
    await lyDo.fill(DU); await xong.click();
    await expect(hop).toBeHidden();
    await expect(page.getByRole("status").filter({ hasText: /Đã\sđánh\sdấu\sxử\slý\skhoản\s75\s000\sđ,\smã\sgiao\sdịch\sGD-LA-01/ })).toBeVisible();
    await expect(khoan, "xử lý xong thì rời danh sách cần xử lý").toHaveCount(0);
    expect(await nhatKy()).toEqual([{ doiTuong: "GD-LA-01", lyDo: DU }]);
    await expect(page.getByText(/^Đã\scấp\s/)).toHaveCount(0);
    // Xem tất cả: khoản còn đó để đối chiếu, có nhãn đã xử lý và không bấm lại được
    await page.getByRole("checkbox", { name: "Chỉ hiện đơn cần xử lý" }).uncheck();
    await expect(khoan.getByText("Đã xử lý", { exact: true })).toBeVisible();
    await expect(khoan.getByRole("button", { name: "Đánh dấu đã xử lý" })).toHaveCount(0);
  });

  test("duyệt bài: trả lại cần ghi chú", async ({ page }) => {
    await dangNhap(page, QUAN_TRI); await diToi(page, "/quan-tri/noi-dung");
    await expect(page.getByRole("button", { name: "Duyệt hoặc trả lại" }).first()).toBeVisible();
    await page.getByRole("button", { name: "Duyệt hoặc trả lại" }).first().click();
    await page.getByRole("button", { name: "Trả lại", exact: true }).first().click();
    await expect(page.getByText(/ghi chú/i).first()).toBeVisible();
  });
});

test.describe("giáo viên chỉ duyệt nội dung", () => {
  test("không có mục Đơn hàng và gói; mở thẳng /quan-tri/don thì bị đưa về trang nội dung, không thấy dữ liệu gia đình", async ({ page }) => {
    await dangNhap(page, GIAO_VIEN);
    await moDanhMuc(page);
    const thanh = page.getByRole("navigation", { name: "Khu quản trị" });
    await expect(thanh.getByRole("link", { name: "Nội dung" })).toBeVisible();
    await expect(thanh.getByRole("link", { name: "Đơn hàng và gói" })).toHaveCount(0);
    await diToi(page, "/quan-tri/don");
    await page.waitForURL(/\/quan-tri\/noi-dung/);
    await expect(page.getByText(/gia-dinh-mau|Cấp hoặc gia hạn gói|Vì sao chờ kiểm tra/)).toHaveCount(0);
  });

  test("giáo viên duyệt được bài", async ({ page }) => {
    await dangNhap(page, GIAO_VIEN);
    await expect(page.getByRole("button", { name: "Duyệt hoặc trả lại" }).first()).toBeVisible();
  });
});

test.describe("không tràn ngang, không gọi tên miền khác", () => {
  for (const rong of [360, 768, 1280]) {
    test(`quản trị ở ${rong}px`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width: rong, height: rong === 360 ? 740 : 800 });
      const loi: string[] = [];
      await page.goto("/quan-tri");
      await expect(page.getByRole("heading", { name: "Khu quản trị" })).toBeVisible();
      loi.push(...(await timTran(page)).map((l) => `đăng nhập: ${l}`));
      await dangNhap(page, QUAN_TRI); await diToi(page, "/quan-tri/noi-dung");
      await expect(page.getByRole("button", { name: "Duyệt hoặc trả lại" }).first()).toBeVisible();
      loi.push(...(await timTran(page)).map((l) => `nội dung: ${l}`));
      await moDanhMuc(page); await page.getByRole("link", { name: "Đơn hàng và gói" }).click();
      await expect(page.getByRole("heading", { name: "Cấp hoặc gia hạn gói" })).toBeVisible();
      await expect(page.getByText("Vì sao chờ kiểm tra:")).toBeVisible();
      loi.push(...(await timTran(page)).map((l) => `đơn hàng: ${l}`));
      expect(loi).toEqual([]);
    });
  }

  test("mọi yêu cầu mạng chỉ tới máy này (không có tên miền khác) khi dùng trang quản trị", async ({ page }) => {
    const la: string[] = [];
    page.on("request", (q) => { const u = new URL(q.url()); if (!/^(localhost|127\.0\.0\.1)$/.test(u.hostname) && !/^(data|blob|about):$/.test(u.protocol)) la.push(q.url()); });
    await dangNhap(page, QUAN_TRI);
    await moDanhMuc(page); await page.getByRole("link", { name: "Đơn hàng và gói" }).click();
    await expect(page.getByRole("heading", { name: "Cấp hoặc gia hạn gói" })).toBeVisible();
    expect(la).toEqual([]);
  });
});
