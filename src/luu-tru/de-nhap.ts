/**
 * Hợp đồng lưu đề do quản trị nhập (bảng trên Supabase). Màn hình chỉ dùng qua đây.
 * Chỉ quản trị được lưu và xoá; người đã đăng nhập được đọc. Chưa đăng nhập thì không gọi máy chủ (quy tắc 7).
 */
import type { DeNhap } from "../luyen-tap/de-nhap";

export interface DeDaLuu { id: string; ten: string; mon: DeNhap["mon"]; lop: DeNhap["lop"]; soCau: number; taoLuc: string }
export interface DichVuDeNhap {
  danhSach(lop?: DeNhap["lop"]): Promise<DeDaLuu[]>;
  /** Câu của một đề; null nếu đề đã bị xoá */
  layDe(id: string): Promise<DeNhap | null>;
  /** Lưu mọi đề của một lần nhập: được cả hoặc không được gì */
  luu(ds: DeNhap[]): Promise<void>;
  xoa(id: string): Promise<void>;
}
