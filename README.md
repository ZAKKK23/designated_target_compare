# designated_target_compare (Voronoi Topological Perception)

The two designated-target rules side by side, on the **same random layout**,
with the same parameters and one shared clock:

- left: next cell = the **closest free cell**
  ([designated_target_closest](https://github.com/ZAKKK23/designated_target_closest))
- right: next cell = **one of its Voronoi neighbours at random** among the free cells
  ([designated_target_random_neighbor](https://github.com/ZAKKK23/designated_target_random_neighbor))

Each side has its own cells-eaten graph, and a third graph overlays both runs
(*Export PNG*). Live: https://zakkk23.github.io/designated_target_compare/

![cells eaten vs time, both rules](results/eaten_vs_time.svg)

## The model

No static targets: the cells start still, uniformly at random in `[-H, H]^2`
(`H = 50`). The designated target moves at a constant 0.5 per step; any free cell
within 1 of its path is eaten and stays attached for the rest of the run.

**Attached cells follow the VTP rules of `dynamics.m`**, with neighbourhoods from
the Delaunay triangulation / Voronoi diagram of the **attached cells only** (free
cells are not agents yet and take no part):

- repulsion `r`: away from the nearest Delaunay neighbour, length `s = transition(d/L)`, `L = 1`
- homing `h`: unit vector toward the designated target, rescaled to length `1 - s`
- alignment `a = (1/6) sum_j w(u_i . u_j) u_j`, `w(x) = transition(acos(x)/pi)` (`alignTo.m`)
- direction `U1 = (r + h + nu a) / (1 + nu)`, `nu = 2.5`
- speed governor `U = tanh(l/L) U1`, `l` = distance to the boundary of the cell's own Voronoi cell along `U1`

The browser triangulation was checked against SciPy's Delaunay on 2,143 attached
cells from both rules: identical neighbour sets.

## Files

```
index.html          side-by-side page + about tab
assets/sim.js       VTP engine; new VTPSim(canvas, N, "closest" | "random-neighbor")
assets/app.js       two runs on one clock, shared controls, three graphs, PNG export
assets/style.css    styling
tools/make_graph.js node tools/make_graph.js -> results/eaten_vs_time.svg
```

No build step: `python3 -m http.server 8000`, then open `http://localhost:8000/`.
