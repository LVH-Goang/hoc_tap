// Edge Function xuat-du-lieu và xoa-gia-dinh, gọi thật bằng fetch với JWT thật.
// Không khẳng định chi tiết header CORS (cổng Kong cục bộ ghi đè); chỉ kiểm tra việc hàm từ chối Origin lạ.
import { expect, test } from "@playwright/test";
import { createHmac } from "node:crypto";
import { MAT_KHAU, taoBeCoDuLieu, dem, donDep, goiHam, rest, rpc, taoNguoiDung, thuDangNhapApi, uuid, xacMinhApi, dangKyApi, docMa, emailMoi, SB, ANON } from "./chung";

const ORIGIN_OK = "http://localhost:4318";
const dangLoi = (j: Record<string, unknown> | null, ma: string) => {
  expect(j).toMatchObject({ ma, thongBao: expect.any(String), thuLai: expect.any(Boolean) });
  expect(Object.keys(j!).sort()).toEqual(["ma", "thongBao", "thuLai"]);
};

/** JWT thật nhưng đổi thời điểm đăng nhập bằng mật khẩu (claim amr), ký lại bằng khoá JWT của Supabase cục bộ (HS256 cũ vẫn được máy chủ chấp nhận). */
function jwtVoiAmr(token: string, giayTruoc: number, method = "password") {
  const bi = process.env.THU_JWT_SECRET;
  if (!bi) throw new Error("Thiếu THU_JWT_SECRET (do scripts/chay-1b.mjs truyền vào)");
  const cl = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
  cl.amr = [{ method, timestamp: Math.floor(Date.now() / 1000) - giayTruoc }];
  const b = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const h = b({ alg: "HS256", typ: "JWT" }), p = b(cl);
  return `${h}.${p}.${createHmac("sha256", bi).update(`${h}.${p}`).digest("base64url")}`;
}

