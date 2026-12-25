/**
 * Thành phần dùng chung cho các màn hình chặng 6 (C13b mục 11 đến 17): viết tiền, ngày, nhãn trạng thái đơn,
 * đếm ngược, khung chờ tải.
 */
import { useEffect, useState, type ReactNode } from "react";
import type { TrangThaiDon } from "../luu-tru/thanh-toan";
import { Bt, giu } from "./PhuHuynh";
import "../trang/thanh-toan.css";

/** Cách liên hệ khi có việc chưa tự xong (đơn chờ kiểm tra, trả rồi mà chưa mở gói). Điền ở VITE_EMAIL_HO_TRO trong .env. */
export const EMAIL_HO_TRO = (import.meta.env.VITE_EMAIL_HO_TRO as string | undefined)?.trim() ?? "";

/** 12000 thành "12 000 đ": dấu cách không ngắt, để số và chữ đ không bị tách dòng */
export function tien(n: number): string {
  return `${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")}\u00a0đ`;
}

/** "2026-12-22T03:00:00Z" thành "22/12/2026" theo giờ máy */
export function ngayViet(iso: string | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}
export function gioViet(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")} ${ngayViet(iso)}`;
}

/** Số ngày còn lại tới một mốc, làm tròn lên. Âm là đã qua. */
export function ngayConLai(iso: string, bayGio = Date.now()): number {
  return Math.ceil((new Date(iso).getTime() - bayGio) / 86_400_000);
}

/** Thời hạn gói viết thành lời */
export function thoiHanGoi(soNgay: number): string {
  if (soNgay <= 0) return "Không hết hạn";
  if (soNgay % 365 === 0) return `${soNgay / 365} năm (${soNgay} ngày)`;
  if (soNgay === 30) return "1 tháng (30 ngày)";
  return `${soNgay} ngày`;
}

/** Đếm ngược theo giây tới một mốc. Máy chủ vẫn là nơi quyết hết hạn, đây chỉ để hiển thị. */
export function useDemNguoc(den: string | undefined): number | null {
  const [bay, datBay] = useState(() => Date.now());
  useEffect(() => {
    if (!den) return;
    const t = setInterval(() => datBay(Date.now()), 1000);
    return () => clearInterval(t);
  }, [den]);
  if (!den) return null;
  const ms = new Date(den).getTime();
  return Number.isNaN(ms) ? null : Math.max(0, Math.floor((ms - bay) / 1000));
}
export const phutGiay = (giay: number) => `${String(Math.floor(giay / 60)).padStart(2, "0")}:${String(giay % 60).padStart(2, "0")}`;

// ---------- Nhãn trạng thái đơn: chữ, hình và màu ----------
const NHAN_DON: Record<TrangThaiDon, { chu: string; bt: Parameters<typeof Bt>[0]["ten"]; kieu: "cho" | "tot" | "luu-y" | "tat" }> = {
  "cho-tra": { chu: "Chờ thanh toán", bt: "dong", kieu: "cho" },
  "da-tra": { chu: "Đã thanh toán", bt: "dung", kieu: "tot" },
  "het-han": { chu: "Hết hạn thanh toán", bt: "tat", kieu: "tat" },
  "cho-kiem-tra": { chu: "Chờ kiểm tra", bt: "canh-bao", kieu: "luu-y" },
};
export const tenTrangThaiDon = (t: TrangThaiDon) => NHAN_DON[t].chu;
export function NhanDon({ trangThai }: { trangThai: TrangThaiDon }) {
  const m = NHAN_DON[trangThai];
  return <span className="nhan-don" data-kieu={m.kieu}><Bt ten={m.bt} co={20} />{m.chu}</span>;
}

/** Đang tải: có chữ cho trình đọc màn hình, không để trang trắng */
export function DangTaiKhung({ chu = "Đang tải…" }: { chu?: string }) {
  return <div className="tt-cho" role="status" aria-busy="true"><span className="tt-quay" aria-hidden="true" /><p>{chu}</p></div>;
}

/** Lỗi tải kèm nút thử lại */
export function LoiTai({ chu, onThuLai }: { chu: string; onThuLai: () => void }) {
  return (
    <div className="tt-cho" role="alert">
      <Bt ten="canh-bao" co={32} />
      <p>{giu(chu)}</p>
      <button type="button" className="nut" onClick={onThuLai}>Thử lại</button>
    </div>
  );
}

/** Khung thông tin có tiêu đề nhỏ, dùng cho từng nhóm trong màn hình thanh toán */
export function Dong({ nhan, children }: { nhan: string; children: ReactNode }) {
  return <div className="tt-dong"><dt>{nhan}</dt><dd>{children}</dd></div>;
}
