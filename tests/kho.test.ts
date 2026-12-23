import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { khoTam, moKho } from "../src/luu-tru/kho";
import { gioUtc, maMoi, tienDoMoi, type Be, type TraLoiLuu } from "../src/luu-tru/kieu-luu";

const be = (id: string): Be => ({ id, bietDanh: id, conVat: "meo", lop: 1, amThanh: true });
const tl = (beId: string, id = maMoi()): TraLoiLuu => ({ id, beId, luotId: "l", maBai: "T1-04", mau: "m", mucDo: 1, hatGiong: 1, dapAnBe: "3", dung: true, lanThu: 1, tuongTu: false, luc: gioUtc(), ngay: "2026-12-16", giay: 5 });
let so = 0; const ten = () => `thu-${++so}`;
afterEach(() => vi.unstubAllGlobals());

describe.each([["IndexedDB", () => moKho(ten())], ["bộ nhớ tạm", async () => khoTam()]])("kho %s", (_, tao) => {
  it("hai bé không lẫn dữ liệu", async () => {
    const k = await tao(); await k.luuBe(be("a")); await k.luuBe(be("b"));
    await k.luuTienDo({ ...tienDoMoi("a"), sao: 5 }); await k.ghiTraLoi(tl("a")); await k.ghiTraLoi(tl("a")); await k.ghiTraLoi(tl("b"));
    expect((await k.docTienDo("b")).sao).toBe(0); expect((await k.docTienDo("a")).sao).toBe(5);
    expect(await k.dsTraLoi("a")).toHaveLength(2); expect(await k.dsTraLoi("b")).toHaveLength(1); expect(await k.dsBe()).toHaveLength(2);
  });
  it("ghi lại cùng mã không nhân đôi", async () => {
    const k = await tao(), x = tl("a"); await k.ghiTraLoi(x); await k.ghiTraLoi(x); expect(await k.dsTraLoi("a")).toEqual([x]);
    const l = { id: maMoi(), beId: "a", maBai: "T1-04", batDau: gioUtc(), ketThuc: gioUtc(), soCau: 10, soDung: 9 }; await k.ghiLuotHoc(l); await k.ghiLuotHoc(l); expect(await k.dsLuotHoc("a")).toEqual([l]);
  });

  describe("đồng bộ: hàng đợi chưa gửi", () => {
    it("dsTraLoiChuaGui chỉ trả của đúng bé, cũ trước, bỏ bản đã gửi, đúng giới hạn", async () => {
      const k = await tao();
      await k.ghiTraLoi({ ...tl("a", "a3"), luc: "2026-12-16T03:00:00.000Z" });
      await k.ghiTraLoi({ ...tl("a", "a1"), luc: "2026-12-16T01:00:00.000Z" });
      await k.ghiTraLoi({ ...tl("a", "a2"), luc: "2026-12-16T02:00:00.000Z" });
      await k.ghiTraLoi({ ...tl("a", "a0"), luc: "2026-12-16T00:00:00.000Z", daGui: true });
      await k.ghiTraLoi({ ...tl("b", "b1"), luc: "2026-12-16T00:30:00.000Z" });
      expect((await k.dsTraLoiChuaGui("a", 10)).map((x) => x.id)).toEqual(["a1", "a2", "a3"]);
      expect((await k.dsTraLoiChuaGui("a", 2)).map((x) => x.id)).toEqual(["a1", "a2"]);
      expect((await k.dsTraLoiChuaGui("a", 0))).toEqual([]);
      expect((await k.dsTraLoiChuaGui("b", 10)).map((x) => x.id)).toEqual(["b1"]);
      expect(await k.dsTraLoiChuaGui("khong-co", 10)).toEqual([]);
    });
    it("dsLuotHocChuaGui chỉ trả của đúng bé, cũ trước (theo batDau), bỏ bản đã gửi, đúng giới hạn", async () => {
      const k = await tao();
      const lh = (beId: string, id: string, batDau: string, daGui?: boolean) => ({ id, beId, maBai: "T1-04", batDau, ketThuc: batDau, soCau: 10, soDung: 9, ...(daGui ? { daGui } : {}) });
      await k.ghiLuotHoc(lh("a", "l3", "2026-12-16T03:00:00.000Z"));
      await k.ghiLuotHoc(lh("a", "l1", "2026-12-16T01:00:00.000Z"));
      await k.ghiLuotHoc(lh("a", "l2", "2026-12-16T02:00:00.000Z"));
      await k.ghiLuotHoc(lh("a", "l0", "2026-12-16T00:00:00.000Z", true));
      await k.ghiLuotHoc(lh("b", "lb", "2026-12-16T00:30:00.000Z"));
      expect((await k.dsLuotHocChuaGui("a", 10)).map((x) => x.id)).toEqual(["l1", "l2", "l3"]);
      expect((await k.dsLuotHocChuaGui("a", 1)).map((x) => x.id)).toEqual(["l1"]);
      expect((await k.dsLuotHocChuaGui("b", 10)).map((x) => x.id)).toEqual(["lb"]);
    });
    it("danhDauDaGui đánh dấu đúng bản, giữ nguyên trường khác, không nhân đôi", async () => {
      const k = await tao();
      const x1 = { ...tl("a", "x1"), dapAnBe: "đáp án đặc biệt", giay: 42 }, x2 = tl("a", "x2"), y1 = tl("b", "y1");
      await k.ghiTraLoi(x1); await k.ghiTraLoi(x2); await k.ghiTraLoi(y1);
      await k.danhDauDaGui("traLoi", ["x1"]);
      expect((await k.dsTraLoiChuaGui("a", 10)).map((x) => x.id)).toEqual(["x2"]);
      expect((await k.dsTraLoiChuaGui("b", 10)).map((x) => x.id)).toEqual(["y1"]);
      const ds = await k.dsTraLoi("a");
      expect(ds).toHaveLength(2);
      expect(ds.find((x) => x.id === "x1")).toEqual({ ...x1, daGui: true });
      expect(ds.find((x) => x.id === "x2")).toEqual(x2);
      await k.danhDauDaGui("traLoi", ["x1"]);
      expect(await k.dsTraLoi("a")).toHaveLength(2);
    });
    it("danhDauDaGui cho lượt học, và không đụng sang bảng câu trả lời", async () => {
      const k = await tao();
      const l = { id: "same", beId: "a", maBai: "T1-04", batDau: "2026-12-16T01:00:00.000Z", ketThuc: "2026-12-16T01:05:00.000Z", soCau: 10, soDung: 8 };
      await k.ghiLuotHoc(l); await k.ghiTraLoi(tl("a", "same"));
      await k.danhDauDaGui("luotHoc", ["same"]);
      expect(await k.dsLuotHocChuaGui("a", 10)).toEqual([]);
      expect(await k.dsLuotHoc("a")).toEqual([{ ...l, daGui: true }]);
      expect((await k.dsTraLoiChuaGui("a", 10)).map((x) => x.id)).toEqual(["same"]);
    });
    it("danhDauDaGui với mã lạ hoặc danh sách rỗng thì bỏ qua, không lỗi, không tạo bản mới", async () => {
      const k = await tao(); await k.ghiTraLoi(tl("a", "x1"));
      await expect(k.danhDauDaGui("traLoi", ["ma-la", "x1-khong-co"])).resolves.toBeUndefined();
      await expect(k.danhDauDaGui("traLoi", [])).resolves.toBeUndefined();
      await expect(k.danhDauDaGui("luotHoc", ["ma-la"])).resolves.toBeUndefined();
      expect((await k.dsTraLoi("a")).map((x) => x.id)).toEqual(["x1"]);
      expect(await k.dsLuotHoc("a")).toEqual([]);
      expect(await k.dsTraLoiChuaGui("a", 10)).toHaveLength(1);
    });
    it("ghi lại cùng id sau khi đánh dấu vẫn không trùng", async () => {
      const k = await tao(), x = tl("a", "x1");
      await k.ghiTraLoi(x); await k.danhDauDaGui("traLoi", ["x1"]); await k.ghiTraLoi(x);
      expect(await k.dsTraLoi("a")).toHaveLength(1);
      await k.ghiTraLoi({ ...x, giay: 77 });
      expect(await k.dsTraLoi("a")).toHaveLength(1);
    });
  });

  describe("xoá dữ liệu", () => {
    const luot = (beId: string, id: string) => ({ id, beId, maBai: "T1-04", batDau: gioUtc(), ketThuc: gioUtc(), soCau: 10, soDung: 9 });
    const dung = async (k: Awaited<ReturnType<typeof tao>>) => {
      for (const b of ["a", "b"]) {
        await k.luuBe(be(b)); await k.luuTienDo({ ...tienDoMoi(b), sao: 7 });
        await k.ghiTraLoi(tl(b, `tl-${b}`)); await k.ghiLuotHoc(luot(b, `lh-${b}`));
      }
      await k.luuCaiDat("giongNoi", "nu");
    };
    it("xoaBe chỉ xoá đúng bé (tiến độ, câu trả lời, lượt học), để nguyên bé khác và cài đặt", async () => {
      const k = await tao(); await dung(k);
      await k.xoaBe("a");
      expect((await k.dsBe()).map((x) => x.id)).toEqual(["b"]);
      expect((await k.docTienDo("a")).sao).toBe(0);
      expect(await k.dsTraLoi("a")).toEqual([]);
      expect(await k.dsLuotHoc("a")).toEqual([]);
      expect(await k.dsTraLoiChuaGui("a", 10)).toEqual([]);
      expect((await k.docTienDo("b")).sao).toBe(7);
      expect((await k.dsTraLoi("b")).map((x) => x.id)).toEqual(["tl-b"]);
      expect((await k.dsLuotHoc("b")).map((x) => x.id)).toEqual(["lh-b"]);
      expect(await k.docCaiDat("giongNoi")).toBe("nu");
    });
    it("xoaBe xoá hết nhiều câu trả lời và lượt học của bé, không chỉ bản đầu", async () => {
      const k = await tao(); await dung(k);
      for (let i = 0; i < 4; i++) { await k.ghiTraLoi(tl("a", `nhieu-${i}`)); await k.ghiLuotHoc(luot("a", `nhieu-l-${i}`)); await k.ghiTraLoi(tl("b", `nhieu-b-${i}`)); }
      await k.xoaBe("a");
      expect(await k.dsTraLoi("a")).toEqual([]); expect(await k.dsLuotHoc("a")).toEqual([]);
      expect(await k.dsTraLoi("b")).toHaveLength(5); expect(await k.dsLuotHoc("b")).toHaveLength(1);
    });
    it("xoaBe với bé không có thì không lỗi và không đụng gì", async () => {
      const k = await tao(); await dung(k);
      await expect(k.xoaBe("khong-co")).resolves.toBeUndefined();
      expect(await k.dsBe()).toHaveLength(2); expect(await k.dsTraLoi("a")).toHaveLength(1); expect(await k.dsLuotHoc("b")).toHaveLength(1);
    });
    it("xoaBe rồi dùng lại cùng id thì bắt đầu từ trắng", async () => {
      const k = await tao(); await dung(k); await k.xoaBe("a");
      await k.luuBe(be("a")); await k.ghiTraLoi(tl("a", "moi"));
      expect((await k.dsTraLoi("a")).map((x) => x.id)).toEqual(["moi"]);
      expect((await k.docTienDo("a")).sao).toBe(0);
    });
    it("xoaTatCa xoá sạch mọi bé, tiến độ, cài đặt, câu trả lời, lượt học", async () => {
      const k = await tao(); await dung(k);
      await k.xoaTatCa();
      expect(await k.dsBe()).toEqual([]);
      for (const b of ["a", "b"]) {
        expect((await k.docTienDo(b)).sao).toBe(0);
        expect(await k.dsTraLoi(b)).toEqual([]); expect(await k.dsLuotHoc(b)).toEqual([]);
        expect(await k.dsTraLoiChuaGui(b, 10)).toEqual([]); expect(await k.dsLuotHocChuaGui(b, 10)).toEqual([]);
      }
      expect(await k.docCaiDat("giongNoi")).toBeUndefined();
    });
    it("xoaTatCa(giuBe): giữ trọn bé được giữ (hồ sơ, tiến độ, câu trả lời, lượt học, cờ của bé) và lệnh xoá đang chờ; xoá hết phần còn lại", async () => {
      const k = await tao(); await dung(k); // "a" được giữ, "b" bị xoá
      await k.luuBe(be("c")); await k.ghiTraLoi(tl("c", "tl-c")); await k.ghiLuotHoc(luot("c", "lh-c")); await k.luuTienDo({ ...tienDoMoi("c"), sao: 3 });
      for (const b of ["a", "b"]) for (const khoa of ["beChu", "beCho", "conTro"]) await k.luuCaiDat(`${khoa}:${b}`, `${khoa}-${b}`);
      await k.luuCaiDat("beXoaCho", "x,y"); await k.luuCaiDat("xoaChu:x", "u-a"); await k.luuCaiDat("xoaChu:b", "u-b");
      await k.luuCaiDat("beDangHoc", "b"); await k.luuCaiDat("mayId", "m1");
      const truocTl = await k.dsTraLoi("a"), truocLh = await k.dsLuotHoc("a");
      await k.xoaTatCa(["a"]);
      expect((await k.dsBe()).map((x) => x.id)).toEqual(["a"]);
      expect((await k.docTienDo("a")).sao).toBe(7);
      expect(await k.dsTraLoi("a")).toEqual(truocTl);
      expect(await k.dsLuotHoc("a")).toEqual(truocLh);
      expect((await k.dsTraLoiChuaGui("a", 10)).map((x) => x.id), "dòng chưa gửi còn chưa gửi").toEqual(["tl-a"]);
      for (const khoa of ["beChu", "beCho", "conTro"]) {
        expect(await k.docCaiDat(`${khoa}:a`)).toBe(`${khoa}-a`);
        expect(await k.docCaiDat(`${khoa}:b`)).toBeUndefined();
      }
      expect(await k.docCaiDat("beXoaCho")).toBe("x,y");
      expect(await k.docCaiDat("xoaChu:x")).toBe("u-a");
      expect(await k.docCaiDat("xoaChu:b"), "chủ của lệnh xoá luôn giữ, kể cả mã không nằm trong giuBe").toBe("u-b");
      for (const khoa of ["beDangHoc", "mayId", "giongNoi"]) expect(await k.docCaiDat(khoa), khoa).toBeUndefined();
      for (const b of ["b", "c"]) {
        expect((await k.docTienDo(b)).sao).toBe(0);
        expect(await k.dsTraLoi(b)).toEqual([]); expect(await k.dsLuotHoc(b)).toEqual([]);
      }
    });
    it("xoaTatCa([]) và giuBe chứa mã không có: xoá mọi bé", async () => {
      for (const giu of [[], ["khong-co"]]) {
        const k = await tao(); await dung(k); await k.xoaTatCa(giu);
        expect(await k.dsBe()).toEqual([]); expect(await k.dsTraLoi("a")).toEqual([]); expect(await k.dsLuotHoc("b")).toEqual([]);
      }
    });
    it("xoaTatCa rồi vẫn ghi và đọc được bình thường", async () => {
      const k = await tao(); await dung(k); await k.xoaTatCa();
      await k.luuBe(be("c")); await k.ghiTraLoi(tl("c", "n1"));
      expect(await k.dsBe()).toHaveLength(1); expect(await k.dsTraLoi("c")).toHaveLength(1);
    });
  });
});

