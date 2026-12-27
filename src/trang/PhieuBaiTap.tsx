import { useEffect, useRef, useState, type ReactNode } from "react";
import type { CauHoi, Lop } from "../kieu";
import { inDuoc, taoPhieu } from "../luyen-tap/phieu";
import { BAI, CAC_MON, chuDeCuaLop, monCuaBai, monCuaLop, thieuNoiDung } from "../noi-dung";
import { ChuToan, DeBai, PhanSo } from "../thanh-phan/ChuToan";
import { Hinh } from "../thanh-phan/Hinh";
import { Tranh } from "../thanh-phan/tranh";
import { Cay } from "../thanh-phan/Ve";
import { TEN_MON } from "./mon";
import "./phieu.css";
import "./tieng-anh.css";

const CAC_LOP: Lop[] = [1, 2, 3, 4, 5];
const SO_CAU = [5, 10, 20, 30];
const CHU_CAI = "ABCDEFGH";
/** Lựa chọn dài hơn số kí tự này thì xếp một cột */
const CHON_DAI = 24;

function kieuLuaChon(ds: string[]) {
  if (ds.every((x) => /^[<>=]$/.test(x.trim()))) return " dau";
  return ds.some((x) => x.length > CHON_DAI) ? " mot-cot" : "";
}

interface Phieu { lop: Lop; cau: CauHoi[]; thieu: number }

/** Câu chung một bài đọc đứng liền nhau để bài đọc chỉ in một lần. Câu không có bài đọc giữ riêng. */
function nhomTheoBaiDoc(ds: CauHoi[]): CauHoi[][] {
  const nhom = new Map<string, CauHoi[]>();
  for (const c of ds) {
    const k = c.baiDoc ? `doc:${c.baiDoc.chu}` : c.id;
    const co = nhom.get(k);
    // Bộ sinh đề có thể cho hai câu trùng mã: câu không có bài đọc không được gộp mất
    if (co) co.push(c); else nhom.set(k, [c]);
  }
  return [...nhom.values()];
}

/** Mặt đồng hồ chưa có kim, để bé vẽ */
function DongHoTrong() {
  return (
    <svg className="phieu-dong-ho" viewBox="0 0 230 230" role="img" aria-label="Mặt đồng hồ chưa có kim" fill="none" stroke="currentColor" strokeLinecap="round">
      <circle cx="115" cy="115" r="109" strokeWidth="4" />
      {Array.from({ length: 60 }, (_, i) => <path key={i} d={`M115 11v${i % 5 ? 4 : 9}`} strokeWidth={i % 5 ? 1.2 : 2.5} transform={`rotate(${i * 6} 115 115)`} />)}
      {Array.from({ length: 12 }, (_, i) => {
        const goc = ((i + 1) * Math.PI) / 6;
        return <text key={i} x={115 + 80 * Math.sin(goc)} y={115 - 80 * Math.cos(goc)} textAnchor="middle" dominantBaseline="central" fontSize="22" fontWeight="600" fill="currentColor" stroke="none">{i + 1}</text>;
      })}
      <circle cx="115" cy="115" r="5" fill="currentColor" />
    </svg>
  );
}

/** Lựa chọn bằng tranh in ra tranh, còn lại in chữ */
function ChonIn({ c, x }: { c: CauHoi; x: string }) {
  const h = c.hinhLuaChon;
  return h && Object.hasOwn(h, x) ? <span className="phieu-tranh"><Tranh ma={h[x]} /></span> : <span><ChuToan>{x}</ChuToan></span>;
}

