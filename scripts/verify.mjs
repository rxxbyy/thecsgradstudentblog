import { load } from "cheerio";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";
const base = (process.env.BASE_PATH || "/").replace(/\/?$/, "/");
const read = (path) => readFileSync(join("dist", path), "utf8");
function local(path) {
  if (!path.startsWith(base)) throw Error("Path outside site: " + path);
  return (
    decodeURIComponent(path.slice(base.length)) +
    (path.endsWith("/") ? "index.html" : "")
  );
}
let max = 0;
for (const file of readdirSync("dist", { recursive: true }).filter((f) =>
  f.endsWith(".html"),
)) {
  const $ = load(read(file));
  for (const link of $("a[href],link[href],img[src],script[src]")) {
    const ref = link.attribs.href ?? link.attribs.src;
    const target = new URL(ref, "https://local.invalid" + base + file);
    if (target.origin !== "https://local.invalid") continue;
    const dest = local(target.pathname);
    if (!existsSync(join("dist", dest)))
      throw Error(file + " broken link " + ref);
    if (
      target.hash &&
      dest.endsWith(".html") &&
      !load(read(dest))("[id]")
        .toArray()
        .some(
          (el) => el.attribs.id === decodeURIComponent(target.hash.slice(1)),
        )
    )
      throw Error(file + " missing anchor " + ref);
  }
  if ($("article").length) {
    const js = $("script")
      .toArray()
      .map((el) =>
        el.attribs.src ? read(local(el.attribs.src)) : $(el).text(),
      )
      .join("\n");
    max = Math.max(max, gzipSync(js).length);
    if (max > 5120 || js.includes("gsap"))
      throw Error("Article script budget exceeded");
  }
}
console.log(
  "Internal links verified. Largest article scripts (gzip bytes):",
  max,
);
