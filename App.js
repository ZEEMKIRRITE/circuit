import { useState, useRef, useEffect, useCallback } from "react";

const GRID = 20;
const PIN_R = 6;
const snap = (v) => Math.round(v / GRID) * GRID;

const COMP_DEFS = {
  resistor:  { label: "R",  color: "#f59e0b", pins: [{ x: 0, y: 30 }, { x: 100, y: 30 }], w: 100, h: 60 },
  capacitor: { label: "C",  color: "#06b6d4", pins: [{ x: 0, y: 30 }, { x: 100, y: 30 }], w: 100, h: 60 },
  source:    { label: "VS", color: "#22c55e", pins: [{ x: 30, y: 0 }, { x: 30, y: 80 }],  w: 60,  h: 80 },
  load:      { label: "RL", color: "#a855f7", pins: [{ x: 0, y: 30 }, { x: 100, y: 30 }], w: 100, h: 60 },
  ammeter:   { label: "A",  color: "#ef4444", pins: [{ x: 0, y: 25 }, { x: 80, y: 25 }],  w: 80,  h: 50 },
  voltmeter: { label: "VM", color: "#3b82f6", pins: [{ x: 0, y: 25 }, { x: 80, y: 25 }],  w: 80,  h: 50 },
};

let uid = 1;
const newId = () => `c${uid++}`;

function formatNum(n) {
  if (n === undefined || n === null || isNaN(n) || !isFinite(n)) return "?";
  if (Math.abs(n) < 1e-9) return "0";
  if (Math.abs(n) >= 1000) return n.toFixed(1);
  if (Math.abs(n) >= 1)    return n.toFixed(3);
  if (Math.abs(n) >= 0.001) return (n * 1000).toFixed(2) + "m";
  return (n * 1e6).toFixed(2) + "µ";
}

