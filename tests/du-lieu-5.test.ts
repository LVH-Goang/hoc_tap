// Lỗi phản biện đợt 5: xoá nhầm bé đã chuyển, xoá bé nhà khác rồi mất tiến độ của chủ, mục ôn đã xoá sống lại,
// thay đổi chỉ ở tiến độ không được tính là chưa gửi, xoá tài khoản xoá luôn bé học thử.
import { describe, expect, it } from "vitest";
import { taoDongCo, type GoiGui, type MayChu, type PhuThuoc } from "../src/luu-tru/dong-bo";
import { beGiuKhiXoaTaiKhoan, locBeHocThu } from "../src/luu-tru/hoc-thu";
import { khoTam, type KhoDuLieu } from "../src/luu-tru/kho";
import { tienDoMoi, type Be, type TienDo } from "../src/luu-tru/kieu-luu";
import { gopTienDo, ghiOnXong } from "../src/luyen-tap/gop";

const U = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const ban = (id: string, bietDanh = "Na"): Be => ({ id, bietDanh, conVat: "meo", lop: 2, amThanh: true });

/** Máy chủ giả dùng chung cho nhiều máy: giữ hồ sơ bé và tiến độ theo (bé, máy), kéo về thì bỏ bản của chính máy hỏi */
function mayChuGia() {
  const be = new Map<string, Be>(), td = new Map<string, TienDo>(), goi: GoiGui[] = [], daXoa: string[] = [];
  let hongSau: string | null = null; // lưu hồ sơ bé này thì máy chủ nhận nhưng mạng rớt trước khi trả lời
  const mayChu: MayChu = {
    async dongBo(g) { goi.push(g); if (g.tienDo) td.set(`${g.beId}|${g.mayId}`, g.tienDo); return { ok: true, gt: { daNhan: g.traLoi.length, trung: 0, loi: [], tienDo: [] } }; },
    async layThayDoi({ beId, mayId }) {
      const tienDoMay = [...td].filter(([k]) => k.startsWith(`${beId}|`) && k !== `${beId}|${mayId}`).map(([k, v]) => ({ mayId: k.split("|")[1], duLieu: v, capNhat: "" }));
      return { ok: true, gt: { luotHoc: [], traLoi: [], tienDoMay, conTroMoi: 0, conCon: false } };
    },
    async dsBe() { return { ok: true, gt: [...be.values()] }; },
    async luuBe(b) { be.set(b.id, b); return hongSau === b.id ? { ok: false, matMang: true, loi: { ma: "LOI_MAY_CHU", thongBao: "rớt mạng", thuLai: true } } : { ok: true, gt: undefined }; },
    async xoaBe(id) { daXoa.push(id); be.delete(id); return { ok: true, gt: undefined }; },
  };
  return { mayChu, be, td, goi, daXoa, rotMang: (id: string) => { hongSau = id; } };
}

function may(mayChu: MayChu, uid = "u-a", kho: KhoDuLieu = khoTam()) {
  const s = { uid: uid as string | null };
  const pt: PhuThuoc = {
    mayChu, daDangNhapNhanh: () => s.uid !== null, taiKhoanId: () => s.uid, dieuKien: async () => (s.uid ? "san-sang" : "chua-dang-nhap"),
    dangOnline: () => true, ngheOnline: () => () => {}, datGio: () => 0, huyGio: () => {}, bayGio: () => new Date("2026-12-18T03:00:00Z"),
  };
  return { s, kho, dc: taoDongCo(pt), pt };
}
const cua = async (kho: KhoDuLieu, be: Be, uid: string) => { await kho.luuBe(be); await kho.luuCaiDat(`beChu:${be.id}`, uid); };
const nghi = () => new Promise((r) => setTimeout(r, 0));

describe("1. không chuyển sau khi chuyển dở", () => {
  it("bé đã vào tài khoản không nằm trong danh sách xoá", async () => {
    const sv = mayChuGia(), m = may(sv.mayChu);
    await m.kho.luuBe(ban(U(1), "Na")); await m.kho.luuBe(ban(U(2), "Bo"));
    const lucMo = await m.kho.dsBe();
    sv.rotMang(U(2));
    expect((await m.dc.chuyenTienDoThu(m.kho)).ok).toBe(false);
    expect((await locBeHocThu(m.dc, m.kho, lucMo)).map((b) => b.id)).toEqual([U(2)]);
  });
});

