import { gopTienDo } from "../luyen-tap/gop";
import type { KhoDuLieu } from "./kho";
import { sTienDo, tienDoMoi, maMoi, lamSach, coJsonb, TOI_DA_TIEN_DO, trungTenHinh, type Be, type LuotHoc, type TienDo, type TraLoiLuu } from "./kieu-luu";
import { TOI_DA_MOI_LAN_GUI, type KetQuaApi, type KetQuaChuyen, type LoiApi, type TrangThaiDongBo } from "./tai-khoan";

/**
 * Động cơ đồng bộ (chặng 1B). Không biết gì về Supabase: nói chuyện với máy chủ qua giao diện MayChu
 * nên test được bằng máy chủ giả (hai máy mất mạng rồi đồng bộ) và bằng Supabase thật.
 *
 * Nguyên tắc:
 * - Bé không bao giờ chờ: mọi hàm ở đây chạy nền, lỗi nào cũng nuốt vào trạng thái, không ném ra màn hình.
 * - Chỉ đánh dấu daGui sau khi máy chủ báo đã nhận (trùng cũng tính là đã nhận). Dòng máy chủ từ chối thì đánh dấu biTuChoi, giữ trên máy.
 * - Mất mạng hoặc lỗi: thử lại giãn dần 5 giây, nhân đôi, tối đa 5 phút; có mạng trở lại thì thử ngay.
 * - Dừng hẳn khi chưa đăng nhập, chưa đồng ý hoặc hết phiên. Không gọi mạng trong các trường hợp đó.
 * - Chủ của bé (beChu:<beId> = mã người dùng) quyết định bé nào được gửi: chỉ bé chưa có chủ (học thử) hoặc của tài khoản đang đăng nhập.
 * - Máy dùng chung: tài khoản có thể đổi giữa hai lần await. Mã người dùng lấy trước khi gọi máy chủ, đổi rồi thì bỏ kết quả và không gửi hồ sơ bé.
 * - Hồ sơ bé lên máy chủ trước dữ liệu học. Một bé lỗi không làm dừng các bé khác.
 * - Xoá bé chưa xoá được trên máy chủ thì xếp hàng (beXoaCho trong kho, sống qua tải lại trang), không kéo bé đó về lại.
 * - Tiến độ (đổi đồ, xem bài giảng...) khác bản đã lên máy chủ (dấu tdGui:<beId>) cũng là phần chưa gửi, sống qua tải lại trang.
 * - Xoá khỏi máy một bé đã có chủ mà không xoá trên máy chủ thì đổi mayId: chủ đăng nhập lại mới kéo được bản tiến độ máy này đã gửi.
 * - Không ghi email, biệt danh, mã đăng nhập vào log.
 */

export type KetQuaMay<T> = { ok: true; gt: T } | { ok: false; loi: LoiApi; matMang?: boolean };

export type LuotHocGui = Omit<LuotHoc, "beId" | "daGui" | "biTuChoi">;
export type TraLoiGui = Omit<TraLoiLuu, "beId" | "daGui" | "biTuChoi">;
export interface GoiGui { beId: string; mayId: string; luotHoc: LuotHocGui[]; traLoi: TraLoiGui[]; tienDo?: TienDo }
export interface KetQuaGui { daNhan: number; trung: number; loi: { id: string; ma: string }[]; tienDo: { maBai: string; trangThai: string; onLai: string | null }[] }
export interface ThayDoi {
  luotHoc: LuotHoc[]; traLoi: TraLoiLuu[];
  tienDoMay: { mayId: string; duLieu: unknown; capNhat: string }[];
  conTroMoi: number; conCon: boolean;
}

/** Những gì động cơ cần từ máy chủ. Bản thật nằm ở tai-khoan-supabase.ts. */
export interface MayChu {
  dongBo(goi: GoiGui): Promise<KetQuaMay<KetQuaGui>>;
  layThayDoi(a: { beId: string; conTro: number | null; mayId: string }): Promise<KetQuaMay<ThayDoi>>;
  dsBe(): Promise<KetQuaMay<Be[]>>;
  luuBe(be: Be): Promise<KetQuaMay<void>>;
  xoaBe(beId: string): Promise<KetQuaMay<void>>;
}

/** "chua-ro": đã đăng nhập nhưng chưa đọc được việc đồng ý (mất mạng...). Không gửi gì, không báo lỗi to. */
export type DieuKien = "san-sang" | "chua-dang-nhap" | "het-phien" | "chua-dong-y" | "chua-ro";

export interface PhuThuoc {
  mayChu: MayChu;
  /** Có phiên đăng nhập trong bộ nhớ không. Đồng bộ, không gọi mạng. */
  daDangNhapNhanh(): boolean;
  /** Mã người dùng đang đăng nhập (null nếu chưa). Đồng bộ. */
  taiKhoanId(): string | null;
  /** Kiểm tra đầy đủ trước mỗi lần gọi máy chủ (phiên, hết phiên, đã đồng ý). Chỉ gọi mạng khi đã đăng nhập. */
  dieuKien(): Promise<DieuKien>;
  dangOnline(): boolean;
  ngheOnline(cb: () => void): () => void;
  datGio(viec: () => void, ms: number): unknown;
  huyGio(h: unknown): void;
  bayGio(): Date;
  /** Chờ gom trước khi gửi, mặc định 3 giây */
  gomMs?: number;
}

export interface DongCo {
  baoDuLieuMoi(kho: KhoDuLieu, beId: string): void;
  dongBoNgay(kho: KhoDuLieu, beId?: string): Promise<KetQuaApi>;
  /** Số phần còn chờ trên máy, đếm từ dòng thật trong kho: câu và lượt chưa gửi, lệnh xoá bé chờ, hồ sơ bé chờ gửi */
  demChuaGui(kho: KhoDuLieu): Promise<number>;
  chuyenTienDoThu(kho: KhoDuLieu): Promise<KetQuaApi<KetQuaChuyen>>;
  /** moi: bé vừa tạo (chưa có trên máy trước đó). Bé học thử có sẵn mà chỉ sửa thì không nhận chủ. */
  luuBe(be: Be, moi?: boolean): Promise<KetQuaApi>;
  xoaBe(beId: string): Promise<KetQuaApi>;
  /**
   * Gọi TRƯỚC khi xoá bé trên máy: ghi lệnh xoá trên máy chủ vào hàng chờ, không ghi được thì ném lỗi. Không gọi mạng.
   * Lệnh chưa được gửi cho tới khi xoaBe. Trả hàm huỷ, dùng khi máy không xoá được bé.
   */
  xepXoaBe(kho: KhoDuLieu, beId: string): Promise<() => Promise<void>>;
  beCuaTaiKhoanKhac(kho: KhoDuLieu): Promise<Be[]>;
  /** Bé trên máy đã thuộc tài khoản đang đăng nhập (không phải bé học thử) */
  beCuaTaiKhoanNay(kho: KhoDuLieu): Promise<Be[]>;
  trangThai(): TrangThaiDongBo;
  nghe(cb: (t: TrangThaiDongBo) => void): () => void;
  /** Gọi khi phiên hoặc việc đồng ý đổi: tính lại trạng thái và chạy lại hàng đợi nếu đã sẵn sàng */
  dieuKienDoi(): void;
  /** Gỡ bộ hẹn giờ và sự kiện online */
  huy(): void;
}

export const CHO_BAN_DAU_MS = 5_000;
export const CHO_TOI_DA_MS = 300_000;
export const GOM_MAC_DINH_MS = 3_000;
const KHOANG_CHAY_TOI_DA = 2000;

const loiMayChu = (thongBao: string, thuLai = true): LoiApi => ({ ma: "LOI_MAY_CHU", thongBao, thuLai });
const loiTuDieuKien = (dk: "chua-dang-nhap" | "het-phien" | "chua-dong-y"): LoiApi =>
  dk === "chua-dong-y" ? { ma: "CHUA_DONG_Y", thongBao: "Phụ huynh cần đồng ý lưu dữ liệu trước.", thuLai: false }
    : { ma: "HET_PHIEN", thongBao: "Phụ huynh cần đăng nhập lại.", thuLai: false };
