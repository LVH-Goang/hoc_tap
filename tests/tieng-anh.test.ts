/** Chặng 5: chấm điền từ, nhắc viết hoa, lượt không có câu nghe, sao lưu bài ôn A1-O1. */
import { describe, expect, it, vi } from "vitest";
import type { CauHoi } from "../src/kieu";
import { khoTam } from "../src/luu-tru/kho";
import { tienDoMoi, type TienDo } from "../src/luu-tru/kieu-luu";
import { docSaoLuu, nhapSaoLuu, xuatSaoLuu } from "../src/luu-tru/sao-luu";
import { cham, nhacVietHoa } from "../src/luyen-tap/cham";
import { dungCau, hatCauTuongTu, moLuot, taoLuot } from "../src/luyen-tap/luot";

const gia = vi.hoisted(() => {
  const cau = (maBai: string, i: number, them: object = {}) => ({
    id: `${maBai}-${i}`, maBai, mau: `m${Math.floor(i / 2)}`, mucDo: i < 5 ? 1 : i < 10 ? 2 : 3,
    de: `Câu ${i}`, dang: "chon", luaChon: ["a", "b"], dapAn: "a", giaiThich: ["Một.", "Hai."], trangThai: "cho-duyet", ...them,
  });
  const nghe = (i: number) => ({ doc: { loi: `sentence ${i}`, ngonNgu: "en-GB" } });
  return {
    ds: [
      // A1-01: 14 câu, 4 câu nghe nằm xen ở mọi mức
      ...Array.from({ length: 14 }, (_, i) => cau("A1-01", i, [0, 5, 10, 11].includes(i) ? nghe(i) : {})),
      // A1-02: mẫu m0 toàn câu nghe, để thử câu ôn
      ...Array.from({ length: 14 }, (_, i) => cau("A1-02", i, i < 2 ? nghe(i) : {})),
      // A1-03: 14 câu nghe khác nhau ở lời đọc, cùng đề và cùng đáp án
      ...Array.from({ length: 14 }, (_, i) => cau("A1-03", i, { ...nghe(i), de: "Nghe rồi chọn." })),
    ],
  };
});
vi.mock("../src/noi-dung", () => ({ CAU_TV: [], CAU_KHAC: gia.ds }));

const dien = (dapAn: string, chapNhan?: string[]) => ({
  id: "x", maBai: "A3-01", mau: "m", mucDo: 1, de: "?", giaiThich: ["1", "2"], trangThai: "cho-duyet", dang: "dien-tu", dapAn, chapNhan,
}) as CauHoi;

describe("chấm điền từ", () => {
  it.each([
    ["cat", "  cat  "], ["ice cream", "ice    cream"], ["cat", "CAT"], ["Viet Nam", "viet nam"],
    ["I'm", "I am"], ["I am", "I'm"], ["I'm", "I’m"], ["I'm seven.", "i am seven"],
    ["can't", "cannot"], ["cannot", "can't"], ["I can't swim.", "I can not swim"],
    ["colour", "color"], ["color", "colour"], ["favourite colours", "favorite colors"],
    ["Yes, I can.", "yes i can"], ["It is red.", "It's red !"], ["What's your name?", "what is your name"],
    ["don't", "do not"], ["He's my friend.", "He is my friend"],
  ])("đáp án %j, bé gõ %j: đúng", (dapAn, go) => expect(cham(dien(dapAn), go)).toBe(true));
  // C9c: nhận dạng rút gọn như I'm/I am, không chỉ sau đại từ
  it.each([["My name is Linda.", "My name's Linda."], ["My name's Linda.", "My name is Linda."]])("dạng rút gọn sau danh từ: đáp án %j, bé gõ %j: đúng", (dapAn, go) => expect(cham(dien(dapAn), go)).toBe(true));
  it.each([["cat", "cats"], ["cat", ""], ["cat", "   "], ["I'm", "I"], ["can", "can't"], ["can't", "can"], ["a cat", "acat"], ["is", "it's"]])("đáp án %j, bé gõ %j: sai", (dapAn, go) => expect(cham(dien(dapAn), go)).toBe(false));
  it("nhận cách viết trong chapNhan", () => {
    expect(cham(dien("mum", ["mother"]), "Mother.")).toBe(true);
    expect(cham(dien("mum", ["mother"]), "mummy")).toBe(false);
  });
});

describe("nhắc viết hoa", () => {
  it.each([["Viet Nam", "viet nam"], ["Monday", "monday."], ["I'm", "i'm"]])("đáp án %j, bé gõ %j: nhắc, vẫn đúng", (dapAn, go) => {
    expect(cham(dien(dapAn), go)).toBe(true);
    expect(nhacVietHoa(dien(dapAn), go)).toContain(dapAn);
  });
  it.each([["Viet Nam", "Viet Nam"], ["Monday", " Monday. "], ["cat", "cat!"], ["I'm", "I am"]])("đáp án %j, bé gõ %j: không nhắc", (dapAn, go) => expect(nhacVietHoa(dien(dapAn), go)).toBeNull());
  it("gõ sai thì không nhắc; dạng khác không nhắc", () => {
    expect(nhacVietHoa(dien("Monday"), "friday")).toBeNull();
    expect(nhacVietHoa({ ...dien("A"), dang: "chon", luaChon: ["A", "a"] } as CauHoi, "a")).toBeNull();
  });
});

