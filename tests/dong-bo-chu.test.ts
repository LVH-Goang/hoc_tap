// Đổi tài khoản và hết phiên trên máy dùng chung: dữ liệu, số đếm, việc đồng ý của nhà này không được sang nhà khác,
// và không bé nào bị bỏ quên. Máy chủ giả, đồng hồ giả, thư viện Supabase giả: không mạng, không Docker.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { taoDongCo, type DieuKien, type GoiGui, type MayChu, type PhuThuoc, type ThayDoi } from "../src/luu-tru/dong-bo";
import { khoTam, type KhoDuLieu } from "../src/luu-tru/kho";
import type { Be, TraLoiLuu } from "../src/luu-tru/kieu-luu";
import { taoDichVuSupabase } from "../src/luu-tru/tai-khoan-supabase";

const gia = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@supabase/supabase-js", async (goc) => ({ ...(await goc<typeof import("@supabase/supabase-js")>()), createClient: () => gia.client }));

const U = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const BE_1 = U(1), BE_2 = U(2);
const ban = (id: string, ten = "Bé"): Be => ({ id, bietDanh: ten, conVat: "meo", lop: 2, amThanh: true });
const traLoi = (id: string, beId: string): TraLoiLuu => ({
  id, beId, luotId: U(900), maBai: "T1-01", mau: "dem", mucDo: 1, hatGiong: 1, dapAnBe: "3", dung: true, lanThu: 1, tuongTu: false,
  luc: "2026-12-10T01:00:00.000Z", ngay: "2026-12-10", giay: 4,
});
const KHONG: ThayDoi = { luotHoc: [], traLoi: [], tienDoMay: [], conTroMoi: 0, conCon: false };

function tao() {
  const may = {
    be: new Map<string, Be>(),
    goiDongBo: [] as GoiGui[], luuBe: [] as { uid: string | null; beId: string }[],
    tuChoiId: new Set<string>(),
    /** Chạy trong lúc yêu cầu đang trên đường, để đổi tài khoản giữa chừng */
    giuaDsBe: () => {}, giuaLayThayDoi: () => {}, giuaLuuBe: () => {}, giuaXoaBe: () => {},
    xoaBe: [] as { uid: string | null; beId: string }[],
    thayDoi: KHONG,
  };
  const s = { uid: "u-a" as string | null, dk: "san-sang" as DieuKien, mang: true, coMang: () => {}, hen: [] as { viec: () => void; id: number }[], so: 0 };
  const mayChu: MayChu = {
    async dongBo(g) {
      may.goiDongBo.push(g);
      const loi = g.traLoi.filter((x) => may.tuChoiId.has(x.id)).map((x) => ({ id: x.id, ma: "DU_LIEU_SAI" }));
      return { ok: true, gt: { daNhan: g.traLoi.length - loi.length, trung: 0, loi, tienDo: [] } };
    },
    async layThayDoi() { may.giuaLayThayDoi(); return { ok: true, gt: may.thayDoi }; },
    async dsBe() { may.giuaDsBe(); return { ok: true, gt: [...may.be.values()] }; },
    async luuBe(b) { may.luuBe.push({ uid: s.uid, beId: b.id }); may.be.set(b.id, b); may.giuaLuuBe(); return { ok: true, gt: undefined }; },
    async xoaBe(id) { may.xoaBe.push({ uid: s.uid, beId: id }); may.be.delete(id); may.giuaXoaBe(); return { ok: true, gt: undefined }; },
  };
  const pt: PhuThuoc = {
    mayChu,
    daDangNhapNhanh: () => s.uid !== null,
    taiKhoanId: () => s.uid,
    dieuKien: async () => (s.uid === null ? "het-phien" : s.dk),
    dangOnline: () => s.mang,
    ngheOnline: (cb) => { s.coMang = cb; return () => {}; },
    datGio: (viec) => { const id = ++s.so; s.hen.push({ viec, id }); return id; },
    huyGio: (h) => { s.hen = s.hen.filter((x) => x.id !== h); },
    bayGio: () => new Date("2026-12-18T03:00:00.000Z"),
  };
  return { may, s, mayChu, dc: taoDongCo(pt), kho: khoTam() };
}
const nghiDongCo = async () => { for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0)); };
async function chayHetHen(s: ReturnType<typeof tao>["s"]) {
  for (let i = 0; s.hen.length && i < 20; i++) { s.hen.shift()!.viec(); await nghiDongCo(); }
}
const chu = (kho: KhoDuLieu, beId: string) => kho.docCaiDat(`beChu:${beId}`);
const beCua = async (kho: KhoDuLieu, be: Be, uid: string) => { await kho.luuBe(be); await kho.luuCaiDat(`beChu:${be.id}`, uid); };