test.describe("xuat-du-lieu", () => {
  test("đúng: trả đủ dữ liệu của nhà mình, đúng cấu trúc, không có dữ liệu nhà khác", async () => {
    const a = await taoNguoiDung({ ten: "xuat-a" }), b = await taoNguoiDung({ ten: "xuat-b" });
    try {
      const beA = await taoBeCoDuLieu(a.phien, "BeA", 3);
      const beB = await taoBeCoDuLieu(b.phien, "BeB-bi-mat", 4);
      const r = await goiHam("xuat-du-lieu", { token: a.phien.access_token, origin: ORIGIN_OK });
      expect(r.status).toBe(200);
      const j = r.json as Record<string, any>; // eslint-disable-line
      // Bản xuất có thêm đơn hàng, quyền dùng (chặng 6), tên tài khoản và thưởng tháng (24/12/2026) của nhà mình
      expect(Object.keys(j).sort()).toEqual(["bao_cau", "be", "don_hang", "dong_y", "gia_dinh", "khu_vuon", "luot_hoc", "quyen_dung", "tai_khoan", "thuong_tham_gia", "thuong_thang", "tien_do", "tra_loi"]);
      expect(j.don_hang).toEqual([]);
      expect(j.gia_dinh.chu_id).toBe(a.phien.user.id);
      expect(j.be.map((x: any) => x.id)).toEqual([beA]); // eslint-disable-line
      expect(j.be[0]).toMatchObject({ biet_danh: "BeA", lop: 3 });
      expect(j.luot_hoc).toHaveLength(1); expect(j.tra_loi).toHaveLength(3);
      expect(j.dong_y).toHaveLength(1); expect(j.tien_do.length).toBeGreaterThanOrEqual(1);
      // Không có gì của nhà B, kể cả mã bé và chữ bí mật
      const chuoi = r.text;
      expect(chuoi).not.toContain(beB); expect(chuoi).not.toContain("BeB-bi-mat"); expect(chuoi).not.toContain(b.phien.user.id);
      // A cố ép lấy dữ liệu B bằng thân yêu cầu: bị bỏ qua
      const ep = await goiHam("xuat-du-lieu", { token: a.phien.access_token, body: { beId: beB, chuId: b.phien.user.id, giaDinhId: beB } });
      expect(ep.status).toBe(200);
      expect(ep.text).not.toContain(beB); expect(ep.text).not.toContain(b.phien.user.id);
      // B xuất thì chỉ có của B
      const rb = await goiHam("xuat-du-lieu", { token: b.phien.access_token });
      expect((rb.json as any).be.map((x: any) => x.id)).toEqual([beB]); // eslint-disable-line
      expect(rb.text).not.toContain(beA);
    } finally { await a.don(); await b.don(); }
  });

  test("không phiên, token giả, token của khách (anon) đều bị từ chối HET_PHIEN", async () => {
    const khongPhien = await goiHam("xuat-du-lieu", {});
    expect(khongPhien.status).toBe(401); dangLoi(khongPhien.json, "HET_PHIEN");
    const gia = await goiHam("xuat-du-lieu", { token: "khong.phai.jwt" });
    expect(gia.status).toBe(401); dangLoi(gia.json, "HET_PHIEN");
    const anon = await goiHam("xuat-du-lieu", { token: ANON });
    expect(anon.status).toBe(401); dangLoi(anon.json, "HET_PHIEN");
    const u = await taoNguoiDung({ ten: "xuat-hong" });
    try {
      const hong = u.phien.access_token.slice(0, -4) + "AAAA"; // sai chữ ký
      const r = await goiHam("xuat-du-lieu", { token: hong });
      expect(r.status).toBe(401); dangLoi(r.json, "HET_PHIEN");
    } finally { await u.don(); }
  });

  test("Origin lạ bị từ chối KHONG_CO_QUYEN dù có phiên đúng; lỗi không lộ dữ liệu", async () => {
    const u = await taoNguoiDung({ ten: "xuat-origin" });
    try {
      await taoBeCoDuLieu(u.phien, "BeX", 1);
      for (const origin of ["http://evil.example", "https://localhost:4318", "http://localhost:4318.evil.example", "null"]) {
        const r = await goiHam("xuat-du-lieu", { token: u.phien.access_token, origin });
        expect(r.status, `Origin ${origin}`).toBe(403); dangLoi(r.json, "KHONG_CO_QUYEN");
        expect(r.text).not.toContain("BeX");
      }
    } finally { await u.don(); }
  });

  test("sai phương thức: GET bị từ chối, không trả dữ liệu", async () => {
    const u = await taoNguoiDung({ ten: "xuat-get" });
    try {
      const r = await goiHam("xuat-du-lieu", { token: u.phien.access_token, method: "GET" });
      expect(r.status).toBeGreaterThanOrEqual(400); expect(r.status).toBeLessThan(500);
      expect(r.text).not.toContain("gia_dinh");
    } finally { await u.don(); }
  });

  test("gửi lặp: quá 5 lần trong 10 phút thì QUA_NHIEU (thuLai = true), người khác không bị ảnh hưởng", async () => {
    const a = await taoNguoiDung({ ten: "xuat-lap" }), b = await taoNguoiDung({ ten: "xuat-lap-b" });
    try {
      for (let i = 0; i < 5; i++) expect((await goiHam("xuat-du-lieu", { token: a.phien.access_token })).status, `lần ${i + 1}`).toBe(200);
      const sau = await goiHam("xuat-du-lieu", { token: a.phien.access_token });
      expect(sau.status).toBe(429); dangLoi(sau.json, "QUA_NHIEU"); expect(sau.json!.thuLai).toBe(true);
      expect((await goiHam("xuat-du-lieu", { token: b.phien.access_token })).status).toBe(200);
    } finally { await a.don(); await b.don(); }
  });
});

