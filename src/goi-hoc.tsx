import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import { TACH_NOI_DUNG } from "./luu-tru/bat-thanh-toan";
import { docHanGoi, ghiHanGoi, hanCuaQuyen } from "./luu-tru/goi-da-mua";
import { ghiGoiNoiDung } from "./luu-tru/noi-dung-tra-phi";
import type { DichVuThanhToan } from "./luu-tru/thanh-toan";
import { canGoi, KHONG_KHOA, type XetKhoa } from "./luyen-tap/khoa-goi";
import { conThieuNoiDung, PHIEN_BAN_DANG_DUNG, phienBanTraPhi, thieuNoiDung } from "./noi-dung";
import { useTaiKhoan } from "./tai-khoan";

/** Bài nào đang khoá vì chưa có gói. Không có nguồn (web miễn phí) thì không bài nào khoá. */
const Ctx = createContext<{ khoa: XetKhoa; cho: XetKhoa; loi: boolean; loiTai: boolean; lamMoi: () => void }>({ khoa: KHONG_KHOA, cho: KHONG_KHOA, loi: false, loiTai: true, lamMoi: () => {} });
export const useKhoaBai = (): XetKhoa => useContext(Ctx).khoa;
/** Màn mở một bài: "cho" là chưa biết nhà có gói không, chưa được dựng lượt làm bài (không thì tải thẳng /lam là lách được khoá) */
/** "tai": nhà có gói nhưng máy đang lấy nội dung bài về; "loi-tai": chưa lấy được, bé hay ba mẹ bấm thử lại */
export type ChanBai = "mo" | "cho" | "khoa" | "tai" | "loi-tai";
export function useChanBai(ma: string): ChanBai {
  const c = useContext(Ctx);
  return c.khoa(ma) ? "khoa" : c.cho(ma) ? "cho" : !thieuNoiDung(ma) ? "mo" : c.loiTai ? "loi-tai" : "tai";
}
/** Hỏi lại máy chủ hạn gói, gọi khi vừa trả tiền xong hoặc khi bé gặp bài khoá */
/** Đã đăng nhập nhưng lần hỏi gần nhất không được: có thể nhà đã mua mà máy này chưa biết */
export const useLoiGoi = () => useContext(Ctx).loi;
export const useLamMoiGoi = () => useContext(Ctx).lamMoi;

const HOI_LAI_MS = 10 * 60_000, CHO_TOI_DA_MS = 8000, TAI_TOI_DA_MS = 60_000;
/** Đã tải lại trang một lần cho phiên bản này mà bài vẫn thiếu thì thôi, không tải lại vòng tròn */
const KHOA_TAI_LAI = "da-tai-lai-noi-dung";
const nho = { doc: () => { try { return sessionStorage.getItem(KHOA_TAI_LAI); } catch { return null; } }, ghi: (v: string) => { try { sessionStorage.setItem(KHOA_TAI_LAI, v); return true; } catch { return false; } }, xoa: () => { try { sessionStorage.removeItem(KHOA_TAI_LAI); } catch { /* không có gì để xoá */ } } };
/** Chỗ tải lại trang không làm mất việc đang làm: vườn, các trang danh sách, và chính bài đang chờ nội dung */
const choTaiLai = (p: string) => ["/vuon", "/on-tap", "/so-cau-sai", "/de-kiem-tra", "/phu-huynh/phieu"].includes(p) || p.startsWith("/mon/") || thieuNoiDung(/^\/bai\/([^/]+)/.exec(p)?.[1] ?? "");

/**
 * `bat`: web có khoá bài theo gói. `thanhToan`: undefined là dịch vụ đang nạp, null là không có chỗ mua nên cũng không khoá.
 * Chưa đăng nhập thì không gọi mạng (quy tắc 7). Máy còn hạn gói đã cất thì mở ngay; chỉ khi chưa biết gì mới đợi máy chủ, nhiều nhất 8 giây.
 */
