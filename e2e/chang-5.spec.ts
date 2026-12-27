/**
 * Chặng 5: Tiếng Anh (C9c) trên trình duyệt.
 * Giọng đọc được giả lập: ghi lại mọi lần web bảo đọc, kèm giọng nào đọc. Đáp án lấy từ dữ liệu soạn sẵn theo lượt đang lưu.
 */
import { expect, test, type Locator, type Page } from "@playwright/test";
import type { CauHoi } from "../src/kieu";
import { tienDoMoi, type Luot } from "../src/luu-tru/kieu-luu";
import { NGUON } from "../src/luyen-tap/nguon";
import { BAI, CAU_KHAC, baiCuaLop } from "../src/noi-dung";
import { TEN_TRANH } from "../src/noi-dung/tranh-anh";
import { bam } from "../src/noi-dung/xao";
import { dienTraLoi, diToi, docCaiDat, docKho, ghiKho, moCong, taoBe, timTran } from "./chung";

// ---------- Giọng đọc giả ----------

interface Giong { lang: string; localService: boolean; name: string }
interface LanDoc { chu: string; ngonNgu: string; giong: string; toc: number }
const VIET: Giong = { lang: "vi-VN", localService: true, name: "giọng Việt giả" };
const ANH: Giong = { lang: "en-GB", localService: true, name: "giọng Anh giả" };
/** Giọng trực tuyến gửi chữ ra ngoài máy: web phải coi như không có */
const ANH_MANG: Giong = { lang: "en-US", localService: false, name: "giọng Anh trên mạng" };

const giaGiong = (page: Page, giong: Giong[], muon?: { sauMs: number; them: Giong[] }) => page.addInitScript(([giong, muon]) => {
  const daDoc: unknown[] = [], nghe = new Set<() => void>();
  let ds = giong as unknown[];
  Object.defineProperty(window, "daDoc", { value: daDoc });
  Object.defineProperty(window, "SpeechSynthesisUtterance", { configurable: true, value: class { lang = ""; rate = 1; voice: unknown = null; constructor(public text: string) {} } });
  Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
    getVoices: () => ds,
    speak: (u: { text: string; lang: string; rate: number; voice: { lang: string } | null }) => { daDoc.push({ chu: u.text, ngonNgu: u.lang, giong: u.voice?.lang ?? "mặc định", toc: u.rate }); },
    cancel: () => {}, addEventListener: (_: string, f: () => void) => nghe.add(f), removeEventListener: (_: string, f: () => void) => nghe.delete(f),
  } });
  const m = muon as { sauMs: number; them: unknown[] } | null;
  if (m) setTimeout(() => { ds = [...ds, ...m.them]; nghe.forEach((f) => f()); }, m.sauMs);
}, [giong, muon ?? null] as const);
const daDoc = (page: Page) => page.evaluate(() => (window as unknown as { daDoc: LanDoc[] }).daDoc);

/** Chữ tiếng Anh trong bài lớp 1. Bỏ tên người vì câu tiếng Việt cũng gọi tên đó. */
const tachChu = (s: string) => s.normalize("NFC").toLowerCase().match(/\p{L}+/gu) ?? [];
const TEN_NGUOI = new Set(["mai", "nam", "lan", "hoa", "ben"]);
const CHU_ANH = new Set([
  ...baiCuaLop(1, "tieng-anh").flatMap((b) => [...b.tiengAnh!.tu.map((t) => t.en), ...b.tiengAnh!.mau.map((m) => m.en)]),
  ...CAU_KHAC.filter((c) => c.maBai.startsWith("A1")).flatMap((c) => (c.doc ? [c.doc.loi] : [])),
].flatMap(tachChu).filter((w) => !TEN_NGUOI.has(w)));
/** Giọng Việt không đọc chữ Anh, chữ Anh chỉ do giọng Anh đọc */
async function soatGiong(page: Page) {
  for (const l of await daDoc(page)) {
    if (l.giong.startsWith("en")) expect(l.ngonNgu, `giọng Anh đọc "${l.chu}"`).toBe(l.giong);
    else {
      expect(l.giong, `"${l.chu}" đọc bằng giọng không chọn`).toBe("vi-VN");
      expect(tachChu(l.chu).filter((w) => CHU_ANH.has(w)), `giọng Việt đọc tiếng Anh: "${l.chu}"`).toEqual([]);
    }
  }
}

// ---------- Lượt đang lưu ----------

