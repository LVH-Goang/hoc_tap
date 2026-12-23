/** Danh sách trò chơi (C9b). Màn từng trò nằm ở file riêng cùng thư mục. */
import type { ComponentType, ReactNode } from "react";
import type { Lop } from "../kieu";
import { SieuThi } from "./SieuThi";
import { DuaBangNhan } from "./DuaBangNhan";
import { GhepPhanSo } from "./GhepPhanSo";
import { SanChinhTa } from "./SanChinhTa";
import { HaiQua, tranhHaiQua } from "./HaiQua";
import { LatThe, tranhLatThe } from "./LatThe";
import { DoanTau, tranhDoanTau } from "./DoanTau";
import { OngTimHoa, tranhOngTimHoa } from "./OngTimHoa";
import { XepCau, tranhXepCau } from "./XepCau";
import { BatChu, tranhBatChu } from "./BatChu";

export interface TroChoi { ma: string; ten: string; moTa: string; lop: Lop[]; Man: ComponentType; tranh?: ReactNode; mau?: number }
export const TRO_CHOI: TroChoi[] = [
  { ma: "sieu-thi", ten: "Siêu thị mini", moTa: "Chọn hàng, trả tiền, thối tiền", lop: [1, 2, 3], Man: SieuThi },
  { ma: "dua-bang-nhan", ten: "Đua bảng nhân", moTa: "Đua với thành tích cũ của em", lop: [2, 3, 4, 5], Man: DuaBangNhan },
  { ma: "ghep-phan-so", ten: "Ghép phân số", moTa: "Ghép hình với phân số", lop: [3, 4, 5], Man: GhepPhanSo },
  { ma: "san-chinh-ta", ten: "Săn chính tả", moTa: "Chọn từ viết đúng", lop: [1, 2, 3, 4, 5], Man: SanChinhTa },
  { ma: "hai-qua", ten: "Hái quả", moTa: "Hái quả mang đáp án đúng", lop: [1, 2, 3], Man: HaiQua, tranh: tranhHaiQua, mau: 1 },
  { ma: "lat-the", ten: "Lật thẻ", moTa: "Tìm hai thẻ thành một cặp", lop: [1, 2, 3, 4, 5], Man: LatThe, tranh: tranhLatThe, mau: 2 },
  { ma: "doan-tau", ten: "Đoàn tàu số", moTa: "Xếp toa tàu theo thứ tự", lop: [1, 2, 3, 4, 5], Man: DoanTau, tranh: tranhDoanTau, mau: 3 },
  { ma: "ong-tim-hoa", ten: "Ong tìm hoa", moTa: "So sánh lớn hơn, bé hơn", lop: [1, 2, 3, 4, 5], Man: OngTimHoa, tranh: tranhOngTimHoa, mau: 0 },
  { ma: "xep-cau", ten: "Xếp câu", moTa: "Xếp các tiếng thành câu", lop: [1, 2, 3, 4, 5], Man: XepCau, tranh: tranhXepCau, mau: 1 },
  { ma: "bat-chu", ten: "Bắt chữ tiếng Anh", moTa: "Chọn từ đúng với hình", lop: [3, 4, 5], Man: BatChu, tranh: tranhBatChu, mau: 2 },
];
