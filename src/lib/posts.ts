import { getCollection, type CollectionEntry } from "astro:content";
import { remark } from "remark";
import math from "remark-math";
import gfm from "remark-gfm";
import { visit, SKIP } from "unist-util-visit";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
export type Post = CollectionEntry<"posts">;
export type Lang = Post["data"]["lang"];
export const languages: Lang[] = ["en", "es"];
export const root = import.meta.env.BASE_URL.replace(/\/?$/, "/");
export const home = (l: Lang) => root + (l === "es" ? "es/" : "");
export const url = (p: Post) =>
  home(p.data.lang) + "posts/" + p.data.path + "/";
export const date = (d: Date, l: Lang) =>
  d.toLocaleDateString(l === "es" ? "es-MX" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
export async function posts() {
  const list = (
    await getCollection(
      "posts",
      (p) =>
        p.data.status === "published" ||
        (p.data.status === "example" &&
          (import.meta.env.DEV || import.meta.env.EXAMPLES === "1")),
    )
  ).sort((a, b) => +b.data.date - +a.data.date);
  for (const p of list) {
    const matches = list.filter((q) => q.data.pair === p.data.pair);
    if (
      list.some((q) => q !== p && url(q) === url(p)) ||
      matches.some((q) => q !== p && p.data.lang === q.data.lang)
    )
      throw Error("Duplicate post: " + p.id);
    if (p.data.sourceHash) {
      const source = matches.find((q) => q !== p);
      if (
        !source?.filePath ||
        createHash("sha256")
          .update(await readFile(source.filePath))
          .digest("hex") !== p.data.sourceHash
      )
        console.warn("Review outdated translation: " + p.id);
    }
  }
  return list;
}
export function edition(list: Post[], l: Lang) {
  return list.filter(
    (p) =>
      p.data.lang === l ||
      !list.some((q) => q.data.pair === p.data.pair && q.data.lang === l),
  );
}
export function minutes(p: Post) {
  if (p.data.minutes) return p.data.minutes;
  const tree = remark()
    .use(math)
    .use(gfm)
    .parse(p.body || "");
  const seg = new Intl.Segmenter(p.data.lang, { granularity: "word" });
  let count = 0,
    code = 0;
  visit(tree, (n) => {
    if (n.type === "footnoteDefinition") return SKIP;
    if (n.type === "code") code += n.value.split("\n").length;
    if (n.type === "text")
      for (const part of seg.segment(n.value)) if (part.isWordLike) count++;
  });
  if (code > 20) console.warn("Consider a reading time override: " + p.id);
  return Math.max(1, Math.ceil(count / 220));
}
