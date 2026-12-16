// A fixed orthographic camera along (1,1,1). The third component is depth.
type Vec = [number, number, number];
const { sin, cos, PI, sqrt } = Math,
  tau = 2 * PI;
export const iso = ([x, y, z]: Vec): Vec => [
  (x - y) / sqrt(2),
  (x + y - 2 * z) / sqrt(6),
  (x + y + z) / sqrt(3),
];
const cross = ([a, b, c]: Vec, [x, y, z]: Vec): Vec => [
  b * z - c * y,
  c * x - a * z,
  a * y - b * x,
];
const unit = (p: Vec): Vec => p.map((v) => v / (Math.hypot(...p) || 1)) as Vec;
const minus = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
type Surface = (u: number, v: number) => Vec;
function knot(t: number): Vec {
  const r = 1 + 0.41 * cos(3 * t);
  return [r * cos(2 * t + 0.34), r * sin(2 * t + 0.34), 0.58 * sin(3 * t)];
}
function tube(u: number, v: number): Vec {
  const t = u * tau,
    p = knot(t),
    tangent = unit(minus(knot(t + 0.001), knot(t - 0.001)));
  const normal = unit(cross(tangent, [0, 0, 1])),
    binormal = cross(tangent, normal);
  return p.map(
    (n, i) =>
      n + 0.33 * (normal[i] * cos(v * tau) + binormal[i] * sin(v * tau)),
  ) as Vec;
}
type Face = { corners: Vec[]; shade: number; depth: number };
function model(style: number) {
  const faces: Face[] = [];
  function patch(rows: number, cols: number, point: Surface) {
    const grid = Array.from({ length: rows + 1 }, (_, r) =>
      Array.from({ length: cols + 1 }, (_, c) => point(r / rows, c / cols)),
    );
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const a = grid[r][c],
          b = grid[r + 1][c],
          d = grid[r][c + 1];
        const normal = unit(cross(minus(b, a), minus(d, a)));
        const light = Math.abs(
          normal[0] * 0.26 - normal[1] * 0.44 + normal[2] * 0.86,
        );
        const corners = [a, b, grid[r + 1][c + 1], d];
        faces.push({
          corners,
          shade: 0.08 + 0.52 * (1 - light) ** 2,
          depth: 0,
        });
      }
  }
  switch (style) {
    case 0:
      patch(90, 14, tube);
      break;
    case 1:
      // Three exposed faces of a gridded cube.
      for (let side = 0; side < 3; side++)
        patch(9, 9, (u, v) => {
          const p = [u * 2 - 1, v * 2 - 1];
          p.splice(side, 0, 1);
          return p as Vec;
        });
      break;
    case 2:
      patch(28, 18, (u, v) => {
        const a = u * tau + 0.6 * sin(v * PI),
          b = v * PI,
          r = sin(b) * (1 + 0.08 * cos(8 * a - 5 * b));
        return [r * cos(a), r * sin(a), cos(b)];
      });
      break;
    case 3:
      for (let layer = 0; layer < 4; layer++)
        patch(9, 7, (u, v) => [
          u * 2.4 - 1.2,
          v * 2 - 1,
          layer * 0.4 - 0.6 + 0.23 * sin(tau * u + v * 2),
        ]);
      break;
    case 4:
      patch(48, 14, (u, v) => {
        const a = u * tau,
          b = v * tau,
          r = 0.92 + 0.38 * cos(b);
        return [r * cos(a), r * sin(a), 0.35 * sin(b) + 0.42 * sin(2 * a)];
      });
      break;
  }
  return faces;
}
const models = Array.from({ length: 5 }, (_, i) => model(i));
// Cache the still sculptures as transparent sprites. Only a hovered mesh is reprojected.
export function sculpture(
  style: number,
  size: number,
  dark: boolean,
  active: boolean,
  time = 0,
) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.ceil(size);
  const ctx = canvas.getContext("2d")!;
  const angle = 0.22 * sin(time),
    c = cos(angle),
    s = sin(angle);
  const vertices = new Map<Vec, Vec>();
  const faces = models[style];
  for (const face of faces) {
    let depth = 0;
    for (const p of face.corners) {
      if (!vertices.has(p)) {
        const [x, y, z] = p;
        const ripple = 0.04 * sin(4 * x + 3 * y + time * 3) * sin(time);
        vertices.set(p, iso([c * x - s * y, s * x + c * y, z + ripple]));
      }
      depth += vertices.get(p)![2];
    }
    face.depth = depth;
  }
  const all = [...vertices.values()];
  const x = all.map((p) => p[0]),
    y = all.map((p) => p[1]);
  const left = Math.min(...x),
    right = Math.max(...x),
    top = Math.min(...y),
    bottom = Math.max(...y);
  const scale = (0.96 * size) / Math.max(right - left, bottom - top);
  ctx.translate(
    size / 2 - (scale * (left + right)) / 2,
    size / 2 - (scale * (top + bottom)) / 2,
  );
  ctx.scale(scale, scale);
  ctx.lineWidth = ((style === 0 ? 0.0055 : 0.008) * size) / scale;
  ctx.lineJoin = "round";
  ctx.strokeStyle = active
    ? dark
      ? "#b3eaff"
      : "#003dff"
    : dark
      ? "#f6f6f6"
      : "#161616";
  for (const face of faces.sort((a, b) => a.depth - b.depth)) {
    const shade = Math.round(
      dark ? 18 + 105 * face.shade : 255 - 180 * face.shade,
    );
    ctx.fillStyle = active
      ? dark
        ? "#103bc4"
        : "#cce5ff"
      : "rgb(" + shade + "," + shade + "," + shade + ")";
    ctx.beginPath();
    for (const p of face.corners) {
      const [x, y] = vertices.get(p)!;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  return canvas;
}