describe("số dòng bị từ chối là của từng tài khoản", () => {
  it("A có dòng bị từ chối; B đăng nhập không thấy số đó, A quay lại vẫn thấy", async () => {
    const { may, s, dc, kho } = tao();
    await beCua(kho, ban(BE_1), "u-a"); may.be.set(BE_1, ban(BE_1));
    await kho.ghiTraLoi(traLoi(U(10), BE_1)); may.tuChoiId.add(U(10));
    await dc.dongBoNgay(kho);
    expect(dc.trangThai()).toMatchObject({ loai: "da-dong-bo", tuChoi: 1 });

    s.uid = null; dc.dieuKienDoi(); await nghiDongCo();
    s.uid = "u-b"; may.be.clear(); dc.dieuKienDoi(); await nghiDongCo(); await chayHetHen(s);
    expect(dc.trangThai()).not.toHaveProperty("tuChoi");
    await dc.dongBoNgay(kho);
    expect(dc.trangThai()).toMatchObject({ loai: "da-dong-bo" });
    expect(dc.trangThai()).not.toHaveProperty("tuChoi");

    s.uid = "u-a"; may.be.set(BE_1, ban(BE_1));
    await dc.dongBoNgay(kho);
    expect(dc.trangThai()).toMatchObject({ tuChoi: 1 });
  });

  it("đổi thẳng từ A sang B (đăng nhập ở tab khác, không qua đăng xuất): trạng thái cũ của A được tính lại", async () => {
    const { may, s, dc, kho } = tao();
    await beCua(kho, ban(BE_1), "u-a"); may.be.set(BE_1, ban(BE_1));
    await kho.ghiTraLoi(traLoi(U(10), BE_1)); may.tuChoiId.add(U(10));
    await dc.dongBoNgay(kho, BE_1);
    s.uid = "u-b"; dc.dieuKienDoi(); await nghiDongCo(); await chayHetHen(s);
    expect(dc.trangThai()).not.toHaveProperty("tuChoi");
  });
});

