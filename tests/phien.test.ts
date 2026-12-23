// Phiên đăng nhập trong src/luu-tru/tai-khoan-supabase.ts. Thư viện Supabase được giả lập: không mạng, không Docker.
// Chỉ thay createClient; các lớp lỗi và isAuthRetryableFetchError là bản thật. Client giả cư xử theo auth-js 2.120.1:
//  - làm mới bị từ chối hẳn khi token đã hết hạn thật: xoá phiên, phát SIGNED_OUT rồi mới trả lỗi;
//  - làm mới bị từ chối khi token còn hạn (làm mới sớm): giữ phiên, không phát gì;
//  - đăng xuất trong lúc đang làm mới: kết quả làm mới bị bỏ (AuthRefreshDiscardedError);
//  - không còn phiên mà gọi làm mới: AuthSessionMissingError.
import {
  AuthApiError, AuthRefreshDiscardedError, AuthRetryableFetchError, AuthSessionMissingError, FunctionsFetchError, FunctionsHttpError,
} from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { khoTam } from "../src/luu-tru/kho";
import { taoDichVuSupabase } from "../src/luu-tru/tai-khoan-supabase";

const gia = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@supabase/supabase-js", async (goc) => ({ ...(await goc<typeof import("@supabase/supabase-js")>()), createClient: () => gia.client }));

const U = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const UID = U(100), BE = U(1), CAU = U(10);

const phienGia = () => ({
  access_token: `a.${Buffer.from(JSON.stringify({ iat: 1_800_000_000, amr: [{ method: "password", timestamp: 1_800_000_000 }] })).toString("base64url")}.c`,
  refresh_token: "r",
  user: { id: UID, email: "phu-huynh@vi-du.test", email_confirmed_at: "2026-12-01T00:00:00Z" },
});
type Phien = ReturnType<typeof phienGia>;

const matMang = () => new AuthRetryableFetchError("Failed to fetch", 0);
const mayChu503 = () => new AuthRetryableFetchError("Service Unavailable", 503);
const tuChoiHan = () => new AuthApiError("Invalid Refresh Token: Refresh Token Not Found", 400, "refresh_token_not_found");
const jwtHetHan = () => ({ data: null, error: { code: "PGRST301", message: "JWT expired" }, status: 401 });
const ham401 = () => ({ data: null, error: new FunctionsHttpError(new Response(JSON.stringify({ msg: "Invalid JWT" }), { status: 401 })) });

const LOI_TAM_THOI: [string, () => AuthRetryableFetchError][] = [["mất mạng", matMang], ["máy chủ xác thực trả 503", mayChu503]];

type TraLoiRpc = { data: unknown; error: unknown; status: number };
const rpcTot = (ten: string): TraLoiRpc => ({
  status: 200, error: null,
  data: ten === "dong_bo_hoc_tap" ? { daNhan: 1, trung: 0, loi: [], tienDo: [] }
    : ten === "lay_thay_doi" ? { luotHoc: [], traLoi: [], tienDoMay: [], conTroMoi: 0, conCon: false }
    : { gioHoc: 0, soCau: 0, soDung: 0, baiVung: [], baiCanLuyen: [] },
});

function tao(dau: { phien?: Phien | null; loiDoc?: AuthRetryableFetchError | AuthApiError } = {}) {
  const s = {
    luu: dau.phien === undefined ? phienGia() : dau.phien,     // phiên thư viện đang trả cho getSession
    loiDoc: dau.loiDoc as unknown,                             // getSession trả phiên rỗng kèm lỗi này
    nghe: null as null | ((su: string, p: Phien | null) => void),
    rpcDaGoi: [] as string[], soLamMoi: 0, soGoiHam: 0,
    rpc: async (ten: string): Promise<TraLoiRpc> => rpcTot(ten),
    lamMoi: async (): Promise<{ data: { session: Phien | null }; error: unknown }> => {
      const p = phienGia(); s.luu = p; s.phat("TOKEN_REFRESHED", p);
      return { data: { session: p }, error: null };
    },
    ham: async (): Promise<{ data: unknown; error: unknown }> => ({ data: { be: [], luot_hoc: [], tra_loi: [], tien_do: [], dong_y: [] }, error: null }),
    phat(su: string, p: Phien | null) { s.nghe?.(su, p); },
  };
  const bang = (ten: string) => {
    const chuoi: Record<string, unknown> = {
      then: (ok: (x: unknown) => unknown, hong: (e: unknown) => unknown) =>
        Promise.resolve({ data: ten === "dong_y" ? [{ phien_ban: "2026-12", dong_y: true, luc: "2026-12-01T00:00:00Z" }] : [], error: null, status: 200 }).then(ok, hong),
    };
    for (const ham of ["select", "order", "limit", "insert", "upsert", "delete", "eq"]) chuoi[ham] = () => chuoi;
    return chuoi;
  };
  gia.client = {
    auth: {
      async getSession() { return s.loiDoc ? { data: { session: null }, error: s.loiDoc } : { data: { session: s.luu }, error: null }; },
      refreshSession() { s.soLamMoi++; return s.lamMoi(); },
      onAuthStateChange(cb: (su: string, p: Phien | null) => void) { s.nghe = cb; return { data: { subscription: { unsubscribe() {} } } }; },
      async signOut() { s.luu = null; s.phat("SIGNED_OUT", null); return { error: null }; },
    },
    rpc(ten: string) { s.rpcDaGoi.push(ten); return s.rpc(ten); },
    from: bang,
    functions: { invoke() { s.soGoiHam++; return s.ham(); } },
  };
  return { s, dv: taoDichVuSupabase("http://gia.invalid", "khoa-gia") };
}

