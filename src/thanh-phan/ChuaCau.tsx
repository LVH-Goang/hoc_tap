/** Chữa một câu: đề, hình, câu bé đã trả lời, đáp án, cách làm. Dùng ở kết quả đề và Sổ câu sai. */
import { KhoiNhanXet } from "../cau-hoi/TuLuan";
import type { CauHoi, TraLoi } from "../kieu";
import { vietDapAn } from "../luyen-tap/cham";
import { chamGiaiToan, chamVietCau } from "../luyen-tap/cham-tu-luan";
import { boDongTrong, vietTraLoi } from "../luyen-tap/viet-tra-loi";
import { monCuaBai } from "../noi-dung";
import { ChuToan, DeBai } from "./ChuToan";
import { Hinh } from "./Hinh";
import "../trang/de-kiem-tra.css";

/** Tự luận: nhận xét của máy, để bé biết vì sao chưa đúng */
const nhanXetCua = (c: CauHoi, x: TraLoi) => c.dang === "giai-toan" && Array.isArray(x) ? chamGiaiToan(c, boDongTrong(x)).nhanXet : c.dang === "viet-cau" && typeof x === "string" ? chamVietCau(c, x).nhanXet : [];

/** `chuTraLoi`: chữ thay cho câu trả lời khi không dựng lại được, ví dụ bài viết chỉ lưu số từ. Để null thì bỏ hẳn ô này. */
export function ChuaCau({ cau, traLoi, dung, chuTraLoi, xungHo = "Con" }: { cau: CauHoi; traLoi: TraLoi | null; dung: boolean; chuTraLoi?: string | null; xungHo?: "Con" | "Em" }) {
  return <>
    {cau.baiDoc && <details><summary>Bài đọc: {cau.baiDoc.tieuDe}</summary><p className="dk-doc">{cau.baiDoc.chu}</p></details>}
    <p className="dk-de-cau"><DeBai de={cau.de} chu={monCuaBai(cau.maBai) !== "toan"} /></p>
    {cau.hinh && <div className="o-hinh"><Hinh h={cau.hinh} /></div>}
    {(cau.dang === "chon") && <p className="dk-chon">Các lựa chọn: {cau.luaChon.map((x, j) => <span key={j}><ChuToan>{x}</ChuToan></span>)}</p>}
    <dl>
      {(traLoi !== null || chuTraLoi !== null) && <div><dt>{xungHo} trả lời</dt><dd>{traLoi !== null ? <ChuToan>{vietTraLoi(cau, traLoi)}</ChuToan> : chuTraLoi ?? "Để trống"}</dd></div>}
      {!dung && <div className="dk-dung"><dt>{cau.dang === "viet-cau" ? "Tham khảo" : "Đáp án"}</dt><dd><ChuToan>{vietDapAn(cau)}</ChuToan></dd></div>}
    </dl>
    {traLoi !== null && <KhoiNhanXet tinh tieuDe="Máy xem giúp con" ds={nhanXetCua(cau, traLoi)} dung={dung} />}
    <details><summary>Cách làm</summary><ol className="dk-buoc">{cau.giaiThich.map((g, j) => <li key={j}><ChuToan>{g}</ChuToan></li>)}</ol></details>
  </>;
}
