/**
 * Trang Ôn tập (/on-tap): chấm đỏ số câu trên thanh chính, trang rỗng, lượt ôn từ các mục đến hạn.
 * Mục ôn được ghi thẳng vào kho như e2e khác; câu hỏi và đáp án của lượt ôn dựng lại từ lượt đang lưu.
 */
import { expect, test, type Page } from "@playwright/test";
import { tienDoMoi } from "../src/luu-tru/kieu-luu";
import { BAI } from "../src/noi-dung";
import { BO_SINH } from "../src/toan";
import { cauDangLam, dienTraLoi, docCaiDat, docKho, ghiKho, loiKhen, moHetLuong, taoBe } from "./chung";

const QUA_KHU = "2000-01-01", TUONG_LAI = "2999-01-01";
const mauDau = (ma: string, mucDo: 1 | 2 | 3 = 1) => Object.keys(BO_SINH[ma].mau[mucDo])[0];
const muc = (maBai: string, bac: number, ngayOn: string, mucDo: 1 | 2 | 3 = 1) => { const mau = mauDau(maBai, mucDo); return [`${maBai}|${mucDo}|${mau}`, { maBai, mucDo, mau, bac, ngayOn }] as const; };
const thanh = (page: Page) => page.getByRole("navigation", { name: "Thanh chính" });
const tieuDe = (page: Page, ten: string | RegExp) => page.getByRole("heading", { name: ten, level: 1 });
const ngayLech = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv-SE"); };

/** Ghi mục ôn (và vài thứ khác của tiến độ) cho bé đang học rồi tải lại */
async function gieoOn(page: Page, on: ReadonlyArray<readonly [string, object]>, them: object = {}) {
  const [{ beId }] = await docCaiDat(page);
  const td = (await docKho(page)).find((t) => t.beId === beId) ?? tienDoMoi(beId);
  await ghiKho(page, "tienDo", { ...td, on: Object.fromEntries(on), ...them });
  await page.reload();
  await expect(thanh(page)).toBeVisible();
}

test("không có câu nào đến hạn: menu Ôn tập không có chấm đỏ, trang ôn tập khen và có nút Về vườn", async ({ page }) => {
  await taoBe(page, 3, "Bi");
  // Mục chưa đến hạn và mục của lớp trên không được tính
  await gieoOn(page, [muc("T3-10", 0, TUONG_LAI), muc("T4-01", 0, QUA_KHU)]);
  await expect(thanh(page).getByRole("link", { name: "Ôn tập", exact: true })).toBeVisible();
  await expect(thanh(page).getByText(/^\d+\+?$/)).toHaveCount(0);
  await thanh(page).getByRole("link", { name: "Ôn tập", exact: true }).click();
  await expect(page).toHaveURL(/\/on-tap$/);
  await expect(tieuDe(page, "Giỏi quá! Hôm nay em không còn câu nào cần ôn")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Ôn \d+ câu hôm nay/ })).toHaveCount(0);
  await page.getByRole("link", { name: "Về vườn", exact: true }).click();
  await expect(page).toHaveURL(/\/vuon/);
});

