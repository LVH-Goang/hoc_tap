/** Khung chung của mười trò: đầu trò, màn mở đầu và màn kết quả. Sân chơi thì mỗi trò tự vẽ. Kiểu ở src/trang/tro-choi.css. */
import type { ReactNode, Ref } from "react";
import { Link } from "react-router";
import { HetGio } from "../thanh-phan/TrangThai";
import { BieuTuong, Sao } from "../thanh-phan/Ve";
import { MAU, net } from "./mau";
import { dauMan } from "./useGhiTroChoi";

/**
 * Đầu trò: nút về danh sách, tên trò, đang ở đâu, vạch tiến độ và số lần đúng ngay.
 * `kq` là kết quả các lượt đã qua (đúng ngay lần đầu hay chưa). `vt` là lượt đang chơi, mặc định là lượt ngay sau `kq`. `vach` tắt khi trò có cách đếm riêng trong sân chơi.
 */
export function DauTro({ ten, buoc, kq, tong, nhan, vt, vach = true }: { ten: string; buoc?: ReactNode; kq?: boolean[]; tong?: number; nhan?: string; vt?: number; vach?: boolean }) {
  const dung = kq?.filter(Boolean).length ?? 0;
  return <header className="tro-dau">
    <Link className="nut-tron" to="/tro-choi" aria-label="Thôi, về danh sách trò chơi"><BieuTuong ten="lui" /></Link>
    <div className="tro-dau-ten"><h1>{ten}</h1>{buoc && <p>{buoc}</p>}</div>
    {kq && tong && vach && <ol className="tro-vach" aria-label={nhan ?? `Đúng ngay ${dung} trên ${tong}`}>
      {Array.from({ length: tong }, (_, i) => <li key={i} data-tt={i < kq.length ? (kq[i] ? "ngay" : "sau") : undefined} data-dang={i === (vt ?? kq.length) || undefined} />)}
    </ol>}
    {kq && <p className="tro-diem"><BieuTuong ten="dung" co={20} /><b>{dung}</b><span className="an"> đúng</span></p>}
  </header>;
}

/** Dây cờ mừng treo ngang đầu tranh ở màn kết quả */
const DayCo = () => <svg className="tro-day-co" viewBox="0 0 640 96" preserveAspectRatio="xMidYMin slice" {...net} aria-hidden="true">
  {Array.from({ length: 9 }, (_, i) => { const y = (x: number) => 8 + 44 * (1 - ((x - 320) / 320) ** 2), x = 14 + i * 70; return <path key={i} d={`M${x} ${y(x)}L${x + 52} ${y(x + 52)}L${x + 26} ${y(x + 26) + 42}z`} fill={[MAU.qua, MAU.sao, MAU.nen, MAU.xanh][i % 4]} />; })}
  <path d="M-40-4Q320 108 680-4" fill="none" />
</svg>;

/** Tranh bên trái, lời và nút bên phải; điện thoại thì tranh ở trên */
function Bia({ tranh, dat, children, live }: { tranh: ReactNode; dat?: boolean; children: ReactNode; live?: boolean }) {
  return <section className="van" aria-live={live ? "polite" : undefined}>
    <div className="tro-bia">
      <div className="tro-bia-tranh" data-dat={dat || undefined}>{tranh}</div>
      <div className="tro-bia-chu">{children}</div>
    </div>
  </section>;
}

export function ManMo({ ten, tranh, dat, tieuDe, refTieuDe, children }: { ten: string; tranh: ReactNode; dat?: boolean; tieuDe: ReactNode; refTieuDe?: Ref<HTMLHeadingElement>; children: ReactNode }) {
  return <><DauTro ten={ten} /><Bia tranh={tranh} dat={dat}><h2 ref={refTieuDe} tabIndex={-1}>{tieuDe}</h2>{children}</Bia></>;
}

export function ManKet({ ten, kq, tong, tranh, dat = true, tieuDe, diem, sao, children, nghi, nut, choiLai, nutThem, khac = "Trò khác" }: {
  ten: string; kq?: boolean[]; tong?: number; tranh: ReactNode; dat?: boolean; tieuDe: ReactNode;
  /** Câu báo điểm, số để trong <b> */
  diem: ReactNode; sao?: number; children?: ReactNode;
  /** Hết giờ học hôm nay: không mời chơi tiếp */
  nghi?: boolean; nut: string; choiLai: () => void; nutThem?: ReactNode; khac?: string;
}) {
  return <><DauTro ten={ten} kq={kq} tong={tong} /><Bia tranh={<><DayCo />{tranh}</>} dat={dat} live>
    <h2 ref={dauMan} tabIndex={-1}>{tieuDe}</h2>
    <p className="tro-ket-diem">{diem}</p>
    {!!sao && <p className="tro-ket-sao"><Sao />Thêm <b>{sao}</b> sao</p>}
    {children}
    {nghi ? <HetGio veVuon /> : <div className="tro-ket-nut"><button type="button" className="nut chinh to" onClick={choiLai}>{nut}</button>{nutThem}<Link className="nut" to="/tro-choi">{khac}</Link></div>}
  </Bia></>;
}