export function NguonGoi({ bat, thanhToan, children }: { bat: boolean; thanhToan: DichVuThanhToan | null | undefined; children: ReactNode }) {
  const { phien, san } = useTaiKhoan();
  const id = phien?.id;
  const [daHoi, datDaHoi] = useState<string | null>(null); // tài khoản đã hỏi xong
  const [loi, datLoi] = useState(false), [, veLai] = useState(0);
  const lucHoi = useRef(0);
  const { pathname } = useLocation();
  const [tai, datTai] = useState<"chua" | "dang" | "loi">("chua"), [sanSang, datSanSang] = useState<{ phienBan: string } | null>(null);
  const dangTai = useRef(false), daHoiGoi = useRef(false), layDay = useRef(false);
  /** Lấy nội dung các bài cần gói về máy. Chỉ gọi khi máy chủ vừa báo nhà còn gói; máy đã có đúng bản thì không gọi. */
  const layNoiDung = useCallback(async (dv: DichVuThanhToan) => {
    const thieu = conThieuNoiDung();
    if (!TACH_NOI_DUNG || dangTai.current || (daHoiGoi.current && !layDay.current) || (!thieu && PHIEN_BAN_DANG_DUNG === phienBanTraPhi)) return;
    dangTai.current = true; datTai("dang");
    // Gửi phiên bản đang có để máy chủ khỏi gửi lại cả gói; bấm "Thử lại" thì xin đủ, phòng khi bản trên máy bị hỏng
    // Mạng chậm: quá 60 giây thì cho bấm thử lại, nhưng nội dung về muộn vẫn được cất và dùng
    const hen = setTimeout(() => { dangTai.current = false; datTai("loi"); }, TAI_TOI_DA_MS);
    const r = await dv.noiDungTraPhi(layDay.current ? undefined : PHIEN_BAN_DANG_DUNG).catch(() => null);
    clearTimeout(hen);
    const g = r?.ok ? r.gt : null, daCat = g ? await ghiGoiNoiDung(g) : false;
    dangTai.current = false; daHoiGoi.current = Boolean(r?.ok); layDay.current = false;
    if (!thieu) { datTai("chua"); return; } // chỉ là bản mới hơn: lần mở web sau sẽ dùng
    if (g && daCat && nho.doc() !== g.phienBan) datSanSang({ phienBan: g.phienBan }); else datTai("loi");
  }, []);
  useEffect(() => {
    // Danh sách câu hỏi dựng một lần lúc mở web, nên có nội dung mới thì tải lại trang
    if (!sanSang || !choTaiLai(pathname)) return;
    // Đợi một chút cho lần ghi tiến độ vừa gọi kịp xong
    const hen = setTimeout(() => { if (nho.ghi(sanSang.phienBan)) location.reload(); else { datSanSang(null); datTai("loi"); } }, 600);
    return () => clearTimeout(hen);
  }, [sanSang, pathname]);
  const lamMoi = useCallback(() => {
    if (!bat || !thanhToan || !id) return;
    lucHoi.current = Date.now();
    // Quá 8 giây thì thôi đợi, nhưng câu trả lời tới muộn vẫn được dùng
    const hen = setTimeout(() => { datLoi(true); datDaHoi(id); }, CHO_TOI_DA_MS);
    void thanhToan.quyenDung().then((r) => { if (r.ok) { ghiHanGoi(hanCuaQuyen(r.gt)); if (r.gt.conGoi) void layNoiDung(thanhToan); } datLoi(!r.ok); }, () => datLoi(true))
      .then(() => { clearTimeout(hen); datDaHoi(id); veLai((n) => n + 1); });
  }, [bat, thanhToan, id, layNoiDung]);
  useEffect(() => {
    lamMoi();
    const khiHien = () => { if (!document.hidden && Date.now() - lucHoi.current > HOI_LAI_MS) lamMoi(); };
    document.addEventListener("visibilitychange", khiHien); addEventListener("online", lamMoi);
    return () => { document.removeEventListener("visibilitychange", khiHien); removeEventListener("online", lamMoi); };
  }, [lamMoi]);
  const xet = bat && thanhToan !== null && docHanGoi() === null, biet = Boolean(thanhToan) && san && (!id || daHoi === id);
  const gt = useMemo(() => ({ khoa: xet && biet ? canGoi : KHONG_KHOA, cho: xet && !biet ? canGoi : KHONG_KHOA, loi: loi && Boolean(id),
    loiTai: tai === "loi" || (tai !== "dang" && !sanSang && (thanhToan === null || (biet && (!id || loi)))), lamMoi: () => { if (tai === "loi") { nho.xoa(); layDay.current = true; datTai("chua"); } lamMoi(); } }), [xet, biet, loi, id, lamMoi, tai, sanSang, thanhToan]);
  return <Ctx.Provider value={gt}>{children}</Ctx.Provider>;
}
