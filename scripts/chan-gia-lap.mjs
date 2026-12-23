// Bản phát hành không được chứa cổng thanh toán giả lập (có tài khoản quản trị mẫu).
// "truoc": dừng nếu biến VITE_THANH_TOAN_GIA_LAP đang đặt. "sau": dừng nếu dist còn chuỗi của bản giả lập.
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";
const che = process.argv[2];
if (che === "truoc" && process.env.VITE_THANH_TOAN_GIA_LAP) { console.error("Dừng phát hành: VITE_THANH_TOAN_GIA_LAP đang được đặt. Bỏ biến này rồi chạy lại."); process.exit(1); }
if (che === "sau") {
  const quet = (d) => readdirSync(d).flatMap((t) => { const p = join(d, t); return statSync(p).isDirectory() ? quet(p) : [p]; });
  const thay = existsSync("dist") ? quet("dist").filter((p) => /\.(js|html|css)$/.test(p) && /mat-khau-mau|@mau\.local/.test(readFileSync(p, "utf8"))) : [];
  if (thay.length) { console.error("Dừng phát hành: dist còn chuỗi của cổng thanh toán giả lập:\n" + thay.join("\n")); process.exit(1); }
  console.log("dist không chứa cổng thanh toán giả lập.");
}