describe("đổi tài khoản giữa lúc đang gọi máy chủ", () => {
  it("đổi trong lúc kéo thay đổi: bé của A không bị ghi chủ là B, không ghi dòng và con trỏ", async () => {
    const { may, s, dc, kho } = tao();
    await beCua(kho, ban(BE_1), "u-a");
    const { beId: _, daGui: __, ...dong } = traLoi(U(50), BE_1);
    may.thayDoi = { ...KHONG, traLoi: [{ ...dong, beId: BE_1 }], conTroMoi: 7 };
    may.giuaLayThayDoi = () => { s.uid = "u-b"; };
    await dc.dongBoNgay(kho, BE_1);
    expect(await chu(kho, BE_1)).toBe("u-a");
    expect(await kho.dsTraLoi(BE_1)).toEqual([]);
    expect(await kho.docCaiDat(`conTro:${BE_1}`) ?? "").toBe("");
  });

  it("đổi trong lúc lấy danh sách bé: bé của B không bị ghi chủ là A, bé của A không bị gửi sang B", async () => {
    const { may, s, dc, kho } = tao();
    await beCua(kho, ban(BE_1, "CuaA"), "u-a"); await kho.luuCaiDat(`beCho:${BE_1}`, "1");
    may.giuaDsBe = () => { s.uid = "u-b"; may.be.set(BE_2, ban(BE_2, "CuaB")); };
    await dc.dongBoNgay(kho);
    expect(await chu(kho, BE_2) ?? "").not.toBe("u-a");
    expect(may.luuBe.filter((x) => x.beId === BE_1)).toEqual([]);
    expect(await chu(kho, BE_1)).toBe("u-a");
  });

  it("đổi giữa lúc chuyển tiến độ: các bé còn lại không được đưa lên tài khoản B", async () => {
    const { may, s, dc, kho } = tao();
    await kho.luuBe(ban(BE_1)); await kho.luuBe(ban(BE_2));
    may.giuaLuuBe = () => { s.uid = "u-b"; };
    await dc.chuyenTienDoThu(kho);
    expect(may.luuBe.filter((x) => x.uid === "u-b")).toEqual([]);
  });
});

describe("bé có dữ liệu mới lúc hết phiên không bị bỏ quên", () => {
  it("đăng nhập lại (ở tab khác): bé không nằm trong hàng đợi vẫn được gửi, chưa gửi xong thì không báo đã đồng bộ", async () => {
    const { may, s, dc, kho } = tao();
    await beCua(kho, ban(BE_1), "u-a"); await beCua(kho, ban(BE_2), "u-a");
    may.be.set(BE_1, ban(BE_1)); may.be.set(BE_2, ban(BE_2));
    await dc.dongBoNgay(kho, BE_1); // hàng đợi chỉ có bé 1
    s.uid = null; dc.dieuKienDoi(); await nghiDongCo();
    await kho.ghiTraLoi(traLoi(U(20), BE_2));
    dc.baoDuLieuMoi(kho, BE_2);
    expect(dc.trangThai()).toEqual({ loai: "het-phien" });

    const thay: { loai: string; con: number }[] = [];
    dc.nghe((t) => { if (t.loai === "da-dong-bo") void kho.dsTraLoiChuaGui(BE_2, 10).then((d) => thay.push({ loai: t.loai, con: d.length })); });
    s.uid = "u-a"; dc.dieuKienDoi(); await nghiDongCo(); await chayHetHen(s);
    expect(await kho.dsTraLoiChuaGui(BE_2, 10)).toEqual([]);
    expect(may.goiDongBo.some((g) => g.beId === BE_2)).toBe(true);
    expect(thay.filter((x) => x.con > 0)).toEqual([]);
    expect(dc.trangThai()).toMatchObject({ loai: "da-dong-bo" });
  });

  it("đăng nhập lại bằng tài khoản khác: bé của A vẫn ở lại máy, không gửi", async () => {
    const { may, s, dc, kho } = tao();
    await beCua(kho, ban(BE_1), "u-a"); await beCua(kho, ban(BE_2), "u-a");
    may.be.set(BE_1, ban(BE_1));
    await dc.dongBoNgay(kho, BE_1);
    s.uid = null; dc.dieuKienDoi(); await nghiDongCo();
    await kho.ghiTraLoi(traLoi(U(20), BE_2));
    may.goiDongBo.length = 0;
    s.uid = "u-b"; dc.dieuKienDoi(); await nghiDongCo(); await chayHetHen(s);
    expect(may.goiDongBo).toEqual([]);
    expect(await kho.dsTraLoiChuaGui(BE_2, 10)).toHaveLength(1);
  });
});

