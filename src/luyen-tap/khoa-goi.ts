/**
 * Bài nào học miễn phí, bài nào cần gói học (C14). Chỉ có tác dụng khi bật bán gói (xem src/luu-tru/bat-thanh-toan.ts).
 * Đề kiểm tra, ôn tập, trò chơi, công cụ và báo cáo không khoá: hết gói thì tiến độ cũ vẫn xem và ôn được.
 * Khoá này chặn ở giao diện. Riêng các môn ngoài Toán, bản bán gói không đóng nội dung bài khoá vào web (scripts/tach-noi-dung.ts).
 */
import type { Lop } from "../kieu";
import { baiCuaLop, monCuaLop } from "../noi-dung";

import { SO_BAI_MIEN_PHI } from "./so-bai-mien-phi";
export { SO_BAI_MIEN_PHI };

const MIEN_PHI = new Set(([1, 2, 3, 4, 5] as Lop[]).flatMap((lop) => monCuaLop(lop).flatMap((mon) => baiCuaLop(lop, mon).slice(0, SO_BAI_MIEN_PHI).map((b) => b.ma))));
export const canGoi = (maBai: string): boolean => !MIEN_PHI.has(maBai);

export type XetKhoa = (maBai: string) => boolean;
export const KHONG_KHOA: XetKhoa = () => false;