/** Chỗ làm bài trên giấy của từng dạng câu */
function ChoLam({ c }: { c: CauHoi }) {
  switch (c.dang) {
    case "chon": return <>
      <p className="phieu-dan">Khoanh vào chữ cái trước câu trả lời đúng.</p>
      <ul className={`phieu-chon${kieuLuaChon(c.luaChon)}`}>{c.luaChon.map((x, i) => <li key={i}><b>{CHU_CAI[i]}.</b><ChonIn c={c} x={x} /></li>)}</ul>
    </>;
    case "dung-sai": return <>
      <p className="phieu-dan">Khoanh vào Đúng hoặc Sai.</p>
      <p className="phieu-dung-sai"><span>Đúng</span><span>Sai</span></p>
    </>;
    case "dien-so": return (
      <p className="phieu-dien">
        <span>Trả lời:</span>
        {c.kieuSo === "phan-so" ? <span className="phieu-o-phan-so" role="img" aria-label="Chỗ viết phân số"><i /><i /></span> : <i className="phieu-ke" />}
        {c.donVi && <span>{c.donVi}</span>}
      </p>
    );
    case "dien-tu": return <p className="phieu-dien"><span>{c.maBai.startsWith("A") ? "Viết từ tiếng Anh:" : "Trả lời:"}</span><i className="phieu-ke" /></p>;
    case "noi": return <>
      <p className="phieu-dan">Kẻ đường nối mỗi ô bên trái với một ô bên phải.</p>
      <div className="phieu-noi">
        <ul className="trai">{c.veTrai.map((x, i) => <li key={i}><span><ChuToan>{x}</ChuToan></span><i /></li>)}</ul>
        <ul className="phai">{c.luaChon.map((x, i) => <li key={i}><i /><ChonIn c={c} x={x} /></li>)}</ul>
      </div>
    </>;
    case "sap-xep": return <>
      <p className="phieu-dan">Viết lại vào các ô trống theo đúng thứ tự.</p>
      <ul className="phieu-manh">{c.luaChon.map((x, i) => <li key={i}><ChuToan>{x}</ChuToan></li>)}</ul>
      <ol className={`phieu-o-trong${c.luaChon.some((x) => x.length > 12) ? " dai" : ""}`}>{c.luaChon.map((_, i) => <li key={i}><span className="an">Ô {i + 1}</span></li>)}</ol>
    </>;
    case "giai-toan": return <>
      <p className="phieu-dan">Viết từng bước tính, mỗi bước một dòng, rồi ghi đáp số.</p>
      <p className="phieu-dien"><i className="phieu-ke" style={{ maxWidth: "none" }} /></p>
      <p className="phieu-dien"><i className="phieu-ke" style={{ maxWidth: "none" }} /></p>
      <p className="phieu-dien"><span>Đáp số:</span><i className="phieu-ke" />{c.donVi && <span>{c.donVi}</span>}</p>
    </>;
    case "viet-cau": return <>
      <p className="phieu-dan">Viết câu hoặc đoạn văn của con vào các dòng dưới đây.</p>
      <p className="phieu-dien"><i className="phieu-ke" style={{ maxWidth: "none" }} /></p>
      <p className="phieu-dien"><i className="phieu-ke" style={{ maxWidth: "none" }} /></p>
    </>;
    case "dong-ho": return <>
      <p className="phieu-dan">Vẽ kim ngắn chỉ giờ và kim dài chỉ phút lên mặt đồng hồ.</p>
      <DongHoTrong />
    </>;
  }
}

function DapAn({ c }: { c: CauHoi }): ReactNode {
  switch (c.dang) {
    case "chon": return <><b>{CHU_CAI[c.luaChon.indexOf(c.dapAn)]}.</b> <ChuToan>{c.dapAn}</ChuToan></>;
    case "dien-tu": return c.dapAn;
    case "dung-sai": return c.dapAn ? "Đúng" : "Sai";
    case "dien-so": {
      const ps = /^(\d+)\/(\d+)$/.exec(c.dapAn);
      return <>{ps ? <PhanSo t={ps[1]} m={ps[2]} /> : <ChuToan>{c.dapAn}</ChuToan>}{c.donVi && ` ${c.donVi}`}</>;
    }
    case "noi": return <ul className="phieu-cap">{c.veTrai.map((x, i) => <li key={i}><ChuToan>{x}</ChuToan> nối với <b><ChuToan>{c.dapAn[i]}</ChuToan></b></li>)}</ul>;
    case "sap-xep": return <ol className="phieu-thu-tu">{c.dapAn.map((x, i) => <li key={i}><ChuToan>{x}</ChuToan></li>)}</ol>;
    case "giai-toan": return <><ChuToan>{c.dapAn}</ChuToan>{c.donVi && ` ${c.donVi}`}</>;
    case "viet-cau": return <>Câu mẫu: {c.dapAn}</>;
    case "dong-ho": return `${c.dapAn.gio} giờ${c.dapAn.phut ? ` ${c.dapAn.phut} phút` : ""}`;
  }
}

function DauTo({ ten, lop, banThu, mon }: { ten: string; lop: Lop; banThu: boolean; mon: string }) {
  return (
    <header className="phieu-dau">
      <div>
        <h2>{ten}</h2>
        <p>{mon} · Lớp {lop}</p>
      </div>
      {banThu && <p className="phieu-ban-thu">Bản thử</p>}
    </header>
  );
}