describe("lệnh xoá bé và số phần còn chờ", () => {
  const xoaLucMatMang = async () => {
    const t = tao();
    await beCua(t.kho, ban(BE_1), "u-a"); t.may.be.set(BE_1, ban(BE_1));
    await t.kho.ghiTraLoi(traLoi(U(10), BE_1));
    t.s.mang = false;
    await t.dc.dongBoNgay(t.kho); // biết kho
    t.dc.baoDuLieuMoi(t.kho, BE_1); await chayHetHen(t.s); // bé nằm trong hàng đợi
    expect((await t.dc.xoaBe(BE_1)).ok).toBe(true); await t.kho.xoaBe(BE_1);
    return t;
  };

  it("xoá bé đang trong hàng đợi lúc mất mạng: chưa gửi lệnh thì không báo đã đồng bộ, có mạng thì gửi", async () => {
    const { may, s, dc } = await xoaLucMatMang();
    expect(dc.trangThai()).toEqual({ loai: "cho-mang", conLai: 1 });
    s.mang = true; s.coMang(); await nghiDongCo(); await chayHetHen(s);
    expect(may.xoaBe).toEqual([{ uid: "u-a", beId: BE_1 }]);
    expect(dc.trangThai()).toMatchObject({ loai: "da-dong-bo" });
  });

  it("còn bé khác trong hàng đợi: có mạng lại vẫn gửi lệnh xoá", async () => {
    const t = tao();
    await beCua(t.kho, ban(BE_1), "u-a"); await beCua(t.kho, ban(BE_2), "u-a"); t.may.be.set(BE_1, ban(BE_1)); t.may.be.set(BE_2, ban(BE_2));
    await t.dc.dongBoNgay(t.kho);
    t.s.mang = false;
    await t.dc.xoaBe(BE_1); await t.kho.xoaBe(BE_1);
    t.s.mang = true; t.s.coMang(); await nghiDongCo(); await chayHetHen(t.s);
    expect(t.may.be.has(BE_1)).toBe(false);
    expect(t.dc.trangThai()).toMatchObject({ loai: "da-dong-bo" });
  });

  it("đổi tài khoản trong lúc lệnh xoá đang chạy: lệnh của A ở lại hàng", async () => {
    const t = await xoaLucMatMang();
    t.s.mang = true;
    t.may.giuaXoaBe = () => { t.s.uid = "u-b"; };
    await t.dc.dongBoNgay(t.kho);
    expect(await t.kho.docCaiDat("beXoaCho")).toBe(BE_1);
    expect(await t.kho.docCaiDat(`xoaChu:${BE_1}`)).toBe("u-a");
    expect(t.may.xoaBe.filter((x) => x.uid !== "u-a")).toEqual([]);
  });

  it("bé chỉ còn hồ sơ sửa chưa gửi (cờ beCho) vẫn được tính là một phần chờ", async () => {
    const { s, dc, kho } = tao();
    await beCua(kho, ban(BE_1), "u-a"); await kho.luuCaiDat(`beCho:${BE_1}`, "1");
    s.mang = false;
    await dc.dongBoNgay(kho);
    expect(dc.trangThai()).toEqual({ loai: "cho-mang", conLai: 1 });
  });

  it("lượt của A kết thúc sau khi đã sang B: trả ok false và không tự đặt đã đồng bộ cho B", async () => {
    const { may, s, dc, kho } = tao();
    await beCua(kho, ban(BE_1), "u-a");
    may.giuaLayThayDoi = () => { s.uid = "u-b"; s.dk = "chua-dong-y"; };
    const thay: string[] = [];
    dc.nghe((x) => thay.push(x.loai));
    expect((await dc.dongBoNgay(kho, BE_1)).ok).toBe(false);
    await nghiDongCo();
    expect(thay).not.toContain("da-dong-bo");
    expect(dc.trangThai()).toEqual({ loai: "chua-dong-y" });
  });
});