test.describe("xoa-gia-dinh", () => {
  test("đúng: xoá thật mọi dữ liệu của nhà mình, nhà khác còn nguyên, đăng nhập lại không được", async () => {
    const a = await taoNguoiDung({ ten: "xoa-a" }), b = await taoNguoiDung({ ten: "xoa-b" });
    try {
      const beA = await taoBeCoDuLieu(a.phien, "BeA", 3);
      const beB = await taoBeCoDuLieu(b.phien, "BeB", 2);
      expect(await dem(a.phien, "tra_loi")).toBe(3);
      const r = await goiHam("xoa-gia-dinh", { token: a.phien.access_token, origin: ORIGIN_OK, body: { cauXacNhan: "XOA" } });
      expect(r.status).toBe(200); expect(r.json).toEqual({ ok: true });
      expect(await thuDangNhapApi(a.email, MAT_KHAU), "A đăng nhập lại").toBe(false);
      // Token cũ của A không còn dùng được
      expect((await goiHam("xuat-du-lieu", { token: a.phien.access_token })).status).toBe(401);
      // Token còn hạn mật mã học nhưng người dùng đã mất: không đọc được dòng nào, không gọi RPC được
      expect((await rest(a.phien, "be?select=id")).json).toEqual([]);
      // Nhà B còn nguyên
      expect(await dem(b.phien, "be")).toBe(1); expect(await dem(b.phien, "tra_loi")).toBe(2); expect(await dem(b.phien, "luot_hoc")).toBe(1);
      const xb = (await goiHam("xuat-du-lieu", { token: b.phien.access_token })).json as any; // eslint-disable-line
      expect(xb.be.map((x: any) => x.id)).toEqual([beB]); // eslint-disable-line
      expect(JSON.stringify(xb)).not.toContain(beA);
      // Gửi lặp: tài khoản đã mất thì không xoá lần hai được
      const lai = await goiHam("xoa-gia-dinh", { token: a.phien.access_token, body: { cauXacNhan: "XOA" } });
      expect(lai.status).toBe(401); dangLoi(lai.json, "HET_PHIEN");
    } finally { await a.don(); await b.don(); }
  });

  test("token còn hạn của người dùng đã bị xoá: RPC vẫn trả lỗi đúng dạng C15, không lộ lỗi SQL thô", async () => {
    const a = await taoNguoiDung({ ten: "xoa-token-cu" });
    try {
      const beA = await taoBeCoDuLieu(a.phien, "BeA", 1);
      expect((await goiHam("xoa-gia-dinh", { token: a.phien.access_token, body: { cauXacNhan: "XOA" } })).status).toBe(200);
      for (const [ten, goi] of [["lay_thay_doi", { beId: beA, conTro: null, mayId: uuid() }], ["dong_bo_hoc_tap", { beId: beA, mayId: uuid() }], ["bao_cao_be", { beId: beA, tuNgay: "2026-12-01", denNgay: "2026-12-02", muiGio: "UTC" }]] as const) {
        const r = await rpc(a.phien, ten, goi);
        expect(r.json, `${ten} sau khi xoá người dùng`).toMatchObject({ ok: false, loi: { ma: expect.stringMatching(/^(HET_PHIEN|KHONG_CO_QUYEN)$/), thongBao: expect.any(String), thuLai: false } });
        expect(JSON.stringify(r.json), `${ten}: không lộ lỗi khoá ngoại`).not.toMatch(/violates|foreign key|user_id|gioi_han/);
      }
    } finally { await a.don(); }
  });

  test("sai câu xác nhận: không xoá gì, dữ liệu còn nguyên", async () => {
    const u = await taoNguoiDung({ ten: "xoa-cau" });
    try {
      await taoBeCoDuLieu(u.phien, "Be", 2);
      for (const body of [{ cauXacNhan: "xoa" }, { cauXacNhan: "XOA " }, { cauXacNhan: "" }, { cauXacNhan: null }, { cauXacNhan: 1 }, { cauXacNhan: ["XOA"] }, {}, { khac: "XOA" }, "XOA", [], null]) {
        const r = await goiHam("xoa-gia-dinh", { token: u.phien.access_token, body });
        expect(r.status, JSON.stringify(body)).toBe(400); dangLoi(r.json, "DU_LIEU_SAI");
      }
      expect(await dem(u.phien, "be")).toBe(1); expect(await dem(u.phien, "tra_loi")).toBe(2);
      expect(await thuDangNhapApi(u.email, MAT_KHAU)).toBe(true);
    } finally { await u.don(); }
  });

  test("không phiên, Origin lạ: bị từ chối và không xoá gì", async () => {
    const u = await taoNguoiDung({ ten: "xoa-tu-choi" });
    try {
      await taoBeCoDuLieu(u.phien, "Be", 1);
      const k = await goiHam("xoa-gia-dinh", { body: { cauXacNhan: "XOA" } });
      expect(k.status).toBe(401); dangLoi(k.json, "HET_PHIEN");
      const g = await goiHam("xoa-gia-dinh", { token: ANON, body: { cauXacNhan: "XOA" } });
      expect(g.status).toBe(401);
      const o = await goiHam("xoa-gia-dinh", { token: u.phien.access_token, origin: "http://evil.example", body: { cauXacNhan: "XOA" } });
      expect(o.status).toBe(403); dangLoi(o.json, "KHONG_CO_QUYEN");
      expect(await dem(u.phien, "be")).toBe(1);
      expect(await thuDangNhapApi(u.email, MAT_KHAU)).toBe(true);
    } finally { await u.don(); }
  });

  test("phiên không đăng nhập bằng mật khẩu (xác minh bằng mã): HET_PHIEN, không xoá", async () => {
    const email = emailMoi("xoa-otp");
    try {
      expect((await dangKyApi(email)).status).toBe(200);
      const { ma } = await docMa(email);
      const p = await xacMinhApi(email, ma); // phiên này chỉ có amr "otp"
      const r = await goiHam("xoa-gia-dinh", { token: p.access_token, body: { cauXacNhan: "XOA" } });
      expect(r.status).toBe(401); dangLoi(r.json, "HET_PHIEN");
      expect(await thuDangNhapApi(email, MAT_KHAU), "tài khoản còn").toBe(true);
    } finally { await donDep(email); }
  });

  test("phiên cũ hơn 5 phút: HET_PHIEN, không xoá; phiên mới (4 phút) thì xoá được; thời điểm ở tương lai bị từ chối", async () => {
    const u = await taoNguoiDung({ ten: "xoa-cu" });
    try {
      await taoBeCoDuLieu(u.phien, "Be", 1);
      // 3 lần cũ + 1 lần otp + 1 lần đúng = 5, vừa đủ hạn mức 5 lần/10 phút của hàm xoá
      for (const giay of [301, 86_400, -3600]) {
        const r = await goiHam("xoa-gia-dinh", { token: jwtVoiAmr(u.phien.access_token, giay), body: { cauXacNhan: "XOA" } });
        expect(r.status, `đăng nhập ${giay} giây trước`).toBe(401); dangLoi(r.json, "HET_PHIEN");
      }
      // phương thức khác (không phải mật khẩu) dù thời điểm rất mới
      const khac = await goiHam("xoa-gia-dinh", { token: jwtVoiAmr(u.phien.access_token, 10, "otp"), body: { cauXacNhan: "XOA" } });
      expect(khac.status).toBe(401);
      expect(await dem(u.phien, "be")).toBe(1);
      expect(await thuDangNhapApi(u.email, MAT_KHAU)).toBe(true);
      // 240 giây trước: còn trong hạn 5 phút
      const moi = await goiHam("xoa-gia-dinh", { token: jwtVoiAmr(u.phien.access_token, 240), body: { cauXacNhan: "XOA" } });
      expect(moi.status).toBe(200);
      expect(await thuDangNhapApi(u.email, MAT_KHAU)).toBe(false);
    } finally { await u.don(); }
  });

  test("gửi lặp: quá 5 lần trong 10 phút thì QUA_NHIEU, kể cả với câu sai", async () => {
    const u = await taoNguoiDung({ ten: "xoa-lap" });
    try {
      for (let i = 0; i < 5; i++) expect((await goiHam("xoa-gia-dinh", { token: u.phien.access_token, body: { cauXacNhan: "sai" } })).status).toBe(400);
      // câu sai bị từ chối trước khi tính hạn mức; câu đúng nhưng phiên cũ thì có tính
      let da429 = false;
      for (let i = 0; i < 8 && !da429; i++) {
        const r = await goiHam("xoa-gia-dinh", { token: jwtVoiAmr(u.phien.access_token, 1000), body: { cauXacNhan: "XOA" } });
        if (r.status === 429) { da429 = true; dangLoi(r.json, "QUA_NHIEU"); expect(r.json!.thuLai).toBe(true); } else expect(r.status).toBe(401);
      }
      expect(da429, "phải có lần bị QUA_NHIEU sau tối đa 8 lần thử với câu đúng").toBe(true);
      expect(await thuDangNhapApi(u.email, MAT_KHAU)).toBe(true);
    } finally { await u.don(); }
  });

  test("nhà A không xoá được dữ liệu nhà B: thân yêu cầu chứa mã nhà B vẫn chỉ xoá nhà A", async () => {
    const a = await taoNguoiDung({ ten: "xoa-cheo-a" }), b = await taoNguoiDung({ ten: "xoa-cheo-b" });
    try {
      const beB = await taoBeCoDuLieu(b.phien, "BeB", 2);
      const r = await goiHam("xoa-gia-dinh", { token: a.phien.access_token, body: { cauXacNhan: "XOA", userId: b.phien.user.id, id: b.phien.user.id, giaDinhId: beB, beId: beB } });
      expect(r.status).toBe(200);
      expect(await thuDangNhapApi(a.email, MAT_KHAU)).toBe(false);
      expect(await thuDangNhapApi(b.email, MAT_KHAU), "B còn đăng nhập được").toBe(true);
      expect(await dem(b.phien, "tra_loi")).toBe(2);
    } finally { await a.don(); await b.don(); }
  });

  test("không lộ khoá bí mật hay chi tiết nội bộ trong lỗi", async () => {
    const r = await goiHam("xoa-gia-dinh", { token: ANON, body: { cauXacNhan: "XOA" } });
    expect(r.text).not.toMatch(/service_role|sb_secret|stack|at file:|Deno\./i);
    const h = await fetch(`${SB}/functions/v1/xuat-du-lieu`, { method: "POST", headers: { apikey: ANON, authorization: "Bearer a.b.c" } });
    expect(await h.text()).not.toMatch(/service_role|sb_secret|stack|at file:|Deno\./i);
  });
});