const laUuid = (s: unknown): s is string => typeof s === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const KHOA_XOA_CHO = "beXoaCho";
/** Dấu ngắn của một bản tiến độ, để biết bản trên máy còn khác bản đã gửi không */
function dauTienDo(t: TienDo): string {
  const s = JSON.stringify(lamSach(t));
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return `${s.length}.${h >>> 0}`;
}

interface HangDoi { kho: KhoDuLieu; hen: unknown; lanLoi: number; dangChay: boolean; chayLai: boolean }
interface TongGui { daNhan: number; trung: number; tuChoi: number; soGoi: number }
type KqGui = { ok: true; gt: TongGui } | { ok: false; loi: LoiApi; matMang: boolean };

export function taoDongCo(pt: PhuThuoc): DongCo {
  let trang: TrangThaiDongBo = { loai: "chua-dang-nhap" };
  const ngheCb = new Set<(t: TrangThaiDongBo) => void>();
  const hang = new Map<string, HangDoi>();
  const conLai = new Map<string, { uid: string | null; so: number }>(); // theo bé, kèm tài khoản đã đếm: không cộng sang nhà khác
  const tuChoi = new Map<string, { uid: string; so: number }>(); // theo bé, kèm chủ: số của nhà này không hiện cho nhà khác
  const bamTienDo = new Map<string, string>();
  const tienDoKet = new Map<string, string>(); // bé có tiến độ chưa lên được (quá lớn hoặc máy chủ từ chối) -> chủ: không báo là đã lên hết
  const noiTiep = new Map<string, Promise<unknown>>();
  const xoaBoNho = new Set<string>();           // bé xoá chờ gửi, giữ trong bộ nhớ khi chưa có kho để ghi
  const chuaXacNhan = new Set<string>();        // lệnh xoá đã ghi nhưng bé chưa xoá xong trên máy: chưa được gửi
  const viecChoKho: ((kho: KhoDuLieu) => Promise<void>)[] = []; // việc ghi cờ vào kho khi chưa biết kho
  let khoCuoi: KhoDuLieu | null = null;
  const daXoaNoiKhac = new Set<string>();       // bé của tài khoản này mà máy chủ không còn: không gửi, không đụng dữ liệu trên máy
  let henLuot: unknown = null, lanLoiLuot = 0;  // hẹn chạy lại cả lượt đồng bộ sau lỗi thử lại được
  let huyOnline: (() => void) | null = null;

  const tongConLai = () => [...conLai.values()].reduce((a, b) => a + (b.uid === pt.taiKhoanId() ? b.so : 0), 0);
  const datCon = (beId: string, so: number, uid = pt.taiKhoanId()) => { conLai.set(beId, { uid, so }); };
  const tongTuChoi = () => [...tuChoi.values()].reduce((a, b) => a + (b.uid === pt.taiKhoanId() ? b.so : 0), 0)
    + [...tienDoKet.values()].filter((uid) => uid === pt.taiKhoanId()).length;
  function datTrang(t: TrangThaiDongBo) {
    if (JSON.stringify(t) === JSON.stringify(trang)) return;
    trang = t;
    for (const cb of [...ngheCb]) { try { cb(t); } catch { /* người nghe lỗi không được làm hỏng đồng bộ */ } }
  }
  /** Chỉ báo "đã đồng bộ" khi tài khoản `cua` vẫn đang đăng nhập và không còn dòng chờ lẫn lệnh xoá chờ */
  async function datDaDongBo(cua = pt.taiKhoanId()) {
    if (!cua || pt.taiKhoanId() !== cua) return;
    const xoa = khoCuoi ? await demLenhXoa(khoCuoi).catch(() => 0) : 0;
    const hoSo = khoCuoi ? await demHoSoChuaTinh(khoCuoi).catch(() => 0) : 0;
    if (pt.taiKhoanId() !== cua) return;
    const con = tongConLai() + xoa + hoSo;
    if (con > 0) { datTrang({ loai: "cho-mang", conLai: con }); return; }
    const n = tongTuChoi();
    datTrang({ loai: "da-dong-bo", lanCuoi: pt.bayGio().toISOString(), ...(n > 0 ? { tuChoi: n } : {}) });
  }
  const trangTuDieuKien = (dk: "chua-dang-nhap" | "het-phien" | "chua-dong-y"): TrangThaiDongBo => ({ loai: dk });

  /** Biết kho thì chạy hết việc ghi cờ đang chờ */
  async function bietKho(kho: KhoDuLieu) {
    khoCuoi = kho;
    while (viecChoKho.length > 0) { const v = viecChoKho.shift()!; try { await v(kho); } catch { /* ghi cờ lỗi thì thôi, lần sau còn cơ hội */ } }
  }
  /** Ghi cờ vào kho ngay nếu đã biết kho, chưa thì giữ lại đến khi biết */
  async function hoanGhi(viec: (kho: KhoDuLieu) => Promise<void>) {
    if (khoCuoi) { try { await viec(khoCuoi); } catch { /* như trên */ } } else viecChoKho.push(viec);
  }

  function tuanTu<T>(beId: string, viec: () => Promise<T>): Promise<T> {
    const truoc = noiTiep.get(beId) ?? Promise.resolve();
    const moi = truoc.then(viec, viec);
    noiTiep.set(beId, moi.catch(() => undefined));
    return moi;
  }

  async function layMayId(kho: KhoDuLieu): Promise<string> {
    const cu = await kho.docCaiDat("mayId");
    if (laUuid(cu)) return cu;
    const moi = maMoi();
    await kho.luuCaiDat("mayId", moi);
    return moi;
  }

  // ---- Chủ của bé
  const chuCua = async (kho: KhoDuLieu, beId: string) => (await kho.docCaiDat(`beChu:${beId}`)) ?? "";
  /** Chỉ bé đã thuộc tài khoản đang đăng nhập. Bé học thử (chưa có chủ) KHÔNG tự lên: phải qua màn hỏi chuyển tiến độ (chuyenTienDoThu), theo C13b. */
  async function duocGui(kho: KhoDuLieu, beId: string): Promise<boolean> {
    const uid = pt.taiKhoanId();
    if (!uid) return false;
    return (await chuCua(kho, beId)) === uid;
  }
  const datChu = (kho: KhoDuLieu, beId: string, uid: string) => kho.luuCaiDat(`beChu:${beId}`, uid);
  /** Đưa hồ sơ bé lên, chỉ khi người đang đăng nhập vẫn là chủ định gửi: đổi tài khoản giữa chừng thì không đẩy bé sang nhà khác. Gọi ngay trước máy chủ, không chen await. */
  const luuBeCua = async (uid: string, be: Be): Promise<KetQuaMay<void>> =>
    pt.taiKhoanId() === uid ? pt.mayChu.luuBe(be) : { ok: false, loi: loiMayChu("Tài khoản vừa đổi.") };

  // ---- Hàng xếp xoá bé
  async function docHangXoa(kho: KhoDuLieu): Promise<Set<string>> {
    const ds = new Set<string>((await kho.docCaiDat(KHOA_XOA_CHO))?.split(",").filter(laUuid) ?? []);
    for (const id of xoaBoNho) ds.add(id);
    return ds;
  }
  async function ghiHangXoa(kho: KhoDuLieu, ds: Set<string>) { await kho.luuCaiDat(KHOA_XOA_CHO, [...ds].join(",")); }
  /** Lệnh xoá này của tài khoản đang đăng nhập (hoặc không rõ chủ)? Lệnh của tài khoản khác ở lại hàng, không làm dưới quyền người này. */
  async function xoaCuaToi(kho: KhoDuLieu, id: string): Promise<boolean> {
    const chu = (await kho.docCaiDat(`xoaChu:${id}`)) ?? "";
    return chu === "" || chu === pt.taiKhoanId();
  }
  /** Xoá trên máy chủ các bé đã xếp hàng. Dừng ở lỗi đầu tiên. */
  async function lamHangXoa(kho: KhoDuLieu): Promise<KetQuaMay<void>> {
    const uid = pt.taiKhoanId();
    let loiDau: KetQuaMay<void> | null = null;
    for (const id of await docHangXoa(kho)) {
      if (chuaXacNhan.has(id) || !(await xoaCuaToi(kho, id))) continue;
      if (pt.taiKhoanId() !== uid) break; // ngay trước lệnh xoá: không xoá dưới quyền người khác
      const kq = await pt.mayChu.xoaBe(id);
      // Đổi tài khoản trong lúc chờ: "xoá được" có thể là người khác xoá 0 dòng. Giữ lệnh, chủ của nó làm lại.
      if (pt.taiKhoanId() !== uid) break;
      if (!kq.ok) {
        if (chanCaLuot(kq)) return kq;
        loiDau ??= kq; continue; // một lệnh lỗi không chặn lệnh khác
      }
      xoaBoNho.delete(id);
      const con = await docHangXoa(kho); con.delete(id); // đọc lại: không ghi đè lệnh vừa được xếp thêm
      await ghiHangXoa(kho, con).catch(() => {});
      await kho.luuCaiDat(`xoaChu:${id}`, "").catch(() => {});
    }
    return loiDau ?? { ok: true, gt: undefined };
  }
  /** Số lệnh xoá đang chờ của tài khoản đang đăng nhập */
  async function demLenhXoa(kho: KhoDuLieu): Promise<number> {
    let n = 0;
    for (const id of await docHangXoa(kho)) if (await xoaCuaToi(kho, id)) n += 1;
    return n;
  }

  async function demChuaGui(kho: KhoDuLieu, beId: string): Promise<number> {
    const [a, b] = await Promise.all([kho.dsTraLoiChuaGui(beId, 1_000_000), kho.dsLuotHocChuaGui(beId, 1_000_000)]);
    return a.length + b.length;
  }
  /** Tiến độ còn thay đổi chưa lên máy chủ. Bản trắng và bản quá lớn (không gửi được) thì không tính. */
  async function tienDoCho(kho: KhoDuLieu, beId: string): Promise<boolean> {
    const t = await kho.docTienDo(beId), dau = dauTienDo(t);
    if (dau === dauTienDo(tienDoMoi(beId)) || tienDoKet.has(beId) || coJsonb(lamSach(t)) > TOI_DA_TIEN_DO) return false;
    return (await kho.docCaiDat(`tdGui:${beId}`)) !== dau;
  }
  /** Số phần của một bé còn chờ gửi: câu, lượt, tiến độ, và hồ sơ đã sửa (cờ beCho) */
  async function demPhanCho(kho: KhoDuLieu, beId: string): Promise<number> {
    if (daXoaNoiKhac.has(beId) && (await kho.docCaiDat(`beCho:${beId}`)) !== "1") return 0; // không còn chỗ để gửi
    const cho = (await demChuaGui(kho, beId)) + ((await kho.docCaiDat(`beCho:${beId}`)) === "1" ? 1 : 0);
    return cho + ((await tienDoCho(kho, beId)) ? 1 : 0);
  }
  /** Hồ sơ đã sửa còn chờ gửi mà số đếm trong bộ nhớ chưa có */
  async function demHoSoChuaTinh(kho: KhoDuLieu): Promise<number> {
    let n = 0;
    for (const b of await kho.dsBe()) if (!conLai.get(b.id)?.so && (await duocGui(kho, b.id)) && (await kho.docCaiDat(`beCho:${b.id}`)) === "1") n += 1;
    return n;
  }
  /** chiCuaToi: bỏ qua bé học thử chưa có chủ (chưa được hỏi có chuyển tiến độ không), dùng cho việc tự gửi nền */
  async function demTatCa(kho: KhoDuLieu, chiCuaToi = false): Promise<number> {
    let n = 0;
    if (!chiCuaToi) n += await demLenhXoa(kho);
    for (const b of await kho.dsBe()) {
      if (!(await duocGui(kho, b.id))) continue;
      if (chiCuaToi && (await chuCua(kho, b.id)) === "") continue;
      n += await demPhanCho(kho, b.id).catch(() => 0);
    }
    return n;
  }
  async function capNhatTuChoi(kho: KhoDuLieu, beId: string, uid: string) {
    const [a, b] = await Promise.all([kho.dsTraLoi(beId), kho.dsLuotHoc(beId)]);
    tuChoi.set(beId, { uid, so: a.filter((x) => x.biTuChoi).length + b.filter((x) => x.biTuChoi).length });
  }

  const catTraLoi = (t: TraLoiLuu): TraLoiGui => ({
    id: t.id, luotId: t.luotId, maBai: t.maBai, mau: t.mau, mucDo: t.mucDo, hatGiong: t.hatGiong,
    dapAnBe: t.dapAnBe.slice(0, 200), dung: t.dung, lanThu: t.lanThu, tuongTu: t.tuongTu, luc: t.luc, ngay: t.ngay, giay: Math.min(Math.max(0, Math.round(t.giay)), 86_400),
  });
  /** Máy chủ chỉ nhận lượt dài tối đa 2 ngày và không bắt đầu sau khi kết thúc (làm dở lâu, đồng hồ máy bị chỉnh): kẹp lúc gửi, kho giữ nguyên */
  const kepBatDau = ({ batDau, ketThuc }: LuotHoc) => {
    const bd = Date.parse(batDau), kt = Date.parse(ketThuc), kep = Math.min(Math.max(bd, kt - 2 * 86_400_000), kt);
    return Number.isNaN(kep) || kep === bd ? batDau : new Date(kep).toISOString();
  };
  const catLuot = (l: LuotHoc): LuotHocGui => ({ id: l.id, maBai: l.maBai, batDau: kepBatDau(l), ketThuc: l.ketThuc, soCau: l.soCau, soDung: l.soDung });

  /** Gửi hết hàng đợi của một bé theo nhóm. Dừng ở lỗi đầu tiên. */
  async function guiHet(kho: KhoDuLieu, beId: string): Promise<KqGui> {
    const tong: TongGui = { daNhan: 0, trung: 0, tuChoi: 0, soGoi: 0 };
    const mayId = await layMayId(kho);
    for (let vong = 0; vong < KHOANG_CHAY_TOI_DA; vong++) {
      const traLoi = await kho.dsTraLoiChuaGui(beId, TOI_DA_MOI_LAN_GUI);
      const luot = await kho.dsLuotHocChuaGui(beId, TOI_DA_MOI_LAN_GUI);
      const conNua = traLoi.length >= TOI_DA_MOI_LAN_GUI || luot.length >= TOI_DA_MOI_LAN_GUI;
      let td: TienDo | undefined;
      let bam: string | undefined;
      if (!conNua) {
        try {
          const t = lamSach(await kho.docTienDo(beId));
          const b = JSON.stringify(t);
          // Vượt giới hạn máy chủ thì không gắn: gắn vào có thể làm cả gói bị từ chối, câu trả lời không lên được
          if (coJsonb(t) > TOI_DA_TIEN_DO) tienDoKet.set(beId, pt.taiKhoanId() ?? "");
          else if (bamTienDo.get(beId) !== b) { td = t; bam = b; }
        } catch { /* không đọc được tiến độ thì chỉ gửi câu trả lời */ }
      }
      if (traLoi.length === 0 && luot.length === 0 && !td) return { ok: true, gt: tong };

      // Dòng đã lỡ nằm trong kho với kí tự hỏng vẫn phải gửi được, không để kẹt cả hàng đợi
      const goi: GoiGui = { beId, mayId, luotHoc: lamSach(luot.map(catLuot)), traLoi: lamSach(traLoi.map(catTraLoi)) };
      if (td) goi.tienDo = td;
      const kq = await pt.mayChu.dongBo(goi);
      if (!kq.ok) return { ok: false, loi: kq.loi, matMang: kq.matMang === true };
      tong.soGoi += 1;

      // Máy chủ đã nhận (kể cả trùng): đã gửi. Máy chủ từ chối hẳn (dữ liệu sai): đánh dấu bị từ chối, giữ trên máy, không gửi lại.
      const tuChoiIds = new Set(kq.gt.loi.map((x) => x.id));
      const chiaDong = <T extends { id: string }>(ds: T[]) => ({ nhan: ds.filter((x) => !tuChoiIds.has(x.id)).map((x) => x.id), tu: ds.filter((x) => tuChoiIds.has(x.id)).map((x) => x.id) });
      const t = chiaDong(traLoi), l = chiaDong(luot);
      await kho.danhDauDaGui("traLoi", t.nhan, "da-gui"); await kho.danhDauDaGui("luotHoc", l.nhan, "da-gui");
      if (t.tu.length) await kho.danhDauDaGui("traLoi", t.tu, "bi-tu-choi");
      if (l.tu.length) await kho.danhDauDaGui("luotHoc", l.tu, "bi-tu-choi");
      tong.daNhan += kq.gt.daNhan; tong.trung += kq.gt.trung; tong.tuChoi += t.tu.length + l.tu.length;
      if (bam !== undefined) {
        if (tuChoiIds.has("tienDo")) tienDoKet.set(beId, pt.taiKhoanId() ?? "");
        else { bamTienDo.set(beId, bam); tienDoKet.delete(beId); await kho.luuCaiDat(`tdGui:${beId}`, dauTienDo(td!)); }
      }
      if (tuChoiIds.has("tienDo") && !conNua) return { ok: true, gt: tong }; // gửi lại cũng bị từ chối
      if (traLoi.length === 0 && luot.length === 0 && bam === undefined) return { ok: true, gt: tong };
    }
    return { ok: false, loi: loiMayChu("Hàng đợi quá dài, sẽ thử tiếp lần sau."), matMang: false };
  }

  /** Tới lượt trong hàng mới gửi: phiên có thể đã hết trong lúc chờ lượt khác, khi đó không gọi máy chủ nữa */
  async function guiBeToiLuot(kho: KhoDuLieu, beId: string): Promise<KqGui> {
    const dk = await pt.dieuKien();
    if (pt.taiKhoanId() && (dk === "het-phien" || dk === "chua-dong-y")) return { ok: false, loi: loiTuDieuKien(dk), matMang: false };
    return guiBe(kho, beId);
  }

  /**
   * Gửi dữ liệu học của một bé. Máy chủ chưa có bé (KHONG_CO_QUYEN) mà bé là của tài khoản này hoặc bé học thử:
   * đưa hồ sơ bé lên trước rồi gửi lại một lần. Gửi được thì ghi nhớ chủ.
   */
  async function guiBe(kho: KhoDuLieu, beId: string): Promise<KqGui> {
    const uid = pt.taiKhoanId();
    const boQua: KqGui = { ok: true, gt: { daNhan: 0, trung: 0, tuChoi: 0, soGoi: 0 } };
    if (!uid || !(await duocGui(kho, beId))) return boQua;
    if (daXoaNoiKhac.has(beId) && (await kho.docCaiDat(`beCho:${beId}`)) !== "1") return boQua;
    // Sửa hồ sơ bé có sẵn lúc mất mạng (cờ beCho): đưa hồ sơ lên trước rồi mới gửi dữ liệu học
    if ((await kho.docCaiDat(`beCho:${beId}`)) === "1" && (await chuCua(kho, beId)) === uid) {
      const be0 = (await kho.dsBe()).find((b) => b.id === beId);
      if (be0) {
        const l = await luuBeCua(uid, be0);
        if (!l.ok) return { ok: false, loi: l.loi, matMang: l.matMang === true };
        await kho.luuCaiDat(`beCho:${beId}`, "");
      }
    }
    let kq = await guiHet(kho, beId);
    if (!kq.ok && kq.loi.ma === "KHONG_CO_QUYEN") {
      const be = (await kho.dsBe()).find((b) => b.id === beId);
      const chu = await chuCua(kho, beId);
      const cho = (await kho.docCaiDat(`beCho:${beId}`)) === "1";
      if (be && (chu === "" || cho)) {
        const l = await luuBeCua(uid, be);
        if (!l.ok) return { ok: false, loi: l.loi, matMang: l.matMang === true };
        await kho.luuCaiDat(`beCho:${beId}`, "");
        await datChu(kho, beId, uid);
        kq = await guiHet(kho, beId);
      } else if (await daXoaONoiKhac(kho, beId, uid)) return boQua;
    }
    if (kq.ok) {
      if (kq.gt.soGoi > 0) await datChu(kho, beId, uid);
      if (kq.gt.tuChoi > 0 || tuChoi.has(beId)) await capNhatTuChoi(kho, beId, uid).catch(() => {});
    }
    return kq;
  }

  /** Gọi sau khi máy chủ từ chối quyền: bé là của mình, không có sửa chờ gửi, mà danh sách trên máy chủ cũng không còn thì đã bị xoá ở máy khác */
  async function daXoaONoiKhac(kho: KhoDuLieu, beId: string, uid: string): Promise<boolean> {
    if ((await chuCua(kho, beId)) !== uid || (await kho.docCaiDat(`beCho:${beId}`)) === "1") return false;
    const ds = await pt.mayChu.dsBe();
    if (!ds.ok || pt.taiKhoanId() !== uid || ds.gt.some((b) => b.id === beId)) return false;
    daXoaNoiKhac.add(beId); conLai.delete(beId);
    return true;
  }

  /** Kéo thay đổi của các máy khác về kho rồi gộp tiến độ */
  async function keoThayDoi(kho: KhoDuLieu, beId: string): Promise<KetQuaMay<void>> {
    const uid = pt.taiKhoanId(); // lấy TRƯỚC khi kéo: đọc sau thì bé của người này bị ghi chủ là người vừa đăng nhập
    if (!uid || (await docHangXoa(kho)).has(beId)) return { ok: true, gt: undefined };
    const mayId = await layMayId(kho);
    const dau = Number(await kho.docCaiDat(`conTro:${beId}`));
    let conTro: number | null = Number.isFinite(dau) && dau > 0 ? dau : null;
    let tienDoMay: ThayDoi["tienDoMay"] = [];
    for (let vong = 0; vong < KHOANG_CHAY_TOI_DA; vong++) {
      const kq = await pt.mayChu.layThayDoi({ beId, conTro, mayId });
      if (pt.taiKhoanId() !== uid) return { ok: true, gt: undefined }; // đổi tài khoản giữa chừng: bỏ kết quả, không ghi gì
      if (!kq.ok) return kq;
      const { luotHoc, traLoi, conTroMoi, conCon } = kq.gt;
      for (const l of luotHoc) await kho.ghiLuotHoc({ ...l, beId, daGui: true });
      for (const t of traLoi) await kho.ghiTraLoi({ ...t, beId, daGui: true });
      tienDoMay = kq.gt.tienDoMay;
      if (conTroMoi !== conTro) { conTro = conTroMoi; await kho.luuCaiDat(`conTro:${beId}`, String(conTroMoi)); }
      if (!conCon) break;
      if (luotHoc.length + traLoi.length === 0) break; // máy chủ nói còn nữa mà không trả gì: tránh lặp vô hạn
    }
    if (tienDoMay.length > 0) {
      const may = await kho.docTienDo(beId);
      let gop: TienDo = may;
      for (const m of tienDoMay) {
        const k = sTienDo.safeParse(m.duLieu);
        if (k.success && k.data.beId === beId) gop = gopTienDo(gop, k.data);
      }
      if (JSON.stringify(gop) !== JSON.stringify(may)) {
        // Máy này không có gì riêng chưa gửi thì phần vừa gộp đã nằm sẵn trên máy chủ: không tính là chưa gửi
        const sach = dauTienDo(may) === dauTienDo(tienDoMoi(beId)) || (await kho.docCaiDat(`tdGui:${beId}`)) === dauTienDo(may);
        await kho.luuTienDo(gop);
        if (sach) await kho.luuCaiDat(`tdGui:${beId}`, dauTienDo(await kho.docTienDo(beId)));
      }
    }
    if (pt.taiKhoanId() === uid) await datChu(kho, beId, uid);
    return { ok: true, gt: undefined };
  }

  /** Việc nền cho một bé: gửi hết rồi hẹn lại nếu lỗi */
  async function chay(beId: string): Promise<void> {
    const h = hang.get(beId);
    if (!h || h.dangChay) { if (h) h.chayLai = true; return; }
    h.dangChay = true;
    const uid = pt.taiKhoanId();
    try {
      do {
        h.chayLai = false;
        const dk = await pt.dieuKien();
        if (dk === "chua-ro") { datTrang({ loai: "cho-mang", conLai: tongConLai() }); henLai(beId, h); return; }
        if (dk !== "san-sang") { datTrang(trangTuDieuKien(dk)); return; }
        if (!(await duocGui(h.kho, beId))) { conLai.delete(beId); if (tongConLai() === 0) await datDaDongBo(uid); return; } // học thử hoặc của tài khoản khác: không gửi
        if (!pt.dangOnline()) { datCon(beId, await demPhanCho(h.kho, beId).catch(() => 0)); datTrang({ loai: "cho-mang", conLai: tongConLai() }); return; }
        datTrang({ loai: "dang-gui", conLai: tongConLai() });
        const kq = await tuanTu(beId, async (): Promise<KqGui> => {
          const x = await lamHangXoa(h.kho);
          const loiXoa: KqGui | null = x.ok ? null : { ok: false, loi: x.loi, matMang: x.matMang === true };
          if (!x.ok && chanCaLuot(x)) return loiXoa!;
          if ((await docHangXoa(h.kho)).has(beId)) return loiXoa ?? { ok: true, gt: { daNhan: 0, trung: 0, tuChoi: 0, soGoi: 0 } };
          const g = await guiBe(h.kho, beId);
          return g.ok ? loiXoa ?? g : g;
        });
        const so = await demPhanCho(h.kho, beId).catch(() => 0);
        if (hang.get(beId) === h) datCon(beId, so, uid); else conLai.delete(beId); // bé vừa bị xoá thì không còn phần chờ
        if (!kq.ok) { xuLyLoi(beId, h, kq.loi, kq.matMang); return; }
        h.lanLoi = 0;
      } while (h.chayLai);
      if (tongConLai() === 0) await datDaDongBo(uid); else datTrang({ loai: "cho-mang", conLai: tongConLai() });
    } catch {
      xuLyLoi(beId, h, loiMayChu("Lỗi không rõ khi đồng bộ."), false);
    } finally {
      h.dangChay = false;
      // Thoát sớm (đang mất mạng...) trong lúc có yêu cầu chạy lại, ví dụ sự kiện "có mạng" đến giữa chừng: không được bỏ rơi yêu cầu đó
      if (h.chayLai && h.hen === null && hang.get(beId) === h) { h.chayLai = false; h.hen = pt.datGio(() => { h.hen = null; void chay(beId); }, 0); }
    }
  }

  function henLai(beId: string, h: HangDoi) {
    if (h.hen !== null) pt.huyGio(h.hen);
    const cho = Math.min(CHO_BAN_DAU_MS * 2 ** h.lanLoi, CHO_TOI_DA_MS);
    h.lanLoi += 1;
    h.hen = pt.datGio(() => { h.hen = null; void chay(beId); }, cho);
  }

  function xuLyLoi(beId: string, h: HangDoi, loi: LoiApi, matMang: boolean) {
    const conN = tongConLai();
    switch (loi.ma) {
      case "HET_PHIEN": datTrang({ loai: "het-phien" }); return;
      case "CHUA_DONG_Y": datTrang({ loai: "chua-dong-y" }); return;
      case "KHONG_CO_QUYEN": datTrang({ loai: "loi", conLai: conN, thongBao: "Hồ sơ bé này không thuộc tài khoản đang đăng nhập." }); return;
      case "DU_LIEU_SAI": datTrang({ loai: "loi", conLai: conN, thongBao: "Máy chủ không nhận dữ liệu vừa gửi." }); return;
      default:
        datTrang(matMang ? { loai: "cho-mang", conLai: conN } : { loai: "loi", conLai: conN, thongBao: loi.thongBao });
        henLai(beId, h);
    }
  }

  function hangCua(kho: KhoDuLieu, beId: string): HangDoi {
    let h = hang.get(beId);
    if (!h) { h = { kho, hen: null, lanLoi: 0, dangChay: false, chayLai: false }; hang.set(beId, h); }
    h.kho = kho;
    return h;
  }

  async function thuNgayTatCa() {
    // Còn lệnh xoá thì đồng bộ cả lượt: bé đã xoá không còn trong hàng nên chạy hàng đợi thôi có thể không gửi lệnh nào
    const kho = khoCuoi;
    if (kho && (await demLenhXoa(kho).catch(() => 0)) > 0 && (await dc.dongBoNgay(kho)).ok) return;
    if (kho) await napHang(kho).catch(() => {}); // bé tạo hay sửa lúc mất mạng chưa nằm trong hàng
    for (const [beId, h] of hang) {
      if (h.hen !== null) { pt.huyGio(h.hen); h.hen = null; }
      h.lanLoi = 0;
      void chay(beId);
    }
  }
  function batOnline() {
    if (huyOnline) return;
    huyOnline = pt.ngheOnline(() => { if (!pt.daDangNhapNhanh()) return; if (hang.size === 0) dc.dieuKienDoi(); else void thuNgayTatCa(); }); // sau tải lại hàng rỗng: đánh giá lại từ kho
  }

  function huyHenLuot() { if (henLuot !== null) { pt.huyGio(henLuot); henLuot = null; } }
  /** Mất mạng thì chờ sự kiện "online", không hẹn */
  function henThuLai(kho: KhoDuLieu, loi: LoiApi, uid: string | null) {
    if (!uid || henLuot !== null || !loi.thuLai || laLoiToanCuc(loi) || !pt.dangOnline()) return;
    const cho = Math.min(CHO_BAN_DAU_MS * 2 ** lanLoiLuot, CHO_TOI_DA_MS);
    lanLoiLuot += 1;
    henLuot = pt.datGio(() => { henLuot = null; if (pt.taiKhoanId() === uid) void dc.dongBoNgay(kho); }, cho);
  }

  async function chuanBi(): Promise<LoiApi | null> {
    const dk = await pt.dieuKien();
    if (dk === "chua-ro") { datTrang({ loai: "cho-mang", conLai: tongConLai() }); return loiMayChu("Chưa đọc được việc đồng ý, thử lại sau.", true); }
    if (dk !== "san-sang") { datTrang(trangTuDieuKien(dk)); return loiTuDieuKien(dk); }
    if (!pt.dangOnline()) { datTrang({ loai: "cho-mang", conLai: tongConLai() }); return loiMayChu("Đang không có mạng.", true); }
    return null;
  }
  /** Đang là một người KHÁC đăng nhập. Mất phiên (null) không tính: khi đó vẫn phải báo hết phiên. */
  const nguoiKhac = (cua: string | null) => pt.taiKhoanId() !== null && pt.taiKhoanId() !== cua;
  /** cua: tài khoản đã bắt đầu việc này; đã đổi người thì không đặt trạng thái cho người mới */
  const saiMay = (kq: { ok: false; loi: LoiApi; matMang?: boolean }, cua = pt.taiKhoanId()): KetQuaApi<never> => {
    if (nguoiKhac(cua)) return { ok: false, loi: kq.loi };
    if (kq.loi.ma === "HET_PHIEN") datTrang({ loai: "het-phien" });
    else if (kq.loi.ma === "CHUA_DONG_Y") datTrang({ loai: "chua-dong-y" });
    else datTrang(kq.matMang ? { loai: "cho-mang", conLai: tongConLai() } : { loai: "loi", conLai: tongConLai(), thongBao: kq.loi.thongBao });
    return { ok: false, loi: kq.loi };
  };
  const laLoiToanCuc = (l: LoiApi) => l.ma === "HET_PHIEN" || l.ma === "CHUA_DONG_Y";
  /** Lỗi mà làm tiếp việc khác cũng vô ích */
  const chanCaLuot = (k: { loi: LoiApi; matMang?: boolean }) => k.matMang === true || laLoiToanCuc(k.loi);

  /**
   * Kéo danh sách bé của nhà về kho và đưa bé chỉ có ở máy lên máy chủ. Một bé lỗi không làm dừng các bé còn lại:
   * lỗi nhẹ gom vào `gom.loi`, lỗi toàn cục (hết phiên, chưa đồng ý, danh sách không đọc được) trả về ngay.
   */
  async function keoDanhSachBe(kho: KhoDuLieu, gom: { loi?: { loi: LoiApi; matMang?: boolean } }): Promise<KetQuaMay<void>> {
    const uid = pt.taiKhoanId();
    if (!uid) return { ok: false, loi: loiTuDieuKien("chua-dang-nhap") };
    const ghiLoi = (k: { loi: LoiApi; matMang?: boolean }) => { gom.loi ??= k; };
    const xoa = await lamHangXoa(kho);
    if (!xoa.ok) { if (chanCaLuot(xoa)) return xoa; ghiLoi(xoa); }
    const hangXoa = await docHangXoa(kho);

    const local = await kho.dsBe();
    const kq = await pt.mayChu.dsBe();
    if (pt.taiKhoanId() !== uid) return { ok: true, gt: undefined }; // danh sách có thể của nhà khác: không ghi chủ, không đụng bé nào
    if (!kq.ok) return kq;
    const trenMayChu = new Set(kq.gt.map((b) => b.id));
    for (const id of trenMayChu) daXoaNoiKhac.delete(id);
    const bayGio = await kho.dsBe(); // hồ sơ có thể vừa được sửa hay xoá trong lúc chờ máy chủ
    for (const sv of kq.gt) {
      if (hangXoa.has(sv.id)) continue; // đang chờ xoá: không kéo về lại
      const cuc = local.find((b) => b.id === sv.id);
      if (!cuc) { await kho.luuBe(sv); await datChu(kho, sv.id, uid); continue; }
      const chu = await chuCua(kho, sv.id);
      if (chu !== "" && chu !== uid) continue; // máy chủ không trả bé của nhà khác; nếu có thì không đụng
      await datChu(kho, sv.id, uid);
      const moiNhat = bayGio.find((b) => b.id === sv.id);
      if (!moiNhat) continue; // vừa bị xoá trên máy
      if ((await kho.docCaiDat(`beCho:${sv.id}`)) === "1") {
        const dayLen = await luuBeCua(uid, moiNhat);
        if (!dayLen.ok) { if (laLoiToanCuc(dayLen.loi)) return dayLen; ghiLoi(dayLen); continue; }
        await kho.luuCaiDat(`beCho:${sv.id}`, "");
      } else if (JSON.stringify(moiNhat) !== JSON.stringify(cuc)) {
        continue; // sửa trong lúc chờ và đã tự gửi: danh sách vừa nhận là bản cũ, không đè
      } else if (JSON.stringify(cuc) !== JSON.stringify(sv)) {
        await kho.luuBe(sv);
      }
    }
    // Bé chỉ có ở máy: học thử thật hoặc tạo lúc mất mạng. Lên máy chủ trước dữ liệu học. Bé đã có chủ là tài khoản này mà máy chủ không còn
    // thì đã bị xoá ở máy khác: không đưa lại, trừ khi đang có sửa chờ gửi.
    for (const cuc of local) {
      if (trenMayChu.has(cuc.id) || hangXoa.has(cuc.id)) continue;
      const chu = await chuCua(kho, cuc.id);
      const cho = (await kho.docCaiDat(`beCho:${cuc.id}`)) === "1";
      if (!(chu === uid && cho)) continue; // bé học thử (chưa có chủ) không tự lên
      const dayLen = await luuBeCua(uid, cuc);
      if (!dayLen.ok) { if (laLoiToanCuc(dayLen.loi)) return dayLen; ghiLoi(dayLen); continue; }
      await kho.luuCaiDat(`beCho:${cuc.id}`, "");
      await datChu(kho, cuc.id, uid);
    }
    return { ok: true, gt: undefined };
  }

  /**
   * Đưa vào hàng đợi mọi bé của tài khoản đang đăng nhập còn việc chờ trong kho. Lúc hết phiên, baoDuLieuMoi không xếp hàng,
   * nên đăng nhập lại (kể cả ở tab khác) phải đọc từ kho, không chỉ chạy lại hàng cũ.
   */
  async function napHang(kho: KhoDuLieu) {
    for (const b of await kho.dsBe()) {
      if (!(await duocGui(kho, b.id))) continue;
      const n = await demPhanCho(kho, b.id);
      if (n === 0) continue;
      hangCua(kho, b.id);
      datCon(b.id, n);
    }
  }

  async function motLuot(kho: KhoDuLieu, beId: string | undefined, uid: string | null): Promise<KetQuaApi> {
    const daDoi = () => nguoiKhac(uid);
    try {
      await bietKho(kho);
      batOnline();
      // Đếm lại bằng dòng thật trên máy (số đếm cộng dồn theo lần báo dữ liệu mới có thể lệch), để lời cảnh báo nói đúng.
      const tatCa = await kho.dsBe();
      if (!beId) for (const id of [...conLai.keys()]) if (!tatCa.some((b) => b.id === id)) conLai.delete(id);
      for (const b of tatCa) if (!beId || b.id === beId) {
        if (await duocGui(kho, b.id)) datCon(b.id, await demPhanCho(kho, b.id).catch(() => 0)); else conLai.delete(b.id);
      }
      const loi = await chuanBi();
      if (loi) return { ok: false, loi };
      if (!daDoi()) datTrang({ loai: "dang-gui", conLai: tongConLai() });
      const gom: { loi?: { loi: LoiApi; matMang?: boolean } } = {};
      if (!beId) {
        const ds = await keoDanhSachBe(kho, gom);
        if (!ds.ok) return saiMay(ds, uid);
      } else {
        const x = await lamHangXoa(kho);
        if (!x.ok) { if (chanCaLuot(x)) return saiMay(x, uid); gom.loi = x; }
      }
      const hangXoa = await docHangXoa(kho);
      const danhSach = beId ? [beId] : (await kho.dsBe()).map((b) => b.id);
      for (const id of danhSach) {
        if (daDoi()) break;
        if (hangXoa.has(id) || !(await duocGui(kho, id))) continue; // chờ xoá, hoặc của tài khoản khác
        const h = hangCua(kho, id);
        if (h.hen !== null) { pt.huyGio(h.hen); h.hen = null; }
        const g = await tuanTu(id, () => guiBeToiLuot(kho, id));
        datCon(id, await demPhanCho(kho, id).catch(() => 0), uid);
        if (!g.ok) { if (laLoiToanCuc(g.loi)) return saiMay(g, uid); gom.loi ??= g; continue; }
        h.lanLoi = 0;
        if (daXoaNoiKhac.has(id)) continue;
        const k = await tuanTu(id, () => keoThayDoi(kho, id));
        if (!k.ok) { if (k.loi.ma === "KHONG_CO_QUYEN" && uid && (await daXoaONoiKhac(kho, id, uid))) continue; if (laLoiToanCuc(k.loi)) return saiMay(k, uid); gom.loi ??= k; continue; }
      }
      if (gom.loi) return saiMay({ ok: false, ...gom.loi }, uid);
      await datDaDongBo(uid);
      return { ok: true, gt: undefined };
    } catch {
      const loi = loiMayChu("Đồng bộ chưa xong, sẽ thử lại.");
      return saiMay({ ok: false, loi }, uid);
    }
  }

  const dc: DongCo = {
    async demChuaGui(kho) {
      // Lần đầu biết kho (vừa mở web, sau tải lại): đánh giá lại trạng thái để đếm và gửi nốt phần còn lại
      const moi = khoCuoi !== kho;
      await bietKho(kho);
      if (moi) dc.dieuKienDoi();
      return demTatCa(kho);
    },
    baoDuLieuMoi(kho, beId) {
      void bietKho(kho);
      if (!pt.daDangNhapNhanh()) { if (trang.loai !== "het-phien") datTrang({ loai: "chua-dang-nhap" }); return; }
      batOnline();
      const h = hangCua(kho, beId);
      datCon(beId, (conLai.get(beId)?.so ?? 0) + 1);
      if (trang.loai === "da-dong-bo" || trang.loai === "cho-mang") datTrang({ loai: "cho-mang", conLai: tongConLai() });
      if (h.dangChay) { h.chayLai = true; return; }
      if (h.hen !== null) return; // đã có hẹn (chờ gom hoặc chờ thử lại)
      h.hen = pt.datGio(() => { h.hen = null; void chay(beId); }, pt.gomMs ?? GOM_MAC_DINH_MS);
    },

    async dongBoNgay(kho, beId) {
      const uid = pt.taiKhoanId();
      const kq = await motLuot(kho, beId, uid);
      if (!nguoiKhac(uid)) { if (kq.ok) { huyHenLuot(); lanLoiLuot = 0; } else henThuLai(kho, kq.loi, uid); }
      if (!nguoiKhac(uid)) return kq.ok && pt.taiKhoanId() !== uid ? { ok: false, loi: loiTuDieuKien("het-phien") } : kq;
      // Đổi tài khoản giữa lượt: kết quả này không phải của người đang đăng nhập. Đánh giá lại cho họ.
      if (trang.loai === "dang-gui") datTrang({ loai: "cho-mang", conLai: tongConLai() });
      dc.dieuKienDoi();
      return { ok: false, loi: loiMayChu("Tài khoản vừa đổi.") };
    },

    async chuyenTienDoThu(kho) {
      try {
        await bietKho(kho);
        batOnline();
        const loi = await chuanBi();
        if (loi) return { ok: false, loi };
        const uid = pt.taiKhoanId()!;
        const hangXoa = await docHangXoa(kho);
        // Chỉ bé học thử thật (chưa có chủ) hoặc của chính tài khoản này. Không bao giờ bé của tài khoản khác.
        const ds: Be[] = [];
        for (const b of await kho.dsBe()) { if (hangXoa.has(b.id)) continue; const chu = await chuCua(kho, b.id); if (chu === "" || chu === uid) ds.push(b); }
        const kq: KetQuaChuyen = { daNhan: 0, trung: 0, soBe: 0 };
        // Không tạo thêm bé trùng cả tên lẫn hình với bé tài khoản đã có (ví dụ tạo lại bé ở máy này)
        const sv = await pt.mayChu.dsBe();
        if (pt.taiKhoanId() !== uid) return { ok: false, loi: loiMayChu("Tài khoản vừa đổi.") };
        if (!sv.ok) return saiMay(sv, uid);
        const daCo = sv.gt.filter((b) => !hangXoa.has(b.id));
        for (const b of ds) if ((await chuCua(kho, b.id)) === uid && !daCo.some((x) => x.id === b.id)) daCo.push(b);
        const trung: string[] = [];
        let loiDau: { loi: LoiApi; matMang?: boolean } | null = null;
        datTrang({ loai: "dang-gui", conLai: tongConLai() });
        for (const be of ds) {
          if ((await chuCua(kho, be.id)) === "" && daCo.some((x) => x.id !== be.id && trungTenHinh(x, be))) { trung.push(be.bietDanh); continue; }
          const b = await luuBeCua(uid, be);
          if (!b.ok) { if (laLoiToanCuc(b.loi)) return saiMay(b); loiDau ??= b; continue; }
          await kho.luuCaiDat(`beCho:${be.id}`, "");
          await datChu(kho, be.id, uid);
          daCo.push(be);
          kq.soBe += 1;
          const g = await tuanTu(be.id, () => guiBe(kho, be.id));
          datCon(be.id, await demPhanCho(kho, be.id).catch(() => 0), uid);
          if (!g.ok) { if (laLoiToanCuc(g.loi)) return saiMay(g); loiDau ??= g; continue; }
          kq.daNhan += g.gt.daNhan; kq.trung += g.gt.trung;
        }
        if (loiDau) return saiMay({ ok: false, ...loiDau }, uid);
        await datDaDongBo(uid);
        if (trung.length) return { ok: false, loi: { ma: "DU_LIEU_SAI", thongBao: `Chưa chuyển bé ${trung.join(", ")}: tài khoản đã có bé cùng tên và hình. Tiến độ vẫn còn trên máy này.`, thuLai: false } };
        return { ok: true, gt: kq };
      } catch {
        const loi = loiMayChu("Chuyển tiến độ chưa xong, bấm lại để tiếp tục.");
        datTrang({ loai: "loi", conLai: tongConLai(), thongBao: loi.thongBao });
        return { ok: false, loi };
      }
    },

    async luuBe(be, moi = false) {
      const uid = pt.taiKhoanId();
      if (!uid) {
        // Không gọi mạng. Bé đã thuộc một tài khoản (hết phiên) thì đặt cờ chờ gửi, kẻo đăng nhập lại bị máy chủ đè; bé học thử thì không.
        await hoanGhi(async (k) => { if (await chuCua(k, be.id)) await k.luuCaiDat(`beCho:${be.id}`, "1"); });
        return { ok: true, gt: undefined };
      }
      // Bé vừa tạo thì ghi chủ NGAY, trước khi hỏi điều kiện: mất mạng thì câu hỏi ấy mất vài giây, tải lại trang giữa chừng là bé thành bé học thử
      // và bị xoá cùng phần chưa gửi khi phụ huynh bấm "Không chuyển". Chưa rõ điều kiện thì không gửi gì; hỏi ra là chưa đồng ý thì rút lại.
      let vuaNhan = false;
      if (moi) await hoanGhi(async (k) => {
        if ((await chuCua(k, be.id)) !== "") return;
        await datChu(k, be.id, uid); await k.luuCaiDat(`beCho:${be.id}`, "1"); vuaNhan = true;
      });
      const dk = await pt.dieuKien().catch((): DieuKien => "chua-ro");
      if (moi && dk === "chua-dong-y") await hoanGhi(async (k) => {
        if (!vuaNhan || (await chuCua(k, be.id)) !== uid) return;
        await datChu(k, be.id, ""); await k.luuCaiDat(`beCho:${be.id}`, "");
      });
      // Bé của tài khoản này thì luôn đặt cờ chờ gửi (kể cả đang chưa đồng ý: bản sửa không được mất). Bé vừa tạo thì nhận chủ ngay, để đổi tài khoản
      // trên máy dùng chung không đẩy bé sang nhà khác; trừ khi chưa đồng ý: khi đó vẫn là bé học thử. Bé học thử có sẵn mà chỉ sửa thì không nhận chủ.
      await hoanGhi(async (k) => {
        const chu = await chuCua(k, be.id);
        if (!(chu === uid || (chu === "" && moi && dk !== "chua-dong-y"))) return; // học thử có sẵn, hoặc của tài khoản khác
        await k.luuCaiDat(`beCho:${be.id}`, "1"); await datChu(k, be.id, uid);
      });
      if (!khoCuoi || (await chuCua(khoCuoi, be.id)) !== uid) return { ok: true, gt: undefined };
      /** Hồ sơ còn nằm chờ: nói đúng trạng thái và bảo đảm sẽ được gửi lại */
      const conCho = async () => {
        batOnline();
        if (!khoCuoi || pt.taiKhoanId() !== uid) return;
        datCon(be.id, await demPhanCho(khoCuoi, be.id).catch(() => 1), uid);
        if (trang.loai === "da-dong-bo" || trang.loai === "cho-mang" || trang.loai === "dang-gui") datTrang({ loai: "cho-mang", conLai: tongConLai() });
      };
      if (dk === "chua-ro") { await conCho(); return { ok: true, gt: undefined }; }
      if (dk !== "san-sang") return { ok: true, gt: undefined }; // cờ giữ lại: lên máy chủ khi đồng bộ được
      if (!pt.dangOnline()) { await conCho(); return { ok: false, loi: loiMayChu("Đang không có mạng.") }; }
      const kq = await luuBeCua(uid, be);
      if (!kq.ok) { await conCho(); if (khoCuoi) henThuLai(khoCuoi, kq.loi, uid); return { ok: false, loi: kq.loi }; }
      await hoanGhi(async (k) => { await k.luuCaiDat(`beCho:${be.id}`, ""); await datChu(k, be.id, uid); });
      if (khoCuoi && conLai.has(be.id)) datCon(be.id, await demPhanCho(khoCuoi, be.id).catch(() => 0), uid);
      return { ok: true, gt: undefined };
    },

    async xepXoaBe(kho, beId) {
      await bietKho(kho);
      const uid = pt.taiKhoanId();
      const khong = async () => {};
      if (!uid) return khong;
      const chu = await chuCua(kho, beId);
      if (chu !== "" && chu !== uid) return khong;
      const ds = await docHangXoa(kho);
      const daCo = ds.has(beId);
      chuaXacNhan.add(beId);
      try {
        await kho.luuCaiDat(`xoaChu:${beId}`, uid);
        await ghiHangXoa(kho, ds.add(beId));
      } catch (e) { chuaXacNhan.delete(beId); throw e; }
      return async () => {
        if (daCo) { chuaXacNhan.delete(beId); return; }
        const con = await docHangXoa(kho); con.delete(beId);
        // Không gỡ được thì giữ cờ chưa xác nhận: không gửi lệnh xoá của bé vẫn còn trên máy
        try { await ghiHangXoa(kho, con); chuaXacNhan.delete(beId); await kho.luuCaiDat(`xoaChu:${beId}`, ""); } catch { /* giữ nguyên */ }
      };
    },

    async xoaBe(beId) {
      chuaXacNhan.delete(beId);
      const uid = pt.taiKhoanId();
      let chu = "";
      if (khoCuoi) chu = await chuCua(khoCuoi, beId).catch(() => "");
      // Dọn cờ của bé này (kho.xoaBe không đụng caiDat)
      await hoanGhi(async (k) => { for (const khoa of [`conTro:${beId}`, `beCho:${beId}`, `beChu:${beId}`, `tdGui:${beId}`]) await k.luuCaiDat(khoa, ""); });
      tuChoi.delete(beId); conLai.delete(beId); bamTienDo.delete(beId); tienDoKet.delete(beId);
      const h = hang.get(beId);
      if (h?.hen != null) { pt.huyGio(h.hen); h.hen = null; }
      hang.delete(beId);
      // Chỉ xoá trên máy một bé đã có chủ (tài khoản khác, hoặc hết phiên): máy chủ còn bản tiến độ mang mã máy này,
      // mà kéo về thì bỏ bản của chính mình. Đổi mã máy để chủ nhận lại được và không bị bản trắng đè lên.
      if (chu !== "" && chu !== uid) { await hoanGhi((k) => k.luuCaiDat("mayId", "")); return { ok: true, gt: undefined }; }
      if (!uid) return { ok: true, gt: undefined };                       // chưa đăng nhập: bé chỉ có trên máy
      // Xếp hàng xoá trước. Xoá được ngay thì gỡ khỏi hàng.
      xoaBoNho.add(beId);
      await hoanGhi(async (k) => { await k.luuCaiDat(`xoaChu:${beId}`, uid); const ds = await docHangXoa(k); ds.add(beId); await ghiHangXoa(k, ds); });
      /** Lệnh còn nằm chờ: không để trạng thái "đã đồng bộ" */
      const conCho = async () => {
        batOnline();
        const n = khoCuoi ? await demLenhXoa(khoCuoi).catch(() => 1) : xoaBoNho.size;
        if (pt.taiKhoanId() === uid && (trang.loai === "da-dong-bo" || trang.loai === "cho-mang")) datTrang({ loai: "cho-mang", conLai: tongConLai() + n });
      };
      const dk = await pt.dieuKien().catch((): DieuKien => "chua-ro");
      if (dk !== "san-sang" || !pt.dangOnline() || pt.taiKhoanId() !== uid) { await conCho(); return { ok: true, gt: undefined }; }
      const kq = await pt.mayChu.xoaBe(beId);
      if (pt.taiKhoanId() !== uid) return { ok: true, gt: undefined }; // đổi tài khoản giữa chừng: giữ lệnh trong hàng
      if (!kq.ok) { await conCho(); if (khoCuoi) henThuLai(khoCuoi, kq.loi, uid); return { ok: false, loi: kq.loi }; }
      xoaBoNho.delete(beId);
      await hoanGhi(async (k) => { await k.luuCaiDat(`xoaChu:${beId}`, ""); const ds = await docHangXoa(k); ds.delete(beId); await ghiHangXoa(k, ds); });
      return { ok: true, gt: undefined };
    },

    async beCuaTaiKhoanNay(kho) {
      const uid = pt.taiKhoanId();
      if (!uid) return [];
      const ra: Be[] = [];
      for (const b of await kho.dsBe()) if ((await chuCua(kho, b.id)) === uid) ra.push(b);
      return ra;
    },

    async beCuaTaiKhoanKhac(kho) {
      // Không biết mình là ai (phiên vừa mất): mọi bé đã có chủ đều coi là của người khác, để không xoá nhầm
      const uid = pt.taiKhoanId();
      const ra: Be[] = [];
      for (const b of await kho.dsBe()) { const chu = await chuCua(kho, b.id); if (chu !== "" && chu !== uid) ra.push(b); }
      return ra;
    },

    trangThai: () => trang,
    nghe(cb) { ngheCb.add(cb); return () => { ngheCb.delete(cb); }; },

    dieuKienDoi() {
      void (async () => {
        if (!pt.daDangNhapNhanh()) {
          huyHenLuot();
          for (const h of hang.values()) { if (h.hen !== null) { pt.huyGio(h.hen); h.hen = null; } }
          // Không còn phiên: hết hạn hay bị thu hồi thì phải nói, khác với chưa đăng nhập
          const vi = await pt.dieuKien().catch((): DieuKien => "chua-dang-nhap");
          datTrang({ loai: vi === "het-phien" ? "het-phien" : "chua-dang-nhap" });
          return;
        }
        const dk = await pt.dieuKien().catch((): DieuKien => "chua-ro");
        if (dk === "chua-ro") {
          // Đã có phiên nhưng chưa đọc được việc đồng ý (mất mạng lúc mở web): không để trạng thái cũ "chưa đăng nhập", nói số phần đang chờ.
          batOnline();
          const n = khoCuoi ? await demTatCa(khoCuoi).catch(() => 0) : tongConLai();
          datTrang({ loai: "cho-mang", conLai: n });
          return;
        }
        if (dk !== "san-sang") { datTrang(trangTuDieuKien(dk)); return; }
        batOnline();
        if (hang.size === 0) {
          // Sau khi tải lại trang chưa có hàng nào trong bộ nhớ: đếm từ kho, còn dòng chưa gửi thì gửi tiếp chứ không báo "đã đồng bộ".
          if (khoCuoi) {
            const kho = khoCuoi;
            const n = await demTatCa(kho).catch(() => 0); // gồm cả lệnh xoá chờ của tài khoản này
            if (n > 0) {
              datTrang({ loai: "cho-mang", conLai: n });
              // Chỉ bé đã thuộc tài khoản này mới được gửi (duocGui), bé học thử phải qua màn hỏi chuyển tiến độ
              void dc.dongBoNgay(kho);
              return;
            }
          }
          const soCu = trang.loai === "da-dong-bo" && (trang.tuChoi ?? 0) !== tongTuChoi(); // số của tài khoản trước còn treo
          const treo = trang.loai === "cho-mang" && trang.conLai === 0;
          if (soCu || treo || trang.loai === "chua-dang-nhap" || trang.loai === "het-phien" || trang.loai === "chua-dong-y") await datDaDongBo();
          return;
        }
        if (khoCuoi) await napHang(khoCuoi).catch(() => {});
        const xoa = khoCuoi ? await demLenhXoa(khoCuoi).catch(() => 0) : 0;
        datTrang({ loai: "cho-mang", conLai: tongConLai() + xoa });
        await thuNgayTatCa();
      })();
    },

    huy() {
      huyHenLuot();
      for (const h of hang.values()) if (h.hen !== null) { pt.huyGio(h.hen); h.hen = null; }
      huyOnline?.(); huyOnline = null;
    },
  };
  return dc;
}