function ToGiay({ phieu }: { phieu: Phieu }) {
  const nhom = nhomTheoBaiDoc(phieu.cau);
  const ds = nhom.flat();
  const mon = CAC_MON.filter((m) => ds.some((c) => monCuaBai(c.maBai) === m)).map((m) => TEN_MON[m]).join(", ");
  const banThu = ds.some((c) => c.trangThai === "cho-duyet" || BAI[c.maBai]?.trangThai === "cho-duyet");
  let so = 0;
  return (
    <div className="phieu-xem">
      <article className="phieu-to" data-lop={phieu.lop} aria-label="Phiếu bài tập">
        <DauTo ten="Phiếu bài tập" lop={phieu.lop} banThu={banThu} mon={mon} />
        <p className="phieu-ten"><span>Họ và tên:</span><i /><span>Ngày:</span><i className="ngan" /></p>
        {nhom.map((cac, n) => {
          const veCau = cac.map((c) => {
            so += 1;
            return (
              <section key={so} className="phieu-cau">
                <h3>Câu {so}.</h3>
                <div>
                  <p className="phieu-de"><DeBai de={c.de.replace(/^Chạm /, "Xếp ")} chu={monCuaBai(c.maBai) !== "toan"} /></p>
                  {c.hinh && <div className="phieu-hinh"><Hinh h={c.hinh} /></div>}
                  <ChoLam c={c} />
                </div>
              </section>
            );
          });
          const doc = cac[0].baiDoc;
          if (!doc) return <div key={n} className="phieu-nhom">{veCau}</div>;
          const dau = so - cac.length + 1;
          return (
            <div key={n} className="phieu-nhom">
              {/* Bài đọc và câu đầu tiên đi cùng nhau khi sang trang */}
              <div className="phieu-giu">
                <section className="phieu-doc">
                  <p className="phieu-dan">Đọc bài sau rồi trả lời {cac.length > 1 ? `câu ${dau} đến câu ${so}` : `câu ${dau}`}.</p>
                  <h3>{doc.tieuDe}</h3>
                  {doc.chu.split("\n").map((d, i) => <p key={i}>{d}</p>)}
                </section>
                {veCau[0]}
              </div>
              {veCau.slice(1)}
            </div>
          );
        })}
      </article>
      <article className="phieu-to phieu-dap-an" data-lop={phieu.lop} aria-label="Trang đáp án">
        <DauTo ten="Đáp án (dành cho người lớn)" lop={phieu.lop} banThu={banThu} mon={mon} />
        <ol>{ds.map((c, i) => <li key={i}><b>Câu {i + 1}.</b><div><DapAn c={c} /></div></li>)}</ol>
      </article>
    </div>
  );
}

