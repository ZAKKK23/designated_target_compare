/* ===========================================================
   designated target: closest cell vs random Voronoi neighbour, side by side
   Both runs share the same cell layout, the same parameters and the same
   clock: every frame both advance by the same number of steps.
   =========================================================== */

const $ = (id) => document.getElementById(id);
const COL = { closest: "#f5a33b", "random-neighbor": "#3ec1a8" };
const NAME = { closest: "closest cell", "random-neighbor": "random Voronoi neighbour" };

const sims = [new VTPSim($("canvasA"), PARAMS.N_DEFAULT, "closest"), new VTPSim($("canvasB"), PARAMS.N_DEFAULT, "random-neighbor")];
sims.forEach((s) => { s.attachedColor = COL[s.mode]; });
let stepsPerFrame = 1, paused = false;

/* ---------- controls (shared by both runs) ---------- */
const numAgents = $("numAgents");
const ctl = {
  spf: ["spfSlider", "spfVal", (v) => { stepsPerFrame = v; }, (v) => String(v)],
  nu: ["nuSlider", "nuVal", (v) => sims.forEach((s) => { s.nu = v; }), (v) => v.toFixed(2)],
  half: ["halfSlider", "halfVal", (v) => { sims.forEach((s) => { s.fieldHalf = v; }); restart(sims[0].seed); }, (v) => String(v)],
  ts: ["tsSlider", "tsVal", (v) => sims.forEach((s) => { s.targetSpeed = v; }), (v) => v.toFixed(2)],
  er: ["erSlider", "erVal", (v) => sims.forEach((s) => { s.eatRadius = v; }), (v) => v.toFixed(2)],
  sx: ["sxSlider", "sxVal", (v) => { sims.forEach((s) => { s.startX = v; }); restart(sims[0].seed); }, (v) => v.toFixed(0)],
  sy: ["sySlider", "syVal", (v) => { sims.forEach((s) => { s.startY = v; }); restart(sims[0].seed); }, (v) => v.toFixed(0)],
};
for (const k in ctl) {
  const [sl, ro, apply, fmt] = ctl[k];
  $(sl).addEventListener("input", () => { const v = +$(sl).value; $(ro).textContent = fmt(v); apply(v); });
}
function setCtl(k, v) { const [sl, ro, , fmt] = ctl[k]; $(sl).value = v; $(ro).textContent = fmt(v); }

/* same layout seed for both runs, so they start from the same cells */
function restart(seed) {
  const N = +numAgents.value;
  sims[0].setup(N, seed);
  sims[1].setup(N, sims[0].seed);
}
$("viewSelect").addEventListener("change", () => sims.forEach((s) => { s.viewMode = $("viewSelect").value; }));
$("headingsCb").addEventListener("change", () => sims.forEach((s) => { s.showHeadings = $("headingsCb").checked; }));
$("btnPause").addEventListener("click", () => { paused = !paused; $("btnPause").textContent = paused ? "Resume" : "Pause"; });
$("btnReset").addEventListener("click", () => {
  sims.forEach((s) => {
    s.nu = PARAMS.NU_DEFAULT; s.fieldHalf = PARAMS.FIELD_HALF; s.targetSpeed = PARAMS.TARGET_SPEED;
    s.eatRadius = PARAMS.EAT_RADIUS; s.startX = PARAMS.TARGET_X0; s.startY = PARAMS.TARGET_Y0;
  });
  setCtl("nu", PARAMS.NU_DEFAULT); setCtl("half", PARAMS.FIELD_HALF); setCtl("ts", PARAMS.TARGET_SPEED);
  setCtl("er", PARAMS.EAT_RADIUS); setCtl("sx", PARAMS.TARGET_X0); setCtl("sy", PARAMS.TARGET_Y0);
  restart(PARAMS.SEED);
});
$("btnRandom").addEventListener("click", () => restart(null));
numAgents.addEventListener("change", () => restart(sims[0].seed));

