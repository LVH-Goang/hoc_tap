// Chặng 4 (C9b, C10): 10 trò chơi bằng chạm và bằng bàn phím, 5 công cụ, đề kiểm tra 5 lớp, đổi đồ bằng sao.
// Đáp án tính từ chữ và hình bé thấy trên màn hình, không lấy hàm tính của web.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { kiemTraCau } from "../scripts/kiem-tra/kiem-cau";
import type { CauHoi, Lop } from "../src/kieu";
import { tienDoMoi } from "../src/luu-tru/kieu-luu";
import { dungCau } from "../src/luyen-tap/luot";
import xepCau from "../src/tro-choi/xep-cau.json" with { type: "json" };
import { dienTraLoi, docCaiDat, docKho, ghiKho, nutHoSo, taoBe, timTran, vaoGocCuaEm } from "./chung";

type Cach = "chạm" | "bàn phím";

/** Chạm: tap thật. Bàn phím: Tab tới đúng nút rồi Enter, không bấm chuột lần nào. */
async function bam(page: Page, o: Locator, cach: Cach) {
  await expect(o).toBeVisible();
  if (cach === "chạm") return o.tap();
  for (let i = 0; i < 80; i++) {
    if (await o.evaluate((e) => e === document.activeElement)) return page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
  }
  throw new Error(`Không Tab tới được nút ${o}`);
}
const nut = (page: Page, ten: string | RegExp) => page.getByRole("button", { name: ten, exact: typeof ten === "string" });
const gon = (s: string) => s.replace(/\s+/g, " ").trim();
/** Tính một biểu thức như bé đọc: "24 : 6", "3 + 2", "12 000" */
function tinh(s: string): number {
  const x = s.replace(/\s/g, "").replace(/×/g, "*").replace(/:/g, "/").replace(/−/g, "-").replace(/,/g, ".");
  if (!/^[\d.+\-*/()]+$/.test(x)) throw new Error(`Không đọc được biểu thức "${s}"`);
  return Function(`"use strict"; return (${x})`)() as number;
}
const soTrong = (s: string) => Number(s.replace(/\D/g, ""));

/** Từ chuyến/bông/câu thứ hai, lời nhắc "Thử lại" không còn: chờ nút tiếp hiện ra rồi mới bấm */
async function tiep(page: Page, ten: string | RegExp, cach: Cach) {
  const o = nut(page, ten);
  await expect(o).toBeVisible();
  await page.waitForTimeout(400); // các trò chặn bấm đúp trong 350 ms đầu
  await bam(page, o, cach);
}

/* ---------- Mười trò: mỗi trò chơi trọn một ván, cố ý sai một lần ở đầu để soát cả chấm đúng lẫn chấm sai ---------- */
type Choi = (page: Page, cach: Cach) => Promise<void>;

const sieuThi: Choi = async (page, cach) => {
  await bam(page, nut(page, "Mở cửa hàng"), cach);
  for (let k = 1; k <= 5; k++) {
    await expect(page.getByText(`Khách ${k}/5`)).toBeVisible();
    const can = (await page.getByRole("list", { name: "Khách muốn mua" }).locator("li span").allInnerTexts()).map(gon).filter((x) => x && x !== "đã lấy");
    const ke = page.getByRole("button", { pressed: false }).filter({ hasText: /đồng|xu/ });
    const gia: Record<string, number> = {};
    for (const ten of can) {
      const o = page.getByRole("button", { name: new RegExp(`^${ten} [\\d\\s]+(đồng|xu)$`) });
      gia[ten] = soTrong(await o.innerText());
      await bam(page, o, cach);
    }
    expect(await ke.count()).toBe(6 - can.length);
    const dua = page.getByText(/^Tôi đưa/);
    await bam(page, nut(page, "Ra quầy tính tiền"), cach);
    const thoi = await page.getByRole("heading", { name: "Trả lại tiền thừa" }).or(page.getByRole("heading", { name: "Đặt đủ tiền hàng vào khay" })).innerText();
    const tong = Object.values(gia).reduce((a, b) => a + b, 0);
    let conLai = thoi.startsWith("Trả lại") ? soTrong(await dua.innerText()) - tong : tong;
    const to = (await page.getByRole("group", { name: /^Ví tiền/ }).getByRole("button").allInnerTexts()).map(soTrong).sort((a, b) => b - a);
    const traNut = nut(page, thoi.startsWith("Trả lại") ? "Thối tiền" : "Trả tiền");
    if (k === 1) { // trả sai một lần: thừa thêm tờ nhỏ nhất
      await bam(page, page.getByRole("button", { name: new RegExp(`^Thêm ${to.at(-1)!.toLocaleString("vi-VN").replace(/\./g, "\\s")}\\s(đồng|xu)$`) }), cach);
      conLai += 0;
    }
    for (const t of to) while (conLai >= t) {
      await bam(page, page.getByRole("button", { name: new RegExp(`^Thêm ${String(t).replace(/\B(?=(\d{3})+$)/g, "\\s")}\\s(đồng|xu)$`) }), cach);
      conLai -= t;
    }
    if (k === 1) {
      await bam(page, traNut, cach);
      await expect(page.getByText("Thử lại nhé")).toBeVisible();
      await bam(page, page.getByRole("button", { name: /^Bỏ .* ra khỏi khay$/ }).first(), cach); // lấy lại tờ thừa bỏ vào đầu tiên
    }
    await bam(page, traNut, cach);
    await expect(page.getByText("Đúng rồi!")).toBeVisible();
    await tiep(page, k === 5 ? "Đóng cửa hàng" : "Khách tiếp theo", cach);
  }
  await expect(page.getByText("Con tính đúng ngay 4/5 lượt khách")).toBeVisible();
};

