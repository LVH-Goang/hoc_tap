// Lỗi phản biện đợt 4: kẹp lượt lúc gửi, ghi nguyên khối, nhập bé trùng, giờ học của lần làm lại, đồ trang trí.
import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { taoDongCo, type GoiGui, type MayChu } from "../src/luu-tru/dong-bo";
import { khoTam, moKho, type KhoDuLieu } from "../src/luu-tru/kho";
import { tienDoMoi, type Be, type TienDo } from "../src/luu-tru/kieu-luu";
import { docSaoLuu, nhapSaoLuu, xuatSaoLuu } from "../src/luu-tru/sao-luu";
import { gopTienDo } from "../src/luyen-tap/gop";
import { congGio, ghiTraLoi, luotHopLe, taoLuot } from "../src/luyen-tap/luot";

const U = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const ban = (id: string, bietDanh = "Na", lop: Be["lop"] = 2): Be => ({ id, bietDanh, conVat: "meo", lop, amThanh: true });
let so = 0;
const kieu = [["IndexedDB", () => moKho(`du-lieu-4-${++so}`)], ["bộ nhớ tạm", async () => khoTam()]] as const;

function dongCo(them: Partial<MayChu> = {}) {
  const goi: GoiGui[] = [], xoa: string[] = [], hoSo: string[] = [];
  const mayChu: MayChu = {
    async dongBo(g) { goi.push(g); return { ok: true, gt: { daNhan: g.luotHoc.length, trung: 0, loi: [], tienDo: [] } }; },
    async layThayDoi() { return { ok: true, gt: { luotHoc: [], traLoi: [], tienDoMay: [], conTroMoi: 0, conCon: false } }; },
    async dsBe() { return { ok: true, gt: [] }; },
    async luuBe(b) { hoSo.push(b.id); return { ok: true, gt: undefined }; },
    async xoaBe(id) { xoa.push(id); return { ok: true, gt: undefined }; },
    ...them,
  };
  const dc = taoDongCo({
    mayChu, daDangNhapNhanh: () => true, taiKhoanId: () => "u-toi", async dieuKien() { return "san-sang"; },
    dangOnline: () => true, ngheOnline: () => () => {}, datGio: () => 0, huyGio: () => {}, bayGio: () => new Date(),
  });
  return { dc, goi, xoa, hoSo };
}

describe.each(kieu)("kho %s", (_, tao) => {
  it("lượt làm dở quá 2 ngày hoặc đồng hồ lùi được kẹp lúc gửi, kho giữ nguyên", async () => {
    const k = await tao(), m = dongCo();
    await k.luuBe(ban(U(1))); await k.luuCaiDat(`beChu:${U(1)}`, "u-toi");
    const chung = { beId: U(1), maBai: "T1-01", ketThuc: "2026-12-10T00:00:00.000Z", soCau: 10, soDung: 8 };
    await k.ghiLuotHoc({ ...chung, id: U(10), batDau: "2026-12-01T00:00:00.000Z" });
    await k.ghiLuotHoc({ ...chung, id: U(11), batDau: "2026-12-11T00:00:00.000Z" });
    await m.dc.dongBoNgay(k, U(1));
    const gui = Object.fromEntries(m.goi.flatMap((g) => g.luotHoc).map((l) => [l.id, l.batDau]));
    expect(gui).toEqual({ [U(10)]: "2026-12-08T00:00:00.000Z", [U(11)]: "2026-12-10T00:00:00.000Z" });
    expect((await k.dsLuotHoc(U(1))).find((l) => l.id === U(10))!.batDau).toBe("2026-12-01T00:00:00.000Z");
  });

  it("thayBe: chỉ còn bé mới, dữ liệu của bé cũ đi theo bé cũ", async () => {
    const k = await tao();
    await k.luuBe(ban(U(1))); await k.luuTienDo({ ...tienDoMoi(U(1)), sao: 3 });
    await k.thayBe(U(1), ban(U(2)));
    expect((await k.dsBe()).map((b) => b.id)).toEqual([U(2)]);
    expect((await k.docTienDo(U(1))).sao).toBe(0);
  });

  it("lệnh xoá chờ: chưa gửi khi bé chưa xoá trên máy, huỷ được", async () => {
    const k = await tao(), m = dongCo();
    await k.luuBe(ban(U(1))); await k.luuCaiDat(`beChu:${U(1)}`, "u-toi");
    const huy = await m.dc.xepXoaBe(k, U(1));
    expect(await k.docCaiDat("beXoaCho")).toBe(U(1));
    await m.dc.dongBoNgay(k);
    expect(m.xoa).toEqual([]);
    await huy();
    expect(await k.docCaiDat("beXoaCho")).toBe("");
    await m.dc.xepXoaBe(k, U(1)); await k.xoaBe(U(1)); await m.dc.xoaBe(U(1));
    expect(m.xoa).toEqual([U(1)]);
  });

  it("lệnh xoá chờ: không ghi được thì ném lỗi", async () => {
    const k = await tao(), m = dongCo();
    const hong: KhoDuLieu = { ...k, async luuCaiDat() { throw new Error("đầy"); } };
    await expect(m.dc.xepXoaBe(hong, U(1))).rejects.toThrow();
  });

  const tep = async (be: Be) => {
    const nguon = khoTam();
    await nguon.luuBe(be); await nguon.luuTienDo({ ...tienDoMoi(be.id), sao: 7, trangTri: { daDoi: ["ghe"], dangBay: ["ghe"] } });
    await nguon.ghiLuotHoc({ id: U(20), beId: be.id, maBai: "T1-01", batDau: "2026-12-10T00:00:00.000Z", ketThuc: "2026-12-10T00:05:00.000Z", soCau: 10, soDung: 8 });
    const doc = docSaoLuu(JSON.stringify(await xuatSaoLuu(nguon)));
    if (!doc.ok) throw new Error(doc.loi);
    return doc.gt;
  };

  it("nhập bé khác mã trùng tên và hình: cùng lớp, chưa thuộc tài khoản thì gộp", async () => {
    const k = await tao();
    await k.luuBe(ban(U(1), "Na"));
    expect(await nhapSaoLuu(k, await tep(ban(U(2), "  NA ")))).toEqual({ beMoi: 0, beGop: 1, traLoiThem: 0, luotThem: 1, boQua: [] });
    expect((await k.dsBe()).map((b) => b.id)).toEqual([U(1)]);
    expect((await k.docTienDo(U(1))).trangTri).toEqual({ daDoi: ["ghe"], dangBay: ["ghe"] });
    expect(await k.dsLuotHoc(U(1))).toHaveLength(1);
  });

  it.each([["khác lớp", 3, ""], ["thuộc tài khoản", 2, "u-toi"]] as const)("nhập bé trùng %s thì bỏ qua kèm lý do", async (_t, lop, chu) => {
    const k = await tao();
    await k.luuBe(ban(U(1), "Na", lop)); await k.luuCaiDat(`beChu:${U(1)}`, chu);
    const kq = await nhapSaoLuu(k, await tep(ban(U(2), "Na")));
    expect(kq).toMatchObject({ beMoi: 0, beGop: 0, boQua: [U(2)] });
    expect(kq.lyDo![U(2)]).toContain("cùng tên và hình");
    expect(await k.dsBe()).toHaveLength(1);
  });

  it("chuyển bé học thử trùng tên và hình với bé của tài khoản thì không tạo trùng", async () => {
    const k = await tao(), m = dongCo({ async dsBe() { return { ok: true, gt: [ban(U(1), "Na")] }; } });
    await k.luuBe(ban(U(2), "na")); await k.luuBe(ban(U(3), "Bo"));
    const kq = await m.dc.chuyenTienDoThu(k);
    expect(kq).toMatchObject({ ok: false, loi: { thongBao: expect.stringContaining("cùng tên và hình") } });
    expect(m.hoSo).toEqual([U(3)]);
    expect(await k.docCaiDat(`beChu:${U(2)}`) ?? "").toBe("");
  });

  it("biệt danh chỉ gồm kí tự hỏng vẫn xuất rồi nhập lại được", async () => {
    const k = await tao();
    await k.luuBe(ban(U(1), "\u0000"));
    const tepXuat = await xuatSaoLuu(k);
    expect(tepXuat.be[0].hoSo.bietDanh).toBe("Bé");
    expect(docSaoLuu(JSON.stringify(tepXuat)).ok).toBe(true);
  });
});

