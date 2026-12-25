/** Tờ giấy khen, vẽ trọn trong một SVG khổ A4 ngang để màn hình, bản in và ảnh tải về giống hệt nhau. Màu ghi thẳng, không dùng biến CSS, vì ảnh tải về không có CSS của trang. */
import type { Ref } from "react";
import type { TrangThaiBai } from "../luyen-tap/luot";
import type { LoaiGiay } from "../luyen-tap/giay-khen";
import { tenThang } from "../luyen-tap/thang-cham-hoc";
import { TEN_MON } from "../trang/mon";
import { Cay, ConVat, MAU } from "./Ve";

const MAU_GIAY: Record<LoaiGiay, string> = { toan: "#A8D8FA", "tieng-viet": "#FFD0B0", "tieng-anh": "#D9CCF7", "tu-nhien-xa-hoi": "#C4E8B8", "khoa-hoc": "#B3E6DE", "tin-hoc": "#FBDF93", "ca-lop": "#125C45" };
export const mauGiay = (l: LoaiGiay) => MAU_GIAY[l];
export const tenGiay = (l: LoaiGiay, lop: number) => (l === "ca-lop" ? `cả lớp ${lop}` : `${TEN_MON[l]} lớp ${lop}`);

/** Huy hiệu ruy băng, vẽ quanh gốc (0,0), bán kính 50 */
export function RuyBang({ lop, mau, tren = "Lớp" }: { lop: number; mau: string; tren?: string }) {
  return <g stroke={MAU.muc} strokeWidth="3" strokeLinejoin="round">
    <path d="M-26 34l-16 62 24-10 14 20 14-58zM26 34l16 62-24-10-14 20-14-58z" fill="#F97B4F" />
    <path d={Array.from({ length: 28 }, (_, i) => { const r = i % 2 ? 46 : 54, g = (i * Math.PI) / 14; return `${i ? "L" : "M"}${(r * Math.cos(g)).toFixed(1)} ${(r * Math.sin(g)).toFixed(1)}`; }).join("") + "z"} fill={MAU.sao} />
    <circle r="35" fill={mau === MAU.la ? "#DDEFE6" : mau} strokeWidth="2.5" />
    <g stroke="none" fill={MAU.muc} textAnchor="middle" fontFamily="'Be Vietnam Pro', sans-serif" fontWeight="800"><text y="-9" fontSize={tren.length > 3 ? 12 : 14}>{tren}</text><text y="21" fontSize="34">{lop}</text></g>
  </g>;
}

const vietNgay = (n: string) => { const [y, m, d] = n.split("-").map(Number); return `Ngày ${d} tháng ${m} năm ${y}`; };


export const MAU_THANG = "#F6B73C";
/** `thang`: giấy Bé chăm học của một tháng, khi đó mỗi cây là một ngày học và `loai` không dùng tới */
export function TamGiayKhen({ ten, conVat, loai, lop, cay, ngay, thang, svgRef }: { ten: string; conVat: string; loai: LoaiGiay; thang?: string; lop: number; cay: TrangThaiBai[]; ngay: string; svgRef?: Ref<SVGSVGElement> }) {
  const mau = thang ? MAU_THANG : MAU_GIAY[loai], n = cay.length, no = cay.filter((c) => c === "vung").length;
  const viec = thang ? `đã chăm học ${n} ngày trong ${tenThang(thang).toLowerCase()}` : loai === "ca-lop" ? `đã học xong tất cả ${n} bài của lớp ${lop}` : `đã học xong cả ${n} bài ${TEN_MON[loai]} lớp ${lop}`;
  const loi = thang ? "Mỗi ngày học là một bông hoa. Khu vườn rất tự hào về bạn!" : no === n ? "Cây nào cũng nở hoa. Khu vườn rất tự hào về bạn!" : no ? `${no} cây đã nở hoa. Khu vườn rất tự hào về bạn!` : "Học từng bài một, thật kiên trì. Khu vườn rất tự hào về bạn!";
  // Mỗi bài một cây. Nhiều cây thì xếp hai, ba hàng, hàng sau nhỏ và cao hơn; chừa giữa cho bạn thú
  const soHang = n > 44 ? 3 : n > 16 ? 2 : 1, moi = Math.ceil(n / soHang);
  const hang = Array.from({ length: soHang }, (_, h) => cay.slice(h * moi, (h + 1) * moi));
  const co = Math.min(86, 860 / moi);
  const choDung = (i: number, so: number) => { const trai = Math.ceil(so / 2), ben = i < trai, k = ben ? i : i - trai, sl = ben ? trai : so - trai; return (ben ? 62 : 652) + ((k + 0.5) * 406) / sl; };
  const coTen = Math.min(78, 1180 / Math.max(ten.length, 1) + 8);
  return (
    <svg ref={svgRef} className="gk-to" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 792" width="1120" height="792" role="img" fontFamily="'Be Vietnam Pro', sans-serif"
      aria-label={`Giấy khen. Tặng bạn ${ten}, ${viec}. ${loi} ${vietNgay(ngay)}.`}>
      <rect width="1120" height="792" fill={mau} />
      <rect x="26" y="26" width="1068" height="740" rx="30" fill="#FFFEFA" />
      <path d="M26 662Q300 612 560 622T1094 656V736a30 30 0 01-30 30H56a30 30 0 01-30-30z" fill="#DDEFE6" />
      <g transform="translate(66 52)"><Cay trangThai="vung" giong={2} co={46} /></g>
      <text x="124" y="82" fontSize="24" fontWeight="800" fill={MAU.la}>Khu vườn của em</text>
      <text x="124" y="107" fontSize="17" fill="#56605A">Giấy khen tự học tại nhà</text>
      <g transform="translate(1002 112)">{thang ? <RuyBang tren="Tháng" lop={Number(thang.slice(5))} mau="#FFFEFA" /> : <RuyBang lop={lop} mau={mau} />}</g>
      <g textAnchor="middle" fill={MAU.muc}>
        <text x="560" y="226" fontSize="104" fontWeight="800" letterSpacing="-2" fill={MAU.la}>Giấy khen</text>
        <text x="560" y="276" fontSize="26">Tặng bạn</text>
        <text x="560" y="354" fontSize={coTen} fontWeight="800">{ten}</text>
        <path d="M430 396q32-13 65 0t65 0 65 0 65 0" fill="none" stroke="#F97B4F" strokeWidth="6" strokeLinecap="round" />
        <text x="560" y="450" fontSize="32" fontWeight="600">{viec}</text>
        <text x="560" y="489" fontSize="23" fill="#56605A">{loi}</text>
        <text x="560" y="530" fontSize="21" fontWeight="600">{vietNgay(ngay)}</text>
      </g>
      {hang.map((ds, h) => ({ ds, h })).reverse().map(({ ds, h }) => { const c = co * (1 - h * 0.12), day = 742 - h * 62;
        return <g key={h}>{ds.map((t, i) => <g key={i} transform={`translate(${(choDung(i, ds.length) - c / 2).toFixed(1)} ${(day - c * 1.25).toFixed(1)})`}><Cay trangThai={t === "moi" ? "dang-luyen" : t} giong={h * moi + i} co={c} /></g>)}</g>; })}
      <g transform="translate(484 588)"><ConVat ma={conVat} co={152} /></g>
    </svg>
  );
}