const duaBangNhan: Choi = async (page, cach) => {
  await bam(page, nut(page, "Bắt đầu đua"), cach);
  for (let k = 1; k <= 20; k++) {
    await expect(page.getByText(`Câu ${k}/20`)).toBeVisible();
    const de = await page.getByRole("heading", { level: 2 }).innerText();
    const dung = tinh(de.replace(/=\s*\?/, ""));
    const go = String(k === 1 ? dung + 1 : dung);
    const o = page.getByLabel("Nhập đáp án");
    if (cach === "bàn phím") { await expect(o).toBeFocused(); await page.keyboard.type(go); await page.keyboard.press("Enter"); }
    else { for (const c of go) await nut(page, c).tap(); await nut(page, "Trả lời").tap(); }
  }
  await expect(page.getByText(/Đúng 19\/20 câu/)).toBeVisible();
};

/** Giá trị phần đã tô của một hình, đọc từ mô tả của từng hình vẽ */
const giaTriHinh = (o: Locator) => o.evaluate((e) => [...e.querySelectorAll('[role="img"][aria-label*="phần bằng nhau"]')]
  .reduce((t, x) => { const k = /chia (\d+) phần bằng nhau, tô màu (\d+) phần/.exec(x.getAttribute("aria-label")!)!; return t + Number(k[2]) / Number(k[1]); }, 0));
/** Giá trị ghi trên thẻ: số nguyên đứng trước (nếu là hỗn số) cộng phân số */
const giaTriThe = (o: Locator) => o.evaluate((e) => {
  const p = e.querySelector('[role="img"][aria-label*=" phần "]')!;
  const [t, m] = p.getAttribute("aria-label")!.split(" phần ").map(Number);
  return Number((e.textContent ?? "").replace(p.textContent ?? "", "").trim() || 0) + t / m;
});
const ghepPhanSo: Choi = async (page, cach) => {
  for (let v = 1; v <= 3; v++) {
    await expect(page.getByText(`Vòng ${v}/3`)).toBeVisible();
    const hinh = page.getByRole("list", { name: "Các hình" }).getByRole("button");
    const the = page.getByRole("list", { name: "Các thẻ phân số" }).getByRole("button");
    await expect(hinh).toHaveCount(4);
    const tri: number[] = [];
    for (let j = 0; j < 4; j++) tri.push(await giaTriThe(the.nth(j)));
    for (let i = 0; i < 4; i++) {
      const g = await giaTriHinh(hinh.nth(i));
      const khop = tri.flatMap((x, j) => (Math.abs(x - g) < 1e-9 ? [j] : []));
      expect(khop, `hình ${i + 1} vòng ${v} phải khớp đúng một thẻ`).toHaveLength(1);
      if (v === 1 && i === 0) {
        await bam(page, hinh.nth(i), cach); await bam(page, the.nth((khop[0] + 1) % 4), cach);
        await expect(page.getByText("Thử lại nhé")).toBeVisible();
      }
      await bam(page, hinh.nth(i), cach); await bam(page, the.nth(khop[0]), cach);
      await expect(hinh.nth(i)).toBeDisabled();
    }
    await tiep(page, v === 3 ? "Xem kết quả" : "Vòng tiếp", cach);
  }
  await expect(page.getByText(/11 \/ 12 hình ghép đúng ngay lần đầu/)).toBeVisible();
};

const sanChinhTa: Choi = async (page, cach) => {
  let dungNgay = 0;
  for (let k = 1; k <= 10; k++) {
    await expect(page.getByText(`Câu ${k}/10`)).toBeVisible();
    // Không tính được đáp án chính tả từ màn hình: chọn lần lượt tới khi trò khoá câu lại
    const chon = page.getByRole("list").last().getByRole("button");
    const xongCau = nut(page, k === 10 ? "Xem kết quả" : "Câu tiếp");
    for (let i = 0; !(await xongCau.isVisible()); i++) {
      await bam(page, chon.nth(i), cach);
      await expect(xongCau.or(page.getByText("Thử lại nhé"))).toBeVisible();
      if (i === 0 && await page.getByText("Đúng rồi!").isVisible()) dungNgay++;
    }
    await expect(chon.filter({ hasText: /Đúng/ })).toHaveCount(1); // luôn chỉ ra đúng một cách viết đúng
    await tiep(page, k === 10 ? "Xem kết quả" : "Câu tiếp", cach);
  }
  await expect(page.getByText(new RegExp(`^${dungNgay} / 10 câu chọn đúng ngay lần đầu$`))).toBeVisible();
};

const haiQua: Choi = async (page, cach) => {
  await bam(page, nut(page, "Ra vườn hái quả"), cach);
  for (let k = 1; k <= 10; k++) {
    await expect(page.getByText(`Quả ${k}/10`)).toBeVisible();
    const de = await page.getByRole("heading", { level: 2 }).innerText();
    const dung = tinh(de.split("=")[0]);
    const qua = page.getByRole("list", { name: "Quả trên cây" }).getByRole("button");
    const so = (await qua.allInnerTexts()).map(soTrong);
    expect(so.filter((x) => x === dung), `"${de}" phải có đúng một quả mang ${dung}, đang có ${so}`).toHaveLength(1);
    if (k === 1) { await bam(page, qua.nth(so.findIndex((x) => x !== dung)), cach); await expect(page.getByText("Thử lại nhé")).toBeVisible(); }
    await bam(page, qua.nth(so.indexOf(dung)), cach);
    await expect(page.getByText("Đúng rồi!")).toBeVisible();
    await tiep(page, k === 10 ? "Xem giỏ quả" : "Quả tiếp theo", cach);
  }
  await expect(page.getByText("Con hái đúng ngay 9/10 quả")).toBeVisible();
};

