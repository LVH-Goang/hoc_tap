// Luồng đăng ký, đăng nhập, quên mật khẩu, mở lại web. Tìm phần tử theo vai trò và chữ bé (phụ huynh) nhìn thấy.
import { expect, test } from "@playwright/test";
import { moMan, MAT_KHAU, dangKyApi, dangNhapApi, demThu, docMa, donDep, emailMoi, rest, taoNguoiDung, thuDangNhapApi, quaCong } from "./chung";

const CAU_SAI = "Tên hoặc mật khẩu chưa đúng";

test("(a) lần đầu: giới thiệu, đăng ký, mã từ email, đồng ý, hồ sơ bé, khu vườn", async ({ page }) => {
  const email = emailMoi("lan-dau");
  try {
    await page.goto("/");
    // Chưa có bé, chưa đăng nhập: vào màn hình giới thiệu
    await expect(page).toHaveURL(/\/gioi-thieu$/);
    await expect(page.getByRole("heading", { name: "Khu vườn của em" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Học thử ngay" })).toBeVisible();
    await page.getByRole("link", { name: "Phụ huynh đăng nhập" }).click();
    await expect(page.getByRole("heading", { name: "Phụ huynh đăng nhập" })).toBeVisible();
    await page.getByRole("link", { name: /Chưa có tài khoản\? Đăng ký/ }).click();
    await expect(page.getByRole("heading", { name: "Tạo tài khoản phụ huynh" })).toBeVisible();

    // Mật khẩu ngắn bị từ chối ngay tại ô mật khẩu, không gọi máy chủ
    const yeuCau: string[] = [];
    page.on("request", (q) => { if (q.url().includes("/auth/v1/")) yeuCau.push(q.method() + " " + new URL(q.url()).pathname); });
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Mật khẩu", { exact: true }).fill("ngan123");
    await page.getByRole("button", { name: "Tạo tài khoản" }).click();
    await expect(page.getByRole("alert")).toContainText("Mật khẩu cần ít nhất 10 ký tự (hiện có 7)");
    await expect(page.getByLabel("Mật khẩu", { exact: true })).toHaveAccessibleDescription(/ít nhất 10 ký tự \(hiện có 7\)/);
    await expect(page.getByLabel("Mật khẩu", { exact: true })).toBeFocused();
    await expect(page).toHaveURL(/\/dang-ky$/);
    expect(yeuCau.filter((y) => y.includes("signup"))).toEqual([]);
    expect(await demThu(email)).toBe(0);

    // 9 ký tự vẫn bị từ chối, đúng 10 ký tự được
    await page.getByLabel("Mật khẩu", { exact: true }).fill("123456789a".slice(0, 9));
    await page.getByRole("button", { name: "Tạo tài khoản" }).click();
    await expect(page.getByRole("alert")).toContainText("hiện có 9");
    await page.getByLabel("Mật khẩu", { exact: true }).fill(MAT_KHAU);
    await page.getByRole("button", { name: "Tạo tài khoản" }).click();

    // Màn hình xác minh: hiện email, mã 6 số lấy từ Mailpit
    await expect(page).toHaveURL(/\/xac-minh$/);
    await expect(page.getByRole("heading", { name: "Nhập mã xác minh" })).toBeVisible();
    await expect(page.getByText(email)).toBeVisible();
    // Mã sai thì báo ngay dưới ô, giữ lại chữ đã gõ
    await page.getByLabel("Mã số").fill("000000");
    await page.getByRole("button", { name: "Xác minh" }).click();
    await expect(page.getByRole("alert")).toContainText("Mã chưa đúng hoặc đã hết hạn");
    await expect(page.getByLabel("Mã số")).toHaveValue("000000");
    const { ma } = await docMa(email);
    await page.getByLabel("Mã số").fill(ma);
    await page.getByRole("button", { name: "Xác minh" }).click();

    // Đồng ý: ô không đánh dấu sẵn, nút khoá tới khi đánh dấu
    await expect(page).toHaveURL(/\/dong-y$/);
    const o = page.getByRole("checkbox", { name: /Tôi là phụ huynh và đồng ý/ });
    const nut = page.getByRole("button", { name: "Đồng ý và tiếp tục" });
    await expect(o).not.toBeChecked();
    await expect(nut).toBeDisabled();
    await o.check();
    await expect(nut).toBeEnabled();
    await o.uncheck();
    await expect(nut).toBeDisabled();
    await o.check();
    await nut.click();

    // Chưa có bé: sang hồ sơ bé, thêm bé
    await expect(page).toHaveURL(/\/ho-so-be$/);
    await expect(page.getByRole("heading", { name: "Thêm bé" })).toBeVisible();
    await page.getByRole("button", { name: "Lưu" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Chọn lớp của bé nhé" })).toBeVisible(); // báo lỗi ngay trong biểu mẫu, chưa gọi máy chủ
    await page.getByRole("radio", { name: "Lớp 2" }).check({ force: true });
    await page.getByLabel(/Biệt danh/).fill("Bông");
    await page.getByRole("button", { name: "Lưu" }).click();
    await expect(page.getByText("Đã lưu bé Bông · Lớp 2.")).toBeVisible();
    await page.getByRole("link", { name: "Xong, chọn bé để học" }).click();
    await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?" })).toBeVisible();
    await page.getByRole("button", { name: /Bông/ }).click();
    await expect(page).toHaveURL(/\/vuon$/);

    // Máy chủ có đúng dữ liệu: một đồng ý, một bé
    const p = await dangNhapApi(email);
    await expect.poll(async () => ((await rest(p, "be?select=biet_danh,lop")).json as { biet_danh: string; lop: number }[])).toEqual([{ biet_danh: "Bông", lop: 2 }]);
    expect(((await rest(p, "dong_y?select=dong_y,phien_ban")).json as { dong_y: boolean }[]).map((x) => x.dong_y)).toEqual([true]);
  } finally { await donDep(email); }
});

test("(b1) sai mật khẩu: cùng một câu cho email lạ và email có thật, giữ lại email, lỗi ngay dưới ô", async ({ page }) => {
  const u = await taoNguoiDung({ ten: "sai-mk", dongY: false });
  const lạ = emailMoi("khong-co");
  try {
    const cau: string[] = [];
    for (const [email, mk] of [[lạ, "mat-khau-sai-12345"], [u.email, "mat-khau-sai-12345"], [u.email, "x"]]) {
      await moMan(page, "/dang-nhap", "Phụ huynh đăng nhập");
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Mật khẩu", { exact: true }).fill(mk);
      await page.getByRole("button", { name: "Đăng nhập" }).click();
      const loi = page.getByRole("alert");
      await expect(loi).toBeVisible();
      cau.push((await loi.innerText()).trim());
      await expect(loi).toContainText(CAU_SAI);
      await expect(page.getByLabel("Email")).toHaveValue(email); // giữ lại email đã nhập
      await expect(page.getByLabel("Mật khẩu", { exact: true })).toHaveAccessibleDescription(new RegExp(CAU_SAI)); // lỗi gắn với ô mật khẩu
      await expect(page).toHaveURL(/\/dang-nhap$/);
    }
    expect(new Set(cau).size, `ba câu lỗi phải giống nhau: ${JSON.stringify(cau)}`).toBe(1);
    // Chữ lỗi không tiết lộ email có tồn tại
    for (const c of cau) expect(c).not.toMatch(/không tồn tại|chưa đăng ký|không tìm thấy|sai mật khẩu|sai email/i);
    // Để trống thì nhắc nhẹ, không gọi máy chủ
    await moMan(page, "/dang-nhap", "Phụ huynh đăng nhập");
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
  } finally { await u.don(); }
});

test("(b2) quên mật khẩu: cùng một câu cho email có và không có tài khoản; đặt lại bằng mã; đăng nhập bằng mật khẩu mới", async ({ page }) => {
  const u = await taoNguoiDung({ ten: "quen-mk", dongY: false });
  const lạ = emailMoi("khong-co-2");
  const moi = "mat-khau-moi-67890";
  try {
    const sau: string[] = [];
    for (const email of [lạ, u.email]) {
      await moMan(page, "/quen-mat-khau", "Quên mật khẩu");
      await page.getByLabel("Email").fill(email);
      await page.getByRole("button", { name: "Gửi mã" }).click();
      await expect(page.getByRole("heading", { name: "Nhập mã để đặt mật khẩu mới" })).toBeVisible();
      sau.push((await page.getByText(/Nếu email này có tài khoản/).innerText()).trim());
    }
    expect(sau[0], "cùng một câu cho email có và không có tài khoản").toBe(sau[1]);
    expect(sau[0]).toContain("Nếu email này có tài khoản");
    // Email lạ không nhận thư; email thật nhận thư
    expect(await demThu(lạ)).toBe(0);
    // Mã sai
    await page.getByLabel("Mã số").fill("123456");
    await page.getByRole("button", { name: "Tiếp tục" }).click();
    await expect(page.getByRole("alert")).toContainText("Mã chưa đúng hoặc đã hết hạn");
    // Mã đúng
    const { ma } = await docMa(u.email, u.daDung); // thư mới nhất tới u.email là thư khôi phục (thư xác minh cũ đã có trước đó)
    await page.getByLabel("Mã số").fill(ma);
    await page.getByRole("button", { name: "Tiếp tục" }).click();
    await expect(page).toHaveURL(/\/dat-mat-khau$/);
    await page.getByLabel("Mật khẩu mới").fill("ngan");
    await page.getByRole("button", { name: "Lưu mật khẩu mới" }).click();
    await expect(page.getByRole("alert")).toContainText("ít nhất 10 ký tự");
    await page.getByLabel("Mật khẩu mới").fill(moi);
    await page.getByRole("button", { name: "Lưu mật khẩu mới" }).click();
    await expect(page).not.toHaveURL(/dat-mat-khau/);
    // Mật khẩu cũ không còn, mật khẩu mới dùng được
    expect(await thuDangNhapApi(u.email, MAT_KHAU)).toBe(false);
    expect(await thuDangNhapApi(u.email, moi)).toBe(true);
    await page.context().clearCookies();
    await page.evaluate(() => localStorage.clear());
    await moMan(page, "/dang-nhap", "Phụ huynh đăng nhập");
    await page.getByLabel("Email").fill(u.email);
    await page.getByLabel("Mật khẩu", { exact: true }).fill(moi);
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    await expect(page).toHaveURL(/\/dong-y$/);
  } finally { await donDep(u.email, moi); await donDep(u.email); }
});

test("(b3) gửi lại mã xác minh bị khoá 60 giây; đếm ngược chạy; email lạ không báo lỗi khác", async ({ page }) => {
  const email = emailMoi("gui-lai");
  try {
    await moMan(page, "/dang-ky", "Tạo tài khoản phụ huynh");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Mật khẩu", { exact: true }).fill(MAT_KHAU);
    await page.getByRole("button", { name: "Tạo tài khoản" }).click();
    await expect(page).toHaveURL(/\/xac-minh$/);
    const nut = page.getByRole("button", { name: /Gửi lại mã/ });
    await expect(nut).toBeDisabled();
    await expect(nut).toHaveText(/còn (59|60) giây/);
    const truoc = Number(/(\d+) giây/.exec(await nut.innerText())![1]);
    await expect.poll(async () => Number(/(\d+) giây/.exec(await nut.innerText())![1]), { timeout: 5000 }).toBeLessThan(truoc);
    await expect(nut).toBeDisabled(); // vẫn khoá, kể cả bấm cưỡng bức
    await nut.click({ force: true, trial: false }).catch(() => {});
    expect(await demThu(email), "khoá 60 giây: chưa có thư thứ hai").toBe(1);
    await expect(page.getByText("Đã gửi mã mới")).toHaveCount(0);
  } finally { await donDep(email); }
});

test("(b4) bấm gửi lại ngay sau khi vào từ đăng nhập: máy chủ cũng giữ khoảng cách 60 giây, bé không thấy lỗi lạ", async ({ page }) => {
  // Đăng ký bằng API nhưng chưa xác minh, rồi đăng nhập ở web: vào màn hình xác minh và tự gửi mã mới
  const email = emailMoi("chua-xm");
  try {
    expect((await dangKyApi(email)).status).toBe(200);
    expect(await demThu(email)).toBe(1);
    await moMan(page, "/dang-nhap", "Phụ huynh đăng nhập");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Mật khẩu", { exact: true }).fill(MAT_KHAU);
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    await expect(page).toHaveURL(/\/xac-minh$/);
    await expect(page.getByText(email)).toBeVisible();
    await expect(page.getByRole("button", { name: /Gửi lại mã \(còn/ })).toBeDisabled();
    // mã tự gửi bị máy chủ giữ vì vừa gửi chưa tới 60 giây: không có lỗi hiện ra, và vẫn xác minh được bằng mã cũ
    await expect(page.getByRole("alert")).toHaveCount(0);
    const { ma } = await docMa(email);
    await page.getByLabel("Mã số").fill(ma);
    await page.getByRole("button", { name: "Xác minh" }).click();
    await expect(page).toHaveURL(/\/dong-y$/);
  } finally { await donDep(email); }
});

test("(c) lần sau mở web: vào thẳng chọn bé, không đăng nhập lại, kể cả sau khi tải lại và mở tab mới", async ({ page, context }) => {
  const u = await taoNguoiDung({ ten: "lan-sau" });
  try {
    await rest(u.phien, "be", { method: "POST", body: JSON.stringify({ id: crypto.randomUUID(), biet_danh: "Mây", con_vat: "meo", lop: 1 }) });
    // Lần 1: đăng nhập bằng màn hình (máy mới: kéo bé từ máy chủ về)
    await moMan(page, "/dang-nhap", "Phụ huynh đăng nhập");
    await page.getByLabel("Email").fill(u.email);
    await page.getByLabel("Mật khẩu", { exact: true }).fill(MAT_KHAU);
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Mây/ })).toBeVisible();
    // Lần sau: mở lại thẳng vào chọn bé
    for (const mo of [() => page.goto("/"), () => page.reload(), async () => { const p2 = await context.newPage(); await p2.goto("/"); return p2; }]) {
      const r = await mo();
      const t = (r && "goto" in r ? r : page);
      await expect(t.getByRole("heading", { name: "Ai vào vườn hôm nay?" })).toBeVisible();
      await expect(t.getByRole("button", { name: /Mây/ })).toBeVisible();
      await expect(t).not.toHaveURL(/dang-nhap|gioi-thieu/);
    }
    // Phụ huynh vào Tài khoản không phải đăng nhập lại
    await page.goto("/tai-khoan"); await quaCong(page); // còn phiên nhưng vẫn hỏi PIN, không hỏi mật khẩu
    await expect(page.getByRole("heading", { name: "Tài khoản" })).toBeVisible();
    await expect(page.getByText(u.email)).toBeVisible();
  } finally { await u.don(); }
});

test("(c2) sau khi đăng xuất, mở lại web thì không còn phiên: chuyển tới màn hình giới thiệu khi chưa có bé trên máy", async ({ page }) => {
  const u = await taoNguoiDung({ ten: "dang-xuat" });
  try {
    await moMan(page, "/dang-nhap", "Phụ huynh đăng nhập");
    await page.getByLabel("Email").fill(u.email);
    await page.getByLabel("Mật khẩu", { exact: true }).fill(MAT_KHAU);
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    await expect(page).toHaveURL(/\/(ho-so-be|dong-y|)$/);
    await moMan(page, "/tai-khoan", "Tài khoản", true);
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await page.getByRole("button", { name: "Đăng xuất, giữ dữ liệu trên máy" }).click();
    await expect(page).toHaveURL(/\/gioi-thieu$/); // chưa có bé trên máy: về màn hình giới thiệu
    await page.goto("/tai-khoan");
    await expect(page.getByRole("heading", { name: "Phụ huynh đăng nhập" })).toBeVisible(); // không có phiên: bị đưa về đăng nhập
    await page.reload();
    const ls = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes("xac-thuc")));
    expect(ls, "token còn sót trong localStorage sau khi đăng xuất").toEqual([]);
  } finally { await u.don(); }
});