const HOM_NAY = "2026-12-18";
const HAT = Array.from({ length: 40 }, (_, i) => i * 977 + 1);
const coNghe = (l: ReturnType<typeof taoLuot>) => l.cau.map(dungCau).filter((c) => c.doc).map((c) => c.id);
const onNghe = (): TienDo => ({ ...tienDoMoi("a"), on: { "A1-02|1|m0": { maBai: "A1-02", mucDo: 1, mau: "m0", bac: 0, ngayOn: "2026-12-01" } } });

describe("máy không có giọng Tiếng Anh (boNghe)", () => {
  it("bình thường thì lượt có câu nghe (để phép thử dưới có nghĩa)", () => {
    expect(HAT.some((h) => coNghe(taoLuot("A1-01", 1, tienDoMoi("a"), h, HOM_NAY)).length)).toBe(true);
  });
  it("lượt 10 câu khác nhau, không câu nào là câu nghe", () => {
    for (const h of HAT) {
      const l = taoLuot("A1-01", 1, tienDoMoi("a"), h, HOM_NAY, new Date(), true);
      expect(coNghe(l), `hạt ${h}`).toEqual([]);
      expect(new Set(l.cau.map((c) => dungCau(c).id)).size, `hạt ${h}`).toBe(10);
    }
  });
  // Mục ôn chỉ gồm câu nghe được để dành (không lấy vào lượt): thay bằng câu nhìn thì mục đó
  // không bao giờ được cập nhật và giữ mãi một trong hai suất ôn.
  it("mục ôn chỉ gồm câu nghe được để dành, lượt không có câu nghe", () => {
    for (const h of HAT) {
      const l = taoLuot("A1-01", 1, onNghe(), h, HOM_NAY, new Date(), true);
      expect(l.cau.some((c) => c.vai === "on")).toBe(false);
      expect(l.cau).toHaveLength(10);
      expect(coNghe(l), `hạt ${h}`).toEqual([]);
    }
  });
  it("moLuot chuyển boNghe xuống lượt mới", () => {
    for (const h of HAT) expect(coNghe(moLuot(tienDoMoi("a"), "A1-01", 1, h, new Date(), true).luot!)).toEqual([]);
  });
  it("câu tương tự sau khi trả lời sai cũng không được là câu nghe", () => {
    // hatCauTuongTu chưa nhận boNghe: truyền theo vị trí thứ ba, cùng kiểu với taoLuot
    const tuongTu = hatCauTuongTu as (...a: unknown[]) => number;
    const lo: string[] = [];
    for (const h of HAT) {
      const l = taoLuot("A1-01", 1, tienDoMoi("a"), h, HOM_NAY, new Date(), true);
      for (const c of l.cau) {
        const moi = dungCau({ ...c, hat: tuongTu(c, l.cau, true) });
        if (moi.doc) lo.push(moi.id);
      }
    }
    expect([...new Set(lo)]).toEqual([]);
  });
});

describe("câu nghe khác lời là câu khác nhau", () => {
  it("14 câu khác lời, cùng đề cùng đáp án: lượt không lặp câu", () => {
    const l = taoLuot("A1-03", 1, tienDoMoi("a"), 5, HOM_NAY);
    expect(new Set(l.cau.map((c) => dungCau(c).id)).size).toBe(10);
  });
});

describe("sao lưu bài ôn A1-O1", () => {
  it("xuất rồi nhập sang máy trống: còn tiến độ, lịch ôn, câu trả lời, lượt học", async () => {
    const U = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
    const nguon = khoTam(), be = U(1);
    await nguon.luuBe({ id: be, bietDanh: "Na", conVat: "meo", lop: 1, amThanh: true });
    const bai = { daHocGiang: true, soLuot: 1, diemGanNhat: 8, ngayDat: ["2026-12-10"] };
    const on = { maBai: "A1-O1", mucDo: 1 as const, mau: "m", bac: 0, ngayOn: "2026-12-11" };
    await nguon.luuTienDo({ ...tienDoMoi(be), bai: { "A1-O1": bai }, on: { "A1-O1|1|m": on } });
    const luc = "2026-12-10T01:00:00.000Z";
    await nguon.ghiTraLoi({ id: U(10), beId: be, luotId: U(9), maBai: "A1-O1", mau: "m", mucDo: 1, hatGiong: 1, dapAnBe: "cat", dung: false, lanThu: 1, tuongTu: false, luc, ngay: "2026-12-10", giay: 4 });
    await nguon.ghiLuotHoc({ id: U(20), beId: be, maBai: "A1-O1", batDau: luc, ketThuc: luc, soCau: 10, soDung: 8 });

    const doc = docSaoLuu(JSON.stringify(await xuatSaoLuu(nguon)));
    if (!doc.ok) throw new Error(doc.loi);
    const dich = khoTam();
    await nhapSaoLuu(dich, doc.gt);
    const td = await dich.docTienDo(be);
    expect.soft(td.bai["A1-O1"]).toEqual(bai);
    expect.soft(td.on["A1-O1|1|m"]).toEqual(on);
    expect.soft(await dich.dsTraLoi(be)).toHaveLength(1);
    expect.soft(await dich.dsLuotHoc(be)).toHaveLength(1);
  });
});
