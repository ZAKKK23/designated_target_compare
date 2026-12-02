// node tools/make_graph.js  ->  results/eaten_vs_time.svg
// Both rules on the same RUNS random layouts (seeds PARAMS.SEED .. PARAMS.SEED + RUNS - 1,
// default parameters, N = 400), run until every cell is eaten. Seed PARAMS.SEED is
// the page's default layout (drawn bold). The target's path does not depend on
// the attached cells, so their VTP motion is skipped here to save time.
const fs = require("fs"), path = require("path");
const { VTPSim, PARAMS } = require(path.join(__dirname, "..", "assets", "sim.js"));
const RUNS = 10, N = PARAMS.N_DEFAULT, TMAX = 100000;
const MODES = [["closest", "#e8890c", "closest free cell"], ["random-neighbor", "#1f9e88", "random Voronoi neighbour"]];

const res = {};
for (const [mode] of MODES) {
  res[mode] = [];
  for (let seed = PARAMS.SEED; seed < PARAMS.SEED + RUNS; seed++) {
    const s = new VTPSim(null, N, mode);
    s.skipDynamics = true;
    s.setup(N, seed);
    while (s.doneAt < 0 && s.t < TMAX) s.step();
    res[mode].push({ seed, H: s.history, done: s.doneAt });
    console.log(mode + " seed " + seed + ": all " + N + " eaten at t = " + s.doneAt);
  }
}
const tLast = Math.max(...MODES.map(([m]) => Math.max(...res[m].map((r) => r.done))));
const mag = 10 ** Math.floor(Math.log10(tLast / 5));
const tick = mag * [1, 2, 5, 10].find((m) => m * mag >= tLast / 5);
const tEnd = Math.ceil(tLast / tick) * tick;

const W = 900, Hh = 500, P = { l: 64, r: 24, t: 76, b: 56 }, pw = W - P.l - P.r, ph = Hh - P.t - P.b;
const X = (t) => (P.l + (t / tEnd) * pw).toFixed(0), Y = (n) => (P.t + ph - (n / N) * ph).toFixed(0);
const stair = (H, end) => {
  let d = "M" + X(H[0][0]) + "," + Y(H[0][1]);
  for (let k = 1; k < H.length; k++) d += "H" + X(H[k][0]) + "V" + Y(H[k][1]);
  return d + "H" + X(end);
};
const stats = (m) => {
  const d = res[m].map((r) => r.done);
  return Math.min(...d) + "–" + Math.max(...d) + " steps (mean " + (d.reduce((a, b) => a + b, 0) / d.length).toFixed(0) + ")";
};
let svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + " " + Hh + '" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="12">\n' +
  '<rect width="' + W + '" height="' + Hh + '" fill="#ffffff"/>\n' +
  '<text x="' + P.l + '" y="24" font-size="16" font-weight="700" fill="#1f2430">Cells eaten by the designated target: closest vs random neighbour</text>\n' +
  '<text x="' + P.l + '" y="42" fill="#5b6270">N = ' + N + ", the same " + RUNS + " random layouts for both rules, speed " + PARAMS.TARGET_SPEED + ", eat radius " + PARAMS.EAT_RADIUS + "; all eaten after:</text>\n";
MODES.forEach(([m, col, name], q) => {
  svg += '<text x="' + (P.l + q * 400) + '" y="60" fill="' + col + '" font-weight="700">' + name + ": " + stats(m) + "</text>\n";
});
for (let k = 0; k <= 4; k++) {
  const v = (N * k) / 4;
  svg += '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#e6e8ec"/><text x="' + (P.l - 8) + '" y="' + Y(v) + '" text-anchor="end" dominant-baseline="middle" fill="#5b6270">' + v + "</text>\n";
}
for (let t = 0; t <= tEnd; t += tick) svg += '<text x="' + X(t) + '" y="' + (Hh - P.b + 18) + '" text-anchor="middle" fill="#5b6270">' + t + "</text>\n";
svg += '<text x="' + (P.l + pw / 2) + '" y="' + (Hh - 12) + '" text-anchor="middle" fill="#1f2430">time step t</text>\n' +
  '<text transform="translate(16 ' + (P.t + ph / 2) + ') rotate(-90)" text-anchor="middle" fill="#1f2430">cells eaten</text>\n' +
  '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="#9aa1ad"/>\n';
for (const [m, col] of MODES) {
  res[m].forEach((r, i) => {
    svg += '<path d="' + stair(r.H, r.done) + '" fill="none" stroke="' + col + '" stroke-opacity="' + (i === 0 ? 1 : 0.3) + '" stroke-width="' + (i === 0 ? 2.2 : 1.1) + '"/>\n';
  });
}
svg += '<text x="' + (W - P.r) + '" y="' + (P.t + ph - 8) + '" text-anchor="end" fill="#5b6270">bold: seed ' + PARAMS.SEED + " (the page's default layout), faint: seeds " + (PARAMS.SEED + 1) + "–" + (PARAMS.SEED + RUNS - 1) + "</text>\n</svg>\n";
const outDir = path.join(__dirname, "..", "results");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "eaten_vs_time.svg"), svg);
console.log("wrote results/eaten_vs_time.svg");
