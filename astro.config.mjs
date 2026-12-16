import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import tailwind from "@tailwindcss/vite";
import math from "remark-math";
import katex from "rehype-katex";

// Stable paragraph links for the map's writing excerpts.
function paragraphLinks() {
  return (tree) => {
    let index = 0;
    for (const node of tree.children) {
      if (node.type === "element" && node.tagName === "p") {
        node.properties.id ??= "passage-" + ++index;
      }
    }
  };
}

export default defineConfig({
  site: process.env.SITE_URL || "https://thecsgradstudent.blog",
  base: process.env.BASE_PATH || "/",
  redirects: { "/archive": "/posts/", "/es/archive": "/es/posts/" },
  devToolbar: { enabled: false },
  vite: { plugins: [tailwind()] },
  markdown: {
    processor: unified({
      remarkPlugins: [math],
      rehypePlugins: [katex, paragraphLinks],
    }),
  },
});
