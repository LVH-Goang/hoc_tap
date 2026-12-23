import { describe, expect, it } from "vitest";
import { sTienDo, tienDoMoi } from "../src/luu-tru/kieu-luu";
import { DO_TRANG_TRI, bayDo, daCo, dangBay, doiDo, saoCon } from "../src/luyen-tap/trang-tri";

const co = (sao: number) => ({ ...tienDoMoi("be"), sao });
const ma = (td: ReturnType<typeof co>) => dangBay(td).map((m) => m.ma);

describe("đồ trang trí", () => {
  it("mỗi món một mã, giá là số nguyên dương", () => {
    expect(new Set(DO_TRANG_TRI.map((m) => m.ma)).size).toBe(DO_TRANG_TRI.length);
    expect(DO_TRANG_TRI.every((m) => Number.isInteger(m.gia) && m.gia > 0)).toBe(true);
  });
  it("đổi món: không trừ sao đã kiếm, sao còn giảm đúng giá, bày ngay", () => {
    const td = doiDo(co(20), "buom");
    expect(td.sao).toBe(20);
    expect(saoCon(td)).toBe(5);
    expect(daCo(td, "buom")).toBe(true);
    expect(ma(td)).toEqual(["buom"]);
    expect(sTienDo.safeParse(td).success).toBe(true);
  });
  it("thiếu sao, đổi lại hoặc mã lạ thì giữ nguyên bản cũ", () => {
    const it0 = co(14);
    expect(doiDo(it0, "buom")).toBe(it0);
    expect(doiDo(it0, "khong-co")).toBe(it0);
    const td = doiDo(co(100), "buom");
    expect(doiDo(td, "buom")).toBe(td);
  });
  it("chậu chỉ bày một, món cũ vẫn còn là của bé", () => {
    const td = doiDo(doiDo(co(100), "chau-gom"), "chau-cham");
    expect(ma(td)).toEqual(["chau-cham"]);
    expect(daCo(td, "chau-gom")).toBe(true);
    expect(ma(bayDo(td, "chau-gom", true))).toEqual(["chau-gom"]);
  });
  it("bạn nhỏ bày nhiều nhất ba, cất đi không hoàn hay mất sao", () => {
    let td = co(200);
    for (const m of ["buom", "oc-sen", "bo-rua", "nhim"]) td = doiDo(td, m);
    expect(ma(td)).toEqual(["oc-sen", "bo-rua", "nhim"]);
    const cat = bayDo(td, "nhim", false);
    expect(ma(cat)).toEqual(["oc-sen", "bo-rua"]);
    expect(saoCon(cat)).toBe(saoCon(td));
  });
  it("không bày món chưa đổi; dữ liệu gộp lệch thì sao còn không âm", () => {
    const td = co(5);
    expect(bayDo(td, "buom", true)).toBe(td);
    const lech = { ...td, trangTri: { daDoi: ["nhim", "nhim", "la"], dangBay: ["buom", "nhim", "nhim"] } };
    expect(saoCon(lech)).toBe(0);
    expect(ma(lech)).toEqual(["nhim"]);
  });
});