/** Đợi các chuỗi promise chạy xong (setImmediate không bị giả lập) */
const nghi = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)); };

/** Kho có một bé của tài khoản đang đăng nhập và một câu trả lời chưa gửi */
async function khoCoDongCho() {
  const kho = khoTam();
  await kho.luuBe({ id: BE, bietDanh: "Na", conVat: "meo", lop: 2, amThanh: true });
  await kho.luuCaiDat(`beChu:${BE}`, UID);
  await kho.ghiTraLoi({ id: CAU, beId: BE, luotId: U(900), maBai: "T1-01", mau: "dem", mucDo: 1, hatGiong: 1, dapAnBe: "3", dung: true, lanThu: 1, tuongTu: false, luc: "2026-12-10T01:00:00.000Z", ngay: "2026-12-10", giay: 4 });
  return kho;
}
const conCho = async (kho: ReturnType<typeof khoTam>) => (await kho.dsTraLoiChuaGui(BE, 100)).map((x) => x.id);

beforeEach(() => { vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }); });
afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });

describe("1. getSession lỗi tạm thời không làm mất phiên đang có", () => {
  it.each(LOI_TAM_THOI)("%s lúc token hết hạn: phien() vẫn trả phiên", async (_, loi) => {
    const { s, dv } = tao();
    expect((await dv.phien())?.id).toBe(UID);
    s.loiDoc = loi();
    expect((await dv.phien())?.id).toBe(UID);
  });

  it("đối chứng: máy không còn phiên và không có lỗi thì phien() trả null", async () => {
    const { s, dv } = tao();
    expect((await dv.phien())?.id).toBe(UID);
    s.luu = null;
    expect(await dv.phien()).toBeNull();
  });
});

