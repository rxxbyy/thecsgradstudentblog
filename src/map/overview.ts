import type { Vertex } from "./scene";

// Pack a staggered lattice into the viewport, then swap positions to shorten
// the connections. Keep the ordering stable during pan and zoom.
export function overview(nodes: Vertex[], width: number, height: number) {
  const available = Math.max(280, height - 154);
  const columns = Math.max(
    2,
    Math.round(Math.sqrt((nodes.length * width) / (available * 2.5))),
  );
  const rows = Math.ceil(nodes.length / columns);
  const pitch = width / (columns + 0.6);
  const gap = available / rows;
  const points = nodes.map((_, i) => {
    const row = Math.floor(i / columns);
    const count = Math.min(columns, nodes.length - row * columns);
    return {
      x: ((i % columns) - (count - 1) / 2 + (row % 2 ? 0.25 : -0.25)) * pitch,
      y: (row - (rows - 1) / 2) * gap,
    };
  });
  const adjacent = nodes.map((n) => [...n.neighbors]);
  nodes.forEach((n, i) => n.neighbors.forEach((j) => adjacent[j].push(i)));
  function cost(i: number) {
    const a = points[i];
    return adjacent[i].reduce(
      (sum, j) => sum + Math.hypot(a.x - points[j].x, a.y - points[j].y),
      0,
    );
  }
  // Bound setup work even for a much larger collection.
  for (let pass = 0; pass < 8; pass++) {
    let changed = false;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < Math.min(i + 64, nodes.length); j++) {
        const before = cost(i) + cost(j);
        const a = points[i],
          b = points[j];
        points[i] = b;
        points[j] = a;
        if (cost(i) + cost(j) < before - 0.1) changed = true;
        else {
          points[i] = a;
          points[j] = b;
        }
      }
    }
    if (!changed) break;
  }
  return { points, pitch, gap };
}
