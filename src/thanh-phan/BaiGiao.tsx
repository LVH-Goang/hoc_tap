/** "Bài bố mẹ giao" ở Vườn: tối đa 5 bài, làm thêm một lượt là có dấu xong. Không giao bài nào thì không hiện gì. */
import { Link } from "react-router";
import { TOI_DA_GIAO, daXongBaiGiao, docGiaoBai } from "../luu-tru/ke-hoach-ngay";
import { BAI, monCuaBai } from "../noi-dung";
import { TEN_MON } from "../trang/mon";
import { useKhoaBai } from "../goi-hoc";
import { useBe } from "../vuon";
import { useDocTo } from "./am-thanh";
import { BieuTuong } from "./Ve";
import "./BaiGiao.css";

export function BaiGiaoCuaBe() {
  const { be, td } = useBe(), khoa = useKhoaBai(), doc = useDocTo();
  // Bài không còn trong web thì bỏ qua
  const ds = docGiaoBai(be.id).filter((g) => BAI[g.maBai]).slice(0, TOI_DA_GIAO).map((g) => {
    const xong = daXongBaiGiao(g, td.bai[g.maBai]?.soLuot ?? 0), canGoi = !xong && khoa(g.maBai);
    return { ma: g.maBai, ten: BAI[g.maBai].ten, xong, canGoi, chu: xong ? "Xong rồi" : canGoi ? "Cần gói học" : "Chưa làm" };
  });
  if (!ds.length) return null;
  const soXong = ds.filter((b) => b.xong).length;
  const loi = [`Bài bố mẹ giao: xong ${soXong} trên ${ds.length} bài.`, ...ds.map((b) => `${b.ten}: ${b.chu}.`)].join(" ");
  return (
    <section className="the-khoi gon bg" aria-labelledby="bg-ten">
      <header>
        <h2 id="bg-ten">Bài bố mẹ giao</h2>
        <span className="nhan-vien" data-kieu={soXong === ds.length ? "tot" : undefined}>Xong {soXong}/{ds.length}</span>
        {doc && <button type="button" className="nut-tron" aria-label="Đọc to bài bố mẹ giao" onClick={() => doc(loi)}><BieuTuong ten="loa" /></button>}
      </header>
      <ul>
        {ds.map((b) => (
          <li key={b.ma}>
            <Link to={`/bai/${b.ma}`} data-xong={b.xong || undefined}>
              <span className="bg-o"><BieuTuong ten={b.xong ? "dung" : b.canGoi ? "khoa" : "sach"} co={24} /></span>
              <span className="bg-chu"><b>{b.ten}</b><small>{TEN_MON[monCuaBai(b.ma)]} · {b.chu}</small></span>
              <BieuTuong ten="toi" co={20} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