describe("2. RPC trả 401", () => {
  const luonHetHan = async () => jwtHetHan();

  it.each([
    ...LOI_TAM_THOI.map(([ten, loi]) => [ten, async () => ({ data: { session: null }, error: loi() })] as const),
    ["refreshSession ném lỗi mạng", async (): Promise<never> => { throw new TypeError("Failed to fetch"); }] as const,
  ])("làm mới lỗi tạm thời (%s): coi là mất mạng, giữ dòng chờ gửi, có mạng lại thì gửi được", async (_, lamMoi) => {
    const { s, dv } = tao();
    const kho = await khoCoDongCho();
    const tot = s.lamMoi;
    s.rpc = luonHetHan; s.lamMoi = lamMoi;
    const lichSu: string[] = [];
    dv.ngheDongBo((t) => lichSu.push(t.loai));

    const kq = await dv.dongBoNgay(kho, BE);

    expect(kq).toMatchObject({ ok: false, loi: { ma: "LOI_MAY_CHU", thuLai: true } });
    expect(dv.trangThaiDongBo().loai).toBe("cho-mang");
    expect(lichSu).not.toContain("het-phien");
    expect(await conCho(kho)).toEqual([CAU]);
    expect((await kho.dsTraLoi(BE))[0].biTuChoi).toBeFalsy();
    expect((await dv.phien())?.id).toBe(UID);

    s.rpc = async (ten) => rpcTot(ten); s.lamMoi = tot;
    expect((await dv.dongBoNgay(kho, BE)).ok).toBe(true);
    expect(await conCho(kho)).toEqual([]);
  });

  it("làm mới bị từ chối hẳn, thư viện xoá phiên: báo hết phiên, dòng chờ gửi còn nguyên", async () => {
    const { s, dv } = tao();
    const kho = await khoCoDongCho();
    s.rpc = luonHetHan;
    s.lamMoi = async () => { s.luu = null; s.phat("SIGNED_OUT", null); return { data: { session: null }, error: tuChoiHan() }; };

    expect(await dv.dongBoNgay(kho, BE)).toMatchObject({ ok: false, loi: { ma: "HET_PHIEN" } });
    expect(dv.trangThaiDongBo()).toEqual({ loai: "het-phien" });
    expect(await conCho(kho)).toEqual([CAU]);
  });

  it("làm mới bị từ chối khi token còn hạn (thư viện giữ phiên): vẫn báo hết phiên và ngừng gọi máy chủ", async () => {
    const { s, dv } = tao();
    const kho = await khoCoDongCho();
    s.rpc = luonHetHan;
    s.lamMoi = async () => ({ data: { session: null }, error: tuChoiHan() });

    expect(await dv.dongBoNgay(kho, BE)).toMatchObject({ ok: false, loi: { ma: "HET_PHIEN" } });
    const soGoi = s.rpcDaGoi.length;
    expect(await dv.dongBoNgay(kho, BE)).toMatchObject({ ok: false, loi: { ma: "HET_PHIEN" } });
    expect(s.rpcDaGoi).toHaveLength(soGoi);
    expect(dv.trangThaiDongBo()).toEqual({ loai: "het-phien" });
  });

  it("làm mới được mà máy chủ vẫn 401: gọi lại đúng một lần rồi báo hết phiên", async () => {
    const { s, dv } = tao();
    const kho = await khoCoDongCho();
    s.rpc = luonHetHan;

    expect(await dv.dongBoNgay(kho, BE)).toMatchObject({ ok: false, loi: { ma: "HET_PHIEN" } });
    expect(s.soLamMoi).toBe(1);
    expect(s.rpcDaGoi).toEqual(["dong_bo_hoc_tap", "dong_bo_hoc_tap"]);
    expect(dv.trangThaiDongBo()).toEqual({ loai: "het-phien" });
    // Cờ hết phiên được nhớ: lần sau không gọi máy chủ nữa
    expect((await dv.dongBoNgay(kho, BE)).ok).toBe(false);
    expect(s.rpcDaGoi).toHaveLength(2);
    expect(await conCho(kho)).toEqual([CAU]);
  });

  it("làm mới được và máy chủ nhận: đồng bộ xong bình thường", async () => {
    const { s, dv } = tao();
    const kho = await khoCoDongCho();
    let lan = 0;
    s.rpc = async (ten) => (lan++ === 0 ? jwtHetHan() : rpcTot(ten));

    expect((await dv.dongBoNgay(kho, BE)).ok).toBe(true);
    expect(s.soLamMoi).toBe(1);
    expect(await conCho(kho)).toEqual([]);
    expect(dv.trangThaiDongBo().loai).toBe("da-dong-bo");
  });

  it("đăng xuất chủ động trong lúc RPC đang chờ, rồi RPC mới trả 401: không báo hết phiên", async () => {
    const { s, dv } = tao();
    const kho = await khoCoDongCho();
    let traRpc!: (x: TraLoiRpc) => void;
    s.rpc = () => new Promise((ok) => { traRpc = ok; });
    s.lamMoi = async () => ({ data: { session: null }, error: new AuthSessionMissingError() });
    const cho = dv.dongBoNgay(kho, BE);
    await nghi();
    expect(s.rpcDaGoi).toEqual(["dong_bo_hoc_tap"]);

    await dv.dangXuat();
    await nghi();
    const lichSu: string[] = [];
    dv.ngheDongBo((t) => lichSu.push(t.loai));
    traRpc(jwtHetHan());
    await cho; await nghi();

    expect(lichSu).not.toContain("het-phien");
    expect(dv.trangThaiDongBo().loai).not.toBe("het-phien");
  });

  it("đăng xuất chủ động trong lúc đang làm mới phiên: không báo hết phiên", async () => {
    const { s, dv } = tao();
    const kho = await khoCoDongCho();
    s.rpc = luonHetHan;
    let traLamMoi!: (x: { data: { session: null }; error: unknown }) => void;
    s.lamMoi = () => new Promise((ok) => { traLamMoi = ok; });
    const cho = dv.dongBoNgay(kho, BE);
    await nghi();
    expect(s.soLamMoi).toBe(1);

    await dv.dangXuat();
    await nghi();
    const lichSu: string[] = [];
    dv.ngheDongBo((t) => lichSu.push(t.loai));
    traLamMoi({ data: { session: null }, error: new AuthRefreshDiscardedError() });
    await cho; await nghi();

    expect(lichSu).not.toContain("het-phien");
    expect(dv.trangThaiDongBo().loai).not.toBe("het-phien");
    // Lần đồng bộ sau (màn hình hoặc nền) cũng phải nói "chưa đăng nhập", không đòi đăng nhập lại
    await dv.dongBoNgay(kho, BE);
    expect(dv.trangThaiDongBo()).toEqual({ loai: "chua-dang-nhap" });
  });
});

