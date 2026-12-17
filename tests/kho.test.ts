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
