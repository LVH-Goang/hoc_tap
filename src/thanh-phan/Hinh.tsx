import { Tranh } from "./tranh";
import type { ReactNode } from "react";
import type { DuLieuHinh } from "../kieu";
import { vs } from "../toan/cong-cu";
import { MAU, VatG } from "./Ve";

const net = { stroke: MAU.muc, strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;
const NHAT = { la: "#CFE3DA", sao: "#FDEBC8", qua: "#F6D3CB", troi: "#DDF0F7", dat: "#E3D5CC" };
const TO = [MAU.la, MAU.sao, MAU.qua, MAU.dat, "#7FB3CC", NHAT.la];

function Khung({ rong = 320, cao, moTa, children }: { rong?: number; cao: number; moTa: string; children: ReactNode }) {
  return <svg className="hinh-svg" viewBox={`0 0 ${rong} ${cao}`} style={{ maxWidth: rong * 1.35 }} role="img" aria-label={moTa} {...net}>{children}</svg>;
}
/** Chữ trong hình, có viền nền để không lẫn vào nét vẽ */
function Chu({ x, y, children, neo = "middle", co = 19, mau = MAU.muc as string, dam = true }: { x: number; y: number; children: ReactNode; neo?: "start" | "middle" | "end"; co?: number; mau?: string; dam?: boolean }) {
  return <text x={x} y={y} textAnchor={neo} dominantBaseline="central" fontSize={co} fontWeight={dam ? 600 : 400} fill={mau} stroke={mau === MAU.nen ? "none" : MAU.nen} strokeWidth={4} paintOrder="stroke">{children}</text>;
}
/** Số trong nhãn như "4,5 m", để vẽ hình theo đúng tỉ lệ số đo */
const soDo = (s: string) => Number.parseFloat(s.replace(/[\s\u00a0]/g, "").replace(",", "."));
const kep = (x: number, a: number, b: number) => (Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : (a + b) / 2);
const cuc = (cx: number, cy: number, r: number, do_: number): [number, number] => [cx + r * Math.sin((do_ * Math.PI) / 180), cy - r * Math.cos((do_ * Math.PI) / 180)];
const quat = (cx: number, cy: number, r: number, tu: number, den: number) => {
  const [x1, y1] = cuc(cx, cy, r, tu), [x2, y2] = cuc(cx, cy, r, den);
  return `M${cx} ${cy}L${x1} ${y1}A${r} ${r} 0 ${den - tu > 180 ? 1 : 0} 1 ${x2} ${y2}Z`;
};

function PhanTron({ cx, cy, r, tu, mau }: { cx: number; cy: number; r: number; tu: number; mau: number }) {
  if (mau === 1) return <circle cx={cx} cy={cy} r={r} fill={tu ? MAU.sao : MAU.nen} />;
  return <>{Array.from({ length: mau }, (_, i) => <path key={i} d={quat(cx, cy, r, (360 * i) / mau, (360 * (i + 1)) / mau)} fill={i < tu ? MAU.sao : MAU.nen} />)}</>;
}
const PhanThanh = ({ x, y, w, h, tu, mau }: { x: number; y: number; w: number; h: number; tu: number; mau: number }) =>
  <>{Array.from({ length: mau }, (_, i) => <rect key={i} x={x + (w * i) / mau} y={y} width={w / mau} height={h} fill={i < tu ? MAU.sao : MAU.nen} />)}</>;

export const TEN_HINH: Record<string, string> = {
  vuong: "hình vuông", tron: "hình tròn", "tam-giac": "hình tam giác", "chu-nhat": "hình chữ nhật", "tu-giac": "hình tứ giác", "binh-hanh": "hình bình hành",
  thoi: "hình thoi", thang: "hình thang", "lap-phuong": "khối lập phương", hop: "khối hộp chữ nhật", tru: "khối trụ", cau: "khối cầu",
};
/** Mỗi hình vẽ trong ô 100×100 */
const HINH_VE: Record<string, ReactNode> = {
  vuong: <rect x="18" y="18" width="64" height="64" fill={MAU.sao} />,
  tron: <circle cx="50" cy="50" r="35" fill={MAU.qua} />,
  "tam-giac": <path d="M50 14l38 68H12z" fill={MAU.la} />,
  "chu-nhat": <rect x="7" y="27" width="86" height="46" fill={NHAT.troi} />,
  "tu-giac": <path d="M22 24l34-12 34 68-78-12z" fill={MAU.sao} />,
  "binh-hanh": <path d="M30 26h62L70 74H8z" fill={MAU.la} />,
  thoi: <path d="M50 12l28 38-28 38-28-38z" fill={MAU.qua} />,
  thang: <path d="M34 24h34l24 52H10z" fill={MAU.sao} />,
  "lap-phuong": <><path d="M14 36h48v48H14z" fill={MAU.sao} /><path d="M14 36l20-20h48L62 36z" fill={NHAT.sao} /><path d="M62 36l20-20v48L62 84z" fill="#DDA02F" /></>,
  hop: <><path d="M6 46h62v34H6z" fill="#7FB3CC" /><path d="M6 46l22-20h62L68 46z" fill={NHAT.troi} /><path d="M68 46l22-20v34L68 80z" fill="#5C97B4" /></>,
  tru: <><path d="M22 24v52c0 7 12 12 28 12s28-5 28-12V24" fill={MAU.la} /><ellipse cx="50" cy="24" rx="28" ry="11" fill={NHAT.la} /></>,
  cau: <><circle cx="50" cy="50" r="36" fill={MAU.qua} /><path d="M14 50c8 14 64 14 72 0" /><path d="M14 50c8-14 64-14 72 0" strokeDasharray="5 6" /></>,
};

function DatTinh({ a, b, phep }: { a: string; b: string; phep: string }) {
  const le = (s: string) => s.split(",")[1]?.length ?? -1;
  const m = phep === "×" ? -1 : Math.max(le(a), le(b));
  const dem = (s: string) => s.replace(/ /g, "") + " ".repeat(phep === "×" ? 0 : m - le(s));
  const [x, y] = [dem(a), dem(b)], dai = Math.max(x.length, y.length);
  const dong = (s: string) => [...s.padStart(dai)].map((c, i) => <td key={i} className={c === "," ? "phay" : ""}>{c}</td>);
  return (
    <table className="dat-tinh" aria-label={`Đặt tính: ${a} ${phep} ${b}`}>
      <tbody><tr><td rowSpan={2} className="phep">{phep}</td>{dong(x)}</tr><tr>{dong(y)}</tr></tbody>
    </table>
  );
}

export function Hinh({ h }: { h: DuLieuHinh }) {
  switch (h.loai) {
    case "tranh": return <Tranh ma={h.ma} />;
    case "dem-vat": {
      const moiHang = Math.max(...h.nhom) > 20 ? 10 : 5, o = Math.min(54, 304 / moiHang);
      let y = 0;
      return (
        <Khung cao={h.nhom.reduce((t, n) => t + Math.ceil(n / moiHang) * o + 18, 0) - 6} moTa={h.gach ? `${h.nhom[0]} hình, gạch đi ${h.gach} hình` : `Các nhóm hình: ${h.nhom.join(" và ")}`}>
          {h.nhom.map((n, k) => {
            const hang = Math.ceil(n / moiHang), y0 = y, rong = Math.min(n, moiHang) * o, x0 = (320 - rong) / 2;
            y += hang * o + 18;
            return <g key={k}>
              <rect x={x0 - 6} y={y0 + 2} width={rong + 12} height={hang * o + 8} rx="12" fill={k % 2 ? NHAT.sao : NHAT.la} stroke="none" />
              {Array.from({ length: n }, (_, i) => <VatG key={i} ma={h.vat} co={o - 6} x={x0 + (i % moiHang) * o + 3} y={y0 + 6 + Math.floor(i / moiHang) * o + 3} gach={!!h.gach && i >= n - h.gach} />)}
            </g>;
          })}
        </Khung>
      );
    }
    case "khoi-so": {
      const k = h.tram ? 5 : 11, hangTram = Math.ceil(h.tram / 5), yc = hangTram * 60;
      const rongChuc = h.chuc * (k + 5), x0 = h.tram ? 8 : Math.max(8, (320 - rongChuc - 90) / 2), luoiO = (x: number, y: number, c: number, d: number, to: string, kh: string) =>
        <g key={kh} fill={to} strokeWidth={h.tram ? 1 : 1.8}>{Array.from({ length: c * d }, (_, i) => <rect key={i} x={x + (i % c) * k} y={y + Math.floor(i / c) * k} width={k} height={k} />)}</g>;
      return (
        <Khung cao={yc + (h.chuc || h.donVi ? k * 10 + 10 : 0)} moTa={`${h.tram ? `${h.tram} tấm trăm, ` : ""}${h.chuc} thanh chục và ${h.donVi} ô đơn vị`}>
          {Array.from({ length: h.tram }, (_, i) => luoiO(8 + (i % 5) * 60, 4 + Math.floor(i / 5) * 60, 10, 10, NHAT.la, `t${i}`))}
          {Array.from({ length: h.chuc }, (_, i) => luoiO(x0 + i * (k + 5), yc + 5, 1, 10, MAU.sao, `c${i}`))}
          {Array.from({ length: h.donVi }, (_, i) => luoiO(x0 + rongChuc + 16 + (i % 3) * (k + 6), yc + 5 + Math.floor(i / 3) * (k + 6), 1, 1, MAU.qua, `d${i}`))}
        </Khung>
      );
    }
    case "tia-so": {
      const dai = vs(h.tu + h.buoc * (h.soVach - 1)).length, le = Math.max(18, dai * 5.4 + 4), b = (298 - le) / h.soVach, x = (i: number) => le + i * b;
      const thua = dai * 10.5 > b - 4;
      return (
        <Khung cao={92} moTa={`Tia số từ ${vs(h.tu)}, mỗi vạch cách nhau ${vs(h.buoc)}${h.danhDau >= 0 ? `, vạch thứ ${h.danhDau + 1} có dấu hỏi` : ""}`}>
          <path d="M8 46h304M303 39l9 7-9 7" />
          {Array.from({ length: h.soVach }, (_, i) => <g key={i}>
            <path d={`M${x(i)} 37v18`} />
            {i === h.danhDau ? <><circle cx={x(i)} cy={46} r="6" fill={MAU.qua} /><path d={`M${x(i)} 28v8`} stroke={MAU.qua} /><Chu x={x(i)} y={16} co={24}>?</Chu></>
              : (!thua || i % 2 === 0 || i === h.soVach - 1 && h.soVach % 2 === 1) && <Chu x={x(i)} y={74} co={18}>{vs(h.tu + h.buoc * i)}</Chu>}
          </g>)}
        </Khung>
      );
    }
    case "dong-ho": return <Khung rong={230} cao={230} moTa={`Đồng hồ: kim ngắn ${h.phut ? `nằm giữa số ${h.gio % 12 || 12} và số ${h.gio % 12 + 1}` : `chỉ số ${h.gio % 12 || 12}`}, kim dài ${h.phut % 5 ? `chỉ vạch phút thứ ${h.phut}` : `chỉ số ${h.phut / 5 || 12}`}`}><MatDongHo gio={h.gio} phut={h.phut} /></Khung>;
    case "cac-hinh": {
      const c = h.hinh.length === 1 ? 1 : h.hinh.length <= 4 ? 2 : 3, o = c === 3 ? 100 : 120;
      return (
        <Khung rong={c * (o + 6)} cao={Math.ceil(h.hinh.length / c) * (o + 4)} moTa={h.hinh.map((t) => TEN_HINH[t]).join(", ")}>
          {h.hinh.map((t, i) => <g key={i} data-hinh={t} transform={`translate(${(i % c) * (o + 6) + 3} ${Math.floor(i / c) * (o + 4) + 2}) scale(${o / 100})`}>{HINH_VE[t]}</g>)}
        </Khung>
      );
    }
    case "thuoc": {
      const tu = h.tu ?? 0, n = Math.max(10, tu + h.dai + 1), c = 284 / n, x = (i: number) => 18 + i * c, a = x(tu), b = x(tu + h.dai);
      return (
        <Khung cao={112} moTa={`Vật đặt trên thước từ vạch ${tu} đến vạch ${tu + h.dai}`}>
          {h.vat === "but-chi" ? <><path d={`M${a} 12H${b - 18}L${b} 24 ${b - 18} 36H${a}z`} fill={MAU.sao} /><path d={`M${b - 18} 12v24M${a + 12} 12v24`} /><path d={`M${b - 6} 20L${b} 24l-6 4z`} fill={MAU.muc} /></>
            : <><path d={`M${a} 24H${b}`} strokeWidth="5" stroke={MAU.qua} /><path d={`M${a} 14v20M${b} 14v20`} /></>}
          <path d={`M${a} 40v12M${b} 40v12`} strokeDasharray="3 4" strokeWidth="1.8" />
          <rect x="3" y="52" width="314" height="54" rx="6" fill={NHAT.sao} />
          {Array.from({ length: n + 1 }, (_, i) => <g key={i}><path d={`M${x(i)} 52v14`} strokeWidth="2" /><text x={x(i)} y={85} textAnchor="middle" dominantBaseline="central" fontSize={n > 11 ? 16 : 18} fontWeight={600} fill={MAU.muc} stroke="none">{i}</text></g>)}
        </Khung>
      );
    }
    case "phan-so": return h.kieu === "tron"
      ? <Khung rong={190} cao={190} moTa={`Hình tròn chia ${h.mau} phần bằng nhau, tô màu ${h.tu} phần`}><PhanTron cx={95} cy={95} r={88} tu={h.tu} mau={h.mau} /></Khung>
      : <Khung cao={84} moTa={`Thanh chia ${h.mau} phần bằng nhau, tô màu ${h.tu} phần`}><PhanThanh x={6} y={10} w={308} h={64} tu={h.tu} mau={h.mau} /></Khung>;
    case "hai-phan-so": return (
      <Khung cao={132} moTa={`Hai thanh bằng nhau: thanh trên tô ${h.a[0]} trong ${h.a[1]} phần, thanh dưới tô ${h.b[0]} trong ${h.b[1]} phần`}>
        <PhanThanh x={6} y={8} w={308} h={50} tu={h.a[0]} mau={h.a[1]} /><PhanThanh x={6} y={74} w={308} h={50} tu={h.b[0]} mau={h.b[1]} />
      </Khung>
    );
    case "chu-nhat": {
      if (h.luoi) {
        const o = Math.min(300 / h.dai, 46);
        return <Khung rong={h.dai * o + 8} cao={h.rong * o + 8} moTa={`Hình chữ nhật chia thành ô vuông, ${h.rong} hàng, mỗi hàng ${h.dai} ô`}>
          {Array.from({ length: h.dai * h.rong }, (_, i) => <rect key={i} x={4 + (i % h.dai) * o} y={4 + Math.floor(i / h.dai) * o} width={o} height={o} fill={NHAT.la} />)}
        </Khung>;
      }
      const vuong = h.dai === h.rong, w = vuong ? 130 : 200, c = vuong ? 130 : Math.max(62, Math.min(150, (200 * h.rong) / h.dai));
      return (
        <Khung rong={vuong ? w + 20 : w + 110} cao={c + 48} moTa={vuong ? `Hình vuông cạnh ${h.dai} ${h.donVi}` : `Hình chữ nhật dài ${h.dai} ${h.donVi}, rộng ${h.rong} ${h.donVi}`}>
          <rect x="10" y="10" width={w} height={c} fill={NHAT.la} />
          <path d={`M10 22h12v-12M${w - 2} 10v12h12M10 ${c - 2}h12v12M${w - 2} ${c + 10}v-12h12`} strokeWidth="1.8" />
          <Chu x={10 + w / 2} y={c + 32}>{`${vs(h.dai)} ${h.donVi}`}</Chu>{!vuong && <Chu x={w + 18} y={10 + c / 2} neo="start">{`${vs(h.rong)} ${h.donVi}`}</Chu>}
        </Khung>
      );
    }
    case "goc": {
      const [x, y] = cuc(160, 120, 120, 90 - h.do), [a, b] = cuc(160, 120, 34, 90 - h.do), bet = h.do === 180;
      return (
        <Khung cao={bet ? 150 : 150} moTa={bet ? "Một góc có hai cạnh nằm trên một đường thẳng" : `Một góc, so với góc của ê ke thì ${h.do === 90 ? "vừa khít" : h.do < 90 ? "hẹp hơn" : "rộng hơn"}`}>
          {h.do === 90 ? <path d="M160 98h22v22" /> : <path d={`M194 120A34 34 0 0 0 ${a} ${b}`} stroke={MAU.qua} strokeWidth="3" />}
          <path d={`M290 120H160L${x} ${y}`} strokeWidth="4" /><circle cx="160" cy="120" r="5" fill={MAU.muc} />
        </Khung>
      );
    }
    case "hai-duong": return (
      <Khung rong={240} cao={170} moTa={h.kieu === "song-song" ? "Hai đường thẳng cùng nằm ngang, kéo dài mãi cũng không gặp nhau" : `Hai đường thẳng cắt nhau, ${h.kieu === "vuong-goc" ? "có" : "không có"} dấu góc của ê ke ở chỗ cắt`}>
        {h.kieu === "song-song" ? <path d="M20 60h200M20 115h200" strokeWidth="4" /> : h.kieu === "vuong-goc" ? <><path d="M20 95h200M120 10v150" strokeWidth="4" /><path d="M120 77h18v18" /></> : <path d="M20 130L220 60M60 20l110 135" strokeWidth="4" />}
      </Khung>
    );
    case "tam-giac": {
      const tl = kep(soDo(h.cao) / soDo(h.day), 0.32, 1.2), W = Math.min(240, 170 / tl), H = W * tl, x0 = 140 - W / 2, x = x0 + W * 0.36, y = 14 + H;
      return (
        <Khung rong={280} cao={H + 62} moTa={`Tam giác có đáy ${h.day}, chiều cao ${h.cao}`}>
          <path d={`M${x0} ${y}L${x} 14L${x0 + W} ${y}z`} fill={NHAT.la} /><path d={`M${x} 14V${y}`} strokeDasharray="6 6" stroke={MAU.qua} /><path d={`M${x} ${y - 12}h12v12`} strokeWidth="1.8" />
          <Chu x={x + 8} y={14 + H * 0.66} neo="start">{h.cao}</Chu><Chu x={140} y={y + 26}>{h.day}</Chu>
        </Khung>
      );
    }
    case "hinh-thang": {
      const lon = soDo(h.lon), tl = kep(soDo(h.cao) / lon, 0.3, 1), W = Math.min(240, 160 / tl), H = W * tl, b = W * kep(soDo(h.be) / lon, 0.25, 0.88), x0 = 140 - W / 2, x1 = x0 + (W - b) * 0.45, x = x1 + 14, y = 40 + H;
      return (
        <Khung rong={280} cao={H + 88} moTa={`Hình thang có đáy lớn ${h.lon}, đáy bé ${h.be}, chiều cao ${h.cao}`}>
          <path d={`M${x0} ${y}L${x1} 40h${b}L${x0 + W} ${y}z`} fill={NHAT.sao} /><path d={`M${x} 40V${y}`} strokeDasharray="6 6" stroke={MAU.qua} /><path d={`M${x} ${y - 12}h12v12`} strokeWidth="1.8" />
          <Chu x={x1 + b / 2} y={20}>{h.be}</Chu><Chu x={x + 8} y={40 + H / 2} neo="start">{h.cao}</Chu><Chu x={140} y={y + 26}>{h.lon}</Chu>
        </Khung>
      );
    }
    case "hinh-tron": return (
      <Khung rong={220} cao={220} moTa={`Hình tròn có ${h.ghi === "r" ? "bán kính" : "đường kính"} ${h.so}`}>
        <circle cx="110" cy="110" r="100" fill={NHAT.troi} /><path d={h.ghi === "r" ? "M110 110h100" : "M10 110h200"} stroke={MAU.qua} strokeWidth="3.5" /><circle cx="110" cy="110" r="5" fill={MAU.muc} />
        <Chu x={h.ghi === "r" ? 158 : 110} y={h.ghi === "r" ? 92 : 88}>{h.so}</Chu>
      </Khung>
    );
    case "ten-hinh-tron": {
      const on = (k: string) => (h.danhDau === k ? { stroke: MAU.qua, strokeWidth: 6 } : { strokeWidth: 2 });
      return (
        <Khung rong={220} cao={220} moTa="Hình tròn tâm O, có một phần được tô đậm">
          <circle cx="110" cy="110" r="98" fill={NHAT.troi} /><path d="M12 110h196" {...on("duong-kinh")} /><path d="M110 110L152 22" {...on("ban-kinh")} />
          <circle cx="110" cy="110" r={h.danhDau === "tam" ? 11 : 5} fill={h.danhDau === "tam" ? MAU.qua : MAU.muc} /><Chu x={104} y={136} co={22}>O</Chu>
        </Khung>
      );
    }
    case "hop": {
      const do3 = [h.dai, h.rong, h.cao].map(soDo), max = Math.max(...do3), [a, b, c] = do3.map((x) => kep(x / max, 0.3, 1));
      const k = Math.min(200 / (a + b * 0.42), 165 / (c + b * 0.42)), A = a * k, Z = b * k * 0.42, C = c * k, x0 = (236 - A - Z) / 2 + 4, y0 = 8 + Z, x1 = x0 + A, y1 = y0 + C;
      return (
        <Khung rong={300} cao={y1 + 44} moTa={`Hình hộp dài ${h.dai}, rộng ${h.rong}, cao ${h.cao}`}>
          <path d={`M${x0} ${y0}h${A}v${C}h${-A}z`} fill={NHAT.la} /><path d={`M${x0} ${y0}l${Z} ${-Z}h${A}l${-Z} ${Z}z`} fill={NHAT.troi} /><path d={`M${x1} ${y0}l${Z} ${-Z}v${C}l${-Z} ${Z}z`} fill="#A9CDBD" />
          <path d={`M${x0 + Z} ${y0 - Z}v${C}h${A}M${x0 + Z} ${y1 - Z}l${-Z} ${Z}`} strokeDasharray="5 6" strokeWidth="1.6" />
          <Chu x={x0 + A / 2} y={y1 + 24}>{h.dai}</Chu><Chu x={x1 + Z / 2 + 8} y={y1 - Z / 2 + 14} neo="start" co={18}>{h.rong}</Chu><Chu x={x1 + Z + 8} y={y0 - Z + C * 0.42} neo="start" co={18}>{h.cao}</Chu>
        </Khung>
      );
    }
    case "khai-trien": {
      // Viền ngoài nét liền, nếp gấp nét đứt; ô đánh số theo thứ tự trong mảng để đề gọi tên được từng ô
      const cot = Math.max(...h.o.map((x) => x[0])) + 1, hang = Math.max(...h.o.map((x) => x[1])) + 1, o = Math.min(60, 300 / cot, 240 / hang);
      const co = (x: number, y: number) => h.o.some((k) => k[0] === x && k[1] === y), X = (x: number) => 6 + x * o, Y = (y: number) => 6 + y * o;
      let lien = "", gap = "";
      for (const [x, y] of h.o) {
        const tren = `M${X(x)} ${Y(y)}h${o}`, duoi = `M${X(x)} ${Y(y + 1)}h${o}`, trai = `M${X(x)} ${Y(y)}v${o}`, phai = `M${X(x + 1)} ${Y(y)}v${o}`;
        if (co(x, y + 1)) gap += duoi; else lien += duoi;
        if (co(x + 1, y)) gap += phai; else lien += phai;
        if (!co(x, y - 1)) lien += tren;
        if (!co(x - 1, y)) lien += trai;
      }
      return (
        <Khung rong={cot * o + 12} cao={hang * o + 12} moTa={`Hình khai triển gồm ${h.o.length} ô vuông bằng nhau trên lưới ${hang} hàng, ${cot} cột. ${h.o.map(([x, y], i) => `Ô ${i + 1} ở hàng ${y + 1}, cột ${x + 1}`).join("; ")}.`}>
          {h.o.map(([x, y], i) => <rect key={i} x={X(x)} y={Y(y)} width={o} height={o} fill={NHAT.la} stroke="none" />)}
          <path d={gap} strokeDasharray="5 6" strokeWidth="1.8" /><path d={lien} />
          {h.o.map(([x, y], i) => <Chu key={i} x={X(x) + o / 2} y={Y(y) + o / 2} co={22}>{i + 1}</Chu>)}
        </Khung>
      );
    }
    case "khai-trien-tru": {
      // Cạnh ngang của hình chữ nhật bằng chu vi đáy, nên cuộn lại thì vừa khít quanh hai hình tròn
      const chuVi = h.duongKinh * 3.14, k = Math.min(300 / chuVi, 250 / (h.cao + h.duongKinh * 2)), W = chuVi * k, H = h.cao * k, r = (h.duongKinh * k) / 2, x = 6 + W / 2, y = 6 + r * 2;
      return (
        <Khung rong={W + 12} cao={H + r * 4 + 12} moTa="Hình khai triển gồm 1 hình chữ nhật và 2 hình tròn bằng nhau. Hai hình tròn dính vào hai cạnh đối diện của hình chữ nhật.">
          <rect x={6} y={y} width={W} height={H} fill={NHAT.la} /><circle cx={x} cy={y - r} r={r} fill={NHAT.troi} /><circle cx={x} cy={y + H + r} r={r} fill={NHAT.troi} />
        </Khung>
      );
    }
    case "khai-trien-hop": {
      // Bốn mặt xung quanh thành một dãy, hai đáy dính vào mặt trước. Hai mặt đối diện cùng màu
      const ghi = h.donVi, k = Math.min((ghi ? 250 : 300) / ((h.dai + h.rong) * 2), 240 / (h.cao + h.rong * 2)), A = h.dai * k, B = h.rong * k, C = h.cao * k, x = 6 + B, y = 6 + B, p = 6 + (A + B) * 2;
      const mat = [[6, y, B, C, NHAT.sao], [x, y, A, C, NHAT.la], [x + A, y, B, C, NHAT.sao], [x + A + B, y, A, C, NHAT.la], [x, 6, A, B, NHAT.troi], [x, y + C, A, B, NHAT.troi]] as const;
      return (
        <Khung rong={p + (ghi ? 58 : 6)} cao={C + B * 2 + (ghi ? 38 : 12)} moTa={`Hình khai triển gồm 6 hình chữ nhật, chia thành 3 cặp bằng nhau. Bốn hình nối thành một dãy ngang, một hình dính phía trên và một hình dính phía dưới.${ghi ? ` Ba kích thước là ${h.dai} ${ghi}, ${h.rong} ${ghi}, ${h.cao} ${ghi}.` : ""}`}>
          {mat.map(([mx, my, w, c, to], i) => <rect key={i} x={mx} y={my} width={w} height={c} fill={to} stroke="none" />)}
          <path d={`M${x} ${y}h${A}v${C}h${-A}zM${x + A + B} ${y}v${C}`} strokeDasharray="5 6" strokeWidth="1.8" />
          <path d={`M${x} ${y}V6h${A}V${y}H${p}v${C}H${x + A}v${B}h${-A}v${-B}H6V${y}z`} />
          {ghi && <><Chu x={x + A / 2} y={y + C + B + 18} co={18}>{`${h.dai} ${ghi}`}</Chu><Chu x={x + A + 8} y={y + C + B / 2 + 4} neo="start" co={18}>{`${h.rong} ${ghi}`}</Chu><Chu x={p + 8} y={y + C / 2} neo="start" co={18}>{`${h.cao} ${ghi}`}</Chu></>}
        </Khung>
      );
    }
    case "gap-khuc": {
      // Mỗi đoạn nghiêng cùng một góc nên chiều dài nét vẽ đúng tỉ lệ với số đo
      const nghieng = 0.62, tong = h.doan.reduce((a, d) => a + d, 0), k = Math.min(280 / tong, 78 / (Math.max(...h.doan) * nghieng));
      const p: [number, number][] = [[(320 - tong * k) / 2, 118]]; h.doan.forEach((d, i) => p.push([p[i][0] + d * k, p[i][1] + (i % 2 ? 1 : -1) * d * k * nghieng]));
      const day = Math.max(...p.map(([, y]) => y)), tren = Math.min(...p.map(([, y]) => y)); p.forEach((q) => { q[1] += 34 - tren; }); const cao = day - tren;
      return (
        <Khung cao={cao + 72} moTa={`Đường gấp khúc gồm các đoạn ${h.doan.map((d) => `${d} ${h.donVi}`).join(", ")}`}>
          <polyline points={p.map((x) => x.join(",")).join(" ")} strokeWidth="4" stroke={MAU.la} />
          {p.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="5" fill={MAU.muc} /><Chu x={x} y={y + (i % 2 ? -20 : 22)}>{"ABCDE"[i]}</Chu></g>)}
          {h.doan.map((d, i) => <Chu key={i} x={(p[i][0] + p[i + 1][0]) / 2} y={(p[i][1] + p[i + 1][1]) / 2} co={18}>{`${d} ${h.donVi}`}</Chu>)}
        </Khung>
      );
    }
    case "trung-diem": {
      const m = 24 + (272 * h.tai) / h.dai;
      return (
        <Khung cao={110} moTa={`Đoạn thẳng AB dài ${h.dai} ${h.donVi}, điểm M nằm giữa A và B`}>
          <path d="M24 56h272" strokeWidth="4" />{([["A", 24], ["M", m], ["B", 296]] as const).map(([t, x]) => <g key={t}><circle cx={x} cy={56} r="6" fill={t === "M" ? MAU.qua : MAU.muc} /><Chu x={x} y={86} co={22}>{t}</Chu></g>)}
          <path d="M24 38v-6h272v6" strokeWidth="1.6" /><Chu x={160} y={16}>{`${h.dai} ${h.donVi}`}</Chu>
        </Khung>
      );
    }
    case "bang": return (
      <table className="bang-so-lieu"><thead><tr>{h.cot.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>{h.hang.map((d, k) => <tr key={k}>{d.map((x, i) => i ? <td key={i}>{x}</td> : <th key={i} scope="row">{x}</th>)}</tr>)}</tbody></table>
    );
    case "bieu-do-tranh": return (
      <figure className="bieu-do-tranh">
        <ul>{h.muc.map((m) => <li key={m.ten}><b>{m.ten}</b><span role="img" aria-label={`${m.so} hình`}>{Array.from({ length: m.so }, (_, i) => <svg key={i} viewBox="0 0 48 48"><VatG ma={h.vat} /></svg>)}</span></li>)}</ul>
        {h.moi > 1 && <figcaption>Mỗi hình là {h.moi}</figcaption>}
      </figure>
    );
    case "bieu-do-cot": {
      const max = Math.max(...h.muc.map((m) => m.so)), buoc = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000].find((b) => max / b <= 5) ?? 1000, dinh = Math.ceil(max / buoc) * buoc, b = 264 / h.muc.length, y = (v: number) => 180 - (140 * v) / dinh;
      return (
        <Khung cao={222} moTa={`Biểu đồ cột: ${h.muc.map((m) => `${m.ten} ${m.so}`).join(", ")} (${h.donVi})`}>
          <Chu x={4} y={10} neo="start" co={17} dam={false}>{`(${h.donVi})`}</Chu>
          {Array.from({ length: dinh / buoc + 1 }, (_, i) => <g key={i}><path d={`M50 ${y(i * buoc)}h266`} strokeWidth="1" opacity=".35" /><Chu x={44} y={y(i * buoc)} neo="end" co={16} dam={false}>{vs(i * buoc)}</Chu></g>)}
          {h.muc.map((m, i) => <g key={m.ten}><rect x={52 + i * b + b * 0.2} y={y(m.so)} width={b * 0.6} height={180 - y(m.so)} fill={MAU.la} /><Chu x={52 + i * b + b / 2} y={y(m.so) - 13} co={18}>{vs(m.so)}</Chu><Chu x={52 + i * b + b / 2} y={204} co={18}>{m.ten}</Chu></g>)}
          <path d="M50 30v150h268" />
        </Khung>
      );
    }
    case "bieu-do-quat": {
      let g = 0;
      const p = h.muc.map((m, i) => { const tu = g; g += m.so * 3.6; return { ...m, tu, den: g, to: TO[i] }; });
      return (
        <div className="bieu-do-quat">
          <Khung rong={210} cao={210} moTa={`Biểu đồ hình quạt: ${h.muc.map((m) => `${m.ten} ${m.so}%`).join(", ")}`}>
            {p.map((m) => <path key={m.ten} d={quat(105, 105, 98, m.tu, m.den)} fill={m.to} />)}
            {p.map((m) => { const [x, y] = cuc(105, 105, m.so < 15 ? 76 : 62, (m.tu + m.den) / 2); return <Chu key={m.ten} x={x} y={y} co={18}>{m.so}%</Chu>; })}
          </Khung>
          <ul>{p.map((m) => <li key={m.ten}><i style={{ background: m.to }} />{m.ten}</li>)}</ul>
        </div>
      );
    }
    case "tuan": return <ol className="tuan">{["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ nhật"].map((t, i) => <li key={t} aria-current={i === h.chon ? "date" : undefined}>{t}</li>)}</ol>;
    case "tien": return <ul className="tien">{h.to.map((t, i) => <li key={i}><span>{vs(t)}</span> đồng</li>)}</ul>;
    case "dat-tinh": return <DatTinh {...h} />;
    case "so-do": {
      const nhieu = Math.max(...h.dong.map((d) => d.phan));
      // Sơ đồ tổng – hiệu chỉ có một phần: vẽ phần dài hơn hẳn đoạn chênh lệch
      const o = nhieu === 1 ? 130 : Math.min(44, 220 / Math.max(...h.dong.map((d) => d.phan + (d.them ? 1.6 : 0)))), them = nhieu === 1 ? 64 : Math.max(o * 1.6, 62);
      return (
        <Khung cao={h.dong.length * 58 + 34} moTa={`Sơ đồ đoạn thẳng: ${h.dong.map((d) => `${d.ten} ${d.phan} phần${d.them ? ` thêm ${d.them}` : ""}`).join("; ")}. ${h.ghi}`}>
          {h.dong.map((d, k) => <g key={k} transform={`translate(0 ${k * 58})`}>
            <Chu x={4} y={26} neo="start" co={18}>{d.ten}</Chu>
            {Array.from({ length: d.phan }, (_, i) => <rect key={i} x={92 + i * o} y={8} width={o} height={36} fill={k ? NHAT.sao : NHAT.la} />)}
            {d.them && <><rect x={92 + d.phan * o} y={8} width={them} height={36} strokeDasharray="5 5" /><Chu x={92 + d.phan * o + them / 2} y={27} co={18}>{d.them}</Chu></>}
          </g>)}
          <Chu x={160} y={h.dong.length * 58 + 14} co={18}>{h.ghi}</Chu>
        </Khung>
      );
    }
    case "nhiet-ke": {
      const y = (t: number) => 178 - t * 3.2;
      return (
        <Khung rong={150} cao={224} moTa={`Nhiệt kế, mực đỏ chỉ ${h.do} độ C`}>
          <rect x="44" y="8" width="24" height="180" rx="12" fill={MAU.nen} /><circle cx="56" cy="198" r="20" fill={MAU.qua} /><path d={`M56 196V${y(h.do)}`} stroke={MAU.qua} strokeWidth="12" />
          {Array.from({ length: 11 }, (_, i) => <g key={i}><path d={`M72 ${y(i * 5)}h${i % 2 ? 8 : 14}`} strokeWidth="2" />{i % 2 === 0 && <Chu x={94} y={y(i * 5)} neo="start" co={18}>{i * 5}</Chu>}</g>)}
        </Khung>
      );
    }
    case "hop-bong": return (
      <Khung rong={260} cao={150} moTa={`Hộp có ${h.vang} quả bóng vàng và ${h.do} quả bóng đỏ`}>
        <path d="M10 20v116a8 8 0 008 8h224a8 8 0 008-8V20" fill={NHAT.troi} strokeWidth="4" />
        {Array.from({ length: h.vang + h.do }, (_, i) => <circle key={i} cx={42 + (i % 5) * 44} cy={118 - Math.floor(i / 5) * 42} r="19" fill={i < h.vang ? MAU.sao : MAU.qua} data-bong={i < h.vang ? "vang" : "do"} />)}
      </Khung>
    );
    case "dong-xu": return <Khung rong={170} cao={170} moTa={`Đồng xu đang ngửa mặt ${h.mat === "ngua" ? "N" : "S"}`}><circle cx="85" cy="85" r="78" fill={MAU.sao} /><circle cx="85" cy="85" r="62" /><Chu x={85} y={88} co={58}>{h.mat === "ngua" ? "N" : "S"}</Chu></Khung>;
  }
}