describe("3. Nạp trang chưa đọc được phiên, sau đó chỉ có TOKEN_REFRESHED", () => {
  async function napLucMatMang() {
    const t = tao({ loiDoc: matMang() });
    const nhan: (string | null)[] = [];
    t.dv.ngheDoiPhien((p) => nhan.push(p?.id ?? null));
    t.s.phat("INITIAL_SESSION", null);
    await nghi();
    expect(await t.dv.phien()).toBeNull();
    return { ...t, nhan };
  }
  const coMangLai = async (s: ReturnType<typeof tao>["s"]) => { s.loiDoc = undefined; s.phat("TOKEN_REFRESHED", s.luu); await nghi(); };

  it("người nghe được báo có phiên và trạng thái đồng bộ không còn là chưa đăng nhập", async () => {
    const { s, dv, nhan } = await napLucMatMang();
    expect(dv.trangThaiDongBo()).toEqual({ loai: "chua-dang-nhap" });

    await coMangLai(s);

    expect(nhan).toEqual([UID]);
    expect(dv.trangThaiDongBo().loai).toBe("da-dong-bo");
  });

  it("dòng chờ gửi trên máy được gửi đi", async () => {
    const { s, dv } = await napLucMatMang();
    const kho = await khoCoDongCho();
    expect(await dv.demChuaGui(kho)).toBe(0); // chưa biết là ai nên chưa đếm bé nào là của mình
    await nghi();
    expect(s.rpcDaGoi).toEqual([]);

    await coMangLai(s);

    expect(s.rpcDaGoi).toContain("dong_bo_hoc_tap");
    expect(await conCho(kho)).toEqual([]);
  });

  it("TOKEN_REFRESHED thường lệ khi đã có phiên thì không báo người nghe lần nữa", async () => {
    const { s, dv } = tao();
    await nghi();
    const nghe = vi.fn();
    dv.ngheDoiPhien(nghe);
    s.phat("TOKEN_REFRESHED", phienGia());
    await nghi();
    expect(nghe).not.toHaveBeenCalled();
  });
});

describe("4. Edge Function trả 401", () => {
  const goi: [string, (dv: ReturnType<typeof tao>["dv"]) => Promise<unknown>][] = [
    ["xuatDuLieu", (dv) => dv.xuatDuLieu()],
    ["xoaGiaDinh", (dv) => dv.xoaGiaDinh("XOA")],
  ];

  describe.each(goi)("%s", (_, chay) => {
    it.each(LOI_TAM_THOI)("làm mới lỗi tạm thời (%s): lỗi thử lại được, không gọi hàm lần hai, giữ phiên", async (_t, loi) => {
      const { s, dv } = tao();
      s.ham = async () => ham401();
      s.lamMoi = async () => ({ data: { session: null }, error: loi() });

      expect(await chay(dv)).toMatchObject({ ok: false, loi: { ma: "LOI_MAY_CHU", thuLai: true } });
      expect(s.soLamMoi).toBe(1);
      expect(s.soGoiHam).toBe(1);
      expect((await dv.phien())?.id).toBe(UID);
    });

    it("làm mới bị từ chối: báo hết phiên, không gọi hàm lần hai", async () => {
      const { s, dv } = tao();
      s.ham = async () => ham401();
      s.lamMoi = async () => ({ data: { session: null }, error: tuChoiHan() });

      expect(await chay(dv)).toMatchObject({ ok: false, loi: { ma: "HET_PHIEN" } });
      expect(s.soGoiHam).toBe(1);
    });
  });

  it("đối chứng: làm mới được thì gọi lại hàm và trả kết quả", async () => {
    const { s, dv } = tao();
    const tot = s.ham;
    s.ham = async () => (s.soGoiHam === 1 ? ham401() : tot());

    expect((await dv.xuatDuLieu()).ok).toBe(true);
    expect(s.soGoiHam).toBe(2);
    expect(s.soLamMoi).toBe(1);
  });

  it("không tới được hàm (mất mạng): lỗi thử lại được, không làm mới phiên", async () => {
    const { s, dv } = tao();
    s.ham = async () => ({ data: null, error: new FunctionsFetchError(new TypeError("Failed to fetch")) });

    expect(await dv.xuatDuLieu()).toMatchObject({ ok: false, loi: { thuLai: true } });
    expect(s.soLamMoi).toBe(0);
    expect(s.soGoiHam).toBe(1);
  });
});

// ------------------------------------------------------------------ Dấu đăng nhập trong localStorage và trạng thái "hết phiên"

/** localStorage giả: môi trường node không có. Dùng chung cho mọi "lần mở web" trong một test, như cùng một máy */
function gaLocalStorage() {
  const o = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => o.get(k) ?? null,
    setItem: (k: string, v: string) => { o.set(k, String(v)); },
    removeItem: (k: string) => { o.delete(k); },
  });
  return o;
}
const DAU = "khu-vuon-co-phien";
const HET_PHIEN = { loai: "het-phien" } as const;
const CHUA_DANG_NHAP = { loai: "chua-dang-nhap" } as const;
const loi429 = () => new AuthApiError("Request rate limit reached", 429, "over_request_rate_limit");
const TAM_THOI_KHI_LAM_MOI = [...LOI_TAM_THOI, ["quá nhiều yêu cầu 429", loi429]] as const;
const choLau = async () => { await nghi(); await vi.advanceTimersByTimeAsync(600_000); await nghi(); };

/** Phiên có access_token khác phiên đầu (đăng nhập lại), hoặc của người dùng khác */
const phienKhac = (idNguoi: string = UID): Phien => {
  const p = phienGia();
  return { ...p, access_token: `a.${Buffer.from(JSON.stringify({ iat: 1_800_000_999, sub: idNguoi })).toString("base64url")}.c`, user: { ...p.user, id: idNguoi } };
};
const NGUOI_KHAC = U(200);

