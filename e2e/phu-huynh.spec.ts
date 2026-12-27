/**
 * Chặng 3: góc phụ huynh (C9) trên bản build không nối máy chủ.
 * Số liệu mong đợi trong báo cáo lấy từ chính những gì test đã bấm, không lấy từ src/luyen-tap/bao-cao.
 */
import { readFile, writeFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { BAI } from "../src/noi-dung";
import { tienDoMoi } from "../src/luu-tru/kieu-luu";
import { cauCong, cauDangLam, datPinLanDau, dienTraLoi, diToi, docCaiDat, docKho, ghiKho, moCong, taoBe } from "./chung";

// ---------- Cổng ----------
const tieuDe = (page: Page, ten: string) => page.getByRole("heading", { name: ten, level: 1 });
const thanhDau = (page: Page) => page.getByRole("navigation", { name: "Điều hướng" });
const quayLai = (page: Page) => thanhDau(page).getByRole("link", { name: "Quay lại", exact: true });
const trangChu = (page: Page) => thanhDau(page).getByRole("link", { name: "Khu vườn của em, về trang chủ" });
/** Đi từ màn chọn bé vào góc phụ huynh, như phụ huynh thật */
async function vaoGoc(page: Page) {
  // Màn chọn bé không còn nút "Phụ huynh": đi trong web, không tải lại, để giữ phiên trong bộ nhớ
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?" })).toBeVisible();
  await diToi(page, "/phu-huynh");
  await moCong(page);
  await expect(tieuDe(page, "Góc phụ huynh")).toBeVisible();
}

// Cổng đã đổi từ "chọn số theo chữ" sang PIN 4 số theo yêu cầu người dùng: các test cổng viết lại theo luồng mới.
const oPin = (page: Page) => page.getByLabel("Mã PIN 4 số", { exact: true });
const nutMo = (page: Page) => page.getByRole("button", { name: "Mở", exact: true });
const thuPin = async (page: Page, pin: string) => { await oPin(page).fill(pin); await nutMo(page).click(); };
async function toiCong(page: Page) {
  // Màn chọn bé không còn nút "Phụ huynh": đi trong web, không tải lại, để giữ phiên trong bộ nhớ
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?" })).toBeVisible();
  await diToi(page, "/phu-huynh");
  await expect(tieuDe(page, "Dành cho phụ huynh")).toBeVisible();
}

test("cổng PIN: lần đầu đặt PIN và nhập lại, hiện mã khôi phục một lần, sau đó phải nhập PIN; rời khu phụ huynh thì khoá lại", async ({ page }) => {
  await taoBe(page, 3, "Bi");
  await toiCong(page);
  await expect(page.getByText("Mã PIN chỉ để bé khỏi vào nhầm, không phải bảo mật.")).toBeVisible();
  expect(await cauCong(page)).toBe("dat");
  const dat = page.getByRole("button", { name: "Đặt PIN", exact: true });
  const pinMoi = page.getByLabel("PIN mới (4 số)", { exact: true }), pinLai = page.getByLabel("Nhập lại PIN", { exact: true });
  // Chữ và số thừa bị bỏ, chỉ giữ 4 chữ số
  await pinMoi.pressSequentially("a1b2c3d4e5"); await expect(pinMoi).toHaveValue("1234"); // gõ từng phím như bé (fill() bị maxlength cắt trước khi lọc chữ)
  // Quá ngắn hoặc hai lần khác nhau thì không đặt
  await pinMoi.fill("123"); await pinLai.fill("123"); await dat.click();
  await expect(page.getByRole("alert")).toContainText("PIN gồm đúng 4 chữ số.");
  await pinMoi.fill("1234"); await pinLai.fill("1235"); await dat.click();
  await expect(page.getByRole("alert")).toContainText("Hai lần nhập PIN chưa giống nhau.");
  expect((await docKho(page, "caiDat")).some((c) => String(c).includes("bamMa"))).toBe(false); // chưa đặt xong thì chưa lưu gì
  await expect(tieuDe(page, "Góc phụ huynh")).toHaveCount(0);
  // Đặt đúng: hiện mã khôi phục, chưa vào góc
  await pinLai.fill("1234"); await dat.click();
  await expect(page.locator(".ph-ma")).toHaveText(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  await expect(page.getByText("Mã chỉ hiện một lần")).toBeVisible();
  await expect(tieuDe(page, "Góc phụ huynh")).toHaveCount(0);
  // Mã băm, PIN không nằm nguyên văn trong kho
  const luu = (await docKho(page, "caiDat")).map(String);
  expect(luu.some((c) => c.includes("bamMa"))).toBe(true);
  expect(luu.join("\n")).not.toMatch(/"1234"|[:=]1234\b/);
  await page.getByRole("button", { name: "Đã ghi lại, mở góc phụ huynh" }).click();
  await expect(tieuDe(page, "Góc phụ huynh")).toBeVisible();

  // Đi giữa các màn phụ huynh bằng "Quay lại" không bị hỏi lại
  for (const [lien, ten] of [["Xem báo cáo học tập", "Báo cáo học tập"], ["In phiếu bài tập", "Phiếu bài tập"], ["Sao lưu và xoá dữ liệu", "Sao lưu và xoá dữ liệu"]]) {
    await page.getByRole("link", { name: lien }).click();
    await expect(tieuDe(page, ten)).toBeVisible();
    // Đổi 27/12: điện thoại (390px) bỏ tên web ở đầu trang phụ huynh, chỉ giữ "Quay lại" ở cuối màn
    await expect(trangChu(page)).toHaveCount(0);
    await quayLai(page).click();
    await expect(tieuDe(page, "Góc phụ huynh")).toBeVisible();
  }

  // Rời đi rồi quay lại (nút Back của trình duyệt): phải khoá lại, và nay hỏi PIN chứ không đặt PIN nữa
  await quayLai(page).click(); // từ Góc phụ huynh, "Quay lại" là về trang chủ
  await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?" })).toBeVisible();
  await page.goBack();
  await expect(tieuDe(page, "Dành cho phụ huynh")).toBeVisible();
  expect(await cauCong(page)).toBe("doc");
  // Ngay ở cổng cũng có đường quay ra
  await quayLai(page).click();
  await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?" })).toBeVisible();
});

test("cổng PIN: PIN đúng thì vào; PIN sai báo số lần còn lại và không mở; ô PIN trống hoặc thiếu số không mở", async ({ page }) => {
  await taoBe(page, 3, "Bi");
  await toiCong(page); await datPinLanDau(page, "4821");
  await page.reload();
  await expect(tieuDe(page, "Dành cho phụ huynh")).toBeVisible();
  // Bỏ trống hay thiếu số đều không vào, và vẫn là một lần sai
  await nutMo(page).click();
  await expect(page.getByRole("alert")).toContainText("PIN chưa đúng. Còn 4 lần thử.");
  await thuPin(page, "482");
  await expect(page.getByRole("alert")).toContainText("PIN chưa đúng. Còn 3 lần thử.");
  await expect(oPin(page)).toHaveValue(""); // ô được xoá sau khi sai
  await thuPin(page, "4822");
  await expect(page.getByRole("alert")).toContainText("PIN chưa đúng. Còn 2 lần thử.");
  await expect(tieuDe(page, "Góc phụ huynh")).toHaveCount(0);
  // Đúng thì vào, và đếm lại từ đầu: sau khi vào, ra, sai một lần phải là "còn 4"
  await thuPin(page, "4821");
  await expect(tieuDe(page, "Góc phụ huynh")).toBeVisible();
  await page.reload();
  await thuPin(page, "0000");
  await expect(page.getByRole("alert")).toContainText("PIN chưa đúng. Còn 4 lần thử.");
});

test("cổng PIN: sai 5 lần liền thì bị khoá, PIN đúng cũng không mở trong lúc khoá, tải lại vẫn khoá, hết 60 giây mở lại được", async ({ page }) => {
  await page.clock.install();
  await taoBe(page, 3, "Bi");
  await toiCong(page); await datPinLanDau(page, "4821");
  await page.reload();
  for (const con of [4, 3, 2, 1]) { await thuPin(page, "1111"); await expect(page.getByRole("alert")).toContainText(`Còn ${con} lần thử.`); }
  await thuPin(page, "1111");
  await expect(page.getByRole("alert")).toContainText("Nhập sai nhiều lần. Đợi 60 giây rồi thử lại.");
  await thuPin(page, "4821");
  await expect(page.getByRole("alert")).toContainText("Nhập sai nhiều lần");
  await expect(tieuDe(page, "Góc phụ huynh")).toHaveCount(0);
  // Tải lại trang không xoá khoá
  await page.reload();
  await thuPin(page, "4821");
  await expect(page.getByRole("alert")).toContainText("Nhập sai nhiều lần");
  await expect(tieuDe(page, "Góc phụ huynh")).toHaveCount(0);
  // Hết thời gian khoá thì PIN đúng mở được
  await page.clock.fastForward(61_000);
  await thuPin(page, "4821");
  await expect(tieuDe(page, "Góc phụ huynh")).toBeVisible();
});

test("cổng PIN: quên PIN thì nhập mã khôi phục và đặt PIN mới; mã cũ dùng một lần; mã sai không đổi được PIN", async ({ page }) => {
  await taoBe(page, 3, "Bi");
  await toiCong(page);
  const maCu = await datPinLanDau(page, "4821");
  await page.reload();
  await page.getByRole("button", { name: "Quên PIN?" }).click();
  const ma = page.getByLabel("Mã khôi phục", { exact: true }), pinMoi = page.getByLabel("PIN mới (4 số)", { exact: true });
  const datMoi = page.getByRole("button", { name: "Đặt PIN mới", exact: true });
  // Mã sai
  await ma.fill("AAAA-AAAA"); await pinMoi.fill("1357"); await datMoi.click();
  await expect(page.getByRole("alert")).toContainText("Mã khôi phục chưa đúng.");
  await expect(tieuDe(page, "Góc phụ huynh")).toHaveCount(0);
  // PIN mới không đủ 4 số
  await ma.fill(maCu); await pinMoi.fill("13"); await datMoi.click();
  await expect(page.getByRole("alert")).toContainText("PIN gồm đúng 4 chữ số.");
  // Mã đúng, viết thường và không gạch nối vẫn nhận
  await ma.fill(maCu.replace("-", "").toLowerCase()); await pinMoi.fill("1357"); await datMoi.click();
  await expect(page.locator(".ph-ma")).toHaveText(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  const maMoi = (await page.locator(".ph-ma").innerText()).trim();
  expect(maMoi).not.toBe(maCu);
  await page.getByRole("button", { name: "Đã ghi lại, mở góc phụ huynh" }).click();
  await expect(tieuDe(page, "Góc phụ huynh")).toBeVisible();
  // PIN cũ hết dùng, PIN mới dùng được
  await page.reload();
  await thuPin(page, "4821");
  await expect(page.getByRole("alert")).toContainText("PIN chưa đúng.");
  await thuPin(page, "1357");
  await expect(tieuDe(page, "Góc phụ huynh")).toBeVisible();
  // Mã cũ đã hết giá trị, chỉ mã mới dùng được
  await page.reload();
  await page.getByRole("button", { name: "Quên PIN?" }).click();
  await ma.fill(maCu); await pinMoi.fill("9999"); await datMoi.click();
  await expect(page.getByRole("alert")).toContainText("Mã khôi phục chưa đúng.");
  await page.getByRole("button", { name: "Nhập lại PIN" }).click();
  await thuPin(page, "9999");
  await expect(page.getByRole("alert")).toContainText("PIN chưa đúng.");
});

/** Ở cổng: Quên PIN, mất cả mã khôi phục, xin bỏ PIN. Dừng ở lời báo đang chờ. */
async function xinBoPin(page: Page) {
  await page.getByRole("button", { name: "Quên PIN?" }).click();
  await page.getByRole("button", { name: "Mất cả mã khôi phục" }).click();
  await page.getByRole("button", { name: "Xin bỏ mã PIN" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Đang chờ bỏ mã PIN." })).toBeVisible();
}
const GIO = 3600_000, PHUT = 60_000;

test("xin bỏ PIN: chưa đủ 24 giờ thì vẫn hỏi PIN cũ; đủ 24 giờ thì đặt được PIN mới, bé và tiến độ còn nguyên", async ({ page }) => {
  await page.clock.install();
  await taoBe(page, 3, "Bi");
  await toiCong(page); await datPinLanDau(page, "4821");
  await page.reload();
  const truoc = { be: await docKho(page, "be"), tienDo: await docKho(page) };
  await xinBoPin(page);
  // Còn 2 phút nữa mới đủ: cổng vẫn hỏi PIN và nói đang chờ, không cho đặt PIN mới
  await page.clock.fastForward(24 * GIO - 2 * PHUT);
  await page.reload();
  expect(await cauCong(page), "chưa đủ 24 giờ mà đã bỏ PIN").toBe("doc");
  await expect(page.getByRole("status").filter({ hasText: "Đang chờ bỏ mã PIN." })).toBeVisible();
  await thuPin(page, "1111");
  await expect(page.getByRole("alert")).toContainText("PIN chưa đúng.");
  // Đủ 24 giờ
  await page.clock.fastForward(3 * PHUT);
  await page.reload();
  expect(await cauCong(page), "đủ 24 giờ thì phải cho đặt PIN mới").toBe("dat");
  await expect(page.getByText("Đã hết 24 giờ chờ, mã PIN cũ được bỏ. Đặt PIN mới nhé.")).toBeVisible();
  await expect(tieuDe(page, "Góc phụ huynh")).toHaveCount(0); // bỏ PIN không phải là vào thẳng
  await datPinLanDau(page, "7350");
  await expect(tieuDe(page, "Góc phụ huynh")).toBeVisible();
  // PIN cũ hết dùng, PIN mới dùng được và không bị yêu cầu cũ xoá mất
  await page.clock.fastForward(25 * GIO);
  await page.reload();
  await thuPin(page, "4821");
  await expect(page.getByRole("alert")).toContainText("PIN chưa đúng.");
  await thuPin(page, "7350");
  await expect(tieuDe(page, "Góc phụ huynh")).toBeVisible();
  expect({ be: await docKho(page, "be"), tienDo: await docKho(page) }).toEqual(truoc);
});

test("xin bỏ PIN rồi nhập đúng PIN trong lúc chờ: yêu cầu bị huỷ, có báo, sau 24 giờ PIN vẫn còn", async ({ page }) => {
  await page.clock.install();
  await taoBe(page, 3, "Bi");
  await toiCong(page); await datPinLanDau(page, "4821");
  await page.reload();
  await xinBoPin(page);
  await page.clock.fastForward(10 * GIO);
  await page.reload();
  // Nhập sai không huỷ yêu cầu
  await thuPin(page, "1111");
  await expect(page.getByRole("alert")).toContainText("PIN chưa đúng.");
  await expect(page.getByRole("status").filter({ hasText: "Đang chờ bỏ mã PIN." })).toBeVisible();
  await thuPin(page, "4821");
  const bao = page.getByRole("dialog", { name: "Yêu cầu bỏ mã PIN" });
  await expect(bao).toContainText("Có người đã xin bỏ mã PIN trên máy này. Yêu cầu đã được huỷ.");
  await bao.getByRole("button", { name: "Đã hiểu" }).click();
  await expect(bao).toBeHidden();
  await expect(tieuDe(page, "Góc phụ huynh")).toBeVisible();
  // Quá hạn của yêu cầu cũ: vẫn hỏi PIN, không còn dòng chờ, và chỉ báo một lần
  await page.clock.fastForward(15 * GIO);
  await page.reload();
  expect(await cauCong(page), "yêu cầu đã huỷ mà PIN vẫn bị bỏ").toBe("doc");
  await expect(page.getByText("Đang chờ bỏ mã PIN.")).toHaveCount(0);
  await thuPin(page, "4821");
  await expect(tieuDe(page, "Góc phụ huynh")).toBeVisible();
  await expect(bao).toHaveCount(0);
});

test("mở thẳng địa chỉ hay tải lại màn phụ huynh đều phải qua cổng", async ({ page }) => {
  await taoBe(page, 2, "Bi");
  for (const [duong, ten] of [["/phu-huynh", "Góc phụ huynh"], ["/phu-huynh/bao-cao", "Báo cáo học tập"], ["/phu-huynh/phieu", "Phiếu bài tập"], ["/phu-huynh/du-lieu", "Sao lưu và xoá dữ liệu"]]) {
    await page.goto(duong); await page.reload();
    await expect(tieuDe(page, "Dành cho phụ huynh"), duong).toBeVisible();
    await expect(tieuDe(page, ten), duong).toHaveCount(0);
    await expect(quayLai(page), duong).toBeVisible();
    await expect(trangChu(page), duong).toHaveCount(0); // điện thoại không còn tên web, lối ra là "Quay lại"
    await moCong(page);
    await expect(tieuDe(page, ten), duong).toBeVisible();
  }
  await page.reload();
  await expect(tieuDe(page, "Dành cho phụ huynh")).toBeVisible();
});

test("không tạo được hai bé trùng tên và hình; đổi hình hoặc đổi tên thì được", async ({ page }) => {
  await taoBe(page, 3, "Bi");
  await page.goto("/be-moi");
  const conVat = page.getByRole("group", { name: "Con chọn bạn nào?" }).getByRole("radio");
  const lop = page.getByRole("group", { name: "Con học lớp mấy?" });
  await lop.getByText("5", { exact: true }).click(); // bé chạm vào ô số, nút radio nằm khuất dưới ô
  await expect(lop.getByRole("radio", { name: "Lớp 5", exact: true })).toBeChecked();
  await page.getByLabel(/Biệt danh/).fill("  bI ");
  // Hình chọn sẵn là hình chưa ai dùng. Chọn đúng hình của bé đã có (bé đầu tiên lấy hình đầu).
  await expect(conVat.first()).not.toBeChecked();
  await conVat.first().check({ force: true });
  await page.getByRole("button", { name: "Vào vườn" }).click();
  await expect(page.getByRole("alert")).toContainText("Đã có bé Bi · Lớp 3");
  await expect(page).toHaveURL(/\/be-moi$/);
  expect(await docKho(page, "be")).toHaveLength(1);
  await conVat.nth(1).check({ force: true });
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.getByRole("button", { name: "Vào vườn" }).click();
  await page.waitForURL(/\/vuon/);
  await expect.poll(async () => (await docKho(page, "be")).length).toBe(2);
});

test("máy chưa có bé vẫn vào được góc phụ huynh", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/be-moi$/);
  await page.getByRole("link", { name: "Phụ huynh" }).click();
  await moCong(page);
  await expect(tieuDe(page, "Góc phụ huynh")).toBeVisible();
  await expect(page.getByText("Chưa có hồ sơ bé nào.")).toBeVisible();
  await page.getByRole("link", { name: "Sao lưu và xoá dữ liệu" }).click();
  await expect(page.getByText("Chọn file", { exact: true })).toBeVisible();
});

test("đổi lớp chỉ có ở góc phụ huynh, không có trong menu hồ sơ của bé; đổi lớp giữ nguyên tiến độ", async ({ page }) => {
  await taoBe(page, 3, "Bi");
  // Bé mới chưa học thì chưa có dòng tiến độ nào, nên đặt sẵn 7 sao để có thứ mà giữ
  await ghiKho(page, "tienDo", { ...tienDoMoi((await docCaiDat(page))[0].beId), sao: 7 });
  await page.goto("/vuon");
  await page.getByRole("button", { name: "Hồ sơ của Bi, Lớp 3" }).click();
  const hop = page.getByRole("dialog", { name: /Bi/ });
  await expect(hop.getByRole("link", { name: "Đổi hồ sơ" })).toBeVisible();
  await expect(hop.getByText(/Đổi lớp|lên lớp/)).toHaveCount(0);
  await expect(hop.getByRole("button", { name: /^(Lớp )?[1-5]$/ })).toHaveCount(0);
  await hop.getByRole("button", { name: "Xong" }).click();
  const truoc = (await docKho(page))[0];
  await vaoGoc(page);
  const nhom = page.getByRole("group", { name: "Lớp của Bi" });
  await expect(nhom.getByRole("button", { name: "Lớp 3" })).toHaveAttribute("aria-pressed", "true");
  await nhom.getByRole("button", { name: "Lớp 4" }).click();
  await expect.poll(async () => (await docKho(page, "be"))[0].lop).toBe(4);
  const sau = (await docKho(page))[0];
  expect(sau.sao).toBe(7);
  expect({ sao: sau.sao, bai: sau.bai }).toEqual({ sao: truoc.sao, bai: truoc.bai });
  await page.goto("/vuon");
  await expect(page.getByRole("button", { name: "Hồ sơ của Bi, Lớp 4" })).toBeVisible();
});

// ---------- Báo cáo ----------
const nop = (page: Page) => page.getByRole("button", { name: "Trả lời" }).click();
async function cauTiep(page: Page) { await page.clock.runFor(500); await page.getByRole("button", { name: "Câu tiếp" }).click(); }
const soLieu = (page: Page, nhan: string) => page.locator("dl > div").filter({ hasText: nhan }).locator("dd");

test("báo cáo đếm đúng số câu, số câu đúng, phút học và lỗi từ lượt học thật", async ({ page }) => {
  await page.clock.install();
  await taoBe(page, 3, "Bi");
  await page.goto("/bai/T3-10/lam");
  const cacMauSai: string[] = [];

  // Câu 1: đúng ngay
  await dienTraLoi(page, await cauDangLam(page), true); await nop(page);
  await expect(page.getByText("Đúng rồi!")).toBeVisible(); await cauTiep(page);
  // Câu 2: sai một lần rồi sửa được. Chỉ tính là một câu, và là câu chưa đúng.
  const c2 = await cauDangLam(page); cacMauSai.push(c2.mau);
  await dienTraLoi(page, c2, false); await nop(page);
  await expect(page.getByText("Thử lại nhé")).toBeVisible();
  await dienTraLoi(page, c2, true); await nop(page);
  await expect(page.getByText("Con sửa được rồi!")).toBeVisible(); await cauTiep(page);
  // Câu 3: sai hai lần rồi làm câu tương tự. Câu tương tự không được đếm thêm.
  const c3 = await cauDangLam(page); cacMauSai.push(c3.mau);
  await dienTraLoi(page, c3, false); await nop(page);
  await expect(page.getByText("Thử lại nhé")).toBeVisible();
  await dienTraLoi(page, c3, false); await nop(page);
  await expect(page.getByText("Cùng xem cách làm")).toBeVisible();
  await page.clock.runFor(500);
  await page.getByRole("button", { name: "Làm câu tương tự" }).click();
  await expect.poll(async () => (await docKho(page)).find((t) => t.luot)?.luot.hatTuongTu ?? null).not.toBeNull();
  await dienTraLoi(page, await cauDangLam(page), true); await nop(page);
  await cauTiep(page);
  // Câu 4: bỏ máy 10 phút rồi mới trả lời. Chỉ được tính tối đa 2 phút.
  await expect(page.getByRole("img", { name: "Câu 4 trên 10" })).toBeVisible();
  const c4 = await cauDangLam(page);
  await page.clock.fastForward("10:00");
  await dienTraLoi(page, c4, true); await nop(page);
  await expect(page.getByText("Đúng rồi!")).toBeVisible();
  await expect.poll(async () => (await docKho(page, "traLoi")).length).toBe(7);

  await vaoGoc(page);
  await page.getByRole("link", { name: "Xem báo cáo học tập" }).click();
  await expect(soLieu(page, "Câu đã làm")).toHaveText("4");
  await expect(soLieu(page, "câu đúng lần đầu")).toHaveText("2/4");
  await expect(soLieu(page, "Phút học")).toHaveText("2");
  // Lỗi hay gặp: gộp theo bài và kiểu câu, đếm số câu sai ngay lần đầu
  const nhom = new Map<string, number>();
  for (const m of cacMauSai) nhom.set(m, (nhom.get(m) ?? 0) + 1);
  const loi = page.locator("li").filter({ hasText: "Bé đã trả lời:" });
  await expect(loi).toHaveCount(nhom.size);
  for (const [i, so] of [...nhom.values()].sort((a, b) => b - a).entries()) await expect(loi.nth(i)).toContainText(`Sai ${so} lần`);
  await expect(loi.first()).toContainText(BAI["T3-10"].ten);
  await page.screenshot({ path: "anh-chup/ph-bao-cao.png", fullPage: true });
});

test("báo cáo 7 và 30 ngày, hai bé không lẫn số của nhau, bé chưa học thì nói chưa có", async ({ page }) => {
  await taoBe(page, 3, "Bi");
  await taoBe(page, 3, "Na");
  await page.goto("/vuon");
  const idNa = (await docCaiDat(page))[0].beId;
  const idBi = (await docKho(page, "be")).find((b) => b.bietDanh === "Bi").id;
  const ngayTruoc = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return { ngay: d.toLocaleDateString("sv-SE"), luc: d.toISOString() }; };
  let so = 0;
  const ghi = (beId: string, cach: number, dung: boolean) => ghiKho(page, "traLoi", {
    id: `00000000-0000-4000-8000-${String(++so).padStart(12, "0")}`, beId, luotId: `00000000-0000-4000-9000-${String(so).padStart(12, "0")}`,
    maBai: "T3-10", mau: "thu", mucDo: 1, hatGiong: so, dapAnBe: "1", dung, lanThu: 1, tuongTu: false, giay: 60, ...ngayTruoc(cach),
  });
  // Bi: 2 câu hôm nay, 1 câu 6 ngày trước, 1 câu 7 ngày trước (ngoài 7 ngày), 1 câu 29 ngày trước, 1 câu 30 ngày trước (ngoài 30 ngày)
  await ghi(idBi, 0, true); await ghi(idBi, 0, false); await ghi(idBi, 6, true); await ghi(idBi, 7, true); await ghi(idBi, 29, true); await ghi(idBi, 30, true);
  expect(idNa).not.toBe(idBi);

  await vaoGoc(page);
  await page.getByRole("link", { name: "Xem báo cáo học tập" }).click();
  // Đang chọn bé Na: chưa học gì
  await expect(page.getByRole("button", { name: "Na · Lớp 3", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { name: "Chưa có dữ liệu" })).toBeVisible();
  await page.getByRole("button", { name: "Bi · Lớp 3", exact: true }).click();
  await expect(soLieu(page, "Câu đã làm")).toHaveText("3");
  await expect(soLieu(page, "câu đúng lần đầu")).toHaveText("2/3");
  await expect(soLieu(page, "Phút học")).toHaveText("3");
  await page.getByRole("button", { name: "30 ngày" }).click();
  await expect(soLieu(page, "Câu đã làm")).toHaveText("5");
  await expect(soLieu(page, "câu đúng lần đầu")).toHaveText("4/5");
  await expect(soLieu(page, "Phút học")).toHaveText("5");
});

test("đặt số phút mỗi ngày: hết giờ thì bé làm xong câu đang làm rồi được nhắc nghỉ", async ({ page }) => {
  await page.clock.install();
  await taoBe(page, 3, "Bi");
  await vaoGoc(page);
  const nhom = page.getByRole("group", { name: "Số phút mỗi ngày của Bi" });
  await nhom.getByRole("button", { name: "Tuỳ chỉnh", exact: true }).click();
  const o = page.getByLabel("Phút mỗi ngày của Bi", { exact: true });
  for (const xau of ["0", "1441", "abc", "1,5"]) {
    await o.fill(xau); await page.getByRole("button", { name: "Lưu số phút cho bé Bi" }).click();
    await expect(page.getByRole("alert")).toContainText("từ 1 đến 1440");
    await expect(page.getByText("Đã lưu", { exact: true })).toHaveCount(0);
  }
  expect((await docKho(page, "be"))[0].phutMoiNgay).toBeUndefined();
  await o.fill("1"); await page.getByRole("button", { name: "Lưu số phút cho bé Bi" }).click();
  await expect(page.getByText("Đã lưu", { exact: true })).toBeVisible();
  await expect.poll(async () => (await docKho(page, "be"))[0].phutMoiNgay).toBe(1);

  await page.goto("/bai/T3-10/lam");
  const c = await cauDangLam(page);
  await page.clock.fastForward("01:10");
  await dienTraLoi(page, c, false); await nop(page);
  // Đã quá giờ nhưng câu còn dở: vẫn được sửa
  await expect(page.getByText("Thử lại nhé")).toBeVisible();
  await dienTraLoi(page, c, true); await nop(page);
  await expect(page.getByText("Con sửa được rồi!")).toBeVisible();
  await cauTiep(page);
  await expect(page.getByRole("heading", { name: "Hôm nay con học đủ rồi!" })).toBeVisible();
  await page.getByRole("link", { name: "Về vườn" }).click();
  await expect(page.getByRole("heading", { name: "Hôm nay con học đủ rồi!" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^(Học tiếp|Bắt đầu học)$/ })).toHaveCount(0);
});

test("nút chọn nhanh số phút: bấm là lưu, tải lại vẫn đúng; Không giới hạn thì bỏ hẳn", async ({ page }) => {
  await taoBe(page, 3, "Bi");
  await vaoGoc(page);
  const nhom = page.getByRole("group", { name: "Số phút mỗi ngày của Bi" });
  await expect(nhom.getByRole("button")).toHaveText(["15 phút", "30 phút", "45 phút", "60 phút", "Không giới hạn", "Tuỳ chỉnh"]);
  await expect(nhom.getByRole("button", { name: "Không giới hạn" })).toHaveAttribute("aria-pressed", "true");
  for (const phut of [15, 30, 45, 60]) {
    const nut = nhom.getByRole("button", { name: `${phut} phút`, exact: true });
    await nut.click();
    await expect(nut).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("Đã lưu", { exact: true })).toBeVisible();
    await expect.poll(async () => (await docKho(page, "be"))[0].phutMoiNgay).toBe(phut);
  }
  await page.reload(); await moCong(page);
  await expect(nhom.getByRole("button", { name: "60 phút" })).toHaveAttribute("aria-pressed", "true");
  await nhom.getByRole("button", { name: "Không giới hạn" }).click();
  await expect.poll(async () => "phutMoiNgay" in (await docKho(page, "be"))[0]).toBe(false);
});

// ---------- Phiếu in ----------
for (const [lop, soCau, mon] of [[1, 20, ["Toán"]], [3, 20, ["Toán", "Tiếng Việt"]], [5, 30, ["Toán"]]] as const) {
  test(`phiếu lớp ${lop}, ${soCau} câu: đủ câu, đáp án trang riêng, in A4 không tràn và không in nút bấm`, async ({ page }) => {
    await taoBe(page, lop, "Bi");
    await vaoGoc(page);
    await page.getByRole("link", { name: "In phiếu bài tập" }).click();
    await expect(page.getByRole("radio", { name: String(lop), exact: true }).first()).toBeChecked();
    for (const m of mon) {
      const nhom = page.locator("details").filter({ has: page.locator("summary", { hasText: m }) });
      if (!(await nhom.getAttribute("open") !== null)) await nhom.locator("summary").click();
      await nhom.getByRole("button", { name: new RegExp(`^Chọn cả \\d+ bài ${m}$`) }).click();
    }
    await page.getByRole("group", { name: "Số câu" }).getByRole("radio", { name: String(soCau), exact: true }).check();
    await page.getByRole("button", { name: "Tạo phiếu" }).click();
    const phieu = page.getByRole("article", { name: "Phiếu bài tập" }), dapAn = page.getByRole("article", { name: "Trang đáp án" });
    await expect(phieu.getByRole("heading", { name: /^Câu \d+\.$/ })).toHaveCount(soCau);
    await expect(dapAn.locator(":scope > ol > li")).toHaveCount(soCau);
    for (const li of await dapAn.locator(":scope > ol > li").all()) expect((await li.innerText()).replace(/^Câu \d+\./, "").trim()).not.toBe("");

    await page.evaluate(() => document.fonts.ready);
    // Bề rộng vùng in của A4 lề 14mm là 182mm, khoảng 688px
    await page.setViewportSize({ width: 688, height: 1000 });
    await page.emulateMedia({ media: "print" });
    await expect(page.getByRole("button", { name: "In phiếu" })).toBeHidden();
    await expect(page.getByRole("button", { name: /Tạo phiếu/ })).toBeHidden();
    await expect(page.getByRole("heading", { name: "Phiếu bài tập", level: 1 })).toBeHidden();
    await expect(dapAn).toHaveCSS("break-before", "page");
    const tran = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("article, article *")]
      .filter((e) => !e.closest("svg, .an") && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right > document.documentElement.clientWidth + 1)
      .map((e) => `${e.tagName} ${(e.textContent ?? "").slice(0, 40)}`));
    expect(tran).toEqual([]);
    await page.screenshot({ path: `anh-chup/phieu-lop${lop}.png`, fullPage: true });
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    await writeFile(`anh-chup/phieu-lop${lop}.pdf`, pdf);
    const chu = pdf.toString("latin1");
    expect(chu.match(/\/Type\s*\/Page\b/g)!.length).toBeGreaterThanOrEqual(2);
    // Khổ A4 theo điểm in: 595 × 842
    const [, rong, cao] = /\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)/.exec(chu)!;
    expect([Math.round(Number(rong)), Math.round(Number(cao))]).toEqual([595, 842]);
  });
}