// ---------------------------------------------------------------- Việc đồng ý trong tai-khoan-supabase.ts
const phienCua = (uid: string) => ({
  access_token: `a.${Buffer.from(JSON.stringify({ iat: 1_800_000_000, sub: uid })).toString("base64url")}.c`,
  refresh_token: "r", user: { id: uid, email: "phu-huynh@vi-du.test", email_confirmed_at: "2026-12-01T00:00:00Z" },
});

describe("câu trả lời đồng ý của A về muộn không được dùng cho B", () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }); });
  afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });
  const nghi = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)); };

  it("B chưa đồng ý thì không có gì được gửi dưới tên B", async () => {
    const A = U(100), B = U(200);
    let phien = phienCua(A);
    let phat!: (su: string, p: unknown) => void;
    const choA: ((x: unknown) => void)[] = [];
    const daGoi: string[] = [];
    const bang = (ten: string) => {
      const chuoi: Record<string, unknown> = {
        then: (ok: (x: unknown) => unknown, hong: (e: unknown) => unknown) => {
          const uid = phien.user.id; // yêu cầu mang phiên lúc gửi
          if (ten === "dong_y" && uid === A) return new Promise((r) => choA.push(r)).then(ok, hong);
          return Promise.resolve({ data: [], error: null, status: 200 }).then(ok, hong);
        },
      };
      for (const f of ["select", "order", "limit", "insert", "delete", "eq"]) chuoi[f] = () => chuoi;
      chuoi.upsert = () => { daGoi.push(`upsert:${ten}`); return chuoi; };
      return chuoi;
    };
    gia.client = {
      auth: {
        async getSession() { return { data: { session: phien }, error: null }; },
        onAuthStateChange(cb: (su: string, p: unknown) => void) { phat = cb; return { data: { subscription: { unsubscribe() {} } } }; },
      },
      rpc: async (ten: string) => { daGoi.push(ten); return { data: null, error: null, status: 200 }; },
      from: bang,
    };
    const dv = taoDichVuSupabase("http://gia.invalid", "khoa-gia");
    await nghi(); // A: việc đồng ý đang được hỏi
    expect(choA.length).toBeGreaterThan(0);

    phien = phienCua(B); phat("SIGNED_IN", phien);
    await nghi();
    for (const r of choA) r({ data: [{ dong_y: true }], error: null, status: 200 });
    await nghi();

    const kho = khoTam();
    await beCua(kho, ban(BE_2), B);
    await kho.ghiTraLoi(traLoi(U(30), BE_2));
    expect(await dv.dongBoNgay(kho, BE_2)).toMatchObject({ ok: false, loi: { ma: "CHUA_DONG_Y" } });
    expect(daGoi).toEqual([]);
  });
});

describe("ghiDongY gửi bằng đúng token của người đã bấm", () => {
  it.each([["gửi được ngay", false], ["token hết hạn rồi đổi tài khoản", true]])("%s", async (_, hetHan) => {
    const A = U(100), B = U(200);
    let phien = phienCua(A);
    let phat!: (su: string, p: unknown) => void;
    const token: string[] = [];
    let lamMoi = 0;
    const bang = () => {
      let chen = false, dau = "";
      const chuoi: Record<string, unknown> = {
        then: (ok: (x: unknown) => unknown, hong: (e: unknown) => unknown) => {
          if (chen) {
            token.push(dau || `Bearer ${phien.access_token}`); // không đặt thì thư viện lấy phiên lúc gửi
            if (hetHan) { phien = phienCua(B); phat("SIGNED_IN", phien); return Promise.resolve({ data: null, error: { code: "PGRST301", message: "JWT expired" }, status: 401 }).then(ok, hong); }
          }
          return Promise.resolve({ data: [], error: null, status: 200 }).then(ok, hong);
        },
      };
      for (const f of ["select", "order", "limit", "delete", "eq", "upsert"]) chuoi[f] = () => chuoi;
      chuoi.insert = () => { chen = true; return chuoi; };
      chuoi.setHeader = (_ten: string, v: string) => { dau = v; return chuoi; };
      return chuoi;
    };
    gia.client = {
      auth: {
        async getSession() { return { data: { session: phien }, error: null }; },
        async refreshSession() { lamMoi++; return { data: { session: phien }, error: null }; },
        onAuthStateChange(cb: (su: string, p: unknown) => void) { phat = cb; return { data: { subscription: { unsubscribe() {} } } }; },
      },
      from: bang,
    };
    const dv = taoDichVuSupabase("http://gia.invalid", "khoa-gia");
    const cuaA = `Bearer ${phien.access_token}`;
    const cho = dv.ghiDongY("2026-12", true);
    if (!hetHan) { await Promise.resolve(); phien = phienCua(B); }
    const kq = await cho;
    expect(token).toEqual([cuaA]);
    expect(kq.ok).toBe(!hetHan);
    expect(lamMoi, "không làm mới phiên của người khác").toBe(0);
  });
});