/** Đếm mọi đường đi ra máy chủ của client giả (rpc và functions đã đếm sẵn trong s) và fetch */
function demMang() {
  const client = gia.client as { from: (t: string) => unknown };
  const goc = client.from;
  const dsBang: string[] = [];
  client.from = (ten) => { dsBang.push(ten); return goc(ten); };
  const fetchGia = vi.fn(async () => { throw new TypeError("test không được gọi mạng thật"); });
  vi.stubGlobal("fetch", fetchGia);
  return { dsBang, fetchGia };
}

describe("5. Dấu đăng nhập và trạng thái hết phiên", () => {
  let may: Map<string, string>;
  beforeEach(() => { may = gaLocalStorage(); });
  afterEach(() => { vi.unstubAllGlobals(); });

  /** Mở web khi đang đăng nhập, đợi ổn định */
  async function moDaDangNhap() {
    const t = tao();
    const kho = await khoCoDongCho();
    await nghi();
    expect(may.get(DAU)).toBe("1");
    return { ...t, kho };
  }

  describe("phiên bị thu hồi (SIGNED_OUT không do phụ huynh, không có yêu cầu nào đang chờ)", () => {
    const thuHoi = (s: ReturnType<typeof tao>["s"]) => { s.luu = null; s.phat("SIGNED_OUT", null); };

    it("báo hết phiên, và báo dữ liệu mới sau đó vẫn là hết phiên, không gửi gì", async () => {
      const { s, dv, kho } = await moDaDangNhap();
      thuHoi(s);
      await nghi();
      expect(dv.trangThaiDongBo()).toEqual(HET_PHIEN);

      dv.baoDuLieuMoi(kho, BE);
      expect(dv.trangThaiDongBo()).toEqual(HET_PHIEN);
      await choLau();
      expect(dv.trangThaiDongBo()).toEqual(HET_PHIEN);
      expect(s.rpcDaGoi).toEqual([]);
      expect(await conCho(kho)).toEqual([CAU]);
    });

    it("báo dữ liệu mới ngay trong cùng nhịp với SIGNED_OUT: cuối cùng vẫn là hết phiên", async () => {
      const { s, dv, kho } = await moDaDangNhap();
      thuHoi(s);
      dv.baoDuLieuMoi(kho, BE);
      await choLau();
      expect(dv.trangThaiDongBo()).toEqual(HET_PHIEN);
    });

    it("không đọc được localStorage: phiên bị thu hồi vẫn là hết phiên, tự thoát vẫn là chưa đăng nhập", async () => {
      const chan = () => { throw new Error("SecurityError"); };
      vi.stubGlobal("localStorage", { getItem: chan, setItem: chan, removeItem: chan });

      const a = tao();
      await nghi();
      thuHoi(a.s);
      await choLau();
      expect(a.dv.trangThaiDongBo()).toEqual(HET_PHIEN);

      const b = tao();
      await nghi();
      await b.dv.dangXuat();
      await choLau();
      expect(b.dv.trangThaiDongBo()).toEqual(CHUA_DANG_NHAP);
    });

    it("tải lại trang sau đó: vẫn là hết phiên", async () => {
      const { s } = await moDaDangNhap();
      thuHoi(s);
      await nghi();
      const lan2 = tao({ phien: null });
      await nghi();
      expect(lan2.dv.trangThaiDongBo()).toEqual(HET_PHIEN);
    });
  });

  describe("lúc mở web", () => {
    async function mo(dau: Parameters<typeof tao>[0]) {
      const t = tao(dau);
      const mang = demMang();
      t.s.phat("INITIAL_SESSION", null);
      await nghi();
      return { ...t, ...mang };
    }

    it.each([
      ["getSession trả rỗng không lỗi", { phien: null }],
      ["getSession bị từ chối hẳn", { phien: null, loiDoc: tuChoiHan() }],
    ])("máy có dấu đăng nhập mà %s: hết phiên", async (_, dau) => {
      may.set(DAU, "1");
      const { dv, s } = await mo(dau);
      expect(dv.trangThaiDongBo()).toEqual(HET_PHIEN);
      const kho = await khoCoDongCho();
      dv.baoDuLieuMoi(kho, BE);
      await choLau();
      expect(dv.trangThaiDongBo()).toEqual(HET_PHIEN);
      expect(s.rpcDaGoi).toEqual([]);
    });

    it("thư viện xoá phiên bị từ chối và phát SIGNED_OUT lúc khởi động: hết phiên", async () => {
      may.set(DAU, "1");
      const { dv, s } = tao({ phien: null, loiDoc: tuChoiHan() });
      s.phat("SIGNED_OUT", null);
      s.phat("INITIAL_SESSION", null);
      await nghi();
      expect(dv.trangThaiDongBo()).toEqual(HET_PHIEN);
    });

    it.each(TAM_THOI_KHI_LAM_MOI)("máy có dấu đăng nhập, getSession lỗi tạm thời (%s): không báo hết phiên", async (_, loi) => {
      may.set(DAU, "1");
      const { dv, s } = await mo({ phien: null, loiDoc: loi() });
      const lichSu: string[] = [dv.trangThaiDongBo().loai];
      dv.ngheDongBo((t) => lichSu.push(t.loai));
      const kho = await khoCoDongCho();
      await dv.phien();
      dv.baoDuLieuMoi(kho, BE);
      await dv.dongBoNgay(kho, BE);
      await choLau();
      expect(lichSu).not.toContain("het-phien");
      expect(dv.trangThaiDongBo().loai).not.toBe("het-phien");
      expect(may.get(DAU)).toBe("1");
      expect(await conCho(kho)).toEqual([CAU]);

      // Có mạng lại: thư viện làm mới được, dữ liệu được gửi
      s.loiDoc = undefined; s.luu = phienGia(); s.phat("TOKEN_REFRESHED", s.luu);
      await choLau();
      expect(dv.trangThaiDongBo().loai).toBe("da-dong-bo");
      expect(await conCho(kho)).toEqual([]);
    });

    it("máy chưa từng đăng nhập: chưa đăng nhập, không có yêu cầu mạng nào", async () => {
      const { dv, s, dsBang, fetchGia } = await mo({ phien: null });
      const kho = await khoCoDongCho();
      expect(await dv.phien()).toBeNull();
      dv.baoDuLieuMoi(kho, BE);
      await dv.dongBoNgay(kho, BE);
      await dv.demChuaGui(kho);
      await choLau();
      expect(dv.trangThaiDongBo()).toEqual(CHUA_DANG_NHAP);
      expect({ rpc: s.rpcDaGoi, bang: dsBang, lamMoi: s.soLamMoi, ham: s.soGoiHam, fetch: fetchGia.mock.calls.length })
        .toEqual({ rpc: [], bang: [], lamMoi: 0, ham: 0, fetch: 0 });
      expect(may.has(DAU)).toBe(false);
    });
  });

  describe("tự đăng xuất", () => {
    async function kiemSauThoat(t: Awaited<ReturnType<typeof moDaDangNhap>>) {
      await nghi();
      expect(t.dv.trangThaiDongBo()).toEqual(CHUA_DANG_NHAP);
      t.dv.baoDuLieuMoi(t.kho, BE);
      await choLau();
      expect(t.dv.trangThaiDongBo()).toEqual(CHUA_DANG_NHAP);
      expect(may.has(DAU)).toBe(false);
      const lan2 = tao({ phien: null }); // tải lại trang
      await nghi();
      expect(lan2.dv.trangThaiDongBo()).toEqual(CHUA_DANG_NHAP);
    }
    type Client = { auth: { signOut: () => Promise<{ error: null }> } };

    it("ở tab này: chưa đăng nhập, kể cả sau khi tải lại", async () => {
      const t = await moDaDangNhap();
      const lichSu: string[] = [];
      t.dv.ngheDongBo((x) => lichSu.push(x.loai));
      await t.dv.dangXuat();
      await kiemSauThoat(t);
      expect(lichSu).not.toContain("het-phien");
    });

    it("ở tab khác (dấu bị xoá rồi mới tới SIGNED_OUT): chưa đăng nhập", async () => {
      const t = await moDaDangNhap();
      const lichSu: string[] = [];
      t.dv.ngheDongBo((x) => lichSu.push(x.loai));
      may.delete(DAU); t.s.luu = null; t.s.phat("SIGNED_OUT", null);
      await kiemSauThoat(t);
      expect(lichSu).not.toContain("het-phien");
    });

    // auth-js 2.120.1: _signOut đọc phiên trước, token hết hạn thì làm mới và phát TOKEN_REFRESHED rồi mới xoá phiên, phát SIGNED_OUT
    it("token đã hết hạn lúc bấm thoát (thư viện làm mới trong signOut): vẫn là chưa đăng nhập sau khi tải lại", async () => {
      const t = await moDaDangNhap();
      (gia.client as Client).auth.signOut = async () => {
        t.s.luu = phienKhac(); t.s.phat("TOKEN_REFRESHED", t.s.luu);
        t.s.luu = null; t.s.phat("SIGNED_OUT", null);
        return { error: null };
      };
      await t.dv.dangXuat();
      await kiemSauThoat(t);
    });

    it("tab khác thoát lúc token hết hạn (tab này nhận TOKEN_REFRESHED rồi SIGNED_OUT): chưa đăng nhập", async () => {
      const t = await moDaDangNhap();
      may.delete(DAU); // tab kia bấm thoát
      t.s.luu = phienKhac(); t.s.phat("TOKEN_REFRESHED", t.s.luu);
      t.s.luu = null; t.s.phat("SIGNED_OUT", null);
      await kiemSauThoat(t);
    });
  });

  describe("SIGNED_IN khi đang hết phiên mà thư viện còn giữ phiên", () => {
    async function dangHetPhien() {
      const t = await moDaDangNhap();
      t.s.rpc = async () => jwtHetHan();
      t.s.lamMoi = async () => ({ data: { session: null }, error: tuChoiHan() });
      await t.dv.dongBoNgay(t.kho, BE);
      await nghi();
      expect(t.dv.trangThaiDongBo()).toEqual(HET_PHIEN);
      t.s.rpc = async (ten) => rpcTot(ten);
      return t;
    }

    it("cùng access_token (quay lại tab): vẫn hết phiên, không gọi máy chủ", async () => {
      const { s, dv, kho } = await dangHetPhien();
      const soGoi = s.rpcDaGoi.length;
      s.phat("SIGNED_IN", phienGia());
      await choLau();
      expect(dv.trangThaiDongBo()).toEqual(HET_PHIEN);
      dv.baoDuLieuMoi(kho, BE);
      await choLau();
      expect(dv.trangThaiDongBo()).toEqual(HET_PHIEN);
      expect(s.rpcDaGoi).toHaveLength(soGoi);
      expect(await conCho(kho)).toEqual([CAU]);
    });

    it("access_token mới (đăng nhập lại): hết báo hết phiên và gửi dữ liệu đang chờ", async () => {
      const { s, dv, kho } = await dangHetPhien();
      s.luu = phienKhac(); s.phat("SIGNED_IN", s.luu);
      await choLau();
      expect(dv.trangThaiDongBo().loai).toBe("da-dong-bo");
      expect(await conCho(kho)).toEqual([]);
    });
    it("PASSWORD_RECOVERY với phiên mới (access_token khác): hết báo hết phiên và gửi dữ liệu đang chờ", async () => {
      const { s, dv, kho } = await dangHetPhien();
      s.luu = phienKhac(); s.phat("PASSWORD_RECOVERY", s.luu);
      await choLau();
      expect(dv.trangThaiDongBo().loai).toBe("da-dong-bo");
      expect(await conCho(kho)).toEqual([]);
    });
  });

  describe("tab khác đăng xuất trong lúc đang làm mới phiên", () => {
    // Bản sau: auth-js thấy kho phiên đã trống nên tự xoá phiên và phát thêm một SIGNED_OUT trước khi trả lỗi
    it.each([["chỉ một SIGNED_OUT từ tab kia", false], ["thư viện phát thêm SIGNED_OUT trước khi trả lỗi", true]])(
      "rồi refreshSession bị từ chối (%s): không báo hết phiên", async (_, phatThem) => {
        const { s, dv, kho } = await moDaDangNhap();
        s.rpc = async () => jwtHetHan();
        let traLamMoi!: (x: { data: { session: null }; error: unknown }) => void;
        s.lamMoi = () => new Promise((ok) => { traLamMoi = ok; });
        const lichSu: string[] = [];
        dv.ngheDongBo((t) => lichSu.push(t.loai));
        const cho = dv.dongBoNgay(kho, BE);
        await nghi();
        expect(s.soLamMoi).toBe(1);

        may.delete(DAU); s.luu = null; s.phat("SIGNED_OUT", null);
        await nghi();
        if (phatThem) s.phat("SIGNED_OUT", null);
        traLamMoi({ data: { session: null }, error: tuChoiHan() });
        await cho; await choLau();

        expect(lichSu).not.toContain("het-phien");
        expect(dv.trangThaiDongBo().loai).not.toBe("het-phien");
        await dv.dongBoNgay(kho, BE);
        expect(dv.trangThaiDongBo()).toEqual(CHUA_DANG_NHAP);
        expect(await conCho(kho)).toEqual([CAU]);
      });
  });

  describe("truy vấn bảng dong_y trả 401", () => {
    /** Mở web khi đang đăng nhập; `soLan401` lần đọc dong_y đầu tiên trả 401 */
    function mo(soLan401: number, lamMoi?: ReturnType<typeof tao>["s"]["lamMoi"]) {
      const t = tao();
      if (lamMoi) t.s.lamMoi = lamMoi;
      const client = gia.client as { from: (ten: string) => unknown };
      const goc = client.from;
      let lan = 0;
      client.from = (ten) => {
        if (ten !== "dong_y" || lan++ >= soLan401) return goc(ten);
        const chuoi: Record<string, unknown> = { then: (ok: (x: unknown) => unknown, hong: (e: unknown) => unknown) => Promise.resolve(jwtHetHan()).then(ok, hong) };
        for (const ham of ["select", "order", "limit"]) chuoi[ham] = () => chuoi;
        return chuoi;
      };
      return t;
    }

    it("làm mới được thì đọc lại và đồng bộ được", async () => {
      const { s, dv } = mo(1);
      await nghi();
      expect(s.soLamMoi).toBe(1);
      expect(dv.trangThaiDongBo().loai).toBe("da-dong-bo");
    });

    it("làm mới bị từ chối, token còn hạn: hết phiên, không gửi gì", async () => {
      const { s, dv } = mo(Infinity, async () => ({ data: { session: null }, error: tuChoiHan() }));
      const kho = await khoCoDongCho();
      await nghi();
      expect(s.soLamMoi).toBeGreaterThanOrEqual(1);
      expect(dv.trangThaiDongBo()).toEqual(HET_PHIEN);
      expect(await dv.dongBoNgay(kho, BE)).toMatchObject({ ok: false, loi: { ma: "HET_PHIEN" } });
      expect(s.rpcDaGoi).toEqual([]);
      expect(await conCho(kho)).toEqual([CAU]);
    });

    it("làm mới bị từ chối, thư viện xoá phiên: hết phiên", async () => {
      const t = mo(Infinity);
      t.s.lamMoi = async () => { t.s.luu = null; t.s.phat("SIGNED_OUT", null); return { data: { session: null }, error: tuChoiHan() }; };
      await nghi();
      expect(t.s.soLamMoi).toBe(1);
      expect(t.dv.trangThaiDongBo()).toEqual(HET_PHIEN);
    });

    it("làm mới được mà vẫn 401: hết phiên", async () => {
      const { dv } = mo(Infinity);
      await nghi();
      expect(dv.trangThaiDongBo()).toEqual(HET_PHIEN);
    });

    it.each(TAM_THOI_KHI_LAM_MOI)("làm mới lỗi tạm thời (%s): không báo hết phiên, không gửi gì", async (_, loi) => {
      const { s, dv } = mo(Infinity, async () => ({ data: { session: null }, error: loi() }));
      const lichSu: string[] = [];
      dv.ngheDongBo((x) => lichSu.push(x.loai));
      const kho = await khoCoDongCho();
      await dv.dongBoNgay(kho, BE);
      await nghi();
      expect(s.soLamMoi).toBeGreaterThanOrEqual(1);
      expect(lichSu).not.toContain("het-phien");
      expect(dv.trangThaiDongBo().loai).toBe("cho-mang");
      expect(s.rpcDaGoi).toEqual([]);
      expect(await conCho(kho)).toEqual([CAU]);
    });
  });

  describe("refreshSession trả phiên của người dùng khác hoặc lỗi 429", () => {
    it.each([["không kèm sự kiện", false], ["kèm TOKEN_REFRESHED", true]])("rpc 401, phiên người khác (%s): không gửi lại dữ liệu", async (_, coSuKien) => {
      const { s, dv, kho } = await moDaDangNhap();
      s.rpc = async () => jwtHetHan();
      s.lamMoi = async () => {
        const p = phienKhac(NGUOI_KHAC);
        s.luu = p; if (coSuKien) s.phat("TOKEN_REFRESHED", p);
        return { data: { session: p }, error: null };
      };
      expect((await dv.dongBoNgay(kho, BE)).ok).toBe(false);
      expect(s.soLamMoi).toBe(1);
      expect(s.rpcDaGoi).toEqual(["dong_bo_hoc_tap"]);
      if (coSuKien) { await choLau(); expect(s.rpcDaGoi).toEqual(["dong_bo_hoc_tap"]); }
      expect(await conCho(kho)).toEqual([CAU]);
    });

    it.each([["xuatDuLieu"], ["xoaGiaDinh"]])("%s trả 401, phiên người khác: không gọi lại hàm", async (ten) => {
      const { s, dv } = await moDaDangNhap();
      s.ham = async () => ham401();
      s.lamMoi = async () => { const p = phienKhac(NGUOI_KHAC); s.luu = p; s.phat("TOKEN_REFRESHED", p); return { data: { session: p }, error: null }; };
      expect((ten === "xuatDuLieu" ? await dv.xuatDuLieu() : await dv.xoaGiaDinh("XOA")).ok).toBe(false);
      expect(s.soLamMoi).toBe(1);
      expect(s.soGoiHam).toBe(1);
    });

    it("rpc 401, refreshSession lỗi 429: không báo hết phiên, giữ dữ liệu, sau đó gửi được", async () => {
      const { s, dv, kho } = await moDaDangNhap();
      const tot = s.lamMoi;
      s.rpc = async () => jwtHetHan();
      s.lamMoi = async () => ({ data: { session: null }, error: loi429() });
      const lichSu: string[] = [];
      dv.ngheDongBo((x) => lichSu.push(x.loai));
      expect(await dv.dongBoNgay(kho, BE)).toMatchObject({ ok: false, loi: { thuLai: true } });
      expect(lichSu).not.toContain("het-phien");
      expect(dv.trangThaiDongBo().loai).toBe("cho-mang");
      expect(await conCho(kho)).toEqual([CAU]);

      s.rpc = async (ten) => rpcTot(ten); s.lamMoi = tot;
      expect((await dv.dongBoNgay(kho, BE)).ok).toBe(true);
      expect(await conCho(kho)).toEqual([]);
    });

    it("Edge Function 401, refreshSession lỗi 429: lỗi thử lại được, không báo hết phiên", async () => {
      const { s, dv } = await moDaDangNhap();
      s.ham = async () => ham401();
      s.lamMoi = async () => ({ data: { session: null }, error: loi429() });
      expect(await dv.xuatDuLieu()).toMatchObject({ ok: false, loi: { ma: "LOI_MAY_CHU", thuLai: true } });
      expect(dv.trangThaiDongBo().loai).not.toBe("het-phien");
      expect(s.soGoiHam).toBe(1);
    });
  });
});