describe("2. xoá bé của tài khoản khác khỏi máy", () => {
  it.each([["người khác đăng nhập", "u-b"], ["đã hết phiên", null]] as const)("%s: chủ đăng nhập lại vẫn nhận được tiến độ, không gửi bản trắng đè lên", async (_t, ai) => {
    const sv = mayChuGia(), m = may(sv.mayChu);
    sv.be.set(U(1), ban(U(1))); await cua(m.kho, ban(U(1)), "u-a");
    await m.kho.luuTienDo({ ...tienDoMoi(U(1)), sao: 9 });
    await m.dc.dongBoNgay(m.kho);

    m.s.uid = ai;
    await m.dc.xepXoaBe(m.kho, U(1)); await m.kho.xoaBe(U(1)); await m.dc.xoaBe(U(1));
    expect(sv.daXoa).toEqual([]);

    m.s.uid = "u-a";
    await m.dc.dongBoNgay(m.kho);
    expect((await m.kho.docTienDo(U(1))).sao).toBe(9);
    expect([...sv.td.values()].some((t) => t.sao === 9)).toBe(true);
  });
});

describe("3. mục ôn đã xong không sống lại", () => {
  const muc = { maBai: "T1-01", mucDo: 1 as const, mau: "dem", bac: 3, ngayOn: "2026-12-10" };
  const k = "T1-01|1|dem";
  const cu: TienDo = { ...tienDoMoi(U(1)), on: { [k]: muc } };
  const xong = ghiOnXong(cu, { ...cu, on: {} }, "2026-12-12");

  it("bản cũ của máy kia không đưa mục đã xong trở lại, gộp chiều nào cũng vậy", () => {
    expect(gopTienDo(xong, cu).on).toEqual({});
    expect(gopTienDo(cu, xong).on).toEqual({});
    expect(gopTienDo(gopTienDo(cu, xong), cu).on).toEqual({});
  });
  it("làm sai lại sau đó thì mục mới vẫn được giữ", () => {
    const moi: TienDo = { ...tienDoMoi(U(1)), on: { [k]: { ...muc, bac: 0, ngayOn: "2026-12-13" } } };
    expect(gopTienDo(xong, moi).on).toEqual(moi.on);
  });
  it("không xoá mục nào thì tiến độ giữ nguyên đối tượng", () => {
    const sau = { ...cu, sao: 1 };
    expect(ghiOnXong(cu, sau, "2026-12-12")).toBe(sau);
  });
});

describe("4. thay đổi chỉ ở tiến độ", () => {
  it("được tính là chưa gửi, kể cả sau khi mở lại; gửi xong thì thôi", async () => {
    const sv = mayChuGia(), m = may(sv.mayChu);
    sv.be.set(U(1), ban(U(1))); await cua(m.kho, ban(U(1)), "u-a");
    expect(await m.dc.demChuaGui(m.kho)).toBe(0); // bé chưa học gì
    await nghi();
    await m.dc.dongBoNgay(m.kho);
    await m.kho.luuTienDo({ ...tienDoMoi(U(1)), trangTri: { daDoi: ["ghe"], dangBay: [] } });

    const moLai = taoDongCo({ ...m.pt, dieuKien: async () => "chua-dong-y" });
    expect(await moLai.demChuaGui(m.kho)).toBe(1);

    await m.dc.dongBoNgay(m.kho);
    expect(await m.dc.demChuaGui(m.kho)).toBe(0);
    expect(await taoDongCo(m.pt).demChuaGui(m.kho)).toBe(0);
  });

  it("tiến độ kéo từ máy khác về không bị tính là chưa gửi", async () => {
    const sv = mayChuGia(), a = may(sv.mayChu), b = may(sv.mayChu);
    sv.be.set(U(1), ban(U(1)));
    await cua(a.kho, ban(U(1)), "u-a"); await a.kho.luuTienDo({ ...tienDoMoi(U(1)), sao: 4 }); await a.dc.dongBoNgay(a.kho);
    await b.dc.dongBoNgay(b.kho);
    expect((await b.kho.docTienDo(U(1))).sao).toBe(4);
    expect(await b.dc.demChuaGui(b.kho)).toBe(0);
    expect(b.dc.trangThai().loai).toBe("da-dong-bo");
  });
});

describe("5. xoá tài khoản", () => {
  it("giữ bé học thử và bé của tài khoản khác", async () => {
    const m = may(mayChuGia().mayChu);
    await cua(m.kho, ban(U(1)), "u-a"); await cua(m.kho, ban(U(2), "Bo"), "u-b"); await m.kho.luuBe(ban(U(3), "Ti"));
    const giu = await beGiuKhiXoaTaiKhoan(m.dc, m.kho);
    expect(giu).toEqual([U(2), U(3)]);
    await m.kho.xoaTatCa(giu);
    expect((await m.kho.dsBe()).map((b) => b.id)).toEqual([U(2), U(3)]);
  });
});
