import { StrictMode, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Navigate, Route, Routes, useLocation } from "react-router";
import "./phong-chu/phong-chu.css";
import "./kieu-dang.css";
import { ChanLoi, DangTai, ThongBao } from "./thanh-phan/TrangThai";
import { BaiGiang } from "./trang/BaiGiang";
import { BeMoi, ChonBe } from "./trang/ChonBe";
import { KetQua } from "./trang/KetQua";
import { DanhSachBai, KhuVuon } from "./trang/KhuVuon";
import { LamBai } from "./trang/LamBai";
import { NguonVuon, useVuon } from "./vuon";

function CacTrang() {
  const { be, td } = useVuon();
  const { pathname, hash } = useLocation();
  const truoc = useRef(pathname);
  useEffect(() => { if (truoc.current !== pathname && !hash) scrollTo(0, 0);
    document.title = `${pathname === "/vuon" ? "Vườn" : pathname.startsWith("/mon") ? "Bài học" : pathname.endsWith("/lam") ? "Luyện tập" : pathname.startsWith("/bai/") ? "Bài giảng" : pathname === "/ket-qua" ? "Kết quả" : "Chọn bé"} · Khu vườn của em`;
    // Màn hình mới mà chưa có gì được chọn thì đưa vị trí bàn phím và trình đọc màn hình về đầu trang
    if (truoc.current !== pathname && document.activeElement === document.body) { const m = document.querySelector("main"); if (m) { m.tabIndex = -1; m.focus({ preventScroll: true }); } }
    truoc.current = pathname; }, [pathname, hash]);
  return (
    <Routes>
      <Route path="/" element={<ChonBe />} />
      <Route path="/be-moi" element={<BeMoi />} />
      {be && td && <>
        <Route path="/vuon" element={<KhuVuon />} />
        <Route path="/mon/toan" element={<DanhSachBai />} />
        <Route path="/bai/:ma" element={<BaiGiang />} />
        <Route path="/bai/:ma/lam" element={<LamBai />} />
        <Route path="/ket-qua" element={<KetQua />} />
      </>}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

createRoot(document.getElementById("goc")!).render(
  <StrictMode><ChanLoi><NguonVuon dangTai={<DangTai />}><HashRouter><ThongBao /><CacTrang /></HashRouter></NguonVuon></ChanLoi></StrictMode>,
);

if (import.meta.env.PROD && "serviceWorker" in navigator) void navigator.serviceWorker.register("./sw.js").catch(() => { /* không cài được thì vẫn học khi có mạng */ });