const docLuot = async (page: Page): Promise<Luot | null> => {
  const [{ beId }] = await docCaiDat(page);
  return (await docKho(page)).find((t) => t.beId === beId)?.luot ?? null;
};
async function doiLuot(page: Page, khop: (l: Luot) => boolean): Promise<Luot> {
  let l: Luot | null = null;
  await expect.poll(async () => { l = await docLuot(page); return !!l && khop(l); }, { message: "lượt trong kho không tới trạng thái mong đợi" }).toBe(true);
  return l!;
}
const dungCauO = (l: Luot): CauHoi => {
  const c = l.cau[l.viTri];
  return NGUON[c.maBai].sinhDe(l.hatTuongTu ?? c.hat, c.mucDo, c.mau);
};
const cauCua = (l: Luot) => l.cau.map((c) => NGUON[c.maBai].sinhDe(c.hat, c.mucDo, c.mau));
/** Đặt sẵn một lượt gồm đúng các câu này rồi mở màn làm bài */
async function moLuotSan(page: Page, ds: CauHoi[], daSai = 0) {
  await page.goto("/vuon");
  const td = tienDoMoi((await docCaiDat(page))[0].beId);
  const cau = ds.map((c) => ({ maBai: c.maBai, mucDo: c.mucDo, mau: c.mau, hat: bam(c.id), vai: "bai-nay" as const }));
  await ghiKho(page, "tienDo", { ...td, luot: { id: "thu", maBai: ds[0].maBai, batDau: "2026-12-18T00:00:00.000Z", cau, ketQua: daSai ? [{ dung: false, sao: false, giay: 5 }] : [], viTri: 0, daSai, hatTuongTu: null, xongCau: false } });
  await page.goto(`/bai/${ds[0].maBai}/lam`);
  await expect(page.getByRole("img", { name: `Câu 1 trên ${ds.length}` })).toBeVisible();
}

const nut = (page: Page, ten: string) => page.getByRole("button", { name: ten, exact: true });
const traLoi = (page: Page) => nut(page, "Trả lời").click();
const choQua = (page: Page) => page.waitForTimeout(400); // web chặn bấm đúp trong 350 ms
const buocAnh = (page: Page, i: number) => expect(page.getByRole("list", { name: `Bước ${i} trên 5` })).toBeVisible();

/** Màn câu hỏi của máy không có giọng Anh: không phải câu nghe, không nút nghe */
async function khongPhaiCauNghe(page: Page, c: CauHoi) {
  expect(c.doc, `câu nghe ${c.id} lọt vào lượt`).toBeUndefined();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(c.de.split("\n")[0]);
  await expect(page.getByRole("button", { name: /^(Nghe|Nghe chậm|Hiện chữ|Ẩn chữ)$/ })).toHaveCount(0);
}
/** Bấm mọi nút đọc đang có để bắt giọng Việt đọc nhầm */
async function bamMoiLoa(page: Page) {
  for (const ten of ["Đọc to", "Đọc đề", "Đọc lời dẫn", "Đọc kết quả"]) if (await nut(page, ten).count()) await nut(page, ten).click();
}

// ---------- (1) Máy không có giọng Tiếng Anh ----------

for (const { may, giong } of [{ may: "chỉ có giọng Việt", giong: [VIET] }, { may: "giọng Anh chỉ có trên mạng", giong: [VIET, ANH_MANG] }])
  test(`máy ${may}: năm bước không có nút nghe, lượt 10 câu và mọi câu tương tự không có câu nghe`, async ({ page }) => {
    test.setTimeout(300_000); // 10 câu, mỗi câu sai hai lần rồi làm thêm câu tương tự
    const ma = "A1-02", t = BAI[ma].tiengAnh!;
    await giaGiong(page, giong);
    await taoBe(page, 1);
    await page.goto(`/bai/${ma}`);
    const bao = page.getByText("Máy chưa có giọng Tiếng Anh. Con nhờ người lớn đọc giúp nhé.");
    await buocAnh(page, 1); await expect(bao).toBeVisible();
    await expect(page.getByRole("switch")).toHaveCount(0);
    await expect(page.getByRole("button", { name: new RegExp(`^${t.tu[0].en}`) })).toHaveCount(0);
    await bamMoiLoa(page);
    await nut(page, "Tiếp").click();
    await buocAnh(page, 2); await expect(bao).toBeVisible();
    await expect(page.getByRole("button", { name: /^Nghe/ })).toHaveCount(0);
    await lamBuocChonHinh(page, ma, "cham");
    await buocAnh(page, 3); await expect(bao).toBeVisible();
    await expect(page.getByRole("button", { name: /^Nghe/ })).toHaveCount(0);
    await nut(page, "Tiếp").click();
    await buocAnh(page, 4);
    await nut(page, "Vào luyện tập").click();

    for (let i = 0; i < 10; i++) {
      const c = dungCauO(await doiLuot(page, (l) => l.maBai === ma && l.viTri === i && l.hatTuongTu === null));
      if (i === 0) expect(cauCua((await docLuot(page))!).filter((x) => x.doc).map((x) => x.id), "lượt không được có câu nghe").toEqual([]);
      await khongPhaiCauNghe(page, c);
      await bamMoiLoa(page);
      await dienTraLoi(page, c, false); await traLoi(page);
      await expect(page.getByText("Thử lại nhé")).toBeVisible();
      await dienTraLoi(page, c, false); await traLoi(page);
      await expect(page.getByText("Cùng xem cách làm")).toBeVisible();
      await choQua(page);
      await nut(page, "Làm câu tương tự").click();
      const khac = dungCauO(await doiLuot(page, (l) => l.viTri === i && l.hatTuongTu !== null));
      await khongPhaiCauNghe(page, khac);
      await dienTraLoi(page, khac, true); await traLoi(page);
      await expect(page.getByText("Đúng rồi!")).toBeVisible();
      await choQua(page);
      await nut(page, i === 9 ? "Xem kết quả" : "Câu tiếp").click();
    }
    await expect(page.getByRole("heading", { name: /^Đúng \d+ trên 10 câu$/ })).toBeVisible();
    await nut(page, "Đọc kết quả").click();
    await page.getByRole("link", { name: "Nói theo", exact: true }).click();
    await buocAnh(page, 5); await expect(bao).toBeVisible();
    await expect(page.getByRole("button", { name: /^Nghe/ })).toHaveCount(0);
    for (let i = 0; i < t.tu.length + t.mau.length; i++) await nut(page, "Nói được").click();
    await expect(page.getByText("Con đã nói theo hết bài!")).toBeVisible();
    // Lớp 1 được đọc lời dẫn và đề bằng giọng Việt: phải có đọc thì phép soát mới có nghĩa
    expect((await daDoc(page)).length).toBeGreaterThan(0);
    expect((await daDoc(page)).filter((l) => l.giong !== "vi-VN")).toEqual([]);
    await soatGiong(page);
  });

