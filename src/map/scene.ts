import { sculpture } from "./geometry";
export interface Point {
  x: number;
  y: number;
}
export interface Vertex extends Point {
  size: number;
  post: boolean;
  neighbors: number[];
  style: number;
}
const tau = Math.PI * 2;
const slope = 1 / Math.sqrt(3);

export function scene(ctx: CanvasRenderingContext2D) {
  const cache = new Map<string, HTMLCanvasElement>();
  function line(x: number, y: number, a: number, b: number) {
    ctx.moveTo(x, y);
    ctx.lineTo(a, b);
  }
  function ring(x: number, y: number, r: number) {
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * slope, 0, 0, tau);
    ctx.stroke();
  }
  function floor(
    w: number,
    h: number,
    center: Point,
    step: number,
    ink: string,
    focus: Vertex | undefined,
    t: number,
  ) {
    // Both axes advance by one projected cell. The modulo keeps work bounded at any pan distance.
    const dy = step * slope;
    // A traveling wave refracts the mesh locally, without moving hit targets.
    function bend(x: number, y: number) {
      if (!focus) return y;
      const d = Math.hypot(x - focus.x, (y - focus.y) * 1.55) / focus.size;
      return (
        y +
        focus.size * 0.13 * Math.exp(-d * d * 0.55) * Math.sin(d * 6 - t * 3)
      );
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.8;
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    for (const sign of [-1, 1]) {
      const start = (center.y - sign * center.x * slope) % (2 * dy);
      const extra = Math.ceil(w / (2 * step)) * 2 * dy;
      for (
        let y = start - extra - 2 * dy;
        y < h + extra + 2 * dy;
        y += 2 * dy
      ) {
        if (!focus) {
          line(0, y, w, y + sign * w * slope);
          continue;
        }
        ctx.moveTo(0, bend(0, y));
        for (let x = 9; x < w + 9; x += 9)
          ctx.lineTo(x, bend(x, y + sign * x * slope));
      }
    }
    ctx.stroke();
    ctx.globalAlpha = 0.32;
    const ox = center.x % (2 * step),
      oy = center.y % (2 * dy);
    for (let row = -2; row < h / dy + 2; row++) {
      for (let col = -2; col < w / step + 2; col += 2) {
        const x = ox + (col + Math.abs(row % 2)) * step,
          y = oy + row * dy;
        ctx.fillStyle = ink;
        ctx.fillRect(x - 0.8, bend(x, y) - 0.8, 1.6, 1.6);
      }
    }
    ctx.globalAlpha = 1;
    const fog = ctx.createLinearGradient(0, 0, 0, h);
    fog.addColorStop(0, "#0000");
    fog.addColorStop(0.23, "#000");
    fog.addColorStop(0.77, "#000");
    fog.addColorStop(1, "#0000");
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
  }
  return function draw(
    nodes: Vertex[],
    center: Point,
    step: number,
    active: number,
    t: number,
    dark: boolean,
    dpr: number,
  ) {
    const w = ctx.canvas.width / dpr,
      h = ctx.canvas.height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const ink = dark ? "#ffffff" : "#111111",
      paper = dark ? "#181818" : "#fafafa",
      blue = dark ? "#60acff" : "#0050ff";
    ctx.imageSmoothingQuality = "high";
    floor(w, h, center, step, ink, nodes[active], t);
    const dense = nodes.length >= 10;
    for (const [i, p] of nodes.entries()) {
      for (const index of p.neighbors) {
        const q = nodes[index],
          lit = i === active || index === active;
        ctx.save();
        ctx.strokeStyle = lit ? blue : ink;
        ctx.fillStyle = ctx.strokeStyle;
        ctx.globalAlpha = lit
          ? 0.92
          : dense
            ? active >= 0
              ? 0.14
              : 0.42
            : 0.64;
        ctx.lineWidth = lit ? 1.8 : 1.25;
        if (lit) {
          ctx.shadowColor = blue;
          ctx.shadowBlur = 7;
        }
        ctx.beginPath();
        line(p.x, p.y, q.x, q.y);
        ctx.stroke();
        for (const f of dense ? [] : [0.27, 0.73]) {
          ctx.beginPath();
          ctx.arc(p.x + (q.x - p.x) * f, p.y + (q.y - p.y) * f, 2.5, 0, tau);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    for (const [i, p] of nodes.entries()) {
      const { x, y, size: r } = p;
      if (x < -r || x > w + r || y < -r || y > h + 2 * r) continue;
      const lit = active === i,
        cy = y - r * 0.69;
      ctx.save();
      if (lit) {
        const aura = ctx.createRadialGradient(x, cy, 0, x, cy, r * 1.38);
        aura.addColorStop(0, "#006aff88");
        aura.addColorStop(0.48, "#005dff35");
        aura.addColorStop(1, "#005dff00");
        ctx.fillStyle = aura;
        ctx.fillRect(x - 1.4 * r, cy - 1.4 * r, r * 2.8, r * 2.8);
        ctx.strokeStyle = blue;
        for (let k = 0; k < 3; k++) {
          const phase = (t * 0.43 + k / 3) % 1;
          ctx.globalAlpha = 0.55 * (1 - phase);
          ring(x, y, r * (0.39 + phase * 0.92));
        }
        // Light motes rise from the field as the surface bends.
        ctx.fillStyle = blue;
        for (let k = 0; k < 34; k++) {
          const phase = (t * 0.27 + k * 0.618) % 1;
          const angle = k * 2.4 + t * 0.32;
          const span = r * (0.53 + phase * 0.6);
          ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.76;
          ctx.beginPath();
          ctx.arc(
            x + Math.cos(angle) * span,
            y + Math.sin(angle) * span * slope - phase * r * 1.25,
            0.65 + (k % 3) * 0.3,
            0,
            tau,
          );
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = paper;
      ctx.strokeStyle = lit ? blue : ink;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.35, r * 0.35 * slope, 0, 0, tau);
      ctx.fill();
      ctx.globalAlpha = 0.48;
      ctx.stroke();
      ctx.setLineDash([2, 4]);
      ring(x, y, r * 0.43);
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.15;
      ctx.fillStyle = lit ? blue : ink;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.27, r * 0.112, 0, 0, tau);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      line(x, cy, x, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, tau);
      ctx.fill();
      const key = p.style + "-" + dark;
      if (!cache.has(key)) cache.set(key, sculpture(p.style, 420, dark, false));
      const mesh = lit
        ? sculpture(
            p.style,
            Math.min(512, Math.max(220, r * dpr * 1.5)),
            dark,
            true,
            t,
          )
        : cache.get(key)!;
      if (lit) {
        ctx.shadowColor = blue;
        ctx.shadowBlur = 15;
        for (const n of [-1, 1]) {
          ctx.globalAlpha = 0.14;
          ctx.drawImage(
            mesh,
            x - r * 0.5 + n * 7,
            cy - r * 0.5 + Math.sin(t * 3) * 6,
            r,
            r,
          );
        }
        ctx.globalAlpha = 1;
      }
      ctx.drawImage(mesh, x - r * 0.5, cy - r * 0.5, r, r);
      ctx.restore();
    }
  };
}