/** Mặt đồng hồ trong ô 230×230 */
export function MatDongHo({ gio, phut }: { gio: number; phut: number }) {
  const [hx, hy] = cuc(115, 115, 42, (gio % 12) * 30 + phut / 2), [mx, my] = cuc(115, 115, 66, phut * 6);
  return <>
    <circle cx="115" cy="115" r="109" fill={MAU.nen} strokeWidth="5" stroke={MAU.la} />
    {Array.from({ length: 60 }, (_, i) => { const [a, b] = cuc(115, 115, 104, i * 6), [c, d] = cuc(115, 115, i % 5 ? 100 : 96, i * 6); return <path key={i} d={`M${a} ${b}L${c} ${d}`} strokeWidth={i % 5 ? 1.2 : 2.5} />; })}
    {Array.from({ length: 12 }, (_, i) => { const [x, y] = cuc(115, 115, 82, (i + 1) * 30); return <text key={i} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="20" fontWeight="600" fill={MAU.muc} stroke="none">{i + 1}</text>; })}
    <path d={`M115 115L${mx} ${my}`} strokeWidth="5" stroke={MAU.la} /><path d={`M115 115L${hx} ${hy}`} strokeWidth="9" stroke={MAU.qua} /><circle cx="115" cy="115" r="7" fill={MAU.muc} />
  </>;
}
