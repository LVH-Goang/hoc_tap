import { useRef, useState, type ReactNode } from "react";
import type { Lop } from "../kieu";
import { NhomChon } from "../thanh-phan/NhomChon";
import { BieuTuong, MAU } from "../thanh-phan/Ve";
import { net, PhanHoi, useGiuTay, type ThuocTinhCongCu } from "./chung";
import { cheDoCuaLop, datKichThuoc, hinhDoCuaLop, tenGoc, tinhHinh, type CheDoHinh, type HinhDo, type KichThuoc } from "./tinh";
import "./cong-cu.css";

const TEN_CHE_DO: Record<CheDoHinh, string> = { "dien-tich": "Diện tích", goc: "Đo góc", "nhan-hinh": "Nhận hình" };
const TEN_HINH_DO: Record<HinhDo, string> = { "chu-nhat": "Chữ nhật", vuong: "Vuông", "tam-giac": "Tam giác", thang: "Hình thang", tron: "Hình tròn" };

export function HinhHoc(tt: ThuocTinhCongCu) {
  const ds = cheDoCuaLop(tt.lop);
  const [che, datChe] = useState<CheDoHinh>(ds[0]);
  return <>
    {ds.length > 1 && <NhomChon nhan="Chọn việc" lop="cc-viec" giaTri={che} muc={ds.map((x) => ({ giaTri: x, noiDung: TEN_CHE_DO[x] }))} onChon={datChe} />}
    {che === "dien-tich" ? <DienTich {...tt} /> : che === "goc" ? <Goc {...tt} /> : <NhanHinh {...tt} />}
  </>;
}

const Tru = () => <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14" /></svg>;

