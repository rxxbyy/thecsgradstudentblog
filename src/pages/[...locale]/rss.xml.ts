import rss from "@astrojs/rss";
import { posts, home, url, type Lang } from "../../lib/posts";
export function getStaticPaths() {
  return [undefined, "es"].map((locale) => ({ params: { locale } }));
}
export async function GET({
  site,
  params,
}: {
  site: URL;
  params: { locale?: Lang };
}) {
  const lang = params.locale || "en";
  return rss({
    site: new URL(home(lang), site),
    title: "The CS Grad Student",
    description: lang === "es" ? "Notas desde Ensenada" : "Notes from Ensenada",
    items: (await posts())
      .filter((p) => p.data.lang === lang)
      .map((p) => ({
        title: p.data.title,
        description: p.data.summary,
        pubDate: p.data.date,
        link: new URL(url(p), site).href,
      })),
  });
}
