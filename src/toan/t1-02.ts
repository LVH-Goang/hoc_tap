import { type May, dien, raSo, dungSai, noi, boSinh } from "./cong-cu";

const so2 = (r: May) => r.lap(() => r.so(11, 99), (x) => x % 10 !== 0 && x % 11 !== 0);
// Chục và đơn vị của số có hai chữ số
export default boSinh("T1-02", 99, {
  1: {
    khoi: (r) => {
      const n = so2(r), c = Math.floor(n / 10), d = n % 10;
      return raSo(r, "Hình này là số nào?", n, [[d * 10 + c, "Thanh dài là chục, đứng trước nhé."], [c + d, "Mỗi thanh dài là 1 chục, tức là 10."]], ["Mỗi thanh dài là 1 chục. Mỗi ô nhỏ là 1 đơn vị.", `${c} chục và ${d} đơn vị là ${n}.`], { hinh: { loai: "khoi-so", tram: 0, chuc: c, donVi: d } });
    },
    mayChuc: (r) => {
      const n = so2(r), c = Math.floor(n / 10), d = n % 10, hoiChuc = r.co();
      return raSo(r, `Số ${n} có mấy ${hoiChuc ? "chục" : "đơn vị"}?`, hoiChuc ? c : d, [[hoiChuc ? d : c, hoiChuc ? "Chữ số đứng trước chỉ số chục." : "Chữ số đứng sau chỉ số đơn vị."]], ["Chữ số đứng trước chỉ số chục, chữ số đứng sau chỉ số đơn vị.", `${n} gồm ${c} chục và ${d} đơn vị.`], { hinh: { loai: "khoi-so", tram: 0, chuc: c, donVi: d } });
    },
  },
  2: {
    ghep: (r) => {
      const n = so2(r), c = Math.floor(n / 10), d = n % 10;
      return raSo(r, `${c} chục và ${d} đơn vị là số nào?`, n, [[d * 10 + c, "Con viết ngược rồi. Chục đứng trước nhé."], [c + d, "Con viết số chục rồi viết số đơn vị, không cộng lại."]], ["Viết số chục trước, số đơn vị sau.", `Số đó là ${n}.`]);
    },
    tong: (r) => {
      const n = so2(r), c = Math.floor(n / 10) * 10, d = n % 10;
      return raSo(r, `Tính:\n${c} + ${d} = ?`, n, [[c + d * 10, `${d} là đơn vị, không phải chục.`]], [`${c} là ${c / 10} chục. Thêm ${d} đơn vị.`, `${c} + ${d} = ${n}`]);
    },
    tronChuc: (r) => { const c = r.so(2, 9); return raSo(r, `${c} chục bằng bao nhiêu?`, c * 10, [[c, "1 chục là 10 nhé."], [c + 10, "Con đếm lại nhé, mỗi chục là 10."]], ["Mỗi chục là 10. Con đếm thêm 10.", `Đếm ${c} lần: ${Array.from({ length: c }, (_, i) => (i + 1) * 10).join(", ")}.`, `${c} chục là ${c * 10}.`]); },
  },
  3: {
    tach: (r) => { const n = so2(r), c = Math.floor(n / 10) * 10; return dien(`Điền số còn thiếu:\n${n} = ${c} + ?`, n - c, [`${n} gồm mấy chục và mấy đơn vị?`, `${n} = ${c} + ${n - c}`], { sai: [[c, "Con tìm phần đơn vị nhé."]] }); },
    noiSo: (r) => {
      const a = so2(r), d = (a % 10) * 10 + Math.floor(a / 10), b = r.lap(() => so2(r), (x) => x !== a && x !== d);
      const cap = [a, d, b].map((n) => [`${Math.floor(n / 10)} chục ${n % 10} đơn vị`, `${n}`] as const);
      return noi(r, "Nối cho đúng.", cap, ["Chữ số đứng trước chỉ số chục, chữ số đứng sau chỉ số đơn vị.", cap.map((x) => x.join(" là ")).join("; ")]);
    },
    dungSai: (r) => {
      const n = so2(r), c = Math.floor(n / 10), d = n % 10, dung = r.co();
      return dungSai(`Số ${n} gồm ${dung ? c : d} chục và ${dung ? d : c} đơn vị. Đúng hay sai?`, dung, ["Chữ số đứng trước chỉ số chục, chữ số đứng sau chỉ số đơn vị.", `${n} gồm ${c} chục và ${d} đơn vị.`]);
    },
  },
});
