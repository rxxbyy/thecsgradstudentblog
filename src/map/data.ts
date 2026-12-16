import { remark } from "remark";
import math from "remark-math";
import gfm from "remark-gfm";
import { toString } from "mdast-util-to-string";
import { date, home, minutes, url, type Post, type Lang } from "../lib/posts";

export interface MapPoint {
  label: string;
  kind: "post" | "idea" | "about";
  links: {
    title: string;
    href: string;
    excerpt: string;
    meta: string;
    lang: Lang;
  }[];
  neighbors: number[];
}
function shorten(text: string) {
  const value = text.replace(/\s+/g, " ").trim();
  return value.length > 200
    ? value.slice(0, 197).replace(/\s+\S*$/, "") + "…"
    : value;
}

export function buildMap(posts: Post[], lang: Lang) {
  const es = lang === "es";
  const points: MapPoint[] = [];
  const concepts = new Map<string, number>();
  const tags = new Map<string, number>();
  for (const post of posts) {
    const { title, summary, ideas, lang: locale } = post.data;
    const paragraphs = remark()
      .use(gfm)
      .use(math)
      .parse(post.body || "")
      .children.filter((n) => n.type === "paragraph")
      .map((p) => shorten(toString(p)));
    const link = {
      title,
      lang: locale,
      href: url(post),
      excerpt: shorten(summary || paragraphs[0] || title),
      meta:
        date(post.data.date, lang) +
        " · " +
        minutes(post) +
        (es ? " min de lectura" : " min read"),
    };
    const id = points.length;
    const neighbors = new Set<number>();
    for (const tag of post.data.tags) {
      const previous = tags.get(tag);
      if (previous !== undefined) neighbors.add(previous);
      tags.set(tag, id);
    }
    points.push({
      label: title,
      kind: "post",
      links: [link],
      neighbors: [...neighbors],
    });
    for (const [label, number] of Object.entries(ideas || {})) {
      const excerpt = paragraphs[number - 1];
      if (!excerpt)
        throw Error(
          post.id + ": missing paragraph " + number + " for " + label,
        );
      const key = label.toLocaleLowerCase(locale);
      let index = concepts.get(key);
      if (index === undefined) {
        index = points.length;
        concepts.set(key, index);
        points.push({ label, kind: "idea", links: [], neighbors: [] });
      }
      points[index].neighbors.push(id);
      points[index].links.push({
        ...link,
        excerpt,
        href: link.href + "#passage-" + number,
      });
    }
    if (post.body?.includes("](../../about/)")) {
      const label = es ? "Acerca de mí" : "About me";
      let index = points.findIndex((p) => p.kind === "about");
      if (index === -1) {
        index = points.length;
        points.push({
          label,
          kind: "about",
          neighbors: [],
          links: [
            {
              title: label,
              href: home(lang) + "about/",
              lang,
              meta: "CICESE · Ensenada",
              excerpt:
                paragraphs.find((p) => /about page|Acerca de/i.test(p)) ||
                label,
            },
          ],
        });
      }
      points[index].neighbors.push(id);
    }
  }
  return points;
}