// ─── Component SVG shapes ────────────────────────────────────────────────────
function ComponentShape({ type, value, result }) {
  const col = COMP_DEFS[type].color;
  switch (type) {
    case "resistor": return (
      <g>
        <line x1={0} y1={30} x2={18} y2={30} stroke="#94a3b8" strokeWidth={2}/>
        <rect x={18} y={16} width={64} height={28} rx={4} fill="#1e293b" stroke={col} strokeWidth={2}/>
        <text x={50} y={28} textAnchor="middle" fontSize={9} fill={col} fontWeight="bold">{value}Ω</text>
        {result?.current !== undefined && (
          <text x={50} y={39} textAnchor="middle" fontSize={8} fill="#94a3b8">{formatNum(result.current)}A</text>
        )}
        <line x1={82} y1={30} x2={100} y2={30} stroke="#94a3b8" strokeWidth={2}/>
      </g>
    );
    case "capacitor": return (
      <g>
        <line x1={0} y1={30} x2={42} y2={30} stroke="#94a3b8" strokeWidth={2}/>
        <rect x={42} y={14} width={5} height={32} fill={col}/>
        <rect x={53} y={14} width={5} height={32} fill={col}/>
        <line x1={58} y1={30} x2={100} y2={30} stroke="#94a3b8" strokeWidth={2}/>
        <text x={50} y={10} textAnchor="middle" fontSize={9} fill={col} fontWeight="bold">{value}µF</text>
      </g>
    );
    case "source": return (
      <g>
        <line x1={30} y1={0} x2={30} y2={22} stroke="#94a3b8" strokeWidth={2}/>
        <circle cx={30} cy={40} r={20} fill="#0f172a" stroke={col} strokeWidth={2}/>
        <text x={30} y={35} textAnchor="middle" fontSize={13} fill={col} fontWeight="bold">+</text>
        <text x={30} y={47} textAnchor="middle" fontSize={8} fill="#94a3b8">{value}V</text>
        <line x1={30} y1={60} x2={30} y2={80} stroke="#94a3b8" strokeWidth={2}/>
        <text x={30} y={76} textAnchor="middle" fontSize={10} fill="#64748b">−</text>
      </g>
    );
    case "load": return (
      <g>
        <line x1={0} y1={30} x2={18} y2={30} stroke="#94a3b8" strokeWidth={2}/>
        <rect x={18} y={14} width={64} height={32} rx={4} fill="#1e293b" stroke={col} strokeWidth={2}/>
        <text x={50} y={27} textAnchor="middle" fontSize={9} fill={col} fontWeight="bold">{value}Ω</text>
        {result?.power !== undefined && (
          <text x={50} y={39} textAnchor="middle" fontSize={8} fill="#94a3b8">{formatNum(result.power)}W</text>
        )}
        <line x1={82} y1={30} x2={100} y2={30} stroke="#94a3b8" strokeWidth={2}/>
      </g>
    );
    case "ammeter": return (
      <g>
        <line x1={0} y1={25} x2={14} y2={25} stroke="#94a3b8" strokeWidth={2}/>
        <circle cx={40} cy={25} r={18} fill="#0f172a" stroke={col} strokeWidth={2}/>
        <text x={40} y={21} textAnchor="middle" fontSize={13} fill={col} fontWeight="bold">A</text>
        {result?.reading !== undefined
          ? <text x={40} y={33} textAnchor="middle" fontSize={8} fill="#fbbf24">{formatNum(result.reading)}A</text>
          : <text x={40} y={33} textAnchor="middle" fontSize={8} fill="#475569">---</text>}
        <line x1={66} y1={25} x2={80} y2={25} stroke="#94a3b8" strokeWidth={2}/>
      </g>
    );
    case "voltmeter": return (
      <g>
        <line x1={0} y1={25} x2={14} y2={25} stroke="#94a3b8" strokeWidth={2}/>
        <circle cx={40} cy={25} r={18} fill="#0f172a" stroke={col} strokeWidth={2}/>
        <text x={40} y={21} textAnchor="middle" fontSize={13} fill={col} fontWeight="bold">V</text>
        {result?.reading !== undefined
          ? <text x={40} y={33} textAnchor="middle" fontSize={8} fill="#fbbf24">{formatNum(result.reading)}V</text>
          : <text x={40} y={33} textAnchor="middle" fontSize={8} fill="#475569">---</text>}
        <line x1={66} y1={25} x2={80} y2={25} stroke="#94a3b8" strokeWidth={2}/>
      </g>
    );
    default: return null;
  }
}