test("có câu đến hạn: chấm đỏ đúng số câu, trang ôn tập có nút Ôn N câu hôm nay và chọn theo môn", async ({ page }) => {
  await taoBe(page, 3, "Bi");
  await gieoOn(page, [muc("T3-10", 0, QUA_KHU), muc("T3-11", 1, QUA_KHU), muc("T3-05", 2, QUA_KHU), muc("T3-06", 0, TUONG_LAI)]);
  await expect(thanh(page).getByRole("link", { name: /^Ôn tập\s*, còn 3 câu$/ })).toBeVisible();
  await expect(thanh(page).getByText("3", { exact: true })).toBeVisible();
  await thanh(page).getByRole("link", { name: /^Ôn tập/ }).click();
  await expect(tieuDe(page, "Ôn tập")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ôn 3 câu hôm nay" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Toán\s*3 câu$/ })).toBeVisible();
  await expect(tieuDe(page, /Giỏi quá/)).toHaveCount(0);
});

test("làm hết lượt ôn: mục ôn được cập nhật đúng mốc, không đổi số lượt hay độ vững của bài, bấm xong có kết quả", async ({ page }) => {
  await taoBe(page, 3, "Bi");
  const bai = { "T3-10": { daHocGiang: true, soLuot: 2, diemGanNhat: 7, ngayDat: ["2026-12-01"] }, "T3-05": { daHocGiang: true, soLuot: 5, diemGanNhat: 9, ngayDat: ["2026-12-02", "2026-12-03"] } };
  await gieoOn(page, [muc("T3-10", 0, QUA_KHU), muc("T3-11", 1, QUA_KHU), muc("T3-05", 2, QUA_KHU)], { bai });
  await page.goto("/on-tap");
  await page.getByRole("button", { name: "Ôn 3 câu hôm nay" }).click();
  await expect(page).toHaveURL(/\/bai\/T3-\d+\/lam$/);
  await expect(page.getByRole("img", { name: "Câu 1 trên 3" })).toBeVisible();
  // Lượt ôn chỉ có 3 câu, mỗi câu đánh dấu "Ôn lại"
  const [{ beId }] = await docCaiDat(page);
  const luot = (await docKho(page)).find((t) => t.beId === beId).luot;
  expect(luot.loai).toBe("on");
  expect(luot.cau.map((c: { maBai: string }) => c.maBai).sort()).toEqual(["T3-05", "T3-10", "T3-11"]);
  const dauTien = luot.cau[0].maBai as string;
  const bacCu: Record<string, number> = { "T3-10": 0, "T3-11": 1, "T3-05": 2 };

  const tra = () => page.getByRole("button", { name: "Trả lời" }).click();
  for (let i = 0; i < 3; i++) {
    await expect(page.getByRole("img", { name: `Câu ${i + 1} trên 3` })).toBeVisible();
    // Nhãn "Ôn lại" nay là ô riêng cạnh số câu, không còn chung một dòng chữ
    await expect(page.getByText(`Câu ${i + 1}`, { exact: true })).toBeVisible(); await expect(page.getByText("Ôn lại", { exact: true })).toBeVisible();
    const c = await cauDangLam(page);
    if (i === 0) { // câu đầu làm sai một lần rồi sửa: lần đầu sai thì mục về mốc 1 ngày
      await dienTraLoi(page, c, false); await tra(); await expect(page.getByText("Thử lại nhé")).toBeVisible();
    }
    await dienTraLoi(page, c, true); await tra();
    await expect(page.getByText(i === 0 ? "Con sửa được rồi!" : "Đúng rồi!")).toBeVisible();
    await page.waitForTimeout(400);
    await page.getByRole("button", { name: i === 2 ? "Xem kết quả" : "Câu tiếp" }).click();
  }
  await expect(page).toHaveURL(/\/ket-qua$/);
  await expect(tieuDe(page, /^Đã ôn xong 3 câu/)).toBeVisible(); await expect(tieuDe(page, /Đúng 2 trên 3 câu/)).toBeVisible();

  const td = (await docKho(page)).find((t) => t.beId === beId);
  expect(td.luot).toBeNull();
  // Độ vững và số lượt của bài giữ nguyên
  expect(td.bai).toEqual(bai);
  // Mục ôn: câu sai lần đầu về 1 ngày; đúng thì lên mốc kế (0 -> 3 ngày, 1 -> 7 ngày); mốc cuối đúng thì hết ôn
  for (const [ma, bac] of Object.entries(bacCu)) {
    const m = td.on[`${ma}|1|${mauDau(ma)}`];
    if (ma === dauTien) expect(m, ma).toMatchObject({ bac: 0, ngayOn: ngayLech(1) });
    else if (bac === 2) expect(m, ma).toBeUndefined();
    else expect(m, ma).toMatchObject({ bac: bac + 1, ngayOn: ngayLech(bac === 0 ? 3 : 7) });
  }
  // Câu đầu sai lần đầu nên kết quả là 2 trên 3. Ba câu đều được ghi một lần trả lời đầu, không câu nào tính vào bài khác
  const tl = await docKho(page, "traLoi");
  expect(tl.filter((x) => x.lanThu === 1 && !x.tuongTu).map((x) => x.maBai).sort()).toEqual(["T3-05", "T3-10", "T3-11"]);
  // Về trang ôn tập: không còn gì đến hạn
  await page.goto("/on-tap");
  await expect(tieuDe(page, "Giỏi quá! Hôm nay em không còn câu nào cần ôn")).toBeVisible();
  await expect(thanh(page).getByRole("link", { name: "Ôn tập", exact: true })).toBeVisible();
});

test("lượt ôn đang dở: nghỉ giữa chừng thì về vườn, trang ôn tập cho làm tiếp, chấm đỏ vẫn còn", async ({ page }) => {
  await taoBe(page, 3, "Bi");
  await gieoOn(page, [muc("T3-10", 0, QUA_KHU), muc("T3-11", 0, QUA_KHU)]);
  await page.goto("/on-tap");
  await page.getByRole("button", { name: "Ôn 2 câu hôm nay" }).click();
  await expect(page.getByRole("img", { name: "Câu 1 trên 2" })).toBeVisible();
  await page.getByRole("link", { name: "Nghỉ, về vườn" }).click();
  await expect(page).toHaveURL(/\/vuon/);
  await expect(thanh(page).getByRole("link", { name: /^Ôn tập\s*, còn 2 câu$/ })).toBeVisible();
  await thanh(page).getByRole("link", { name: /^Ôn tập/ }).click();
  await expect(page.getByRole("button", { name: "Làm tiếp lượt ôn" })).toBeVisible();
  await page.getByRole("button", { name: "Làm tiếp lượt ôn" }).click();
  await expect(page.getByRole("img", { name: "Câu 1 trên 2" })).toBeVisible();
});

test("đang ôn dở, mở bài khác rồi quay lại: lượt ôn và lượt của bài đều không mất", async ({ page }) => {
  await taoBe(page, 3, "Bi");
  await gieoOn(page, [muc("T3-10", 0, QUA_KHU), muc("T3-11", 0, QUA_KHU), muc("T3-05", 0, QUA_KHU)]);
  const [{ beId }] = await docCaiDat(page);
  const docLuot = async () => (await docKho(page)).find((t) => t.beId === beId).luot;
  /** Màn hình đổi trước, kho ghi sau: đợi kho tới đúng câu rồi mới chụp lại lượt */
  const luotO = async (viTri: number, soCau: number) => {
    await expect(page.getByRole("img", { name: `Câu ${viTri + 1} trên ${soCau}` })).toBeVisible();
    await expect.poll(async () => { const l = await docLuot(); return l && [l.viTri, l.cau.length]; }).toEqual([viTri, soCau]);
    return docLuot();
  };
  const lamDung = async (nutTiep: string) => {
    const c = await cauDangLam(page);
    await dienTraLoi(page, c, true);
    await page.getByRole("button", { name: "Trả lời", exact: true }).click();
    await expect(page.getByText(loiKhen(c))).toBeVisible();
    await page.waitForTimeout(400); // web chặn bấm đúp trong 350 ms
    await page.getByRole("button", { name: nutTiep, exact: true }).click();
  };
  const nghi = async () => { await page.getByRole("link", { name: "Nghỉ, về vườn" }).click(); await expect(thanh(page)).toBeVisible(); };
  const moBai = async (ma: string) => {
    await moHetLuong(page);
    await page.getByRole("link", { name: new RegExp(`^${BAI[ma].ten}`) }).click();
    await page.getByRole("link", { name: "Làm bài luôn" }).click();
  };

  await thanh(page).getByRole("link", { name: /^Ôn tập/ }).click();
  await page.getByRole("button", { name: "Ôn 3 câu hôm nay" }).click();
  await luotO(0, 3); await lamDung("Câu tiếp");
  const luotOn = await luotO(1, 3);
  expect(luotOn.loai).toBe("on");
  await nghi();

  // Chính bài mà lượt ôn đang mượn mã, và một bài không liên quan: mỗi bài phải được lượt 10 câu của riêng nó
  const luotBai: Record<string, unknown> = {};
  for (const ma of [luotOn.maBai as string, "T3-04"]) {
    await moBai(ma);
    expect((await luotO(0, 10)).loai, `mở ${ma} phải được lượt của bài, không phải lượt ôn`).toBeUndefined();
    await lamDung("Câu tiếp");
    luotBai[ma] = await luotO(1, 10);
    await nghi();
  }

  // Lượt ôn còn nguyên: đúng câu 2, đúng các câu cũ, kết quả câu 1 vẫn còn
  await thanh(page).getByRole("link", { name: /^Ôn tập/ }).click();
  await page.getByRole("button", { name: "Làm tiếp lượt ôn" }).click();
  expect(await luotO(1, 3)).toEqual(luotOn);
  await lamDung("Câu tiếp"); await luotO(2, 3); await lamDung("Xem kết quả");
  await expect(tieuDe(page, /Đúng 3 trên 3 câu/)).toBeVisible();

  // Ôn xong, hai bài dở cũng còn nguyên
  await page.goto("/vuon"); await expect(thanh(page)).toBeVisible();
  for (const ma of Object.keys(luotBai)) {
    await moBai(ma);
    expect(await luotO(1, 10), `lượt dở của ${ma}`).toEqual(luotBai[ma]);
    await nghi();
  }
});