/** Góc phụ huynh: chọn lớp, bài, số câu rồi in phiếu A4, đáp án ở trang riêng */
export function PhieuBaiTap({ lopDau = 1 }: { lopDau?: Lop }) {
  const [lop, datLop] = useState<Lop>(lopDau);
  const [maBai, datMaBai] = useState<string[]>([]);
  const [soCau, datSoCau] = useState(10);
  const [phieu, datPhieu] = useState<Phieu | null>(null);
  const [loi, datLoi] = useState(false);
  const tieuDe = useRef<HTMLHeadingElement>(null);
  const ketQua = useRef<HTMLDivElement>(null);
  useEffect(() => { scrollTo(0, 0); tieuDe.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { if (phieu) { ketQua.current?.focus({ preventScroll: true }); ketQua.current?.scrollIntoView({ block: "start" }); } }, [phieu]);

  // Đổi lựa chọn thì bỏ phiếu cũ, để không in nhầm tờ không khớp với ô đang chọn
  const boPhieu = () => { datPhieu(null); datLoi(false); };
  const doiBai = (ma: string[], chon: boolean) => { datMaBai((cu) => (chon ? [...new Set([...cu, ...ma])] : cu.filter((x) => !ma.includes(x)))); boPhieu(); };
  const tao = () => {
    try {
      const { cau, thieu } = taoPhieu({ lop, maBai, soCau, hat: Math.floor(Math.random() * 1e9) });
      datPhieu({ lop, cau, thieu }); datLoi(false);
    } catch (e) {
      console.error("Không tạo được phiếu:", e instanceof Error ? e.name : "lỗi lạ"); // chỉ tên lỗi, không ghi nội dung
      datPhieu(null); datLoi(true);
    }
  };

  return (
    <main className="trang phieu-bt">
      <header className="dau-ph phieu-an"><Cay trangThai="dang-luyen" co={44} /><div><h1 ref={tieuDe} tabIndex={-1}>Phiếu bài tập</h1><p className="mo-ta">Chọn lớp và bài, rồi in ra giấy A4. Đáp án nằm ở trang riêng.</p></div></header>

      <form className="phieu-chon-loc phieu-an" onSubmit={(e) => { e.preventDefault(); tao(); }}>
        <fieldset className="phieu-lop">
          <legend>Lớp</legend>
          <div className="phieu-hang">
            {CAC_LOP.map((l) => <label key={l} className="phieu-o">
              <input type="radio" name="lop" checked={lop === l} onChange={() => { datLop(l); datMaBai([]); boPhieu(); }} />
              <span>{l}</span>
            </label>)}
          </div>
        </fieldset>

        <fieldset className="phieu-ds-bai">
          <legend>Bài (đã chọn {maBai.length})</legend>
          {monCuaLop(lop).map((m) => {
            const chuDe = chuDeCuaLop(lop, m);
            const tatCa = chuDe.flatMap((c) => c.bai.map((b) => b.ma)).filter(inDuoc);
            const thieu = chuDe.flatMap((c) => c.bai).filter((b) => thieuNoiDung(b.ma)).length;
            const boQua = chuDe.reduce((n, c) => n + c.bai.length, 0) - tatCa.length - thieu;
            const daChon = tatCa.filter((x) => maBai.includes(x)).length;
            return (
              <details key={`${lop}-${m}`} className="phieu-mon" open={m === "toan"}>
                <summary><b>{TEN_MON[m]}</b><span>{daChon}/{tatCa.length} bài</span></summary>
                {tatCa.length > 0 && <button type="button" className="nut phu" onClick={() => doiBai(tatCa, daChon < tatCa.length)}>{daChon < tatCa.length ? `Chọn cả ${tatCa.length} bài ${TEN_MON[m]}` : `Bỏ chọn bài ${TEN_MON[m]}`}</button>}
                {boQua > 0 && <p className="phieu-khong-in">{boQua} bài cần nghe hoặc nhìn màu nên không in được. Con làm các bài này trên máy nhé.</p>}
                {thieu > 0 && <p className="phieu-khong-in">{thieu} bài cần gói học nên chưa in được trên máy này.</p>}
                <div className="phieu-cac-chu-de">{chuDe.map((c) => <div key={c.ten} role="group" aria-label={c.ten}>
                  <p className="phieu-chu-de">{c.ten}</p>
                  {c.bai.map((b) => <label key={b.ma} className="phieu-bai" data-khong-in={!inDuoc(b.ma) || undefined}>
                    <input type="checkbox" disabled={!inDuoc(b.ma)} checked={maBai.includes(b.ma)} onChange={(e) => doiBai([b.ma], e.target.checked)} />
                    <span><ChuToan>{b.ten}</ChuToan>{!inDuoc(b.ma) && <small>{thieuNoiDung(b.ma) ? "Bài này cần gói học" : "Cần nghe hoặc nhìn màu, không in được"}</small>}</span>
                    {BAI[b.ma]?.trangThai === "cho-duyet" && <em className="phieu-nhan">Bản thử</em>}
                  </label>)}
                </div>)}</div>
              </details>
            );
          })}
        </fieldset>

        <div className="phieu-chot">
        <fieldset>
          <legend>Số câu</legend>
          <div className="phieu-hang">
            {SO_CAU.map((s) => <label key={s} className="phieu-o">
              <input type="radio" name="so-cau" checked={soCau === s} onChange={() => { datSoCau(s); boPhieu(); }} />
              <span>{s}</span>
            </label>)}
          </div>
        </fieldset>

        {maBai.length > soCau && <p className="phieu-bao" role="status">Đã chọn {maBai.length} bài nhưng phiếu chỉ có {soCau} câu, nên {maBai.length - soCau} bài sẽ không có câu nào. Hãy bớt bài hoặc tăng số câu.</p>}
        {!maBai.length && <p id="phieu-nhac">Chọn ít nhất một bài để tạo phiếu.</p>}
        <button type="submit" className={`nut${phieu ? "" : " chinh"}`} disabled={!maBai.length} aria-describedby={maBai.length ? undefined : "phieu-nhac"}>{phieu ? "Tạo phiếu khác" : "Tạo phiếu"}</button>
        </div>
      </form>

      {loi && <p className="phieu-bao phieu-an" role="alert">Chưa tạo được phiếu. Hãy chọn bài khác rồi thử lại.</p>}

      {phieu && <>
        <div ref={ketQua} tabIndex={-1} className="phieu-ket-qua phieu-an">
          {!phieu.cau.length ? <p className="phieu-bao" role="alert">Các bài đã chọn chưa có câu hỏi. Hãy chọn thêm bài.</p> : <>
            {phieu.thieu > 0 && <p className="phieu-bao" role="status">Các bài đã chọn chỉ đủ {phieu.cau.length} câu, còn thiếu {phieu.thieu} câu. Chọn thêm bài nếu cần đủ.</p>}
            <p>Phiếu có {phieu.cau.length} câu. Đáp án in ở trang riêng.</p>
            <button type="button" className="nut chinh" onClick={() => window.print()}>In phiếu</button>
          </>}
        </div>
        {phieu.cau.length > 0 && <ToGiay phieu={phieu} />}
      </>}
    </main>
  );
}
