import { useState } from "react";
import { DongLoi } from "./PhuHuynh";

/** Mã khôi phục của tài khoản: hiện một lần, chép được. Có mã này thì phụ huynh tự đặt lại mật khẩu, không cần nhắn ai. */
export function MaTaiKhoan({ ten, ma }: { ten: string; ma: string }) {
  const [chep, datChep] = useState<"" | "xong" | "loi">("");
  return <>
    <dl className="tk-ma"><div><dt>Tên đăng nhập</dt><dd>{ten}</dd></div><div><dt>Mã khôi phục</dt><dd>{ma}</dd></div></dl>
    <p><b>Chụp màn hình hoặc ghi lại ngay, mã chỉ hiện lần này.</b> Quên mật khẩu thì dùng mã để tự đặt mật khẩu mới. Đừng đưa mã cho người khác.</p>
    {chep === "loi" && <DongLoi>Trình duyệt không cho chép. Ghi lại bằng tay nhé.</DongLoi>}
    <button type="button" className="nut" onClick={() => void navigator.clipboard.writeText(`Khu vườn của em\nTên đăng nhập: ${ten}\nMã khôi phục: ${ma}`).then(() => datChep("xong"), () => datChep("loi"))}>{chep === "xong" ? "Đã chép" : "Chép tên và mã"}</button>
  </>;
}