it("xoaTatCa trên IndexedDB cũng xoá bản tiến độ hỏng đã cất", async () => {
  const t = ten(), k = await moKho(t);
  await k.luuTienDo({ beId: "a", sao: "hỏng" } as never); await k.docTienDo("a");
  await k.xoaTatCa();
  const hong = await new Promise((ok) => { const y = indexedDB.open(t); y.onsuccess = () => { const g = y.result.transaction("hong").objectStore("hong").getAll(); g.onsuccess = () => ok(g.result); }; });
  expect(hong).toEqual([]);
});
it("dữ liệu đánh dấu đã gửi còn sau khi mở lại kho", async () => {
  const t = ten(), k = await moKho(t); await k.ghiTraLoi(tl("a", "x1")); await k.ghiTraLoi(tl("a", "x2")); await k.danhDauDaGui("traLoi", ["x1"]);
  expect((await (await moKho(t)).dsTraLoiChuaGui("a", 10)).map((x) => x.id)).toEqual(["x2"]);
});
describe("khi có trục trặc", () => {
  it("mở lại vẫn còn dữ liệu", async () => { const t = ten(); await (await moKho(t)).luuTienDo({ ...tienDoMoi("a"), sao: 9 }); expect((await (await moKho(t)).docTienDo("a")).sao).toBe(9); });
  it("trình duyệt chặn IndexedDB thì dùng bộ nhớ tạm và báo không bền", async () => {
    vi.stubGlobal("indexedDB", { open() { throw new Error("SecurityError"); } }); const k = await moKho(ten()); expect(k.benVung).toBe(false); await k.luuBe(be("a")); expect(await k.dsBe()).toHaveLength(1);
    vi.stubGlobal("indexedDB", undefined); expect((await moKho(ten())).benVung).toBe(false);
  });
  it("tiến độ hỏng thì cất bản hỏng, học lại từ đầu chứ không sập", async () => {
    const t = ten(), k = await moKho(t); await k.luuTienDo({ beId: "a", sao: "hỏng" } as never); expect(await k.docTienDo("a")).toEqual(tienDoMoi("a"));
    const hong = await new Promise((ok) => { const y = indexedDB.open(t); y.onsuccess = () => { const g = y.result.transaction("hong").objectStore("hong").getAll(); g.onsuccess = () => ok(g.result); }; }); expect(hong).toEqual([{ beId: "a", sao: "hỏng" }]);
  });
  it("nâng từ phiên bản 1 giữ nguyên bé và tiến độ", async () => {
    const t = ten(); await new Promise<void>((ok) => { const y = indexedDB.open(t, 1); y.onupgradeneeded = () => { const d = y.result; d.createObjectStore("be", { keyPath: "id" }).put(be("a")); d.createObjectStore("tienDo", { keyPath: "beId" }).put({ ...tienDoMoi("a"), sao: 4 }); d.createObjectStore("nhatKy", { autoIncrement: true }); d.createObjectStore("caiDat"); d.createObjectStore("hong", { autoIncrement: true }); }; y.onsuccess = () => { y.result.close(); ok(); }; });
    const k = await moKho(t); expect(await k.dsBe()).toHaveLength(1); expect((await k.docTienDo("a")).sao).toBe(4); await k.ghiTraLoi(tl("a")); expect(await k.dsTraLoi("a")).toHaveLength(1);
  });
  it("mã UUID vẫn đúng dạng khi thiếu crypto.randomUUID", () => {
    const { getRandomValues } = crypto; vi.stubGlobal("crypto", { getRandomValues: getRandomValues.bind(crypto) });
    const ds = Array.from({ length: 200 }, maMoi); expect(new Set(ds).size).toBe(200); for (const x of ds) expect(x).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