/* ---- Diện tích trên giấy kẻ ô: mỗi ô vuông cạnh 1 cm ---- */
const O = 26;
function DienTich({ lop, doc }: ThuocTinhCongCu) {
  const ds = hinhDoCuaLop(lop);
  const [hinh, datHinh] = useState<HinhDo>(ds[0]);
  const [kt, datKt] = useState<KichThuoc>({ a: 6, b: 4, h: 4 });
  const [do_, datDo] = useState(false);
  const { a, b, h } = kt;
  const kq = tinhHinh(hinh, kt);
  const tron = hinh === "tron";
  // Mỗi số đo: khoá, tên, nhỏ nhất, lớn nhất
  const soDo: [keyof KichThuoc, string, number, number][] = {
    "chu-nhat": [["a", "Chiều dài", 2, 10], ["b", "Chiều rộng", 1, 8]],
    vuong: [["a", "Cạnh", 1, 8]],
    "tam-giac": [["a", "Đáy", 2, 10], ["h", "Chiều cao", 1, 8]],
    thang: [["a", "Đáy lớn", 3, 10], ["b", "Đáy bé", 1, 8], ["h", "Chiều cao", 1, 8]],
    tron: [["a", "Bán kính", 1, 5]],
  }[hinh] as [keyof KichThuoc, string, number, number][];
  const doiHinh = (moi: HinhDo) => { datHinh(moi); datKt(moi === "tron" ? { a: 4, b: 4, h: 4 } : { a: 6, b: 4, h: 4 }); };
  const dat = (k: keyof KichThuoc, v: number) => datKt((c) => datKichThuoc(hinh, c, k, v));

  const cao = hinh === "vuong" ? a : hinh === "chu-nhat" ? b : h;
  const rong = 10 * O + 120, caoKhung = (tron ? 10 : 8) * O + 60;
  const x0 = (rong - (tron ? 2 * a : a) * O) / 2, y0 = (caoKhung - (tron ? 2 * a : cao) * O) / 2;
  const x1 = x0 + a * O, y1 = y0 + cao * O;
  const hinhVe: ReactNode = tron
    ? <><circle cx={rong / 2} cy={caoKhung / 2} r={a * O} /><path d={`M${rong / 2} ${caoKhung / 2}h${a * O}`} strokeDasharray="6 6" /><circle cx={rong / 2} cy={caoKhung / 2} r="3.500" fill={MAU.muc} /></>
    : hinh === "tam-giac" ? <><path d={`M${x0} ${y1}L${x0 + Math.round(a / 3) * O} ${y0}L${x1} ${y1}Z`} /><path d={`M${x0 + Math.round(a / 3) * O} ${y0}V${y1}`} strokeDasharray="6 6" /></>
    : hinh === "thang" ? <><path d={`M${x0} ${y1}L${x0 + Math.floor((a - b) / 2) * O} ${y0}h${b * O}L${x1} ${y1}Z`} /><path d={`M${x0 + Math.floor((a - b) / 2) * O} ${y0}V${y1}`} strokeDasharray="6 6" /></>
    : <rect x={x0} y={y0} width={a * O} height={cao * O} />;
  const chu = (x: number, y: number, s: string) => <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="18" fontWeight="800" fill={MAU.muc} stroke={MAU.nen} strokeWidth="5" paintOrder="stroke">{s}</text>;
  const moTa = `${TEN_HINH_DO[hinh]}: ${soDo.map(([k, ten]) => `${ten.toLowerCase()} ${kt[k]} cm`).join(", ")}`;

  return <div className="cc-lam">
    <div className="cc-chon-o">
      <NhomChon nhan="Chọn hình" lop="cc-chon" giaTri={hinh} muc={ds.map((x) => ({ giaTri: x, noiDung: TEN_HINH_DO[x] }))} onChon={doiHinh} />
    </div>
    <div className="cc-khung">
        <svg className="cc-giay" viewBox={`0 0 ${rong} ${caoKhung}`} {...net} role="img" aria-label={moTa}>
          <defs><pattern id="o-ke" x={tron ? rong / 2 : x0} y={tron ? caoKhung / 2 : y0} width={O} height={O} patternUnits="userSpaceOnUse"><path d={`M${O} 0H0V${O}`} fill="none" stroke="#b9d4c8" strokeWidth="1.500" /></pattern></defs>
          <rect x="1" y="1" width={rong - 2} height={caoKhung - 2} rx="16" fill="url(#o-ke)" stroke="none" />
          <g fill={MAU.sao} fillOpacity=".45" strokeWidth="2.500">{hinhVe}</g>
          {tron ? chu(rong / 2 + (a * O) / 2, caoKhung / 2 - 14, `${a} cm`)
            : <>{chu((x0 + x1) / 2, y1 + 17, `${a} cm`)}
              {hinh === "thang" && chu(x0 + (Math.floor((a - b) / 2) + b / 2) * O, y0 - 16, `${b} cm`)}
              {hinh !== "vuong" && chu(hinh === "chu-nhat" ? x0 - 33 : x0 + (hinh === "tam-giac" ? Math.round(a / 3) : Math.floor((a - b) / 2)) * O + 31, (y0 + y1) / 2, `${cao} cm`)}</>}
        </svg>
    </div>
        <div className="cc-dk cc-cot">
          {soDo.map(([k, ten, min, max]) => <div key={k} className="cc-buoc" role="group" aria-label={ten}>
            <button className="nut-tron" aria-label={`${ten} giảm`} aria-disabled={kt[k] <= min} onClick={() => kt[k] > min && dat(k, kt[k] - 1)}><Tru /></button>
            <b aria-live="polite">{ten} {kt[k]} cm</b>
            <button className="nut-tron" aria-label={`${ten} tăng`} aria-disabled={kt[k] >= max} onClick={() => kt[k] < max && dat(k, kt[k] + 1)}><BieuTuong ten="cong" /></button>
          </div>)}
          <div className="cc-cong-thuc" aria-live="polite">
            {kq.chuVi && <p><span>Chu vi</span><b>{do_ ? "?" : kq.chuVi}</b></p>}
            <p><span>Diện tích</span><b>{do_ ? "?" : kq.dienTich}</b></p>
          </div>
        </div>
    <div className="cc-chan">
      {doc && <button className="nut-tron" aria-label="Đọc to" onClick={() => doc(moTa)}><BieuTuong ten="loa" /></button>}
      <button className="nut chinh" onClick={() => datDo(!do_)}>{do_ ? "Xem cách tính" : "Đố em tính"}</button>
    </div>
  </div>;
}