describe("giờ học và đồ trang trí", () => {
  const luc = new Date("2026-12-10T03:00:00Z");
  const moi = (): TienDo => ({ ...tienDoMoi(U(1)), luot: taoLuot("T1-01", 1, tienDoMoi(U(1)), 1, "2026-12-10", luc) });
  const giay = (t: TienDo) => Object.values(t.ngay)[0].giay;

  it("làm lại cộng phần tăng thêm, câu tương tự tính riêng, mỗi câu tối đa 120 giây", () => {
    let t = ghiTraLoi(moi(), false, 50, luc);
    t = ghiTraLoi(t, false, 90, luc);
    expect(giay(t)).toBe(90);
    t = { ...t, luot: { ...t.luot!, hatTuongTu: 5 } };
    t = congGio(t, 40, luc);
    expect(giay(t)).toBe(130);
    t = congGio(t, 500, luc);
    expect(giay(t)).toBe(210);
    expect(Object.values(t.ngay)[0].soCau).toBe(1);
  });

  it("mở lại câu thì đồng hồ chạy lại từ 0 vẫn được cộng, không quá trần", () => {
    let t = ghiTraLoi(moi(), false, 100, luc);
    t = ghiTraLoi(t, true, 30, luc);
    expect(giay(t)).toBe(120);
  });

  it("mẫu mang tên thuộc tính có sẵn không được coi là hợp lệ", () => {
    const l = moi().luot!;
    expect(luotHopLe(l)).toBe(true);
    expect(luotHopLe({ ...l, cau: [{ ...l.cau[0], mau: "constructor" }] })).toBe(false);
  });

  it("gộp đồ trang trí: hợp món đã đổi, giữ cách bày của máy này", () => {
    const a: TienDo = { ...tienDoMoi(U(1)), trangTri: { daDoi: ["ghe", "ao"], dangBay: ["ao"] } };
    const b: TienDo = { ...tienDoMoi(U(1)), trangTri: { daDoi: ["den"], dangBay: ["den"] } };
    expect(gopTienDo(a, b).trangTri).toEqual({ daDoi: ["ao", "den", "ghe"], dangBay: ["ao"] });
    expect(gopTienDo(tienDoMoi(U(1)), b).trangTri).toEqual(b.trangTri);
    expect("trangTri" in gopTienDo(tienDoMoi(U(1)), tienDoMoi(U(1)))).toBe(false);
  });
});