// ─── MNA Solver ──────────────────────────────────────────────────────────────
function solveCircuit(components, wires) {
  try {
    const pinKey = (cid, pidx) => `${cid}:${pidx}`;

    // Union-Find
    const parent = {};
    const find = (k) => {
      if (!parent[k]) parent[k] = k;
      if (parent[k] !== k) parent[k] = find(parent[k]);
      return parent[k];
    };
    const union = (a, b) => { parent[find(a)] = find(b); };

    // Init all pins
    components.forEach(c => {
      COMP_DEFS[c.type].pins.forEach((_, i) => find(pinKey(c.id, i)));
    });

    // Merge via wires
    wires.forEach(w => {
      if (w.from && w.to) union(w.from, w.to);
    });

    // Collect unique nodes
    const rootSet = new Set();
    components.forEach(c => {
      COMP_DEFS[c.type].pins.forEach((_, i) => rootSet.add(find(pinKey(c.id, i))));
    });
    const roots = [...rootSet];
    const nodeIdx = {};
    roots.forEach((r, i) => { nodeIdx[r] = i; });
    const N = roots.length;

    // Ground = negative pin of first source, else node 0
    const srcs = components.filter(c => c.type === "source");
    let gndRoot = roots[0];
    if (srcs.length > 0) gndRoot = find(pinKey(srcs[0].id, 1));
    const gndI = nodeIdx[gndRoot];

    // Free nodes (excluding ground)
    const freeRoots = roots.filter((_, i) => i !== gndI);
    const freeIdx = {};
    freeRoots.forEach((r, i) => { freeIdx[r] = i; });
    const M = freeRoots.length;

    // Voltage sources: real sources + ammeters (0V sources for current sensing)
    const vsources = components.filter(c => c.type === "source");
    const ammeters = components.filter(c => c.type === "ammeter");
    // voltmeters: modeled as very large resistor (1e9 Ω) — safe, no matrix expansion needed
    const allVS = [...vsources, ...ammeters];
    const nVS = allVS.length;

    const SIZE = M + nVS;
    if (SIZE === 0) return null;

    const A = Array.from({ length: SIZE }, () => new Array(SIZE).fill(0));
    const b = new Array(SIZE).fill(0);

    const nodeOf = (cid, pidx) => {
      const r = find(pinKey(cid, pidx));
      return { root: r, isGnd: r === gndRoot, fi: freeIdx[r] };
    };

    const addConductance = (n0, n1, g) => {
      const i0 = n0.isGnd ? -1 : n0.fi;
      const i1 = n1.isGnd ? -1 : n1.fi;
      if (i0 >= 0) A[i0][i0] += g;
      if (i1 >= 0) A[i1][i1] += g;
      if (i0 >= 0 && i1 >= 0) { A[i0][i1] -= g; A[i1][i0] -= g; }
    };

    // Stamp resistors and loads
    components.filter(c => c.type === "resistor" || c.type === "load").forEach(c => {
      const R = Math.max(parseFloat(c.value) || 1, 0.001);
      addConductance(nodeOf(c.id, 0), nodeOf(c.id, 1), 1 / R);
    });

    // Stamp voltmeters as large resistors (ideal = open circuit)
    components.filter(c => c.type === "voltmeter").forEach(c => {
      addConductance(nodeOf(c.id, 0), nodeOf(c.id, 1), 1e-9); // 1GΩ
    });

    // Capacitors: DC open circuit (1e-9 S)
    components.filter(c => c.type === "capacitor").forEach(c => {
      addConductance(nodeOf(c.id, 0), nodeOf(c.id, 1), 1e-9);});

    // Stamp voltage sources and ammeters
    allVS.forEach((c, vi) => {
      const col = M + vi;
      const voltage = c.type === "source" ? (parseFloat(c.value) || 0) : 0;
      const n0 = nodeOf(c.id, 0); // + pin
      const n1 = nodeOf(c.id, 1); // - pin
      const i0 = n0.isGnd ? -1 : n0.fi;
      const i1 = n1.isGnd ? -1 : n1.fi;
      if (i0 >= 0) { A[i0][col] += 1; A[col][i0] += 1; }
      if (i1 >= 0) { A[i1][col] -= 1; A[col][i1] -= 1; }
      b[col] = voltage;
    });

    // Solve
    const x = gaussSolve(A, b);
    if (!x) return null;

    // Helper: get voltage at pin
    const pinVoltage = (cid, pidx) => {
      const n = nodeOf(cid, pidx);
      if (n.isGnd) return 0;
      return isFinite(x[n.fi]) ? (x[n.fi] || 0) : 0;
    };

    // Extract results
    const results = {};
    components.forEach(c => {
      const v0 = pinVoltage(c.id, 0);
      const v1 = pinVoltage(c.id, 1);
      const vd = v0 - v1;

      if (c.type === "resistor" || c.type === "load") {
        const R = Math.max(parseFloat(c.value) || 1, 0.001);
        const I = vd / R;
        results[c.id] = { voltage: vd, current: I, power: vd * I };
      } else if (c.type === "source") {
        const vi = allVS.indexOf(c);
        const I = vi >= 0 ? -(x[M + vi] || 0) : 0;
        const V = parseFloat(c.value) || 0;
        results[c.id] = { voltage: V, current: I, power: V * I };
      } else if (c.type === "ammeter") {
        const vi = allVS.indexOf(c);
        // current flows from pin0 to pin1 through the branch
        const I = vi >= 0 ? (x[M + vi] || 0) : 0;
        results[c.id] = { reading: I };
      } else if (c.type === "voltmeter") {
        results[c.id] = { reading: vd };
      } else if (c.type === "capacitor") {
        results[c.id] = { voltage: vd, current: 0 };
      }
    });

    return { results };
  } catch (e) {
    console.error("Solver error:", e);
    return null;
  }
}

