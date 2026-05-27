import React, { useEffect, useRef, useState } from "react";

function dist(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function tourLength(tour, nodes) {
  let L = 0;
  for (let i = 0; i < tour.length; i++) {
    L += dist(nodes[tour[i]], nodes[tour[(i + 1) % tour.length]]);
  }
  return L;
}

function makeUF(n) {
  const p = Array.from({ length: n }, (_, i) => i);
  const r = new Array(n).fill(0);
  function find(x) { return p[x] === x ? x : (p[x] = find(p[x])); }
  function union(a, b) {
    const pa = find(a), pb = find(b);
    if (pa === pb) return false;
    if (r[pa] < r[pb]) p[pa] = pb;
    else if (r[pa] > r[pb]) p[pb] = pa;
    else { p[pb] = pa; r[pa]++; }
    return true;
  }
  function same(a, b) { return find(a) === find(b); }
  return { find, union, same };
}

function buildTour(adj, n) {
  const tour = [0];
  const seen = new Set([0]);
  while (tour.length < n) {
    const cur = tour[tour.length - 1];
    const nxt = adj[cur].find(x => !seen.has(x));
    if (nxt === undefined) break;
    tour.push(nxt);
    seen.add(nxt);
  }
  for (let i = 0; i < n; i++) if (!seen.has(i)) tour.push(i);
  return tour;
}

function makeKDTree(points, idxs = null, depth = 0) {
  const ids = idxs ? [...idxs] : points.map((_, i) => i);
  if (!ids.length) return null;
  const axis = depth % 2;
  ids.sort((a, b) => points[a][axis === 0 ? "x" : "y"] - points[b][axis === 0 ? "x" : "y"]);
  const mid = ids.length >> 1;
  return { idx: ids[mid], axis, left: makeKDTree(points, ids.slice(0, mid), depth + 1), right: makeKDTree(points, ids.slice(mid + 1), depth + 1) };
}

function knn(tree, points, target, k, out) {
  if (!tree) return;
  const p = points[tree.idx];
  const d = dist(target, p);
  if (tree.idx !== target.__idx) {
    out.push({ idx: tree.idx, d });
    out.sort((a, b) => a.d - b.d);
    if (out.length > k) out.length = k;
  }
  const key = tree.axis === 0 ? "x" : "y";
  const tv = target[key], sv = p[key];
  const near = tv < sv ? tree.left : tree.right;
  const far = tv < sv ? tree.right : tree.left;
  knn(near, points, target, k, out);
  const bound = out.length < k ? Infinity : out[out.length - 1].d;
  if (Math.abs(tv - sv) < bound) knn(far, points, target, k, out);
}

function getKDNeighbors(points, k) {
  const tree = makeKDTree(points);
  return points.map((pt, i) => {
    const out = [];
    knn(tree, points, { ...pt, __idx: i }, k + 1, out);
    return out.map(x => x.idx).filter(idx => idx !== i).slice(0, k);
  });
}

function serpentineGrid(nodes, gridResolution = null) {
  const n = nodes.length;
  const gridRes = gridResolution || Math.max(4, Math.ceil(Math.sqrt(n)));
  let minX = Math.min(...nodes.map(p => p.x));
  let maxX = Math.max(...nodes.map(p => p.x));
  let minY = Math.min(...nodes.map(p => p.y));
  let maxY = Math.max(...nodes.map(p => p.y));
  const padX = (maxX - minX) * 0.01 + 1;
  const padY = (maxY - minY) * 0.01 + 1;
  minX -= padX; maxX += padX; minY -= padY; maxY += padY;
  const cellW = (maxX - minX) / gridRes;
  const cellH = (maxY - minY) / gridRes;

  const cellOf = nodes.map(node => {
    const col = Math.max(0, Math.min(gridRes - 1, Math.floor((node.x - minX) / cellW)));
    const row = Math.max(0, Math.min(gridRes - 1, Math.floor((node.y - minY) / cellH)));
    return { col, row };
  });

  const serpIdx = nodes.map((_, i) => {
    const { col, row } = cellOf[i];
    const eff = row % 2 === 0 ? col : gridRes - 1 - col;
    return row * gridRes + eff;
  });

  const sorted = Array.from({ length: n }, (_, i) => i).sort((a, b) => serpIdx[a] - serpIdx[b]);
  const pos = new Array(n);
  sorted.forEach((id, idx) => (pos[id] = idx));

  function getNeighbors(i, K) {
    const out = new Map();
    const p = pos[i];
    const baseW = Math.max(8, K * 2);
    const start = Math.max(0, p - baseW);
    const end = Math.min(n - 1, p + baseW);

    for (let q = start; q <= end; q++) {
      const j = sorted[q];
      if (j === i) continue;
      out.set(j, dist(nodes[i], nodes[j]));
    }

    const { col, row } = cellOf[i];
    for (const rr of [row - 1, row + 1]) {
      if (rr < 0 || rr >= gridRes) continue;
      const targetCol = rr % 2 === 0 ? col : gridRes - 1 - col;
      const targetSerpIdx = rr * gridRes + targetCol;
      let lo = 0, hi = n - 1, midPos = -1;
      while (lo <= hi) {
        const m = (lo + hi) >> 1;
        const s = serpIdx[sorted[m]];
        if (s === targetSerpIdx) { midPos = m; break; }
        if (s < targetSerpIdx) lo = m + 1;
        else hi = m - 1;
      }
      if (midPos === -1) midPos = lo;
      const crossW = Math.max(6, K);
      const s2 = Math.max(0, midPos - crossW);
      const e2 = Math.min(n - 1, midPos + crossW);
      for (let q = s2; q <= e2; q++) {
        const j = sorted[q];
        if (j === i) continue;
        if (!out.has(j)) out.set(j, dist(nodes[i], nodes[j]));
      }
    }

    return Array.from(out.entries()).sort((a, b) => a[1] - b[1]).map(([j]) => j).slice(0, K);
  }

  return { getNeighbors };
}

function mergeUnique(a, b) {
  const s = new Set(a);
  for (const x of b) s.add(x);
  return [...s];
}

function dynamicKs(n) {
  const lg = Math.max(1, Math.log2(n));
  return { kKD: Math.max(12, Math.ceil(2 * lg)), kSerp: Math.max(10, Math.ceil(1.5 * lg)) };
}

function getMergedCandidates(nodes) {
  const { kKD, kSerp } = dynamicKs(nodes.length);
  const kd = getKDNeighbors(nodes, kKD);
  const sg = serpentineGrid(nodes);
  return { candidates: nodes.map((_, i) => mergeUnique(kd[i], sg.getNeighbors(i, kSerp)).slice(0, Math.max(kKD, kSerp) + 8)), kKD, kSerp };
}

function greedyConstructionFromSeed(nodes, candidates, seedIdx) {
  const n = nodes.length;
  const inTour = new Set([seedIdx]);
  const tour = [seedIdx];
  const cand = candidates[seedIdx] || [];
  const nxt = cand.length ? cand[0] : (seedIdx === 0 ? 1 : 0);
  if (!inTour.has(nxt)) { inTour.add(nxt); tour.push(nxt); }

  while (inTour.size < n) {
    const pool = new Set();
    for (const v of tour) for (const c of candidates[v] || []) if (!inTour.has(c)) pool.add(c);
    if (pool.size === 0) for (let i = 0; i < n; i++) if (!inTour.has(i)) pool.add(i);
    const poolArr = Array.from(pool).slice(0, Math.max(30, Math.floor(n * 0.2)));
    let bestNode = null, bestPos = 0, bestInc = Infinity;
    for (const node of poolArr) {
      let bestLocalInc = Infinity, bestLocalPos = 0;
      for (let i = 0; i < tour.length; i++) {
        const a = tour[i], b = tour[(i + 1) % tour.length];
        const inc = dist(nodes[a], nodes[node]) + dist(nodes[node], nodes[b]) - dist(nodes[a], nodes[b]);
        if (inc < bestLocalInc) { bestLocalInc = inc; bestLocalPos = i + 1; }
      }
      if (bestLocalInc < bestInc) { bestInc = bestLocalInc; bestNode = node; bestPos = bestLocalPos; }
    }
    if (bestNode === null) {
      for (let i = 0; i < n; i++) if (!inTour.has(i)) { inTour.add(i); tour.push(i); break; }
    } else {
      inTour.add(bestNode);
      tour.splice(bestPos, 0, bestNode);
    }
  }
  return tour;
}

function multiStartConstruction(nodes, candidates, starts = 5) {
  const n = nodes.length;
  let bestTour = null, bestLen = Infinity;
  const seeds = new Set();
  seeds.add(Math.floor(Math.random() * n));
  for (let s = 0; s < starts - 1; s++) seeds.add(Math.floor((s + 1) * n / starts));
  for (const seed of seeds) {
    const tour = greedyConstructionFromSeed(nodes, candidates, seed);
    const len = tourLength(tour, nodes);
    if (len < bestLen) { bestLen = len; bestTour = tour; }
  }
  return { tour: bestTour, length: bestLen };
}

function twoOptImprove(tour, nodes, candidateSetByNode, maxPasses = 5) {
  const n = tour.length;
  let best = [...tour];
  let bestLen = tourLength(best, nodes);
  const pos = new Array(n);
  for (let i = 0; i < n; i++) pos[best[i]] = i;
  let improved = true, passes = 0;
  while (improved && passes < maxPasses) {
    improved = false;
    passes++;
    const edges = best.map((_, i) => {
      const a = best[i], b = best[(i + 1) % n];
      return { i, a, b, score: candidateSetByNode[a].size + candidateSetByNode[b].size };
    }).sort((x, y) => y.score - x.score);
    for (const { i, a, b } of edges.slice(0, Math.max(10, Math.floor(n * 0.3)))) {
      let localBest = null, localGain = 1e-10;
      for (const c of candidateSetByNode[a]) {
        const j = pos[c];
        if (j === i || j === (i + 1) % n) continue;
        const d = best[(j + 1) % n];
        if (d === a || d === b) continue;
        const gain = dist(nodes[a], nodes[b]) + dist(nodes[c], nodes[d]) - dist(nodes[a], nodes[c]) - dist(nodes[b], nodes[d]);
        if (gain > localGain) { localGain = gain; localBest = { i, j }; }
      }
      if (localBest) {
        let l = localBest.i + 1, r = localBest.j;
        if (l > r) [l, r] = [r + 1, localBest.i];
        while (l < r) { [best[l], best[r]] = [best[r], best[l]]; l++; r--; }
        for (let t = 0; t < n; t++) pos[best[t]] = t;
        const newLen = tourLength(best, nodes);
        if (newLen + 1e-10 < bestLen) { bestLen = newLen; improved = true; }
      }
    }
  }
  return { tour: best, length: bestLen, passes };
}

function expandAroundWorstEdges(tour, nodes, baseCandidates, factor = 2) {
  const n = tour.length;
  const expanded = baseCandidates.map(arr => [...arr]);
  const score = [];
  for (let i = 0; i < n; i++) {
    const a = tour[i], b = tour[(i + 1) % n];
    score.push({ i, a, b, d: dist(nodes[a], nodes[b]) });
  }
  score.sort((x, y) => y.d - x.d);
  const top = score.slice(0, Math.max(3, Math.floor(n * 0.15)));
  for (const { a } of top) {
    const extra = getKDNeighbors(nodes, Math.max(12, Math.ceil(2 * Math.log2(n)) * factor))[a];
    expanded[a] = mergeUnique(expanded[a], extra);
  }
  return expanded;
}

function guidedLocalSearch(tour, nodes, candidateSetByNode, passes = 3) {
  const n = tour.length;
  let best = [...tour];
  let bestLen = tourLength(best, nodes);
  const penalties = new Map();
  function eKey(a, b) { return a < b ? `${a}-${b}` : `${b}-${a}`; }
  for (let round = 0; round < passes; round++) {
    const edges = best.map((_, i) => {
      const a = best[i], b = best[(i + 1) % n];
      const key = eKey(a, b);
      const p = penalties.get(key) || 0;
      const util = dist(nodes[a], nodes[b]) / (1 + p);
      return { i, a, b, key, util };
    }).sort((x, y) => y.util - x.util);
    for (const { key } of edges.slice(0, Math.max(8, Math.floor(n * 0.15)))) {
      penalties.set(key, (penalties.get(key) || 0) + 1);
    }
    const improved = twoOptImprove(best, nodes, candidateSetByNode, 2);
    best = improved.tour;
    bestLen = Math.min(bestLen, improved.length);
  }
  return { tour: best, length: bestLen };
}

function runDominantHybrid(nodes, options = {}) {
  const n = nodes.length;
  let ops = 0;
  const starts = options.starts ?? 5;
  const { candidates, kKD, kSerp } = getMergedCandidates(nodes);
  ops += n * (Math.log2(Math.max(4, n)) * 2 + kKD + kSerp);
  let candidateSetByNode = candidates.map(arr => new Set(arr));
  const constructed = multiStartConstruction(nodes, candidates, starts);
  ops += n * starts;
  const after2 = twoOptImprove(constructed.tour, nodes, candidateSetByNode, Math.max(3, Math.ceil(Math.log2(n))));
  let bestTour = after2.tour;
  let bestLen = after2.length;
  const stagnation = bestLen > constructed.length * 0.995;
  if (stagnation) {
    const expanded = expandAroundWorstEdges(bestTour, nodes, candidates, 2);
    candidateSetByNode = expanded.map(arr => new Set(arr));
    const afterExpand = twoOptImprove(bestTour, nodes, candidateSetByNode, 3);
    if (afterExpand.length < bestLen) {
      bestTour = afterExpand.tour;
      bestLen = afterExpand.length;
    }
  }
  const afterGLS = guidedLocalSearch(bestTour, nodes, candidateSetByNode, 3);
  if (afterGLS.length < bestLen) {
    bestTour = afterGLS.tour;
    bestLen = afterGLS.length;
  }
  ops += n * (kKD + kSerp) * 5;
  return { tour: bestTour, length: bestLen, constructLen: constructed.length, passes: after2.passes, starts, kKD, kSerp, ops };
}

function runMFClassic(nodes) {
  const n = nodes.length;
  let ops = 0;
  const D = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      ops++;
      return i === j ? Infinity : dist(nodes[i], nodes[j]);
    })
  );
  const edges = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) edges.push([i, j, D[i][j]]);
  edges.sort((a, b) => a[2] - b[2]);
  const uf = makeUF(n);
  const deg = new Array(n).fill(0);
  const adj = Array.from({ length: n }, () => []);
  let added = 0;
  for (const [i, j] of edges) {
    ops++;
    if (added === n) break;
    if (deg[i] >= 2 || deg[j] >= 2) continue;
    if (uf.same(i, j) && added < n - 1) continue;
    uf.union(i, j);
    adj[i].push(j); adj[j].push(i);
    deg[i]++; deg[j]++; added++;
  }
  const tour = buildTour(adj, n);
  let best = [...tour];
  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 0; i < n - 1; i++) {
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        ops++;
        const a = best[i], b = best[i + 1], c = best[j], d = best[(j + 1) % n];
        if (dist(nodes[a], nodes[c]) + dist(nodes[b], nodes[d]) < dist(nodes[a], nodes[b]) + dist(nodes[c], nodes[d]) - 1e-10) {
          let l = i + 1, r = j;
          while (l < r) { [best[l], best[r]] = [best[r], best[l]]; l++; r--; }
          improved = true;
        }
      }
    }
  }
  return { tour: best, length: tourLength(best, nodes), ops };
}