const latThe: Choi = async (page, cach) => {
  await bam(page, nut(page, "Chia thẻ"), cach);
  const the = page.getByRole("list", { name: "Các thẻ" }).getByRole("button");
  await expect(the.first()).toBeVisible();
  const n = await the.count(), biet: { loai: string; tri: number }[] = [];
  const xong = async (i: number) => (await the.nth(i).getAttribute("aria-disabled")) === "true";
  // Vòng một: lật lần lượt để biết mặt thẻ
  for (let i = 0; i < n; i++) {
    if (!(await xong(i))) await bam(page, the.nth(i), cach);
    const nhan = (await the.nth(i).getAttribute("aria-label"))!.replace(/, đã thành cặp$/, "");
    const k = /^(Phép tính|Kết quả) (.+)$/.exec(nhan);
    if (!k) throw new Error(`Thẻ ${i + 1} lật lên mà nhãn là "${nhan}"`);
    biet[i] = { loai: k[1], tri: tinh(k[2]) };
  }
  // Vòng hai: ghép theo giá trị tính được
  for (let i = 0; i < n; i++) {
    if (biet[i].loai !== "Phép tính" || await xong(i)) continue;
    const j = biet.findIndex((x) => x.loai === "Kết quả" && x.tri === biet[i].tri);
    await bam(page, the.nth(i), cach); await bam(page, the.nth(j), cach);
    await expect(the.nth(i)).toHaveAttribute("aria-label", /đã thành cặp/);
  }
  await tiep(page, "Ngắm vườn hoa", cach);
  await expect(page.getByText(new RegExp(`Con tìm được ${n / 2}/${n / 2} cặp`))).toBeVisible();
};

const doanTau: Choi = async (page, cach) => {
  await bam(page, nut(page, "Lên tàu"), cach);
  for (let k = 1; k <= 5; k++) {
    await expect(page.getByText(`Chuyến ${k}/5`)).toBeVisible();
    const chieu = await page.getByRole("heading", { level: 2 }).innerText();
    expect(["Từ bé đến lớn", "Từ lớn đến bé"]).toContain(chieu);
    const ga = page.getByRole("group", { name: /^Sân ga/ }).getByRole("button");
    const so = (await ga.allInnerTexts()).map(gon);
    const xep = [...so].sort((a, b) => (chieu === "Từ bé đến lớn" ? tinh(a) - tinh(b) : tinh(b) - tinh(a)));
    const noi = async (ds: string[]) => { for (const x of ds) await bam(page, ga.filter({ hasText: new RegExp(`^${x}$`) }), cach); await bam(page, nut(page, "Cho tàu chạy"), cach); };
    if (k === 1) {
      await noi([...xep].reverse());
      await expect(page.getByText("Thử lại nhé")).toBeVisible();
      const toa = page.getByRole("button", { name: /Bấm để tháo ra$/ });
      while (await toa.count()) await bam(page, toa.first(), cach);
    }
    await noi(xep);
    await expect(page.getByText("Đúng rồi!")).toBeVisible();
    await tiep(page, k === 5 ? "Về ga" : "Chuyến tiếp theo", cach);
  }
  await expect(page.getByText("Con xếp đúng ngay 4/5 chuyến")).toBeVisible();
};

const ongTimHoa: Choi = async (page, cach) => {
  await bam(page, nut(page, "Thả ong"), cach);
  for (let k = 1; k <= 8; k++) {
    await expect(page.getByRole("list", { name: `Bông ${k} trong 8` })).toBeAttached();
    const hoa = page.getByRole("group", { name: "Chọn bông hoa mang dấu đúng" });
    await expect(hoa).toBeVisible();
    // Hai vế đứng quanh ô "?"
    const [trai, phai] = await page.getByText("?", { exact: true }).evaluate((o) => [o.previousElementSibling!.textContent!, o.nextElementSibling!.textContent!]);
    const a = tinh(trai), b = tinh(phai), dung = a > b ? "lớn hơn" : a < b ? "bé hơn" : "bằng";
    const dau = (t: string) => hoa.getByRole("button", { name: new RegExp(`^Dấu ${t}`) });
    if (k === 1) { await bam(page, dau(dung === "bằng" ? "lớn hơn" : "bằng"), cach); await expect(page.getByText("Thử lại nhé")).toBeVisible(); }
    await bam(page, dau(dung), cach);
    await expect(page.getByText("Đúng rồi!")).toBeVisible();
    await tiep(page, k === 8 ? "Về tổ" : "Bông tiếp theo", cach);
  }
  await expect(page.getByText("Con chọn đúng ngay 7/8 bông")).toBeVisible();
};

