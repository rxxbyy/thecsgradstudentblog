import { overview } from "./overview";
import { scene, type Point, type Vertex } from "./scene";

const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point) => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});

// Expand outwards on a diamond lattice. The four nearest spaces frame the newest post.
function* positions() {
  yield [0, 0];
  for (let ring = 1; ; ring++) {
    for (let j = 0; j < ring; j++) {
      for (const [a, b] of [
        [-ring, -ring + 2 * j],
        [ring - 2 * j, -ring],
        [-ring + 2 * j, ring],
        [ring, ring - 2 * j],
      ]) {
        yield [(a + b) / 2, (b - a) / 2];
      }
    }
  }
}
export function mountMap(root: HTMLElement) {
  const surface = root.querySelector<HTMLElement>(".space")!;
  const canvas = surface.querySelector("canvas")!;
  const context = canvas.getContext("2d");
  if (!context) return;
  const draw = scene(context);
  const anchors = Array.from(surface.querySelectorAll("a"));
  const cards = Array.from(root.querySelectorAll<HTMLElement>(".peek"));
  const sequence = positions();
  const nodes: (Vertex & { u: number; v: number })[] = anchors.map((a, i) => {
    const [u, v] = sequence.next().value!;
    const post = a.dataset.kind === "post";
    return {
      x: 0,
      y: 0,
      u,
      v,
      size: 0,
      post,
      style: post ? (anchors.length >= 10 ? i % 5 : 0) : 1 + ((i + 3) % 4),
      neighbors:
        a.dataset.neighbors?.split(",").filter(Boolean).map(Number) || [],
    };
  });
  const dense = nodes.length >= 10;
  const zoomLimit = dense ? 5 : 2.6;
  let grid: ReturnType<typeof overview> | undefined;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const listSwitch = root.querySelector<HTMLButtonElement>(".list-switch")!;
  const mapSwitch = document.querySelector<HTMLButtonElement>(".map-switch")!;
  const zoomIn = root.querySelector<HTMLButtonElement>("[data-zoom=in]")!;
  const zoomOut = root.querySelector<HTMLButtonElement>("[data-zoom=out]")!;
  const reset = root.querySelector<HTMLButtonElement>("[data-zoom=home]")!;
  let w = 0,
    h = 0,
    dpr = 1,
    zoom = 1,
    pan = { x: 0, y: 0 },
    active = -1,
    dark = false;
  let frame = 0,
    start = 0,
    last = 0,
    timer = 0,
    locked = false;
  let center = { x: 0, y: 0 },
    cell = 0;
  const pointers = new Map<number, Point>();
  let down: Point | undefined,
    dragged = false;
  function layout() {
    const narrow = w < 640 || h > w * 0.94;
    const dx = Math.min(w * (narrow ? 0.245 : 0.264), h * 0.406, 390) * zoom;
    const dy = narrow ? Math.min(h * 0.231, 220) * zoom : dx / Math.sqrt(3);
    cell = dx / Math.max(3, Math.round(dx / zoom / 42));
    center = { x: w / 2 + pan.x, y: h * 0.54 + pan.y };
    const size = clamp(Math.min(w * 0.16, h * 0.14), 48, 112) * Math.sqrt(zoom);
    let diameter = 0;
    if (grid) {
      diameter =
        Math.min(grid.pitch * 0.38, grid.gap * 0.78, 66) * Math.sqrt(zoom);
      center.y = h * 0.5 + diameter * 0.45 + pan.y;
      cell = (34 * zoom) / Math.max(1, 2 ** Math.floor(Math.log2(zoom)));
      root.style.setProperty(
        "--title-width",
        Math.min(226, grid.pitch * zoom * 0.87) + "px",
      );
      root.classList.toggle(
        "compact",
        grid.pitch * zoom < 128 || grid.gap * zoom < 62,
      );
    }
    nodes.forEach((p, i) => {
      p.x = center.x + (p.u - p.v) * dx;
      p.y = center.y + (p.u + p.v) * dy;
      p.size = size * (p.post ? 1.38 : 1);
      if (grid) {
        p.x = center.x + grid.points[i].x * zoom;
        p.y = center.y + grid.points[i].y * zoom;
        p.size = diameter * (p.post ? 1 : 0.8);
      }
      const a = anchors[i];
      a.style.width = p.size + "px";
      a.style.height = p.size * 1.36 + "px";
      a.style.transform =
        "translate(" +
        (p.x - p.size / 2) +
        "px," +
        (p.y - p.size * 1.22) +
        "px)";
    });
    zoomIn.disabled = zoom >= zoomLimit;
    zoomOut.disabled = zoom <= 0.72;
  }
  function paint(now: number) {
    frame = 0;
    if (root.hidden) return;
    const moving = active !== -1 && !motion.matches && !document.hidden;
    if (!moving || now - last >= 32) {
      draw(
        nodes,
        center,
        cell,
        active,
        moving ? (now - start) / 1000 : 0,
        dark,
        dpr,
      );
      last = now;
    }
    if (moving) request();
  }
  function request() {
    if (!frame && cell > 0) frame = requestAnimationFrame(paint);
  }
  function update() {
    layout();
    request();
  }
  function placeCard() {
    if (active < 0) return;
    const p = nodes[active],
      card = cards[active];
    const width = card.offsetWidth,
      height = card.offsetHeight;
    const offset =
      Math.max(
        p.size * 0.55,
        anchors[active].firstElementChild!.clientWidth / 2,
      ) + 13;
    const left = p.x < w / 2 + 1 ? p.x + offset : p.x - offset - width;
    const stack = w < 640 || left < 10 || left + width > w - 10;
    card.style.left =
      clamp(stack ? (w - width) / 2 : left, 10, w - width - 10) + "px";
    const top = stack
      ? p.y > h * 0.6
        ? 12
        : h - height - 12
      : p.y - p.size * 0.5 - height * 0.5;
    card.style.top = clamp(top, 10, h - height - 10) + "px";
  }
  function select(i: number, pinned = false) {
    clearTimeout(timer);
    locked = pinned;
    if (active === i) return;
    if (active >= 0) {
      cards[active].hidden = true;
      anchors[active].removeAttribute("data-active");
    }
    active = i;
    start = performance.now();
    last = 0;
    if (i >= 0) {
      anchors[i].dataset.active = "";
      const card = cards[i];
      card.hidden = false;
      card.scrollTop = 0;
      placeCard();
      if (!motion.matches)
        card.animate(
          [
            { opacity: 0, filter: "blur(5px)", transform: "translateY(5px)" },
            { opacity: 1, filter: "blur(0)", transform: "translateY(0)" },
          ],
          { duration: 210, easing: "ease-out" },
        );
    }
    request();
  }
  function resize() {
    if (root.hidden) return;
    w = surface.clientWidth;
    h = surface.clientHeight;
    if (dense) {
      root.classList.add("dense");
      grid = overview(nodes, w, h);
    }
    dpr = Math.min(Math.max(devicePixelRatio, 1.5), 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    update();
    placeCard();
  }
  function theme() {
    dark = getComputedStyle(root).colorScheme === "dark";
    request();
  }
  function home() {
    select(-1);
    pan = { x: 0, y: 0 };
    zoom = 1;
    update();
  }
  function magnify(factor: number, anchor = center, target = anchor) {
    select(-1);
    const next = clamp(zoom * factor, 0.72, zoomLimit);
    pan.x += target.x - anchor.x + (anchor.x - center.x) * (1 - next / zoom);
    pan.y += target.y - anchor.y + (anchor.y - center.y) * (1 - next / zoom);
    zoom = next;
    update();
  }
  function toggle(on: boolean) {
    document.body.classList.toggle("mapping", on);
    root.hidden = !on;
    mapSwitch.hidden = on;
    if (on) {
      theme();
      resize();
    } else select(-1);
  }
  listSwitch.onclick = () => {
    toggle(false);
    mapSwitch.focus();
  };
  mapSwitch.onclick = () => {
    toggle(true);
    listSwitch.focus();
  };
  zoomIn.onclick = () => magnify(1.22, { x: w / 2, y: h / 2 });
  zoomOut.onclick = () => magnify(1 / 1.22, { x: w / 2, y: h / 2 });
  reset.onclick = home;
  function point(e: MouseEvent) {
    const rect = surface.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }
  surface.addEventListener(
    "wheel",
    (e) => {
      if (!e.ctrlKey && Math.abs(e.deltaY) > 0) {
        e.preventDefault();
        magnify(
          Math.exp(
            -clamp(e.deltaY * (e.deltaMode ? 18 : 1), -120, 120) * 0.002,
          ),
          point(e),
        );
      }
    },
    { passive: false },
  );
  surface.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    if (!pointers.size) {
      dragged = false;
      down = point(e);
    }
    pointers.set(e.pointerId, point(e));
    if (pointers.size > 1) dragged = true;
    if (e.target === canvas) {
      surface.setPointerCapture(e.pointerId);
      select(-1);
    }
  });
  surface.addEventListener("pointermove", (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev || !down) return;
    const pos = point(e);
    if (!dragged && distance(down, pos) < 5) return;
    dragged = true;
    surface.classList.add("dragging");
    if (!surface.hasPointerCapture(e.pointerId))
      surface.setPointerCapture(e.pointerId);
    const other = Array.from(pointers.entries()).find(
      ([id]) => id !== e.pointerId,
    )?.[1];
    if (other)
      magnify(
        distance(pos, other) / Math.max(1, distance(prev, other)),
        middle(prev, other),
        middle(pos, other),
      );
    else {
      select(-1);
      pan.x += pos.x - prev.x;
      pan.y += pos.y - prev.y;
      update();
    }
    pointers.set(e.pointerId, pos);
  });
  function release(e: PointerEvent) {
    pointers.delete(e.pointerId);
    if (!pointers.size) {
      down = undefined;
      surface.classList.remove("dragging");
    }
  }
  surface.addEventListener("pointerup", release);
  surface.addEventListener("pointercancel", release);
  surface.addEventListener("lostpointercapture", (e) => {
    if (e.target === surface) release(e);
  });
  window.addEventListener("pointerup", release);
  surface.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const delta: Record<string, [number, number]> = {
      ArrowUp: [0, 70],
      ArrowDown: [0, -70],
      ArrowLeft: [70, 0],
      ArrowRight: [-70, 0],
    };
    if (e.key === "Home") home();
    else if (e.key === "+" || e.key === "=") zoomIn.click();
    else if (e.key === "-") zoomOut.click();
    else if (delta[e.key]) {
      select(-1);
      const [x, y] = delta[e.key];
      pan.x += x;
      pan.y += y;
      update();
    } else return;
    e.preventDefault();
  });
  function leave() {
    clearTimeout(timer);
    if (!locked) timer = window.setTimeout(() => select(-1), 220);
  }
  anchors.forEach((a, i) => {
    const card = cards[i];
    a.draggable = false;
    a.onpointerenter = (e) => {
      if (e.pointerType === "mouse" && !pointers.size) select(i);
    };
    a.onpointerleave = (e) => {
      if (e.pointerType === "mouse") leave();
    };
    a.onfocus = () => {
      if (pointers.size) return;
      const p = nodes[i];
      if (p.x < 90 || p.x > w - 90 || p.y < 150 || p.y > h - 100) {
        pan.x += w / 2 - p.x;
        pan.y += h * 0.54 - p.y;
        update();
      }
      select(i);
    };
    a.onblur = (e) => {
      if (!card.contains(e.relatedTarget as Node)) select(-1);
    };
    a.onclick = (e) => {
      if (e.detail && dragged) {
        e.preventDefault();
        return;
      }
      if (
        (e as PointerEvent).pointerType === "touch" ||
        (e.detail && matchMedia("(hover:none)").matches) ||
        card.querySelectorAll("a").length > 1
      ) {
        e.preventDefault();
        select(i, true);
        if (!e.detail) card.querySelector("a")?.focus();
      }
    };
    card.onpointerenter = () => clearTimeout(timer);
    card.onpointerleave = leave;
    card.addEventListener("focusin", () => {
      clearTimeout(timer);
      locked = true;
    });
    card.addEventListener("focusout", (e) => {
      if (!card.contains(e.relatedTarget as Node)) select(-1);
    });
    card.querySelector("button")!.onclick = () => {
      select(-1);
      surface.focus({ preventScroll: true });
    };
  });
  root.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      select(-1);
      surface.focus({ preventScroll: true });
    }
  });
  new ResizeObserver(resize).observe(surface);
  new MutationObserver(theme).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", theme);
  document.addEventListener("visibilitychange", request);
  toggle(true);
}