// ---------- Xuất, nhập, xoá ----------
const KHO = ["be", "tienDo", "traLoi", "luotHoc"] as const;
type AnhKho = Record<(typeof KHO)[number], any[]>; // eslint-disable-line
const khoaDong = (x: any) => String(x.id ?? x.beId); // eslint-disable-line
async function chupKho(page: Page): Promise<AnhKho> {
  const o = {} as AnhKho;
  for (const k of KHO) o[k] = (await docKho(page, k)).sort((a, b) => khoaDong(a).localeCompare(khoaDong(b)));
  return o;
}
async function lamVaiCau(page: Page, ma: string, so: number) {
  await page.goto(`/bai/${ma}/lam`);
  for (let i = 0; i < so; i++) {
    await expect(page.getByRole("img", { name: `Câu ${i + 1} trên 10` })).toBeVisible();
    await dienTraLoi(page, await cauDangLam(page), true); await nop(page);
    await page.waitForTimeout(400); await page.getByRole("button", { name: "Câu tiếp" }).click();
  }
  await expect(page.getByRole("img", { name: `Câu ${so + 1} trên 10` })).toBeVisible();
}
async function vaoDuLieu(page: Page) {
  await vaoGoc(page);
  await page.getByRole("link", { name: "Sao lưu và xoá dữ liệu" }).click();
  await expect(page.getByRole("button", { name: "Tải file dữ liệu" })).toBeVisible();
}
const hop = (page: Page) => page.getByRole("dialog");
const chonTep = (page: Page, ten: string, noiDung: string) =>
  page.locator('input[type="file"]').setInputFiles({ name: ten, mimeType: "application/json", buffer: Buffer.from(noiDung) });