test("máy không có giọng Tiếng Anh: câu ôn đến hạn cũng không phải câu nghe, ở mọi bài lớp 1", async ({ page }) => {
  test.setTimeout(180_000); // mở mười bài
  await giaGiong(page, [VIET]);
  await taoBe(page, 1);
  const [{ beId }] = await docCaiDat(page);
  // Hai mục nghe đến hạn sớm hơn (được xếp trước nếu không lọc) và hai mục nhìn hình đến hạn sau
  const mucNghe = ["A1-01|1|nghe chọn hình", "A1-02|3|nghe câu chọn hình"], mucNhin = ["A1-01|1|nhìn hình chọn từ", "A1-02|1|nối từ với hình"];
  const on = Object.fromEntries([...mucNghe, ...mucNhin].map((k) => {
    const [maBai, mucDo, mau] = k.split("|");
    return [k, { maBai, mucDo: Number(mucDo), mau, bac: 0, ngayOn: mucNghe.includes(k) ? "2026-01-01" : "2026-02-01" }];
  }));
  for (const b of baiCuaLop(1, "tieng-anh")) {
    await page.goto("/vuon");
    await ghiKho(page, "tienDo", { ...tienDoMoi(beId), on });
    await page.goto(`/bai/${b.ma}/lam`);
    await expect(page.getByRole("img", { name: "Câu 1 trên 10" })).toBeVisible();
    const l = await doiLuot(page, (x) => x.maBai === b.ma);
    expect(l.cau.filter((c) => c.vai === "on").length, "phải có câu ôn thì phép thử mới có nghĩa").toBe(2);
    expect(cauCua(l).filter((c) => c.doc).map((c) => c.id), b.ma).toEqual([]);
    // Mục chỉ gồm câu nghe được để dành, không bị xoá khỏi lịch ôn
    expect(Object.keys((await docKho(page)).find((x) => x.beId === beId).on)).toEqual(expect.arrayContaining(mucNghe));
  }
});

test("trình duyệt không trả giọng nào: đợi rồi lập lượt không có câu nghe", async ({ page }) => {
  await giaGiong(page, []);
  await taoBe(page, 1);
  await page.goto("/bai/A1-01/lam");
  await expect(page.getByRole("img", { name: "Câu 1 trên 10" })).toBeVisible();
  expect(cauCua(await doiLuot(page, (x) => x.maBai === "A1-01")).filter((c) => c.doc)).toEqual([]);
  expect(await daDoc(page)).toEqual([]);
});

/** Góc phụ huynh, qua cổng chọn số */
async function vaoGoc(page: Page) {
  // Màn chọn bé không còn nút "Phụ huynh": đi trong web, không tải lại, để giữ phiên trong bộ nhớ
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?" })).toBeVisible();
  await diToi(page, "/phu-huynh");
  await moCong(page);
  await expect(page.getByRole("heading", { name: "Góc phụ huynh" })).toBeVisible();
}
const dongBao = (page: Page) => page.getByText("Máy chưa có giọng đọc Tiếng Anh, nên bài Tiếng Anh tạm bỏ câu nghe.");

for (const { may, giong, co } of [{ may: "không có giọng Anh", giong: [VIET], co: true }, { may: "giọng Anh chỉ có trên mạng", giong: [VIET, ANH_MANG], co: true }, { may: "có giọng Anh", giong: [VIET, ANH], co: false }])
  test(`Góc phụ huynh trên máy ${may}: ${co ? "có" : "không có"} dòng báo`, async ({ page }) => {
    await giaGiong(page, giong);
    await taoBe(page, 1);
    await vaoGoc(page);
    if (co) await expect(dongBao(page)).toBeVisible();
    else { await page.waitForTimeout(3000); /* quá hạn đợi giọng 2,5 giây vẫn không được báo */ await expect(dongBao(page)).toHaveCount(0); }
  });