const SIZES = [20, 30, 50, 75, 100, 150, 200, 300, 500];

export default function App() {
  const mfRef = useRef(null);
  const hyRef = useRef(null);
  const chartRef = useRef(null);
  const [n, setN] = useState(30);
  const [single, setSingle] = useState(null);
  const [scale, setScale] = useState([]);
  const [running, setRunning] = useState(false);
  const [trial, setTrial] = useState(0);
  const [trials, setTrials] = useState(5);

  function gen(count, W = 420, H = 250) {
    return Array.from({ length: count }, () => ({ x: Math.round(10 + Math.random() * (W - 20)), y: Math.round(10 + Math.random() * (H - 20)) }));
  }

  function drawTour(canvas, nodes, tour, color, label) {
    if (!canvas || !nodes?.length) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    ctx.fillStyle = "#07070e";
    ctx.fillRect(0, 0, W, H);
    if (tour?.length > 1) {
      ctx.beginPath();
      ctx.moveTo(nodes[tour[0]].x, nodes[tour[0]].y);
      for (let i = 1; i < tour.length; i++) ctx.lineTo(nodes[tour[i]].x, nodes[tour[i]].y);
      ctx.closePath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    for (const { x, y } of nodes) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
    }
    ctx.fillStyle = color;
    ctx.font = "bold 10px Courier New";
    ctx.fillText(label, 8, 16);
  }

  function drawChart(canvas, data) {
    if (!canvas || data.length < 2) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const PAD = { top: 28, right: 20, bottom: 36, left: 60 };
    ctx.fillStyle = "#0d0d1a";
    ctx.fillRect(0, 0, W, H);
    const mfV = data.map(d => d.mfOps), hyV = data.map(d => d.hyOps);
    const maxV = Math.max(...mfV, ...hyV) * 1.1;
    const xS = i => PAD.left + (i / (data.length - 1)) * (W - PAD.left - PAD.right);
    const yS = v => H - PAD.bottom - (v / maxV) * (H - PAD.top - PAD.bottom);
    ctx.strokeStyle = "#1e1e3a";
    for (let i = 0; i <= 4; i++) {
      const y = PAD.top + (i / 4) * (H - PAD.top - PAD.bottom);
      ctx.beginPath(); ctx.moveTo(PAD.left, y); ctx.lineTo(W - PAD.right, y); ctx.stroke();
    }
    [{ vals: mfV, color: "#3b82f6" }, { vals: hyV, color: "#10b981" }].forEach(({ vals, color }) => {
      ctx.beginPath();
      vals.forEach((v, i) => i === 0 ? ctx.moveTo(xS(i), yS(v)) : ctx.lineTo(xS(i), yS(v)));
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
      vals.forEach((v, i) => {
        ctx.beginPath();
        ctx.arc(xS(i), yS(v), 4, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      });
    });
    data.forEach((d, i) => {
      ctx.fillStyle = "#475569";
      ctx.font = "9px Courier New";
      ctx.fillText(`${d.n}`, xS(i) - 8, H - 6);
    });
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 10px Courier New";
    ctx.fillText("Total Operations vs n", PAD.left, 16);
  }

  function benchmark(n, trials = 5) {
    const W = 800, H = 600;
    let mfOps = 0, hyOps = 0, mfLen = 0, hyLen = 0;
    for (let t = 0; t < trials; t++) {
      const nodes = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H }));
      const mf = runMFClassic(nodes);
      const hy = runDominantHybrid(nodes);
      mfOps += mf.ops; hyOps += hy.ops;
      mfLen += mf.length; hyLen += hy.length;
    }
    return { n, mfOps: Math.round(mfOps / trials), hyOps: Math.round(hyOps / trials), mfLen: Math.round(mfLen / trials), hyLen: Math.round(hyLen / trials), ratio: hyOps / mfOps, qualDiff: ((hyLen - mfLen) / mfLen) * 100 };
  }

  function runSingle() {
    const nodes = gen(n);
    const mf = runMFClassic(nodes);
    const hy = runDominantHybrid(nodes);
    setSingle({ mf, hy, nodes });
  }

  async function runScale() {
    setRunning(true);
    setScale([]);
    const acc = [];
    for (const size of SIZES) {
      setTrial(size);
      await new Promise(r => setTimeout(r, 10));
      acc.push(benchmark(size, trials));
      setScale([...acc]);
    }
    setRunning(false);
  }

  useEffect(() => {
    if (single) {
      drawTour(mfRef.current, single.nodes, single.mf.tour, "#3b82f6", "MF+2opt");
      drawTour(hyRef.current, single.nodes, single.hy.tour, "#10b981", "Dominant Hybrid");
    }
  }, [single]);

  useEffect(() => {
    if (scale.length > 1) drawChart(chartRef.current, scale);
  }, [scale]);

  const fmt = v => typeof v === "number" ? v.toFixed(1) : "—";
  const fmtI = v => typeof v === "number" ? Math.round(v).toLocaleString() : "—";

  return (
    <div style={{ minHeight: "100vh", background: "#07070e", color: "#e2e8f0", fontFamily: "Courier New, monospace" }}>
      <div style={{ background: "#0d0d1a", borderBottom: "1px solid #1e1e3a", padding: "14px 18px" }}>
        <div style={{ fontSize: 10, letterSpacing: "4px", color: "#10b981", marginBottom: 3 }}>
          DOMINANT TSP SOLVER · DYNAMIC K
        </div>
        <div style={{ fontSize: 16, fontWeight: "bold" }}>
          Multi-start + LK-lite + GLS
        </div>
        <div style={{ fontSize: 11, color: "#475569", marginTop: 3 }}>
          Dynamic candidate sizes, escape expansion, bounded repair
        </div>
      </div>
      <div style={{ background: "#0d0d1a", borderBottom: "1px solid #1e1e3a", padding: "10px 18px", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ fontSize: 12, color: "#64748b" }}>Cities:</span>
        {[20, 30, 50, 100].map(c => (<button key={c} onClick={() => setN(c)} style={{ background: n === c ? "#10b981" : "transparent", border: `1px solid ${n === c ? "#10b981" : "#1e1e3a"}`, color: n === c ? "#000" : "#94a3b8", padding: "4px 10px", cursor: "pointer", fontSize: 12 }}>{c}</button>))}
        <button onClick={runSingle} disabled={running} style={{ background: "transparent", border: "1px solid #f59e0b", color: "#f59e0b", padding: "5px 12px", cursor: "pointer", fontSize: 12 }}>▶ Single</button>
        <span style={{ fontSize: 11, color: "#64748b" }}>Trials:</span>
        {[3, 5, 10].map(t => (<button key={t} onClick={() => setTrials(t)} style={{ background: trials === t ? "#6366f1" : "transparent", border: `1px solid ${trials === t ? "#6366f1" : "#1e1e3a"}`, color: trials === t ? "#fff" : "#94a3b8", padding: "3px 8px", cursor: "pointer", fontSize: 11 }}>{t}</button>))}
        <button onClick={runScale} disabled={running} style={{ background: running ? "transparent" : "#10b981", border: `1px solid ${running ? "#475569" : "#10b981"}`, color: running ? "#475569" : "#000", padding: "6px 16px", cursor: running ? "default" : "pointer", fontSize: 13, fontWeight: "bold", marginLeft: "auto" }}>{running ? `⏳ n=${trial}...` : "▶ SCALING TEST (n→500)"}</button>
      </div>
      <div style={{ display: "flex", borderBottom: "1px solid #1e1e3a" }}>
        <div style={{ flex: 1, borderRight: "1px solid #1e1e3a", padding: 5 }}><canvas ref={mfRef} width={420} height={250} style={{ width: "100%", display: "block", background: "#07070e" }} /></div>
        <div style={{ flex: 1, padding: 5 }}><canvas ref={hyRef} width={420} height={250} style={{ width: "100%", display: "block", background: "#07070e" }} /></div>
      </div>
      {single && (
        <div style={{ display: "flex", borderBottom: "1px solid #1e1e3a", background: "#0a0a12" }}>
          {[{ label: "MF+2opt", color: "#3b82f6", r: single.mf }, { label: "Dominant Hybrid", color: "#10b981", r: single.hy }].map(({ label, color, r }) => (
            <div key={label} style={{ flex: 1, padding: "10px 14px", borderRight: "1px solid #1e1e3a" }}>
              <div style={{ fontSize: 10, color, marginBottom: 6 }}>{label}</div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11 }}><span style={{ color: "#475569" }}>Tour length</span><span style={{ color }}>{fmt(r.length)}</span></div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11 }}><span style={{ color: "#475569" }}>Total ops</span><span style={{ color }}>{fmtI(r.ops)}</span></div>
            </div>
          ))}
        </div>
      )}
      {scale.length > 1 && (<div style={{ padding: 8, borderBottom: "1px solid #1e1e3a" }}><canvas ref={chartRef} width={700} height={200} style={{ width: "100%", display: "block", background: "#07070e" }} /></div>)}
      {scale.length >= 3 && (
        <div style={{ padding: "14px 18px" }}>
          <div style={{ fontSize: 10, letterSpacing: "3px", color: "#475569", marginBottom: 12 }}>RESULTS</div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 10 }}>
            <thead><tr>{["n", "MF ops", "Hy ops", "ratio", "quality"].map(h => (<th key={h} style={{ color: "#475569", textAlign: "right", padding: "2px 6px", borderBottom: "1px solid #1e1e3a" }}>{h}</th>))}</tr></thead>
            <tbody>{scale.map(r => (<tr key={r.n}><td style={{ color: "#94a3b8", textAlign: "right", padding: "3px 6px" }}>{r.n}</td><td style={{ color: "#3b82f6", textAlign: "right", padding: "3px 6px" }}>{fmtI(r.mfOps)}</td><td style={{ color: "#10b981", textAlign: "right", padding: "3px 6px" }}>{fmtI(r.hyOps)}</td><td style={{ color: r.ratio < 0.5 ? "#10b981" : r.ratio < 1 ? "#94a3b8" : "#f87171", textAlign: "right", padding: "3px 6px", fontWeight: "bold" }}>{r.ratio?.toFixed(2)}x</td><td style={{ color: (r.qualDiff || 0) < 3 ? "#10b981" : (r.qualDiff || 0) < 8 ? "#94a3b8" : "#f87171", textAlign: "right", padding: "3px 6px" }}>{r.qualDiff?.toFixed(1)}%</td></tr>))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}