test("xuất, xoá bé, nhập lại: dữ liệu trở về y nguyên, bé kia không bị đụng", async ({ page }) => {
  await taoBe(page, 1, "Bi"); await lamVaiCau(page, "T1-04", 2);
  await taoBe(page, 3, "Na"); await lamVaiCau(page, "T3-10", 1);
  await vaoDuLieu(page);
  const truoc = await chupKho(page);
  const bi = truoc.be.find((b) => b.bietDanh === "Bi").id as string;

  const [tai] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Tải file dữ liệu" }).click()]);
  expect(tai.suggestedFilename()).toMatch(/^khu-vuon-cua-em-du-lieu-\d{4}-\d\d-\d\d\.json$/);
  const tep = await readFile((await tai.path())!, "utf8");
  const json = JSON.parse(tep);
  expect(json.be.map((b: any) => b.hoSo.bietDanh).sort()).toEqual(["Bi", "Na"]); // eslint-disable-line
  expect(json.be.flatMap((b: any) => b.traLoi)).toHaveLength(truoc.traLoi.length); // eslint-disable-line

  // Hỏi lại trước khi xoá; chọn giữ thì không mất gì
  await page.getByRole("button", { name: "Xoá bé Bi · Lớp 1", exact: true }).click();
  await expect(hop(page)).toContainText("Mất hẳn");
  await hop(page).getByRole("button", { name: "Giữ bé lại" }).click();
  await expect(hop(page)).toBeHidden();
  await page.getByRole("button", { name: "Xoá bé Bi · Lớp 1", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(hop(page)).toBeHidden();
  expect(await chupKho(page)).toEqual(truoc);

  await page.getByRole("button", { name: "Xoá bé Bi · Lớp 1", exact: true }).click();
  await hop(page).getByRole("button", { name: "Xoá bé và dữ liệu học" }).click();
  await expect(page.getByText("Đã xoá bé Bi · Lớp 1.")).toBeVisible();
  const sauXoa = await chupKho(page);
  for (const k of KHO) expect(sauXoa[k], k).toEqual(truoc[k].filter((x) => (k === "be" ? x.id : x.beId) !== bi));

  // Chọn tệp chỉ xem trước, chưa ghi
  await chonTep(page, "sao-luu.json", tep);
  await expect(page.getByText("Chưa ghi gì vào máy.")).toBeVisible();
  expect(await chupKho(page)).toEqual(sauXoa);
  await page.getByRole("button", { name: "Huỷ" }).click();
  expect(await chupKho(page)).toEqual(sauXoa);
  await chonTep(page, "sao-luu.json", tep);
  await page.getByRole("button", { name: "Nhập vào máy này" }).click();
  await expect(page.getByText("Đã nhập xong.")).toBeVisible();
  await expect(page.getByText("Bé mới thêm: 1")).toBeVisible();
  expect(await chupKho(page)).toEqual(truoc);

  // Nhập lần nữa không nhân đôi
  await chonTep(page, "sao-luu.json", tep);
  await page.getByRole("button", { name: "Nhập vào máy này" }).click();
  await expect(page.getByText("Bé mới thêm: 0")).toBeVisible();
  expect(await chupKho(page)).toEqual(truoc);

  // Bé vừa nhập học tiếp được đúng chỗ
  await page.goto("/"); await page.getByRole("button", { name: /Bi/ }).click();
  // Sao chỉ tính khi bé không bấm quá nhanh, nên lấy đúng số đã lưu trước khi xoá
  await expect(page.getByLabel(`${truoc.tienDo.find((t) => t.beId === bi)!.sao} sao`, { exact: true })).toBeVisible();
  await expect(page.getByText("Hôm nay: 2/10 câu")).toBeVisible();
});

test("xoá tiến độ: giữ hồ sơ, mất việc học, tải lại vẫn mất; bé kia còn nguyên", async ({ page }) => {
  await taoBe(page, 1, "Bi"); await lamVaiCau(page, "T1-04", 1);
  await taoBe(page, 3, "Na"); await lamVaiCau(page, "T3-10", 2);
  await vaoDuLieu(page);
  const truoc = await chupKho(page);
  const na = truoc.be.find((b) => b.bietDanh === "Na"), bi = truoc.be.find((b) => b.bietDanh === "Bi").id;

  await page.getByRole("button", { name: "Xoá tiến độ của bé Na · Lớp 3" }).click();
  await hop(page).getByRole("button", { name: "Giữ tiến độ" }).click();
  expect(await chupKho(page)).toEqual(truoc);
  await page.getByRole("button", { name: "Xoá tiến độ của bé Na · Lớp 3" }).click();
  await hop(page).getByRole("button", { name: "Xoá tiến độ học" }).click();
  await expect(page.getByText("Đã xoá tiến độ học của bé Na · Lớp 3.")).toBeVisible();

  await page.reload();
  const sau = await chupKho(page);
  const naMoi = sau.be.find((b) => b.bietDanh === "Na");
  expect({ ...naMoi, id: na.id }).toEqual(na);
  expect(sau.be).toHaveLength(2);
  for (const k of ["traLoi", "luotHoc"] as const) expect(sau[k], k).toEqual(truoc[k].filter((x) => x.beId === bi));
  expect(sau.tienDo.find((t) => t.beId === bi)).toEqual(truoc.tienDo.find((t) => t.beId === bi));
  expect(sau.tienDo.find((t) => t.beId === na.id)).toBeUndefined();
  await page.goto("/"); await page.getByRole("button", { name: /Na/ }).click();
  await expect(page.getByLabel("0 sao")).toBeVisible();
});

test("tệp nhập hỏng hoặc bị sửa: báo lỗi và không ghi gì", async ({ page }) => {
  await taoBe(page, 1, "Bi"); await lamVaiCau(page, "T1-04", 1);
  await vaoDuLieu(page);
  const truoc = await chupKho(page);
  const [tai] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Tải file dữ liệu" }).click()]);
  const goc = await readFile((await tai.path())!, "utf8");
  const sua = (f: (j: any) => void) => { const j = JSON.parse(goc); f(j); return JSON.stringify(j); }; // eslint-disable-line
  const xau = {
    "khong-phai-json": "xin chào",
    "cat-cut": goc.slice(0, goc.length / 2),
    "loai-khac": sua((j) => { j.loai = "khac"; }),
    "lop-9": sua((j) => { j.be[0].hoSo.lop = 9; }),
    "du-lieu-be-khac": sua((j) => { j.be[0].traLoi[0].beId = "11111111-1111-4111-8111-111111111111"; }),
  };
  for (const [ten, noiDung] of Object.entries(xau)) {
    await chonTep(page, `${ten}.json`, noiDung);
    await expect(page.getByRole("alert"), ten).toBeVisible();
    await expect(page.getByRole("button", { name: "Nhập vào máy này" }), ten).toHaveCount(0);
  }
  expect(await chupKho(page)).toEqual(truoc);
});