const xep: Choi = async (page, cach) => {
  for (let k = 1; k <= 8; k++) {
    await expect(page.getByText(`Câu ${k}/8`)).toBeVisible();
    const kho = page.getByRole("list", { name: "Các tiếng để chọn" }).getByRole("button");
    const tieng = (await kho.allInnerTexts()).map(gon);
    const bo = (ds: string[]) => [...ds].sort().join("|");
    const cau = xepCau.cau.filter((c) => c.lop === 1 && bo(c.cau.split(" ")) === bo(tieng));
    expect(cau.length, `bộ tiếng ${tieng} phải là của một câu lớp 1`).toBeGreaterThan(0);
    const dung = cau[0].cau.split(" ");
    const dat = async (ds: string[]) => {
      for (const t of ds) await bam(page, page.getByRole("list", { name: "Các tiếng để chọn" }).locator("button:not([aria-disabled])").filter({ hasText: new RegExp(`^${t.replace(/[.?!]/g, "\\$&")}$`) }).first(), cach);
      await bam(page, nut(page, "Xong rồi"), cach);
    };
    if (k === 1) {
      await dat([...dung].reverse());
      await expect(page.getByText("Thử lại nhé")).toBeVisible();
      const conSan = (await page.getByRole("list", { name: "Câu của con" }).getByRole("button").allInnerTexts()).length;
      await dat(dung.slice(conSan));
    } else await dat(dung);
    await expect(page.getByText("Đúng rồi!")).toBeVisible();
    await tiep(page, k === 8 ? "Xem kết quả" : "Câu tiếp", cach);
  }
  await expect(page.getByText("7 / 8 câu xếp đúng ngay lần đầu")).toBeVisible();
};

/** Bảng nghĩa viết riêng cho test, để soát hình và đáp án của trò khớp nhau */
const NGHIA: Record<string, string> = {
  "màu đỏ": "red", "màu xanh lá cây": "green", "màu vàng": "yellow", "màu trắng": "white", "mắt": "eye", "tai": "ear", "mũi": "nose", "miệng": "mouth", "đầu": "head", "bàn tay": "hand",
  "cái mũ": "hat", "áo sơ mi": "shirt", "váy liền": "dress", "áo khoác": "coat", "đôi giày": "shoes", "đôi tất": "socks",
  "thức dậy": "get up", "ăn sáng": "have breakfast", "đi học": "go to school", "làm bài tập": "do homework", "đi ngủ": "go to bed",
  "đọc sách": "read books", "đá bóng": "play football", "đi xe đạp": "ride a bike", "vẽ tranh": "draw pictures", "nghe nhạc": "listen to music", "nấu ăn": "cook",
  "giáo viên": "teacher", "bác sĩ": "doctor", "phi công": "pilot", "nông dân": "farmer", "ca sĩ": "singer",
};
const batChu: Choi = async (page, cach) => {
  for (let k = 1; k <= 10; k++) {
    await expect(page.getByText(`Câu ${k}/10`)).toBeVisible();
    const hinh = (await page.getByRole("img", { name: /^Hình: / }).getAttribute("aria-label"))!.replace("Hình: ", "");
    const chon = page.getByRole("list", { name: "Chọn từ" }).getByRole("button");
    const tu = (await chon.locator("span").allInnerTexts()).map(gon);
    expect(tu, `hình "${hinh}"`).toContain(NGHIA[hinh]);
    if (k === 1) { await bam(page, chon.nth(tu.findIndex((x) => x !== NGHIA[hinh])), cach); await expect(page.getByText("Thử lại nhé")).toBeVisible(); }
    await bam(page, chon.nth(tu.indexOf(NGHIA[hinh])), cach);
    await expect(page.getByText("Bắt được rồi!")).toBeVisible();
    await tiep(page, k === 10 ? "Xem kết quả" : "Câu tiếp", cach);
  }
  await expect(page.getByText("9 / 10 từ bắt đúng ngay lần đầu")).toBeVisible();
};

const TRO: [ten: string, lop: number, choi: Choi][] = [
  ["Siêu thị mini", 2, sieuThi], ["Đua bảng nhân", 3, duaBangNhan], ["Ghép phân số", 5, ghepPhanSo], ["Săn chính tả", 2, sanChinhTa], ["Hái quả", 3, haiQua],
  ["Lật thẻ", 3, latThe], ["Đoàn tàu số", 1, doanTau], ["Ong tìm hoa", 1, ongTimHoa], ["Xếp câu", 1, xep], ["Bắt chữ tiếng Anh", 3, batChu],
];
for (const cach of ["chạm", "bàn phím"] as Cach[]) test.describe(`trò chơi bằng ${cach}`, () => {
  test.use({ hasTouch: cach === "chạm" });
  for (const [ten, lop, choi] of TRO) test(`${ten}: chơi trọn một ván, chấm đúng, tính vào ôn tập`, async ({ page }) => {
    test.setTimeout(240_000);
    const loi: string[] = []; page.on("pageerror", (e) => loi.push(e.message));
    await taoBe(page, lop);
    await bam(page, page.getByRole("navigation", { name: "Thanh chính" }).getByRole("link", { name: "Trò chơi" }), cach);
    await bam(page, page.getByRole("link", { name: new RegExp(`^${ten}`) }), cach);
    await expect(page.getByRole("heading", { name: ten })).toBeVisible();
    await choi(page, cach);
    await expect.poll(async () => (await docKho(page, "traLoi")).length, { message: "ván chơi phải ghi nhật ký trả lời (góc phụ huynh đọc nhật ký này)" }).toBeGreaterThan(0);
    expect(loi).toEqual([]);
  });
});

/* ---------- Năm công cụ ---------- */
async function moCongCu(page: Page, lop: number, ten: string) {
  await taoBe(page, lop);
  await page.getByRole("navigation", { name: "Thanh chính" }).getByRole("link", { name: "Công cụ" }).click();
  await page.getByRole("link", { name: new RegExp(`^${ten}`) }).click();
  await expect(page.getByRole("heading", { level: 1, name: ten })).toBeVisible();
}