test("giọng Anh nạp muộn: nút nghe bật lên, không báo thiếu giọng", async ({ page }) => {
  await giaGiong(page, [VIET], { sauMs: 800, them: [ANH] });
  await taoBe(page, 1);
  await moLuotSan(page, [CAU_KHAC.find((c) => c.maBai === "A1-02" && c.doc)!]);
  await expect(nut(page, "Nghe")).toBeEnabled();
  await expect(page.locator(".loi-nghe")).toHaveCount(0);
});

// ---------- (2) Máy có giọng Tiếng Anh ----------

/** Mọi chữ bé thấy hoặc trình đọc màn hình đọc trên trang */
const chuTrenTrang = (page: Page) => page.evaluate(() => [document.querySelector("main")!.innerText,
  ...[...document.querySelectorAll("main [aria-label], main [alt], main [title], main [placeholder]")].flatMap((e) => ["aria-label", "alt", "title", "placeholder"].map((a) => e.getAttribute(a) ?? ""))].join("\n"));
const lapTu = (chu: string, loi: string) => { const t = ` ${tachChu(chu).join(" ")} `; return t.includes(` ${tachChu(loi).join(" ")} `); };

for (const c of CAU_KHAC.filter((c) => c.maBai === "A1-02" && c.doc))
  test(`câu nghe ${c.id}: không hiện lời trước khi trả lời, "Hiện chữ" hiện được`, async ({ page }) => {
    const loi = c.doc!.loi;
    await giaGiong(page, [VIET, ANH]);
    await taoBe(page, 1);
    await moLuotSan(page, [c]);
    await expect(nut(page, "Nghe")).toBeEnabled();
    const loiHien = page.locator(".loi-nghe");
    await expect(loiHien).toHaveCount(0);
    expect(lapTu(await chuTrenTrang(page), loi), `lời "${loi}" lộ trên màn hình`).toBe(false);
    // Lớp 1 bật âm thanh: tự phát một lần bằng giọng Anh
    await expect.poll(async () => (await daDoc(page)).filter((l) => l.chu === loi && l.giong === "en-GB").length).toBeGreaterThan(0);
    await nut(page, "Nghe").click();
    await nut(page, "Nghe chậm").click();
    const [thuong, cham] = (await daDoc(page)).slice(-2);
    expect([thuong.chu, cham.chu]).toEqual([loi, loi]);
    expect(cham.toc).toBeLessThan(thuong.toc);
    // Trợ giúp cho bé nghe kém
    await nut(page, "Hiện chữ").click();
    await expect(loiHien).toHaveText(loi);
    await nut(page, "Ẩn chữ").click();
    await expect(loiHien).toHaveCount(0);
    // Sai một lần: gợi ý không được đọc hộ lời
    await dienTraLoi(page, c, false); await traLoi(page);
    await expect(page.getByText("Thử lại nhé")).toBeVisible();
    await expect(loiHien).toHaveCount(0);
    expect(lapTu(await chuTrenTrang(page), loi), `gợi ý làm lộ lời "${loi}"`).toBe(false);
    await dienTraLoi(page, c, true); await traLoi(page);
    await expect(loiHien).toHaveText(loi);
    await soatGiong(page);
  });

test("máy có giọng Anh: các lượt tự lập có câu nghe", async ({ page }) => {
  // Đối chứng cho phép thử máy không có giọng: cùng cách lập lượt, có giọng thì câu nghe phải xuất hiện
  test.setTimeout(180_000);
  await giaGiong(page, [VIET, ANH]);
  await taoBe(page, 1);
  let tong = 0;
  for (const b of baiCuaLop(1, "tieng-anh")) {
    await page.goto(`/bai/${b.ma}/lam`);
    await expect(page.getByRole("img", { name: "Câu 1 trên 10" })).toBeVisible();
    tong += cauCua(await doiLuot(page, (x) => x.maBai === b.ma)).filter((c) => c.doc).length;
  }
  expect(tong).toBeGreaterThan(0);
});

// ---------- Gõ nhầm bộ gõ tiếng Việt ----------

for (const c of ["A3", "A4", "A5"].map((l) => CAU_KHAC.find((c) => c.dang === "dien-tu" && c.maBai.startsWith(l))!))
  test(`điền từ ${c.id}: gõ chữ có dấu thì không chấm, chỉ nhắc đổi bàn phím`, async ({ page }) => {
    await giaGiong(page, [VIET, ANH]);
    await taoBe(page, Number(c.maBai[1]));
    await moLuotSan(page, [c]);
    const o = page.getByRole("textbox", { name: "Gõ từ tiếng Anh" }), nhac = page.getByText("Con đổi bàn phím sang tiếng Anh nhé.");
    await o.fill("côking");
    await expect(nhac).toBeVisible();
    await expect(o).toHaveAccessibleDescription(/Con đổi bàn phím sang tiếng Anh nhé\./);
    await expect(nut(page, "Trả lời")).toBeDisabled();
    await o.press("Enter");
    await page.waitForTimeout(500); // đủ để một lần chấm nhầm kịp ghi xuống kho
    await expect(page.getByText("Thử lại nhé")).toHaveCount(0);
    expect(await docKho(page, "traLoi")).toEqual([]);
    expect((await docLuot(page))!.daSai).toBe(0);
    await o.fill(String(c.dapAn));
    await expect(nhac).toHaveCount(0);
    await o.press("Enter");
    await expect(page.getByText("Đúng rồi!")).toBeVisible();
  });