function gaussSolve(A, b) {
  try {
    const n = b.length;
    if (n === 0) return [];
    const M = A.map((row, i) => [...row, b[i]]);

    for (let col = 0; col < n; col++) {
      // Partial pivot
      let maxRow = col, maxVal = Math.abs(M[col][col]);
      for (let row = col + 1; row < n; row++) {
        if (Math.abs(M[row][col]) > maxVal) { maxVal = Math.abs(M[row][col]); maxRow = row; }
      }
      [M[col], M[maxRow]] = [M[maxRow], M[col]];
      if (Math.abs(M[col][col]) < 1e-15) continue;

      for (let row = col + 1; row < n; row++) {
        const f = M[row][col] / M[col][col];
        for (let k = col; k <= n; k++) M[row][k] -= f * M[col][k];
      }
    }

    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
      if (Math.abs(M[i][i]) < 1e-15) { x[i] = 0; continue; }
      x[i] = M[i][n];
      for (let j = i + 1; j < n; j++) x[i] -= M[i][j] * x[j];
      x[i] /= M[i][i];
      if (!isFinite(x[i])) x[i] = 0;
    }
    return x;
  } catch (e) {
    return null;
  }
}

// ─── Wire path ───────────────────────────────────────────────────────────────
function wirePath(x1, y1, x2, y2) {
  const mx = (x1 + x2) / 2;
  return `M${x1},${y1} L${mx},${y1} L${mx},${y2} L${x2},${y2}`;
}

// ─── Console Panel ───────────────────────────────────────────────────────────
function ConsolePanel({ logs }) {
  const ref = useRef();
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [logs]);
  return (
    <div ref={ref} style={{
      background: "#060d1a", borderTop: "1px solid #1e293b",
      fontFamily: "monospace", fontSize: 12, color: "#94a3b8",
      height: 160, overflowY: "auto", padding: "8px 12px", flexShrink: 0
    }}>
      {logs.length === 0
        ? <div style={{ color: "#334155" }}>// Подключите компоненты и нажмите «Рассчитать»</div>
        : logs.map((l, i) => (
          <div key={i} style={{ color: l.color || "#94a3b8", lineHeight: 1.7 }}>
            <span style={{ color: "#334155" }}>[{l.time}] </span>{l.text}
          </div>
        ))}
    </div>
  );
}

function btnStyle(color) {
  return {
    background: `${color}22`, border: `1px solid ${color}66`,
    color, padding: "6px 14px", borderRadius: 6,
    cursor: "pointer", fontSize: 12, fontWeight: 600
  };
}

const TOOLS = [
  { type: "resistor",  icon: "⚡", label: "Резистор" },
  { type: "capacitor", icon: "⊢⊣", label: "Конден-сатор" },
  { type: "source",    icon: "⊕",  label: "Источник" },
  { type: "load",      icon: "◻",  label: "Потреби-тель" },
  { type: "ammeter",   icon: "Ⓐ",  label: "Ампер-метр" },
  { type: "voltmeter", icon: "Ⓥ",  label: "Вольт-метр" },
];