test("Đồng hồ: xoay kim bằng nút và bàn phím, đố em chấm đúng sai", async ({ page }) => {
  await moCongCu(page, 3, "Đồng hồ");
  await expect(page.getByRole("slider", { name: "Kim giờ" })).toHaveAttribute("aria-valuetext", "3 giờ");
  await nut(page, "Kim giờ tới").click(); await nut(page, "Kim phút tới").click();
  await expect(page.getByRole("slider", { name: "Kim phút" })).toHaveAttribute("aria-valuetext", "4 giờ 5 phút");
  await page.getByRole("slider", { name: "Kim phút" }).focus(); await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("slider", { name: "Kim giờ" })).toHaveAttribute("aria-valuetext", "4 giờ");
  await nut(page, "Đố em").click();
  const k = /Em xoay kim đến (\d+) giờ(?: (rưỡi)| (\d+) phút)?/.exec(gon(await page.getByText(/^Em xoay kim đến/).innerText()))!;
  const gio = Number(k[1]) % 12, phut = k[2] ? 30 : Number(k[3] ?? 0);
  await nut(page, "Xong rồi").click(); await expect(page.getByText(/^Thử lại nhé/)).toBeVisible();
  for (let i = 0; i < (gio - 4 + 12) % 12; i++) await nut(page, "Kim giờ tới").click();
  for (let i = 0; i < phut / 5; i++) await nut(page, "Kim phút tới").click();
  await nut(page, "Xong rồi").click(); await expect(page.getByText(/^Đúng rồi!/)).toBeVisible();
});

test("Tia số: nhảy tới, lùi, đổi bước nhảy", async ({ page }) => {
  await moCongCu(page, 2, "Tia số");
  const tia = page.getByRole("slider", { name: "Tia số" });
  await expect(tia).toHaveAttribute("aria-valuenow", "3");
  await nut(page, "Nhảy tới").click(); await expect(tia).toHaveAttribute("aria-valuenow", "4");
  await nut(page, "Lùi lại").click(); await nut(page, "Lùi lại").click(); await expect(tia).toHaveAttribute("aria-valuenow", "2");
  await nut(page, "100").click(); await nut(page, "Nhảy tới").click();
  await expect(tia).toHaveAttribute("aria-valuenow", "100");
  await tia.focus(); await page.keyboard.press("ArrowRight"); await expect(page.getByText("Đang đứng ở 200. Lùi một bước là 100. Tới một bước là 300.")).toBeVisible();
});

test("Bảng nhân: xem bảng nhân, bảng chia, che kết quả", async ({ page }) => {
  await moCongCu(page, 3, "Bảng nhân");
  await nut(page, "Bảng 7").click(); await nut(page, "7 × 6 = 42").click();
  await expect(page.getByText("7 được lấy 6 lần, được 42 bông hoa.")).toBeVisible();
  await expect(page.getByRole("img", { name: "6 hàng, mỗi hàng 7 bông hoa" })).toBeVisible();
  await nut(page, "Bảng chia").click();
  await expect(page.getByText("42 bông hoa, chia mỗi hàng 7 bông, được 6 hàng.")).toBeVisible();
  await nut(page, "Che kết quả").click();
  await expect(page.getByText("42 bông hoa, chia mỗi hàng 7 bông, được mấy hàng.")).toBeVisible();
  await nut(page, "Xem kết quả").click(); await expect(page.getByText("được 6 hàng.")).toBeVisible();
});

test("Bảng hình: diện tích, đo góc, nhận hình", async ({ page }) => {
  await moCongCu(page, 5, "Bảng hình");
  await nut(page, "Chiều dài tăng").click();
  await expect(page.getByText("7 × 4 = 28 cm²")).toBeVisible(); await expect(page.getByText("(7 + 4) × 2 = 22 cm")).toBeVisible();
  await nut(page, "Tam giác").click(); await expect(page.getByText("6 × 4 : 2 = 12 cm²")).toBeVisible();
  await nut(page, "Đo góc").click(); await expect(page.getByText("Góc nhọn: 60°")).toBeVisible();
  for (let i = 0; i < 6; i++) await nut(page, "Mở rộng góc").click();
  await expect(page.getByText("Góc vuông: 90°")).toBeVisible();
  await nut(page, "Mở rộng góc").click(); await expect(page.getByText("Góc tù: 95°")).toBeVisible();
  await nut(page, "Nhận hình").click(); await nut(page, "Hình thoi").click();
  await expect(page.getByRole("heading", { name: "Hình thoi" })).toBeVisible();
});

test("Sổ tay: lọc theo lớp, loại và tìm chữ không dấu", async ({ page }) => {
  await moCongCu(page, 4, "Sổ tay");
  const muc = page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("heading", { level: 2 }) });
  await expect(muc.first()).toBeVisible();
  const tatCa = await muc.count();
  await nut(page, "Công thức").click(); const congThuc = await muc.count();
  await nut(page, "Từ ngữ").click(); expect(congThuc + await muc.count()).toBe(tatCa);
  await nut(page, "Tất cả").click();
  const tenDau = gon(await muc.first().getByRole("heading").innerText());
  await page.getByPlaceholder("Tìm trong sổ tay").fill(tenDau.normalize("NFD").replace(/\p{Mn}/gu, "").replace(/đ/g, "d").replace(/Đ/g, "D"));
  await expect(muc.filter({ hasText: tenDau })).not.toHaveCount(0);
  await page.getByPlaceholder("Tìm trong sổ tay").fill("zzz"); await expect(page.getByText("Chưa tìm thấy. Em thử chữ khác nhé.")).toBeVisible();
  await nut(page, "Xem tất cả").click(); await nut(page, "Lớp 1").click();
  await expect(page.getByText(/^\d+ mục của lớp 1$/)).toBeAttached();
});

