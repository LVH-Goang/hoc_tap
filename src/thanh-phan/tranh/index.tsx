import { TEN_TRANH } from "../../noi-dung/tranh-anh";
import { TRANH_1 } from "./nhom-1";
import { TRANH_2 } from "./nhom-2";
import { TRANH_3 } from "./nhom-3";

export const TRANH = { ...TRANH_1, ...TRANH_2, ...TRANH_3 };

/** `moTa` bỏ trống thì lấy tên tiếng Việt; truyền "" khi nút bao ngoài đã có nhãn */
export function Tranh({ ma, co, moTa }: { ma: string; co?: number; moTa?: string }) {
  const nhan = moTa ?? TEN_TRANH[ma] ?? "";
  return <svg className="tranh-tu" viewBox="0 0 100 100" width={co} height={co} role={nhan ? "img" : undefined} aria-label={nhan || undefined} aria-hidden={nhan ? undefined : true}>{TRANH[ma]}</svg>;
}