const LOI_5XX = { ok: false as const, loi: { ma: "LOI_MAY_CHU" as const, thongBao: "Máy chủ bận.", thuLai: true } };

describe("việc chờ không bị bỏ quên khi lỗi", () => {
  it("tạo bé lúc mất mạng khi hàng đợi đã có bé khác: chưa gửi thì không báo đã đồng bộ, có mạng thì gửi", async () => {
    const { may, s, dc, kho } = tao();
    await beCua(kho, ban(BE_1), "u-a"); may.be.set(BE_1, ban(BE_1));
    await dc.dongBoNgay(kho);
    s.mang = false;
    await kho.luuBe(ban(BE_2)); expect((await dc.luuBe(ban(BE_2), true)).ok).toBe(false);
    expect(dc.trangThai()).toEqual({ loai: "cho-mang", conLai: 1 });
    s.mang = true; s.coMang(); await nghiDongCo(); await chayHetHen(s);
    expect(may.be.has(BE_2)).toBe(true);
    expect(dc.trangThai()).toMatchObject({ loai: "da-dong-bo" });
  });

  it("dongBoNgay gặp lỗi máy chủ: có hẹn thử lại, hẹn chạy thì gửi được", async () => {
    const { may, s, mayChu, dc, kho } = tao();
    await beCua(kho, ban(BE_1), "u-a"); may.be.set(BE_1, ban(BE_1));
    await kho.ghiTraLoi(traLoi(U(10), BE_1));
    const that = mayChu.dongBo;
    mayChu.dongBo = async () => LOI_5XX;
    expect((await dc.dongBoNgay(kho)).ok).toBe(false);
    expect(s.hen.length).toBe(1);
    mayChu.dongBo = that; await chayHetHen(s);
    expect(await kho.dsTraLoiChuaGui(BE_1, 10)).toEqual([]);
    expect(dc.trangThai()).toMatchObject({ loai: "da-dong-bo" });
  });

  it("lệnh xoá gặp lỗi máy chủ: có hẹn thử lại; không chặn việc gửi của bé khác", async () => {
    const { may, s, mayChu, dc, kho } = tao();
    await beCua(kho, ban(BE_1), "u-a"); await beCua(kho, ban(BE_2), "u-a"); may.be.set(BE_1, ban(BE_1)); may.be.set(BE_2, ban(BE_2));
    await dc.dongBoNgay(kho);
    const that = mayChu.xoaBe;
    mayChu.xoaBe = async () => LOI_5XX;
    await dc.xoaBe(BE_1); await kho.xoaBe(BE_1);
    await kho.ghiTraLoi(traLoi(U(20), BE_2));
    await dc.dongBoNgay(kho, BE_2);
    expect(await kho.dsTraLoiChuaGui(BE_2, 10)).toEqual([]);
    expect(s.hen.length).toBeGreaterThan(0);
    mayChu.xoaBe = that; await chayHetHen(s);
    expect(may.be.has(BE_1)).toBe(false);
    expect(dc.trangThai()).toMatchObject({ loai: "da-dong-bo" });
  });

  it("bé đã xoá ở máy khác: bỏ qua, không báo lỗi mãi, dữ liệu trên máy còn nguyên", async () => {
    const { may, mayChu, dc, kho } = tao();
    await beCua(kho, ban(BE_1), "u-a"); await kho.ghiTraLoi(traLoi(U(10), BE_1));
    let goi = 0;
    mayChu.dongBo = async () => { goi++; return { ok: false, loi: { ma: "KHONG_CO_QUYEN", thongBao: "x", thuLai: false } }; };
    expect((await dc.dongBoNgay(kho)).ok).toBe(true);
    expect((await dc.dongBoNgay(kho, BE_1)).ok).toBe(true);
    expect((await dc.dongBoNgay(kho)).ok).toBe(true);
    expect(goi).toBe(1); // thử một lần, biết đã xoá thì thôi
    expect(dc.trangThai()).toMatchObject({ loai: "da-dong-bo" });
    expect(may.be.size).toBe(0);
    expect(await kho.dsBe()).toHaveLength(1);
    expect(await kho.dsTraLoi(BE_1)).toHaveLength(1);
  });

  it("bé đã xoá ở máy khác, chỉ gửi một bé (chưa lấy danh sách): cũng bỏ qua", async () => {
    const { mayChu, dc, kho } = tao();
    await beCua(kho, ban(BE_1), "u-a"); await kho.ghiTraLoi(traLoi(U(10), BE_1));
    mayChu.dongBo = async () => ({ ok: false, loi: { ma: "KHONG_CO_QUYEN", thongBao: "x", thuLai: false } });
    expect((await dc.dongBoNgay(kho, BE_1)).ok).toBe(true);
    expect(dc.trangThai()).toMatchObject({ loai: "da-dong-bo" });
  });

  it("bé bị xoá ở máy khác sau khi đã gửi tiến độ: lúc kéo bị từ chối quyền cũng bỏ qua", async () => {
    const { may, mayChu, dc, kho } = tao();
    await beCua(kho, ban(BE_1), "u-a"); may.be.set(BE_1, ban(BE_1));
    await dc.dongBoNgay(kho);
    may.be.clear();
    mayChu.layThayDoi = async () => ({ ok: false, loi: { ma: "KHONG_CO_QUYEN", thongBao: "x", thuLai: false } });
    expect((await dc.dongBoNgay(kho)).ok).toBe(true);
    expect(dc.trangThai()).toMatchObject({ loai: "da-dong-bo" });
  });

  it("máy chủ từ chối tiến độ: gửi một gói rồi thôi", async () => {
    const { may, mayChu, dc, kho } = tao();
    await beCua(kho, ban(BE_1), "u-a"); may.be.set(BE_1, ban(BE_1));
    let goi = 0;
    mayChu.dongBo = async () => { goi++; return { ok: true, gt: { daNhan: 0, trung: 0, loi: [{ id: "tienDo", ma: "DU_LIEU_SAI" }], tienDo: [] } }; };
    expect((await dc.dongBoNgay(kho)).ok).toBe(true);
    expect(goi).toBe(1);
  });

  it("sửa hồ sơ trong lúc đang lấy danh sách bé: bản sửa không bị đè", async () => {
    const { may, mayChu, dc, kho } = tao();
    await beCua(kho, ban(BE_1, "Cu"), "u-a"); may.be.set(BE_1, ban(BE_1, "MayKhac"));
    const that = mayChu.dsBe;
    mayChu.dsBe = async () => { const cu = await that(); await kho.luuBe(ban(BE_1, "Moi")); await dc.luuBe(ban(BE_1, "Moi")); return cu; };
    await dc.dongBoNgay(kho);
    expect((await kho.dsBe())[0].bietDanh).toBe("Moi");
  });
});