/* ---------- Đề kiểm tra ---------- */
test("mở đề từ vườn môn nào thì ra đề môn đó, đổi môn rồi tải lại vẫn giữ", async ({ page }) => {
  await taoBe(page, 5);
  for (const [chon, ten] of [["Tiếng Việt", "Tiếng Việt"], ["Khoa học", "Khoa học"], ["Toán", "Toán"]]) {
    await page.goto("/vuon");
    await page.getByRole("group", { name: "Chọn môn" }).getByRole("button", { name: chon }).click();
    await page.getByRole("link", { name: /^Đề kiểm tra/ }).click();
    await expect(page.locator(".dai-td")).toContainText(`Lớp 5 · ${ten}`);
  }
  await page.getByRole("group", { name: "Chọn môn" }).getByRole("button", { name: "Tin học" }).click();
  await page.reload();
  await expect(page.locator(".dai-td")).toContainText("Lớp 5 · Tin học");
});

/** Câu thứ i của đề đang làm, dựng lại từ bản nháp của thẻ trình duyệt */
async function cauTrongDe(page: Page, i: number): Promise<CauHoi> {
  const beId = (await docCaiDat(page))[0].beId;
  const de = JSON.parse((await page.evaluate((k) => sessionStorage.getItem(k), `de-kiem-tra:${beId}`))!);
  return dungCau(de.cau[i]);
}
const chiChu = (s: string) => s.replace(/\{\d+\/\d+\}/g, "").replace(/[^\p{L}]/gu, "");