// ─── Main App ────────────────────────────────────────────────────────────────
export default function CircuitSim() {
  const [components, setComponents] = useState([]);
  const [wires, setWires] = useState([]);
  const [selected, setSelected] = useState(null);
  const [dragging, setDragging] = useState(null);
  const [wiringFrom, setWiringFrom] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [simResults, setSimResults] = useState({});
  const [logs, setLogs] = useState([]);
  const svgRef = useRef();

  const log = useCallback((text, color = "#94a3b8") => {
    const now = new Date();
    const time = [now.getHours(), now.getMinutes(), now.getSeconds()]
      .map(n => String(n).padStart(2, "0")).join(":");
    setLogs(l => [...l.slice(-300), { text, color, time }]);
  }, []);

  const addComponent = (type) => {
    const defaults = { resistor: "100", capacitor: "10", source: "5", load: "50", ammeter: "", voltmeter: "" };
    const c = {
      id: newId(), type,
      x: snap(160 + Math.random() * 200),
      y: snap(80 + Math.random() * 120),
      value: defaults[type],
    };
    setComponents(cs => [...cs, c]);
    log(`➕ ${type} [${c.id}] добавлен`, COMP_DEFS[type].color);
  };

  const deleteSelected = () => {
    if (!selected) return;
    setComponents(cs => cs.filter(c => c.id !== selected));
    setWires(ws => ws.filter(w => !w.from?.startsWith(selected) && !w.to?.startsWith(selected)));
    setSimResults(r => { const n = { ...r }; delete n[selected]; return n; });
    log(`🗑 Удалён [${selected}]`, "#ef4444");
    setSelected(null);
  };

  const clearAll = () => {
    setComponents([]); setWires([]); setSimResults({});
    setSelected(null); setWiringFrom(null);
    log("🔄 Схема очищена", "#f59e0b");
  };

  const pinPos = (c, pidx) => {
    const p = COMP_DEFS[c.type].pins[pidx];
    return { x: c.x + p.x, y: c.y + p.y };
  };

  const svgCoords = (e) => {
    const r = svgRef.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const handleMouseMove = (e) => {
    const pos = svgCoords(e);
    setMousePos(pos);
    if (dragging) {
      setComponents(cs => cs.map(c => c.id === dragging.id
        ? { ...c, x: snap(pos.x - dragging.ox), y: snap(pos.y - dragging.oy) }
        : c
      ));
    }
  };

  const handleCompMouseDown = (e, c) => {
    e.stopPropagation();
    setSelected(c.id);
    const pos = svgCoords(e);
    setDragging({ id: c.id, ox: pos.x - c.x, oy: pos.y - c.y });
  };

  const handlePinClick = (e, c, pidx) => {
    e.stopPropagation();
    const pk = `${c.id}:${pidx}`;
    const pp = pinPos(c, pidx);
    if (!wiringFrom) {
      setWiringFrom({ key: pk, x: pp.x, y: pp.y });
      log(`🔌 Начало провода от [${c.id}] пин ${pidx}`, "#fbbf24");
    } else {
      if (wiringFrom.key === pk) { setWiringFrom(null); return; }
      // Prevent duplicate wires
      const exists = wires.some(w =>
        (w.from === wiringFrom.key && w.to === pk) ||
        (w.from === pk && w.to === wiringFrom.key)
      );
      if (!exists) {
        setWires(ws => [...ws, { id: newId(), from: wiringFrom.key, to: pk }]);
        log(`🔗 Провод: ${wiringFrom.key} → ${pk}`, "#22c55e");
      } else {
        log(`⚠ Провод уже существует`, "#f59e0b");
      }
      setWiringFrom(null);
    }
  };

  const simulate = () => {
    log("⚡ Запуск расчёта...", "#f59e0b");if (components.length === 0) { log("❌ Нет компонентов", "#ef4444"); return; }
    if (!components.some(c => c.type === "source")) {
      log("❌ Нет источника напряжения", "#ef4444"); return;
    }

    let result;
    try {
      result = solveCircuit(components, wires);
    } catch (err) {
      log(`❌ Ошибка: ${err.message}`, "#ef4444");
      return;
    }

    if (!result) {
      log("❌ Не удалось решить схему. Проверьте соединения.", "#ef4444");
      return;
    }

    const { results } = result;
    setSimResults(results);

    log("─────────────────────────────────────────", "#334155");
    components.forEach(c => {
      const r = results[c.id];
      if (!r) return;
      if (c.type === "ammeter") {
        log(`📏 Амперметр [${c.id}]:  I = ${formatNum(r.reading)} A`, "#ef4444");
        console.log(`[Амперметр ${c.id}] I = ${r.reading} A`);
      } else if (c.type === "voltmeter") {
        log(`📏 Вольтметр [${c.id}]:  U = ${formatNum(r.reading)} V`, "#3b82f6");
        console.log(`[Вольтметр ${c.id}] U = ${r.reading} V`);
      } else if (c.type === "source") {
        log(`🔋 Источник  [${c.id}]:  U=${formatNum(r.voltage)}V  I=${formatNum(r.current)}A  P=${formatNum(r.power)}W`, "#22c55e");
        console.log(`[Источник ${c.id}] U=${r.voltage}V I=${r.current}A P=${r.power}W`);
      } else if (c.type === "resistor") {
        log(`⚡ Резистор  [${c.id}] ${c.value}Ω:  U=${formatNum(r.voltage)}V  I=${formatNum(r.current)}A`, "#f59e0b");
        console.log(`[Резистор ${c.id}] U=${r.voltage}V I=${r.current}A`);
      } else if (c.type === "load") {
        log(`💡 Потребит. [${c.id}] ${c.value}Ω:  U=${formatNum(r.voltage)}V  P=${formatNum(r.power)}W`, "#a855f7");
        console.log(`[Потребитель ${c.id}] U=${r.voltage}V P=${r.power}W`);
      } else if (c.type === "capacitor") {
        log(`⊢ Конденс.  [${c.id}] ${c.value}µF:  U=${formatNum(r.voltage)}V  I=0 (DC)`, "#06b6d4");
      }
    });

    // Power balance check (Kirchhoff's power law)
    const totalP = Object.values(results).reduce((s, r) => s + (r.power || 0), 0);
    const balanced = Math.abs(totalP) < 0.01;
    log(`${balanced ? "✅" : "⚠"} Баланс мощностей ΣP = ${formatNum(totalP)} W ${balanced ? "(норма)" : "(проверьте схему)"}`,
      balanced ? "#22c55e" : "#f59e0b");
    log("─────────────────────────────────────────", "#334155");
  };

  const wireCoords = (w) => {
    const resolve = (key) => {
      if (!key) return null;
      const [cid, pidxStr] = key.split(":");
      const c = components.find(c => c.id === cid);
      if (!c) return null;
      return pinPos(c, parseInt(pidxStr));
    };
    return { from: resolve(w.from), to: resolve(w.to) };
  };

  const selComp = components.find(c => c.id === selected);
  const canEditValue = selComp && ["resistor","capacitor","source","load"].includes(selComp.type);

  return (
    <div style={{ display:"flex", flexDirection:"column", height:"100vh", background:"#0a0f1a", color:"#e2e8f0", fontFamily:"system-ui,sans-serif" }}>

      {/* Header */}
      <div style={{ display:"flex", alignItems:"center", gap:12, padding:"8px 16px", background:"#0f172a", borderBottom:"1px solid #1e293b", flexShrink:0 }}>
        <span style={{ fontSize:18, fontWeight:700, color:"#f59e0b" }}>⚡ КирхгофLab</span>
        <span style={{ color:"#475569", fontSize:12 }}>Симулятор электрических цепей · MNA solver</span>
        <div style={{ marginLeft:"auto", display:"flex", gap:8, alignItems:"center" }}>
          {wiringFrom && <span style={{ fontSize:11, color:"#fbbf24", background:"#fbbf2415", border:"1px solid #fbbf2433", padding:"4px 10px", borderRadius:4 }}>🔌 Кликните на другой пин</span>}
          <button onClick={simulate} style={btnStyle("#22c55e")}>▶ Рассчитать</button>
          <button onClick={clearAll} style={btnStyle("#ef4444")}>🗑 Очистить</button>
          {selected && <button onClick={deleteSelected} style={btnStyle("#ef4444")}>✕ Удалить</button>}
        </div>
      </div>

      {/* Body */}<div style={{ display:"flex", flex:1, overflow:"hidden" }}>

        {/* Sidebar */}
        <div style={{ width:120, background:"#0f172a", borderRight:"1px solid #1e293b", display:"flex", flexDirection:"column", gap:4, padding:8, flexShrink:0, overflowY:"auto" }}>
          <div style={{ fontSize:10, color:"#475569", textTransform:"uppercase", letterSpacing:1, marginBottom:4 }}>Компоненты</div>
          {TOOLS.map(t => (
            <button key={t.type} onClick={() => addComponent(t.type)} style={{
              background:"#1e293b", border:`1px solid ${COMP_DEFS[t.type].color}44`,
              color:COMP_DEFS[t.type].color, padding:"7px 4px", borderRadius:6,
              cursor:"pointer", fontSize:11, fontWeight:600, textAlign:"center", lineHeight:1.4,
            }}
              onMouseEnter={e => e.currentTarget.style.background = "#293548"}
              onMouseLeave={e => e.currentTarget.style.background = "#1e293b"}
            >
              <div style={{ fontSize:15 }}>{t.icon}</div>
              <div>{t.label}</div>
            </button>
          ))}

          {/* Edit value */}
          {canEditValue && (
            <div style={{ marginTop:8, borderTop:"1px solid #1e293b", paddingTop:8 }}>
              <div style={{ fontSize:10, color:"#475569", marginBottom:4 }}>
                {selComp.type === "source" ? "Напряжение (V)" : selComp.type === "capacitor" ? "Ёмкость (µF)" : "Сопротивление (Ω)"}
              </div>
              <input
                type="number" min="0.001"
                value={selComp.value}
                onChange={e => setComponents(cs => cs.map(c => c.id === selected ? { ...c, value: e.target.value } : c))}
                style={{ width:"100%", background:"#1e293b", border:"1px solid #334155", color:"#e2e8f0", padding:"4px 6px", borderRadius:4, fontSize:12, boxSizing:"border-box" }}
              />
            </div>
          )}

          {/* Help */}
          <div style={{ marginTop:"auto", paddingTop:8, borderTop:"1px solid #1e293b", fontSize:10, color:"#334155", lineHeight:1.6 }}>
            <div>↖ Тащи компонент</div>
            <div>● Клик на пин = провод</div>
            <div>▶ Рассчитать</div>
          </div>
        </div>

        {/* Canvas */}
        <div style={{ flex:1, overflow:"hidden", position:"relative" }}>
          <svg
            ref={svgRef}
            width="100%" height="100%"
            style={{ display:"block", cursor: dragging ? "grabbing" : wiringFrom ? "crosshair" : "default" }}
            onMouseMove={handleMouseMove}
            onMouseUp={() => setDragging(null)}
            onClick={e => { if (e.target === svgRef.current) { setSelected(null); setWiringFrom(null); } }}
          >
            {/* Dot grid */}
            <defs>
              <pattern id="dots" width={GRID} height={GRID} patternUnits="userSpaceOnUse">
                <circle cx={1} cy={1} r={0.8} fill="#1e293b"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#dots)"/>

            {/* Wires */}
            {wires.map(w => {
              const { from, to } = wireCoords(w);
              if (!from || !to) return null;
              return (
                <g key={w.id}>
                  <path d={wirePath(from.x, from.y, to.x, to.y)} fill="none" stroke="#22c55e" strokeWidth={2} strokeLinecap="round"/>
                  <circle cx={from.x} cy={from.y} r={3} fill="#22c55e"/>
                  <circle cx={to.x} cy={to.y} r={3} fill="#22c55e"/>
                </g>
              );
            })}

            {/* Live wire preview */}
            {wiringFrom && (
              <path d={wirePath(wiringFrom.x, wiringFrom.y, mousePos.x, mousePos.y)}
                fill="none" stroke="#fbbf24" strokeWidth={2} strokeDasharray="6 3" opacity={0.8}/>
            )}

            {/* Components */}
            {components.map(c => {
              const def = COMP_DEFS[c.type];
              const res = simResults[c.id];const isSel = selected === c.id;
              return (
                <g key={c.id} transform={`translate(${c.x},${c.y})`}
                  onMouseDown={e => handleCompMouseDown(e, c)}
                  style={{ cursor: dragging?.id === c.id ? "grabbing" : "grab", userSelect:"none" }}
                >
                  {/* Selection ring */}
                  {isSel && <rect x={-5} y={-5} width={def.w+10} height={def.h+10} rx={7} fill="none" stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="5 3"/>}

                  {/* Shape */}
                  <ComponentShape type={c.type} value={c.value} result={res}/>

                  {/* ID */}
                  <text x={def.w+4} y={10} fontSize={9} fill="#475569">{c.id}</text>

                  {/* Pins */}
                  {def.pins.map((p, i) => {
                    const pk = `${c.id}:${i}`;
                    const isActive = wiringFrom?.key === pk;
                    return (
                      <circle key={i} cx={p.x} cy={p.y} r={PIN_R}
                        fill={isActive ? "#fbbf24" : "#0f172a"}
                        stroke={isActive ? "#fbbf24" : def.color}
                        strokeWidth={2}
                        style={{ cursor:"crosshair" }}
                        onClick={e => handlePinClick(e, c, i)}
                        onMouseEnter={e => { e.currentTarget.setAttribute("r", PIN_R+2); e.stopPropagation(); }}
                        onMouseLeave={e => { e.currentTarget.setAttribute("r", PIN_R); }}
                      />
                    );
                  })}
                </g>
              );
            })}
          </svg>

          {/* Empty state */}
          {components.length === 0 && (
            <div style={{ position:"absolute", top:"50%", left:"50%", transform:"translate(-50%,-50%)", textAlign:"center", color:"#334155", pointerEvents:"none" }}>
              <div style={{ fontSize:52 }}>⚡</div>
              <div style={{ fontSize:16, fontWeight:600, marginTop:8, color:"#475569" }}>Начните строить схему</div>
              <div style={{ fontSize:12, marginTop:6, lineHeight:1.8 }}>
                1. Нажмите на компонент в панели слева

                2. Кликайте на <span style={{ color:"#22c55e" }}>●</span> пины для соединения проводами

                3. Амперметр — последовательно, Вольтметр — параллельно

                4. Нажмите <span style={{ color:"#22c55e" }}>▶ Рассчитать</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Console */}
      <ConsolePanel logs={logs}/>

      {/* Status bar */}
      <div style={{ display:"flex", gap:16, padding:"3px 16px", background:"#060b14", borderTop:"1px solid #1e293b", fontSize:11, color:"#475569", flexShrink:0 }}>
        <span>Компоненты: <b style={{ color:"#94a3b8" }}>{components.length}</b></span>
        <span>Провода: <b style={{ color:"#94a3b8" }}>{wires.length}</b></span>
        {selected && <span>Выбран: <b style={{ color: COMP_DEFS[selComp?.type]?.color }}>{selected}</b></span>}
        <span style={{ marginLeft:"auto" }}>КирхгофLab v2 · Voltmeter=1GΩ · Ammeter=0V branch</span>
      </div>
    </div>
  );
}