/* ---------- charts ---------- */
/* staircase of a run so far: its history plus the current step */
function series(s) {
  const H = s.history.slice();
  if (!H.length || H[H.length - 1][0] < s.t) H.push([s.t, s.nEaten]);
  return H;
}
function countAt(H, t) { let n = H[0][1]; for (const [tk, nk] of H) { if (tk > t) break; n = nk; } return n; }

/* draw cells-eaten curves for a list of sims on a canvas (dark panel style) */
function drawChart(canvas, list, hoverX, tipEl) {
  const dpr = window.devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
  const P = { l: 38, r: 10, t: 8, b: 18 }, N = list[0].N, tNow = Math.max(list[0].t, 10);
  const pw = w - P.l - P.r, ph = h - P.t - P.b;
  const X = (t) => P.l + (t / tNow) * pw, Y = (n) => P.t + ph - (n / N) * ph;
  ctx.font = "10px " + getComputedStyle(document.body).getPropertyValue("--mono");
  ctx.strokeStyle = "#1c1f29"; ctx.fillStyle = "#7b8394"; ctx.lineWidth = 1; ctx.textAlign = "right"; ctx.textBaseline = "middle";
  for (const v of [0, N / 2, N]) {
    const y = Math.round(Y(v)) + 0.5;
    ctx.beginPath(); ctx.moveTo(P.l, y); ctx.lineTo(w - P.r, y); ctx.stroke();
    ctx.fillText(String(v), P.l - 5, y);
  }
  ctx.textBaseline = "alphabetic"; ctx.textAlign = "left"; ctx.fillText("t = 0", P.l, h - 4);
  ctx.textAlign = "right"; ctx.fillText("t = " + list[0].t, w - P.r, h - 4);
  const all = list.map(series);
  list.forEach((s, q) => {
    const H = all[q];
    ctx.beginPath(); ctx.moveTo(X(H[0][0]), Y(H[0][1]));
    for (let k = 1; k < H.length; k++) { ctx.lineTo(X(H[k][0]), Y(H[k - 1][1])); ctx.lineTo(X(H[k][0]), Y(H[k][1])); }
    ctx.strokeStyle = COL[s.mode]; ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.stroke();
    if (list.length === 1) {
      ctx.lineTo(X(H[H.length - 1][0]), Y(0)); ctx.lineTo(X(H[0][0]), Y(0)); ctx.closePath();
      ctx.globalAlpha = 0.12; ctx.fillStyle = COL[s.mode]; ctx.fill(); ctx.globalAlpha = 1;
    }
  });
  if (hoverX !== null && tipEl) {
    const t = clamp(Math.round(((hoverX - P.l) / pw) * tNow), 0, list[0].t), px = X(t);
    ctx.strokeStyle = "#7b8394"; ctx.beginPath(); ctx.moveTo(Math.round(px) + 0.5, P.t); ctx.lineTo(Math.round(px) + 0.5, Y(0)); ctx.stroke();
    const parts = list.map((s, q) => {
      const n = countAt(all[q], t);
      ctx.fillStyle = COL[s.mode]; ctx.beginPath(); ctx.arc(px, Y(n), 4, 0, Math.PI * 2); ctx.fill();
      return (list.length > 1 ? NAME[s.mode] + ": " : "") + n;
    });
    tipEl.textContent = "t = " + t + ": " + parts.join(", ") + " eaten";
    tipEl.style.display = "block";
    tipEl.style.left = Math.min(Math.max(px + 8, 0), w - tipEl.offsetWidth) + "px";
  } else if (tipEl) tipEl.style.display = "none";
}

const charts = [
  { canvas: $("chartA"), list: [sims[0]], tip: $("tipA"), hover: null },
  { canvas: $("chartB"), list: [sims[1]], tip: $("tipB"), hover: null },
  { canvas: $("chartC"), list: sims, tip: $("tipC"), hover: null },
];
charts.forEach((c) => {
  c.canvas.addEventListener("mousemove", (e) => { c.hover = e.clientX - c.canvas.getBoundingClientRect().left; });
  c.canvas.addEventListener("mouseleave", () => { c.hover = null; });
});