async function lamDe(page: Page, lop: number, mon: "Toán" | "Tiếng Việt", sai: number, boTrong: number) {
  await taoBe(page, lop);
  await page.goto("/vuon");
  await page.getByRole("link", { name: /^Đề kiểm tra/ }).click();
  await expect(page.getByText("Đề tự luyện, không phải đề chính thức.")).toBeVisible();
  if (mon !== "Toán") await nut(page, mon).click();
  await page.getByRole("button", { name: /^Đề giữa kì/ }).click();
  const n = lop <= 2 ? 15 : 20;
  for (let i = 0; i < n; i++) {
    await expect(page.getByText(`Câu ${i + 1} trên ${n}`, { exact: true })).toBeVisible();
    const c = await cauTrongDe(page, i);
    // Máy kiểm tra độc lập tính lại đáp án từ đề, hình, lựa chọn
    if (mon === "Toán") expect(kiemTraCau(c), `${c.maBai} ${c.mau}: ${c.de}`).toEqual([]);
    expect(chiChu(await page.getByRole("heading", { level: 2 }).filter({ visible: true }).last().innerText())).toContain(chiChu(c.de.split("\n")[0]));
    if (i >= boTrong) await dienTraLoi(page, c, i >= boTrong + sai);
    await expect(page.getByText(/Đúng rồi|Thử lại nhé|Cách làm/)).toHaveCount(0); // đang làm thì không hé đáp án
    if (i < n - 1) await nut(page, "Câu sau").click();
  }
  await nut(page, "Nộp bài").click();
  if (boTrong) {
    await expect(page.getByRole("heading", { name: `Còn ${boTrong} câu chưa làm` })).toBeVisible();
    await nut(page, "Làm tiếp").click();
    await expect(page.getByText(`Câu 1 trên ${n}`, { exact: true })).toBeVisible();
    await nut(page, "Nộp bài").first().click(); await nut(page, "Nộp luôn").click();
  }
  await expect(page.getByText(`${n - sai - boTrong}/${n}`, { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Chữa từng câu" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Câu \d+$/ })).toHaveCount(n);
  if (sai + boTrong) { await page.getByText("Chỉ câu chưa đúng").click(); await expect(page.getByRole("heading", { name: /^Câu \d+$/ })).toHaveCount(sai + boTrong); }
  await expect.poll(async () => (await docKho(page, "traLoi")).length).toBe(n - boTrong);
  // Tải lại: kết quả còn đó, không chấm hai lần
  await page.reload();
  await expect(page.getByText(`${n - sai - boTrong}/${n}`, { exact: true })).toBeVisible();
  expect((await docKho(page, "traLoi")).length).toBe(n - boTrong);
}
for (const lop of [1, 2, 3, 4, 5]) test(`đề kiểm tra Toán lớp ${lop}: làm, nộp, chấm đúng 2 câu sai và 1 câu bỏ trống`, async ({ page }) => {
  test.setTimeout(240_000);
  await lamDe(page, lop, "Toán", 2, 1);
});
test("đề kiểm tra Tiếng Việt lớp 2: làm đúng hết thì được trọn điểm", async ({ page }) => {
  test.setTimeout(240_000);
  await lamDe(page, 2, "Tiếng Việt", 0, 0);
});

test("làm đề trên điện thoại: menu đáy ẩn, bấm × về vườn rồi quay lại vẫn đúng câu đang làm và câu đã chọn", async ({ page }) => {
  await taoBe(page, 3);
  await page.goto("/de-kiem-tra");
  await page.getByRole("button", { name: /^Đề nhanh 10 câu/ }).click();
  await expect(page.getByText("Câu 1 trên 10", { exact: true })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Thanh chính" }), "đang làm đề thì không có menu đáy để bấm nhầm").toHaveCount(0);
  await dienTraLoi(page, await cauTrongDe(page, 0), true);
  await nut(page, "Câu sau").click(); await nut(page, "Câu sau").click();
  await expect(page.getByText("Câu 3 trên 10", { exact: true })).toBeVisible();
  const beId = (await docCaiDat(page))[0].beId;
  const docDe = async () => { const d = JSON.parse((await page.evaluate((k) => sessionStorage.getItem(k), `de-kiem-tra:${beId}`))!); return { id: d.id, cau: d.cau, traLoi: d.traLoi, viTri: d.viTri }; };
  const truoc = await docDe();
  expect(truoc.traLoi.filter((x: unknown) => x !== null)).toHaveLength(1);

  await page.getByRole("link", { name: "Nghỉ, về vườn" }).click();
  await expect(page).toHaveURL(/\/vuon/);
  await expect(page.getByRole("navigation", { name: "Thanh chính" })).toBeVisible();
  await page.getByRole("link", { name: /^Đề kiểm tra/ }).click();
  await expect(page.getByText(/đã làm 1\/10 câu/)).toBeVisible();
  await page.getByRole("link", { name: "Làm tiếp" }).click();
  await expect(page.getByText("Câu 3 trên 10", { exact: true })).toBeVisible();
  await expect(nut(page, "Câu 1, đã làm")).toBeVisible();
  expect(await docDe()).toEqual(truoc);
  // Tải lại trang giữa chừng cũng vậy
  await page.reload();
  await expect(page.getByText("Câu 3 trên 10", { exact: true })).toBeVisible();
  expect(await docDe()).toEqual(truoc);
});

/* Từng thấy trang trắng một lần khi nộp đề còn thiếu câu. Đề cuối kì lớp 5 có đủ dạng: hình, bài đọc, tự luận. */
for (const rong of [390, 1280]) for (const mon of ["Toán", "Tiếng Việt"] as const) test(`còn câu chưa làm, Nộp bài rồi Nộp luôn: hiện kết quả, không trang trắng, không lỗi console (${mon}, ${rong}px)`, async ({ page }) => {
  const loi: string[] = [];
  page.on("pageerror", (e) => loi.push(`pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") loi.push(`console: ${m.text()}`); });
  await page.setViewportSize({ width: rong, height: rong === 390 ? 844 : 800 });
  await taoBe(page, 5);
  await page.goto("/de-kiem-tra");
  if (mon !== "Toán") await nut(page, mon).click();
  await page.getByRole("button", { name: /^Đề cuối kì/ }).click();
  await expect(page.getByText("Câu 1 trên 20", { exact: true })).toBeVisible();
  await dienTraLoi(page, await cauTrongDe(page, 0), true);
  await nut(page, "Câu sau").click();
  await nut(page, "Nộp bài").click();
  await expect(page.getByRole("heading", { name: "Còn 19 câu chưa làm" })).toBeVisible();
  await nut(page, "Nộp luôn").click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("1/20", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Chữa từng câu" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Câu \d+$/ })).toHaveCount(20);
  await expect(page.getByText("Để trống", { exact: true })).toHaveCount(19);
  expect(loi).toEqual([]);
});

/* ---------- Đổi đồ trang trí bằng sao ---------- */
/** Web không tính lần bấm thứ hai trong 350 ms (chống bấm đúp), nên phải ngừng một nhịp như bé đọc "Đổi nhé?" rồi mới bấm */
const xacNhanDoi = async (page: Page, ten: string) => { await page.waitForTimeout(400); await nut(page, `Đổi nhé? ${ten}`).click(); };
async function beCoSao(page: Page, lop: number, sao: number, ten = "") {
  await taoBe(page, lop, ten);
  const [{ beId }] = await docCaiDat(page);
  const td = (await docKho(page)).find((t) => t.beId === beId) ?? tienDoMoi(beId);
  await ghiKho(page, "tienDo", { ...td, sao });
  await page.reload();
  await expect(page.getByLabel(`${sao} sao`)).toBeVisible();
}

test("đổi đồ: phải bấm hai lần, trừ đúng giá, thiếu sao thì không đổi, tải lại vẫn còn", async ({ page }) => {
  await beCoSao(page, 1, 60);
  await nut(page, /^Đồ trang trí$/).click();
  const hop = page.getByRole("dialog", { name: "Đồ trang trí" });
  await hop.getByRole("button", { name: "Chậu gốm, giá 20 sao" }).click();
  await expect(hop.getByText("Em có 60 sao")).toBeVisible(); // mới bấm một lần thì chưa trừ
  await xacNhanDoi(page, "Chậu gốm");
  await expect(hop.getByText("Em có 40 sao")).toBeVisible();
  await expect(hop.getByRole("button", { name: "Cất đi Chậu gốm" })).toBeVisible();
  await hop.getByRole("button", { name: /^Rào trắng, giá 60 sao, còn thiếu 20 sao$/ }).click({ force: true });
  await expect(hop.getByRole("status")).toHaveText("Còn thiếu 20 sao");
  await expect(hop.getByText("Em có 40 sao")).toBeVisible();
  await hop.getByRole("button", { name: "Xong" }).click();
  await page.reload();
  await expect(page.getByLabel("40 sao")).toBeVisible();
  await nut(page, /^Đồ trang trí$/).click();
  await expect(page.getByRole("button", { name: "Cất đi Chậu gốm" })).toBeVisible();
});

test("đổi đồ: bấm đúp không được tính là đồng ý, sao giữ nguyên", async ({ page }) => {
  await beCoSao(page, 1, 60);
  await nut(page, /^Đồ trang trí$/).click();
  const hop = page.getByRole("dialog", { name: "Đồ trang trí" });
  // Hai lần chạm sát nhau trên đúng một nút. Không dùng dblclick: nút dịch chỗ sau lần đầu thì lần hai trượt ra ngoài
  await hop.getByRole("button", { name: "Chậu gốm, giá 20 sao" }).evaluate(async (nut: HTMLElement) => { nut.click(); await new Promise((ok) => setTimeout(ok, 50)); nut.click(); });
  await expect(hop.getByRole("button", { name: "Đổi nhé? Chậu gốm" })).toBeVisible();
  await expect(hop.getByText("Em có 60 sao")).toBeVisible();
  expect((await docKho(page))[0].sao).toBe(60);
});

test("sau khi đổi đồ, số sao ở Góc của em khớp số ở đầu trang", async ({ page }) => {
  await beCoSao(page, 1, 60);
  await nut(page, /^Đồ trang trí$/).click();
  await nut(page, "Chậu gốm, giá 20 sao").click(); await xacNhanDoi(page, "Chậu gốm"); await nut(page, "Xong").click();
  await expect(page.getByLabel("40 sao")).toBeVisible();
  // Tên bé nay là nút mở bảng hồ sơ, Góc của em nằm trong bảng đó (luồng đổi theo yêu cầu người dùng)
  await vaoGocCuaEm(page);
  await expect(page.getByRole("listitem").filter({ hasText: /^\d+ sao$/ })).toHaveText("40 sao");
});

/* ---------- Không tràn ngang ở 360, 390, 768 và 1280 ---------- */
for (const rong of [360, 390, 768, 1280]) for (const lop of [1, 3, 5] as Lop[]) test(`chặng 4 không tràn ngang: lớp ${lop} ở ${rong}px`, async ({ page }) => {
  test.setTimeout(300_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: rong, height: rong === 360 ? 740 : rong === 390 ? 844 : 800 });
  const loi: string[] = [];
  const soat = async (o: string) => { await page.evaluate(() => document.fonts.ready); loi.push(...(await timTran(page, true)).map((l) => `${o}: ${l}`)); };
  await beCoSao(page, lop, 500, "Bông Hoa Nhỏ Xinh Xắn");
  await soat("vườn");
  await nut(page, /^Đồ trang trí$/).click(); await soat("hộp đổi đồ");
  for (const ten of ["Chậu ngôi sao", "Rào trắng", "Bướm", "Ốc sên", "Nhím"]) { await page.getByRole("button", { name: new RegExp(`^${ten}, giá`) }).click(); await xacNhanDoi(page, ten); }
  await nut(page, "Xong").click(); await soat("vườn có đồ");
  await page.goto("/goc-cua-em"); await soat("góc của em");
  await page.goto("/tro-choi"); await soat("danh sách trò chơi");
  const tro = await page.getByRole("main").getByRole("listitem").getByRole("link").evaluateAll((ds) => ds.map((a) => (a as HTMLAnchorElement).pathname));
  expect(tro.length).toBe({ 1: 7, 2: 8, 3: 10, 4: 8, 5: 8 }[lop]);
  for (const h of tro) {
    await page.goto(h); await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible(); await soat(`${h} mở đầu`);
    const batDau = nut(page, /^(Mở cửa hàng|Bắt đầu đua|Ra vườn hái quả|Chia thẻ|Lên tàu|Thả ong)$/);
    if (await batDau.count()) { await batDau.click(); await page.waitForTimeout(200); await soat(`${h} đang chơi`); }
  }
  await page.goto("/goc-hoc"); await soat("góc học");
  const cc = await page.getByRole("main").getByRole("listitem").getByRole("link").evaluateAll((ds) => ds.map((a) => (a as HTMLAnchorElement).pathname).filter((h) => h.startsWith("/goc-hoc/")));
  expect(cc.length).toBe({ 1: 5, 2: 6, 3: 5, 4: 5, 5: 5 }[lop]);
  for (const h of cc) { await page.goto(h); await expect(page.getByRole("heading", { level: 1 })).toBeVisible(); await soat(h); }
  await page.goto("/de-kiem-tra"); await soat("chọn đề");
  await page.getByRole("button", { name: /^Đề cuối kì/ }).click();
  const n = lop <= 2 ? 15 : 20;
  for (let i = 0; i < n; i++) { await soat(`đề câu ${i + 1} (${(await cauTrongDe(page, i)).maBai})`); if (i < n - 1) await nut(page, "Câu sau").click(); }
  await nut(page, "Nộp bài").click(); await expect(page.getByRole("dialog")).toBeVisible(); await soat("hộp hỏi nộp bài");
  await nut(page, "Nộp luôn").click();
  await expect(page.getByRole("heading", { name: "Chữa từng câu" })).toBeVisible(); await soat("chữa đề");
  expect([...new Set(loi)]).toEqual([]);
});

test("390px: nút tên bé ở đầu trang không cắt tên, tên và lớp không bị bẻ giữa chừng", async ({ page }) => {
  await taoBe(page, 1); // để tên mặc định "Mèo Con"
  // Đổi theo yêu cầu người dùng: tên bé nay là nút mở bảng hồ sơ và vuon.css cho tên xuống dòng riêng với "Lớp N"
  // (b rộng tối đa 9em, span lớp không ngắt). Kiểm tra cũ "cả hai trên một dòng" không còn đúng với thiết kế này;
  // giữ lại ý chính: không chữ nào bị cắt, tên không bị bẻ, "Lớp 1" không bị bẻ.
  const nut = nutHoSo(page, "Mèo Con");
  await expect(nut).toBeVisible();
  const b = nut.locator("b");
  await expect(b).toContainText("Mèo Con");
  await expect(b).toContainText("Lớp 1");
  await page.evaluate(() => document.fonts.ready);
  const kq = await b.evaluate((e) => {
    const dong = (n: Node) => { const r = document.createRange(); r.selectNodeContents(n); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; };
    return { cat: e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1, dongTen: dong(e.firstChild!), dongLop: dong(e.querySelector("span")!) };
  });
  expect(kq).toEqual({ cat: false, dongTen: 1, dongLop: 1 });
});