test("Kết quả bài Tiếng Anh lớp 3 không có nút đọc kết quả", async ({ page }) => {
  await giaGiong(page, [VIET, ANH]);
  await taoBe(page, 3);
  const c = CAU_KHAC.find((c) => c.dang === "dien-tu" && c.maBai.startsWith("A3"))!;
  await moLuotSan(page, [c]);
  await page.getByRole("textbox", { name: "Gõ từ tiếng Anh" }).fill(String(c.dapAn));
  await nut(page, "Trả lời").click();
  await expect(page.getByText("Đúng rồi!")).toBeVisible();
  await choQua(page);
  await nut(page, "Xem kết quả").click();
  await expect(page.getByRole("heading", { name: "Đúng 1 trên 1 câu" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Đọc/ })).toHaveCount(0);
});

// ---------- (3) Trọn năm bước rồi 10 câu ----------

async function tabToi(page: Page, dich: Locator) {
  await expect(dich).toBeEnabled();
  for (let i = 0; i < 80; i++) {
    if (await dich.evaluate((e) => e === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`Không Tab tới được ${dich}`);
}
const bamPhim = async (page: Page, dich: Locator) => { await tabToi(page, dich); await page.keyboard.press("Enter"); };
/** Nhóm radio: Tab vào nhóm rồi đi bằng mũi tên */
async function chonRadio(page: Page, dich: Locator) {
  for (let i = 0; i < 80 && !(await page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.type === "radio")); i++) await page.keyboard.press("Tab");
  for (let i = 0; i < 8; i++) {
    if (await dich.evaluate((e) => e === document.activeElement)) { await page.keyboard.press("Space"); return void (await expect(dich).toBeChecked()); }
    await page.keyboard.press("ArrowDown");
  }
  throw new Error(`Không chọn được ${dich} bằng mũi tên`);
}
type Cach = "cham" | "phim";
const bamCach = (page: Page, cach: Cach, dich: Locator) => (cach === "cham" ? dich.click() : bamPhim(page, dich));
const thoat = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s*");

/** Bước 2: thấy từ, chọn đúng hình của từ đó */
async function lamBuocChonHinh(page: Page, ma: string, cach: Cach) {
  const ds = BAI[ma].tiengAnh!.tu.filter((t) => t.tranh);
  expect(ds.length, "bài lớp 1 phải có hình để chọn").toBeGreaterThanOrEqual(3);
  for (const [i, t] of ds.entries()) {
    const vung = page.getByRole("region", { name: `Từ ${i + 1} trên ${ds.length}` });
    await expect(vung.getByText(t.en, { exact: true }).first()).toBeVisible();
    const tiep = nut(page, i === ds.length - 1 ? "Tiếp" : "Từ tiếp");
    await expect(tiep).toBeDisabled();
    const nhom = vung.getByRole("group", { name: "Chọn hình đúng" });
    await expect(nhom.getByRole("button")).toHaveCount(3);
    await bamCach(page, cach, nhom.getByRole("button", { name: TEN_TRANH[t.tranh!], exact: true }));
    await expect(vung.getByText(`Đúng rồi! ${t.en} là ${t.vi}.`)).toBeVisible();
    if (cach === "phim") await expect(tiep, "chọn đúng thì tiêu điểm sang nút kế").toBeFocused();
    await bamCach(page, cach, tiep);
  }
}

const nhanChon = (c: CauHoi, x: string) => (c.hinhLuaChon && Object.hasOwn(c.hinhLuaChon, x) ? TEN_TRANH[c.hinhLuaChon[x]] : x);

for (const { ten, cach, ma } of [{ ten: "chỉ bằng bàn phím", cach: "phim" as const, ma: "A1-01" }, { ten: "bằng chạm", cach: "cham" as const, ma: "A1-05" }])
  test(`lớp 1, ${ma}: đi trọn 5 bước và làm 10 câu ${ten}`, async ({ page }) => {
    test.setTimeout(240_000); // Tab qua từng phần tử của năm bước và 10 câu
    const loiTrang: string[] = []; page.on("pageerror", (e) => loiTrang.push(e.message));
    const t = BAI[ma].tiengAnh!;
    await giaGiong(page, [VIET, ANH]);
    if (cach === "phim") {
      await page.goto("/be-moi");
      await tabToi(page, page.getByRole("group", { name: "Con học lớp mấy?" }).getByRole("radio").first());
      await page.keyboard.press("Space");
      await bamPhim(page, nut(page, "Vào vườn"));
      await page.waitForURL(/\/vuon/);
      await bamPhim(page, page.getByRole("group", { name: "Chọn môn" }).getByRole("button", { name: "Tiếng Anh", exact: true }));
      await expect(page.locator("button.luong").first()).toBeVisible();
      for (let n = await page.locator("button.luong").count(); n > 0; n--) await bamPhim(page, page.locator('button.luong[aria-expanded="false"]').first());
      // Kế hoạch hôm nay cũng có liên kết tới bài này: tìm trong danh sách chủ đề
      await bamPhim(page, page.getByRole("region", { name: "Các chủ đề" }).getByRole("link", { name: new RegExp(`^${thoat(BAI[ma].ten)}`) }));
    } else {
      await taoBe(page, 1);
      await page.goto(`/bai/${ma}`);
    }

    await buocAnh(page, 1);
    await expect(page.getByRole("heading", { level: 1, name: "Nghe và nhìn từ mới" })).toBeVisible();
    for (const tu of t.tu) {
      await bamCach(page, cach, page.getByRole("button", { name: new RegExp(`^${thoat(tu.en)}\\s*${thoat(tu.vi)}$`) }));
      expect((await daDoc(page)).at(-1)).toMatchObject({ chu: tu.en, giong: "en-GB" });
    }
    await bamCach(page, cach, nut(page, "Tiếp"));
    await buocAnh(page, 2);
    await lamBuocChonHinh(page, ma, cach);
    await buocAnh(page, 3);
    for (const [i, m] of t.mau.entries()) {
      await expect(page.getByText(m.en, { exact: true })).toBeVisible();
      await bamCach(page, cach, nut(page, "Nghe").nth(i));
      expect((await daDoc(page)).at(-1)).toMatchObject({ chu: m.en, giong: "en-GB" });
    }
    await bamCach(page, cach, nut(page, "Tiếp"));
    await buocAnh(page, 4);
    await bamCach(page, cach, nut(page, "Vào luyện tập"));

    for (let i = 0; i < 10; i++) {
      const c = dungCauO(await doiLuot(page, (l) => l.maBai === ma && l.viTri === i));
      await expect(page.getByRole("img", { name: `Câu ${i + 1} trên 10` })).toBeVisible();
      for (const dong of c.de.split("\n")) await expect(page.getByRole("heading", { level: 1 })).toContainText(dong);
      if (cach === "cham") await dienTraLoi(page, c, true);
      else if (c.dang === "chon") await chonRadio(page, page.getByRole("radio", { name: nhanChon(c, c.dapAn), exact: true }));
      else if (c.dang === "noi") for (const [k, x] of c.dapAn.entries()) {
        await bamPhim(page, page.getByRole("button", { name: `${c.veTrai[k]}, chưa nối`, exact: true }));
        await bamPhim(page, page.getByRole("button", { name: `Nối với ${nhanChon(c, x)}`, exact: true }));
      }
      else throw new Error(`Bài lớp 1 chỉ có chọn và nối, gặp ${c.dang} ở ${c.id}`);
      await bamCach(page, cach, nut(page, "Trả lời"));
      await expect(page.getByText("Đúng rồi!")).toBeVisible();
      await choQua(page);
      const tiep = nut(page, i === 9 ? "Xem kết quả" : "Câu tiếp");
      if (cach === "phim") { await expect(tiep).toBeFocused(); await page.keyboard.press("Enter"); } else await tiep.click();
    }
    await expect(page.getByRole("heading", { name: "Đúng 10 trên 10 câu" })).toBeVisible();
    // Lớp 1: phản hồi và kết quả được đọc bằng giọng Việt
    expect((await daDoc(page)).filter((l) => l.chu === "Đúng rồi!" && l.giong === "vi-VN").length).toBeGreaterThanOrEqual(10);
    await bamCach(page, cach, nut(page, "Đọc kết quả"));
    expect((await daDoc(page)).at(-1)).toMatchObject({ giong: "vi-VN", chu: expect.stringContaining("Đúng 10 trên 10 câu") });
    await bamCach(page, cach, page.getByRole("link", { name: "Nói theo", exact: true }));
    await buocAnh(page, 5);
    const ds = [...t.tu, ...t.mau];
    for (const [i, x] of ds.entries()) {
      await expect(page.getByRole("region", { name: `Câu ${i + 1} trên ${ds.length}` })).toContainText(x.en);
      await bamCach(page, cach, nut(page, "Nghe lại"));
      const thuong = (await daDoc(page)).at(-1)!;
      expect(thuong).toMatchObject({ chu: x.en, giong: "en-GB" });
      // Bước 5 chỉ có một nút nghe thường ("Nghe lại") và một nút chậm
      await expect(nut(page, "Nghe")).toHaveCount(0);
      await bamCach(page, cach, nut(page, "Nghe chậm"));
      const cham = (await daDoc(page)).at(-1)!;
      expect(cham).toMatchObject({ chu: x.en, giong: "en-GB" });
      expect(cham.toc).toBeLessThan(thuong.toc);
      await bamCach(page, cach, nut(page, "Nói được"));
    }
    await expect(page.getByText("Con đã nói theo hết bài!")).toBeVisible();
    await bamCach(page, cach, page.locator("a.nut.chinh", { hasText: "Về vườn" })); // nút × góc trên cũng tên "Về vườn", nên chọn nút chính
    await expect(page.getByRole("heading", { name: "Vườn Tiếng Anh lớp 1" })).toBeVisible();
    await soatGiong(page);
    expect(loiTrang).toEqual([]);
  });

// ---------- (4) Tràn ngang ----------

/**
 * Chữ số trong tranh: khung chữ của trình duyệt cao hơn nét chữ (tính cả phần dấu phía trên), nên phép đo của timTran báo nhầm.
 * Ở đây đo đúng phần mực của chữ rồi so với khung hình.
 */
const chuRaNgoaiTranh = (page: Page) => page.evaluate(() => {
  const but = document.createElement("canvas").getContext("2d")!;
  return [...document.querySelectorAll<SVGTextElement>("main svg.tranh-tu text")].flatMap((t) => {
    const k = t.ownerSVGElement!.getBoundingClientRect(), r = t.getBoundingClientRect(), m = t.getScreenCTM();
    if (!k.width || !m) return [];
    const kieu = getComputedStyle(t);
    but.font = `${kieu.fontWeight} 100px ${kieu.fontFamily}`;
    const muc = but.measureText(t.textContent!), co = (parseFloat(kieu.fontSize) / 100) * m.d, goc = m.f + Number(t.getAttribute("y") ?? 0) * m.d;
    const tren = goc - muc.actualBoundingBoxAscent * co, duoi = goc + muc.actualBoundingBoxDescent * co;
    return r.left < k.left - 2 || r.right > k.right + 2 || tren < k.top - 1 || duoi > k.bottom + 1 ? [`chữ trong tranh ra ngoài hình: “${t.textContent}”`] : [];
  });
});
const soatManHinh = async (page: Page) => [...(await timTran(page)).filter((l) => !l.startsWith("chữ ra ngoài hình: text.")), ...await chuRaNgoaiTranh(page)];

const CO_MAN = [{ width: 360, height: 740 }, { width: 768, height: 1024 }, { width: 1280, height: 800 }];
const chuCua = (c: CauHoi) => JSON.stringify([c.de, "luaChon" in c ? c.luaChon : "", "veTrai" in c ? c.veTrai : "", c.giaiThich]).length;

for (const b of baiCuaLop(1, "tieng-anh")) test(`không tràn ngang ở 360, 768, 1280px: ${b.ma}`, async ({ page }) => {
  test.setTimeout(300_000); // một bài có hơn chục màn hình, mỗi màn soát ba cỡ
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize(CO_MAN[0]);
  const loi: string[] = [], soat = async (o: string) => {
    for (const co of CO_MAN) {
      await page.setViewportSize(co);
      await page.evaluate(() => document.fonts.ready);
      loi.push(...(await soatManHinh(page)).map((l) => `${co.width}px ${o}: ${l}`));
    }
    await page.setViewportSize(CO_MAN[0]);
  };
  const t = b.tiengAnh!;
  await giaGiong(page, [VIET, ANH]);
  await taoBe(page, 1);
  await page.goto(`/bai/${b.ma}`);
  await buocAnh(page, 1); await soat("bước 1");
  await nut(page, "Tiếp").click();
  await buocAnh(page, 2);
  const tu = t.tu.filter((x) => x.tranh);
  for (const [i, x] of tu.entries()) {
    await soat(`bước 2 từ ${x.en}`);
    await page.getByRole("button", { name: TEN_TRANH[x.tranh!], exact: true }).click();
    await soat(`bước 2 từ ${x.en} đã đúng`);
    await nut(page, i === tu.length - 1 ? "Tiếp" : "Từ tiếp").click();
  }
  await buocAnh(page, 3); await soat("bước 3");
  await page.getByText("Ghi nhớ", { exact: true }).click(); await soat("bước 3 mở ghi nhớ");
  await nut(page, "Tiếp").click();
  await buocAnh(page, 4); await soat("bước 4");
  await nut(page, "Nói theo").click();
  await buocAnh(page, 5);
  for (let i = 0; i < t.tu.length + t.mau.length; i++) { await soat(`bước 5 câu ${i + 1}`); await nut(page, "Nói được").click(); }
  await soat("bước 5 xong");
  // Mỗi mẫu câu lấy câu nhiều chữ nhất, soát lúc đang làm và lúc xem lời giải
  const daiNhat = new Map<string, CauHoi>();
  for (const c of CAU_KHAC.filter((c) => c.maBai === b.ma)) {
    const cu = daiNhat.get(c.mau);
    if (!cu || chuCua(c) > chuCua(cu)) daiNhat.set(c.mau, c);
  }
  for (const c of daiNhat.values()) for (const daSai of [0, 2]) {
    await moLuotSan(page, [c], daSai);
    if (daSai) await expect(page.getByText("Cùng xem cách làm")).toBeVisible();
    await soat(`${c.id}${daSai ? " lời giải" : ""}`);
  }
  expect(loi).toEqual([]);
});

/** Hình loa ở góc thẻ từ không được đè lên chữ. Đo đúng vùng chữ, không đo cả khung. */
for (const lop of [1, 2, 3, 4, 5] as const) test(`thẻ từ lớp ${lop}: hình loa không che từ tiếng Anh ở 360, 390, 1280px`, async ({ page }) => {
  await giaGiong(page, [VIET, ANH]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await taoBe(page, lop);
  const loi: string[] = [];
  for (const b of baiCuaLop(lop, "tieng-anh")) {
    await page.goto(`/bai/${b.ma}`);
    await buocAnh(page, 1);
    await expect(page.getByText(b.ten, { exact: true }).first()).toBeVisible();
    for (const width of [360, 390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      await page.evaluate(() => document.fonts.ready);
      loi.push(...await page.evaluate(([ma, rong]) => [...document.querySelectorAll("main li button")].flatMap((nut) => {
        const chu = nut.querySelector("b"), loa = nut.querySelector("i[aria-hidden]");
        if (!chu || !loa) return [];
        const vung = document.createRange(); vung.selectNodeContents(chu);
        const k = loa.getBoundingClientRect();
        return [...vung.getClientRects()].some((r) => Math.min(r.right, k.right) - Math.max(r.left, k.left) > 2 && Math.min(r.bottom, k.bottom) - Math.max(r.top, k.top) > 2) ? [`${rong}px ${ma}: “${chu.textContent}”`] : [];
      }), [b.ma, width] as const));
    }
  }
  expect(loi).toEqual([]);
});

// ---------- (5) Phiếu bài tập ----------

async function moPhieu(page: Page) {
  await taoBe(page, 1, "Bi");
  await vaoGoc(page);
  await page.getByRole("link", { name: "In phiếu bài tập" }).click();
  await page.getByText("Tiếng Anh", { exact: true }).click();
}
const oBai = (page: Page, ma: string) => page.getByRole("checkbox", { name: new RegExp(`^${thoat(BAI[ma].ten)}`) });
const phieuBt = (page: Page) => page.getByRole("article", { name: "Phiếu bài tập" });

test("phiếu lớp 1: A1-02 (màu) không chọn được và nói rõ lí do, không tạo ra phiếu trống", async ({ page }) => {
  await moPhieu(page);
  await expect(oBai(page, "A1-02")).toBeDisabled();
  await expect(oBai(page, "A1-02")).toHaveAccessibleName(/không in được/);
  await expect(page.getByText(/bài cần nghe hoặc nhìn màu nên không in được/)).toBeVisible();
  await expect(nut(page, "Tạo phiếu")).toBeDisabled();
  await expect(phieuBt(page)).toHaveCount(0);
  await expect(nut(page, "In phiếu")).toHaveCount(0);
});

for (let lan = 0; lan < 3; lan++) test(`phiếu lớp 1 Tiếng Anh, chọn cả môn (lần ${lan + 1}): câu nào cũng làm được trên giấy, không trang trống`, async ({ page }) => {
  await moPhieu(page);
  await page.getByRole("button", { name: /^Chọn cả \d+ bài Tiếng Anh$/ }).click();
  await expect(oBai(page, "A1-02")).not.toBeChecked();
  await page.getByRole("group", { name: "Số câu" }).getByRole("radio", { name: "30", exact: true }).check();
  await nut(page, "Tạo phiếu").click();
  await expect(phieuBt(page).getByRole("heading", { name: /^Câu \d+\.$/ })).toHaveCount(30);
  await page.setViewportSize({ width: 688, height: 1000 });
  await page.emulateMedia({ media: "print" });
  await page.evaluate(() => document.fonts.ready);
  const hong = await phieuBt(page).evaluate((a) => [...a.querySelectorAll("h3")].filter((h) => /^Câu \d+\.$/.test(h.textContent!)).flatMap((h) => {
    const cau = h.parentElement!, chu = cau.innerText, loi: string[] = [];
    if (/\bNghe\b|em nghe/i.test(chu)) loi.push(`${h.textContent} là câu nghe: ${chu}`);
    // Ô chọn nào cũng phải có chữ hoặc hình có kích thước
    for (const li of cau.querySelectorAll("li")) {
      const hinh = li.querySelector("svg")?.getBoundingClientRect();
      if (!li.innerText.replace(/^[A-H]\./, "").trim() && !(hinh && hinh.width > 20 && hinh.height > 20)) loi.push(`${h.textContent} có ô trống: ${chu}`);
    }
    if (cau.getBoundingClientRect().height < 40) loi.push(`${h.textContent} không có nội dung`);
    return loi;
  }));
  expect(hong).toEqual([]);
  const pdf = (await page.pdf({ preferCSSPageSize: true, printBackground: true })).toString("latin1");
  const soTrang = pdf.match(/\/Type\s*\/Page\b/g)!.length;
  // A4 lề 14mm in được khoảng 1017px. Nhiều hơn chiều cao nội dung cộng hai trang dư ngắt trang là có trang trống.
  const cao = await page.evaluate(() => [...document.querySelectorAll("article")].map((a) => a.getBoundingClientRect().height));
  expect(soTrang).toBeGreaterThanOrEqual(2);
  expect(soTrang).toBeLessThanOrEqual(cao.reduce((n, h) => n + Math.ceil(h / 1017), 0) + 2);
});