/* ---------- export the combined graph as a PNG ---------- */
$("btnExportPng").addEventListener("click", () => {
  const W = 1600, Hh = 640, pad = { l: 80, r: 30, t: 90, b: 70 };
  const c = document.createElement("canvas"); c.width = W; c.height = Hh;
  const ctx = c.getContext("2d"), mono = getComputedStyle(document.body).getPropertyValue("--mono") || "monospace";
  ctx.fillStyle = "#05060a"; ctx.fillRect(0, 0, W, Hh);
  const N = sims[0].N, t1 = Math.max(sims[0].t, 10), pw = W - pad.l - pad.r, ph = Hh - pad.t - pad.b;
  const X = (t) => pad.l + (t / t1) * pw, Y = (n) => pad.t + ph - (n / N) * ph;
  ctx.fillStyle = "#dfe3ea"; ctx.font = "bold 22px " + mono; ctx.textAlign = "left";
  ctx.fillText("Cells eaten by the designated target (N = " + N + ", same layout, seed " + sims[0].seed + ")", pad.l, 36);
  ctx.font = "16px " + mono;
  sims.forEach((s, q) => { ctx.fillStyle = COL[s.mode]; ctx.fillText("— next cell: " + NAME[s.mode] + " (" + s.nEaten + " eaten" + (s.doneAt >= 0 ? ", all at t = " + s.doneAt : "") + ")", pad.l + q * 700, 66); });
  ctx.strokeStyle = "#1c1f29"; ctx.lineWidth = 1; ctx.fillStyle = "#7b8394"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
  for (let k = 0; k <= 4; k++) { const v = (N * k) / 4, y = Math.round(Y(v)) + 0.5; ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke(); ctx.fillText(String(v), pad.l - 10, y); }
  ctx.textAlign = "center"; ctx.textBaseline = "top";
  for (let k = 0; k <= 5; k++) { const t = Math.round((t1 * k) / 5); ctx.fillText(String(t), X(t), Hh - pad.b + 10); }
  ctx.fillText("time step t", pad.l + pw / 2, Hh - pad.b + 36);
  sims.forEach((s) => {
    const H = series(s);
    ctx.beginPath(); ctx.moveTo(X(H[0][0]), Y(H[0][1]));
    for (let k = 1; k < H.length; k++) { ctx.lineTo(X(H[k][0]), Y(H[k - 1][1])); ctx.lineTo(X(H[k][0]), Y(H[k][1])); }
    ctx.strokeStyle = COL[s.mode]; ctx.lineWidth = 2.5; ctx.stroke();
  });
  c.toBlob((b) => {
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "eaten_compare_N" + N + "_t" + sims[0].t + ".png";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, "image/png");
});

/* ---------- animation loop: both runs share one clock ---------- */
function loop() {
  if (!paused) for (let k = 0; k < stepsPerFrame; k++) sims.forEach((s) => s.step());
  sims.forEach((s, q) => {
    s.draw();
    const tag = q === 0 ? "A" : "B";
    $("status" + tag).textContent = "t = " + s.t + " | " + s.nEaten + " of " + s.N + " eaten (" + (100 * s.nEaten / s.N).toFixed(1) + "%)" + (s.doneAt >= 0 ? " | all eaten at t = " + s.doneAt : "");
  });
  $("candInfo").textContent = "random run: choosing among " + sims[1].candidates.length + " Voronoi neighbours (ringed in blue)";
  charts.forEach((c) => drawChart(c.canvas, c.list, c.hover, c.tip));
  $("statusLine").textContent = "t = " + sims[0].t + " | N = " + sims[0].N + " | target v = " + sims[0].targetSpeed.toFixed(2) + ", eat radius " + sims[0].eatRadius.toFixed(2) + " | ν = " + sims[0].nu.toFixed(2) + " | layout seed " + sims[0].seed;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