/* ---- Góc: lớp 3 xem góc vuông bằng ê ke, lớp 4 trở lên đo bằng thước đo góc ---- */
const C = 180, D = 190;
const diem = (do_: number, r: number) => [C + r * Math.cos((do_ * Math.PI) / 180), D - r * Math.sin((do_ * Math.PI) / 180)];
function Goc({ lop, doc }: ThuocTinhCongCu) {
  const coThuoc = lop >= 4;
  const [g, datG] = useState(60);
  const [do_, datDo] = useState(false);
  const [chon, datChon] = useState<string | null>(null);
  const keo = useRef(false);
  const chamNgoai = useRef(false); // chạm ngoài chỗ cầm: chỉ xoay khi là một cái chạm, không phải vuốt cuộn
  const giay = useGiuTay();
  const loai = (x: number) => (coThuoc ? tenGoc(x) : x === 90 ? "vuông" : "không vuông");
  const luaChon = coThuoc ? ["nhọn", "vuông", "tù", "bẹt"] : ["vuông", "không vuông"];
  const toiDa = coThuoc ? 180 : 150;
  const dat = (v: number) => datG(Math.max(15, Math.min(toiDa, Math.round(v / 5) * 5)));
  const theo = (e: { clientX: number; clientY: number; currentTarget: SVGSVGElement }) => {
    // Đổi qua ma trận của SVG: khung có thể rộng hơn hình vẽ khi màn thấp (max-height)
    const m = e.currentTarget.getScreenCTM();
    if (!m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const x = p.x - C, y = D - p.y;
    dat(y < 0 ? (x < 0 ? 180 : 0) : (Math.atan2(y, x) * 180) / Math.PI);
  };
  const doMoi = () => {
    const ds = coThuoc ? [30, 45, 60, 75, 90, 90, 105, 120, 150, 180] : [40, 60, 90, 90, 90, 120, 140];
    const khac = ds.filter((x) => x !== g);
    datG(khac[Math.floor(Math.random() * khac.length)]); datChon(null); datDo(true);
  };
  const hienThuoc = coThuoc && !do_;
  // Cạnh góc dừng ở mép thước để không đè lên số
  const [x, y] = diem(g, hienThuoc ? 125 : 160), [cx, cy] = diem(g, 40);
  // Lớp 3: khi đố thì cất ê ke, trả lời chưa đúng mới đặt ê ke vào để em so
  const hienEKe = !coThuoc && (!do_ || (chon !== null && chon !== loai(g)));
  const loi = do_ ? `Đây là góc gì?` : coThuoc ? `Góc ${g} độ là góc ${loai(g)}.` : `Đây là góc ${loai(g)}.`;

  return <div className="cc-lam">
    <div className="cc-khung">
      <p className="cc-so-to" aria-live="polite">{do_ ? "Đây là góc gì?" : `Góc ${loai(g)}${coThuoc ? `: ${g}°` : ""}`}</p>
      <svg ref={giay} className="cc-giay cc-goc" viewBox="0 0 360 220" {...net} role="img" aria-label={do_ ? "Một góc cần gọi tên" : loi}
        onClick={(e) => { if (chamNgoai.current && !do_) theo(e); chamNgoai.current = false; }}
        onPointerDown={(e) => { if (do_) return; chamNgoai.current = e.pointerType === "touch" && !(e.target as Element).hasAttribute("data-cam"); if (chamNgoai.current) return; keo.current = true; e.currentTarget.setPointerCapture(e.pointerId); theo(e); }}
        onPointerMove={(e) => keo.current && theo(e)} onPointerUp={() => (keo.current = false)} onPointerCancel={() => (keo.current = false)}>
        {hienThuoc && <>
          <path d={`M${C - 130} ${D}A130 130 0 01${C + 130} ${D}Z`} fill="#E6F2FA" />
          {Array.from({ length: 37 }, (_, i) => { const [p, q] = diem(i * 5, 130), [s, u] = diem(i * 5, i % 6 ? 122 : 114); return <path key={i} d={`M${p} ${q}L${s} ${u}`} strokeWidth="1.500" />; })}
          {[0, 30, 60, 90, 120, 150, 180].map((v) => { const [p, q] = diem(v, 152); return <text key={v} x={p} y={v % 180 ? q : q - 10} textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="600" fill={MAU.muc} stroke="none">{v}</text>; })}
        </>}
        {hienEKe && <path d={`M${C} ${D}h96L${C} ${D - 96}Z M${C + 18} ${D - 18}h36L${C + 18} ${D - 54}Z`} fill={MAU.sao} fillOpacity=".55" fillRule="evenodd" />}
        {g === 90 && !do_
          ? <path d={`M${C + 24} ${D}v-24h-24`} fill="none" stroke={MAU.qua} strokeWidth="4" />
          : <path d={`M${C + 40} ${D}A40 40 0 00${cx} ${cy}`} fill="none" stroke={MAU.qua} strokeWidth="4" />}
        <path d={`M${C + 165} ${D}H${C}L${x} ${y}`} fill="none" stroke={MAU.la} strokeWidth="5" />
        <circle cx={C} cy={D} r="7" fill={MAU.sao} />
        {!do_ && <><circle cx={x} cy={y} r="14" fill={MAU.sao} /><circle data-cam cx={x} cy={y} r="30" fill="transparent" stroke="none" /></>}
      </svg>
    </div>
    <div className="cc-dk">
      {do_ ? <>
        <NhomChon nhan="Chọn tên góc" lop="cc-chon" giaTri={chon} muc={luaChon.map((v) => ({ giaTri: v, noiDung: `Góc ${v}` }))} onChon={datChon} />
        {chon && <PhanHoi dung={chon === loai(g)}>{chon === loai(g) ? `Đúng rồi! Đây là góc ${chon}.` : coThuoc ? "Thử lại nhé. Em so góc này với góc vuông xem." : "Thử lại nhé. Em nhìn ê ke vừa đặt vào góc xem."}</PhanHoi>}
      </> : <div className="cc-buoc cc-truot">
        <button className="nut-tron" aria-label="Khép góc" onClick={() => dat(g - 5)}><Tru /></button>
        <input type="range" min={15} max={toiDa} step={5} value={g} aria-label="Độ mở của góc" aria-valuetext={loi} onChange={(e) => dat(Number(e.target.value))} />
        <button className="nut-tron" aria-label="Mở rộng góc" onClick={() => dat(g + 5)}><BieuTuong ten="cong" /></button>
      </div>}
    </div>
    <div className="cc-chan">
      {do_ && <button className="nut phu" onClick={() => datDo(false)}>Xoay tự do</button>}
      {doc && <button className="nut-tron" aria-label="Đọc to" onClick={() => doc(loi)}><BieuTuong ten="loa" /></button>}
      <button className="nut chinh" onClick={doMoi}>{do_ ? "Góc khác" : "Đố em"}</button>
    </div>
  </div>;
}

/* ---- Nhận hình: hình được học tới lớp đang chọn ---- */
/** `moTa3`: mô tả dùng từ lớp 3, khi đã học góc vuông */
const HINH: { lop: Lop; ten: string; moTa: string; moTa3?: string; ve: ReactNode }[] = [
  { lop: 1, ten: "Hình vuông", moTa: "Có 4 cạnh dài bằng nhau.", moTa3: "Có 4 góc vuông và 4 cạnh dài bằng nhau.", ve: <rect x="20" y="20" width="60" height="60" fill={MAU.sao} /> },
  { lop: 1, ten: "Hình tròn", moTa: "Tròn đều, không có góc.", ve: <circle cx="50" cy="50" r="34" fill={MAU.qua} /> },
  { lop: 1, ten: "Hình tam giác", moTa: "Có 3 cạnh.", ve: <path d="M50 16l38 66H12z" fill={MAU.la} /> },
  { lop: 1, ten: "Hình chữ nhật", moTa: "Có 2 cạnh dài và 2 cạnh ngắn.", moTa3: "Có 4 góc vuông, 2 cạnh dài bằng nhau và 2 cạnh ngắn bằng nhau.", ve: <rect x="8" y="28" width="84" height="46" fill="#7FB3CC" /> },
  { lop: 1, ten: "Khối lập phương", moTa: "Giống viên xúc xắc.", ve: <><path d="M16 36h48v48H16z" fill={MAU.sao} /><path d="M16 36l20-20h48L64 36z" fill="#FDEBC8" /><path d="M64 36l20-20v48L64 84z" fill="#DDA02F" /></> },
  { lop: 1, ten: "Khối hộp chữ nhật", moTa: "Giống hộp sữa, viên gạch.", ve: <><path d="M6 46h62v34H6z" fill="#7FB3CC" /><path d="M6 46l22-20h62L68 46z" fill="#DDF0F7" /><path d="M68 46l22-20v34L68 80z" fill="#5C97B4" /></> },
  { lop: 2, ten: "Đoạn thẳng", moTa: "Nối thẳng từ điểm A đến điểm B.", ve: <><path d="M14 64L86 36" strokeWidth="4" /><circle cx="14" cy="64" r="5" fill={MAU.qua} /><circle cx="86" cy="36" r="5" fill={MAU.qua} /></> },
  { lop: 2, ten: "Đường gấp khúc", moTa: "Gồm các đoạn thẳng nối tiếp nhau.", ve: <><path d="M8 74L30 28l28 40 34-44" fill="none" strokeWidth="4" />{[[8, 74], [30, 28], [58, 68], [92, 24]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill={MAU.qua} />)}</> },
  { lop: 2, ten: "Hình tứ giác", moTa: "Có 4 cạnh.", ve: <path d="M22 24l34-12 34 68-78-12z" fill={MAU.sao} /> },
  { lop: 2, ten: "Khối trụ", moTa: "Giống lon sữa.", ve: <><path d="M22 24v52c0 7 12 12 28 12s28-5 28-12V24" fill={MAU.la} /><ellipse cx="50" cy="24" rx="28" ry="11" fill="#CFE3DA" /></> },
  { lop: 2, ten: "Khối cầu", moTa: "Giống quả bóng.", ve: <><circle cx="50" cy="50" r="36" fill={MAU.qua} /><path d="M14 50c8 14 64 14 72 0" fill="none" /></> },
  { lop: 4, ten: "Hình bình hành", moTa: "Hai cặp cạnh đối song song và bằng nhau.", ve: <path d="M30 26h62L70 74H8z" fill={MAU.la} /> },
  { lop: 4, ten: "Hình thoi", moTa: "4 cạnh bằng nhau, các cạnh đối song song.", ve: <path d="M50 10l30 40-30 40-30-40z" fill={MAU.qua} /> },
  { lop: 5, ten: "Hình thang", moTa: "Có một cặp cạnh đối song song là hai đáy.", ve: <path d="M32 24h36l24 52H8z" fill={MAU.sao} /> },
];
function NhanHinh({ lop, doc }: ThuocTinhCongCu) {
  const ds = HINH.filter((x) => x.lop <= lop);
  const [i, datI] = useState(0);
  const h = ds[i] ?? ds[0];
  const moTa = (lop >= 3 && h.moTa3) || h.moTa;
  const ve = (noiDung: ReactNode) => <svg viewBox="0 0 100 100" {...net} aria-hidden="true">{noiDung}</svg>;
  return <div className="cc-lam">
    <div className="cc-khung">
        <div className="cc-hinh-to" aria-live="polite">{ve(h.ve)}<h2>{h.ten}</h2><p>{moTa}</p></div>
    </div>
        <ul className="cc-dk cc-ds-hinh" aria-label="Chọn hình">
          {ds.map((x, j) => <li key={x.ten}><button aria-pressed={j === i} aria-label={x.ten} title={x.ten} onClick={() => datI(j)}>{ve(x.ve)}</button></li>)}
        </ul>
    <div className="cc-chan">
      {doc && <button className="nut-tron" aria-label="Đọc to" onClick={() => doc(`${h.ten}. ${moTa}`)}><BieuTuong ten="loa" /></button>}
      <button className="nut chinh" onClick={() => datI((i + 1) % ds.length)}>Hình tiếp theo</button>
    </div>
  </div>;
}
