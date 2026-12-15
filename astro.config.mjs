import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import tailwind from "@tailwindcss/vite";
import math from "remark-math";
import katex from "rehype-katex";

export default defineConfig({
  site: process.env.SITE_URL || "https://thecsgradstudent.blog",
  base: process.env.BASE_PATH || "/",
  redirects: { "/archive": "/posts/", "/es/archive": "/es/posts/" },
  devToolbar: { enabled: false },
  vite: { plugins: [tailwind()] },
  markdown: {
    processor: unified({ remarkPlugins: [math], rehypePlugins: [katex] }),
  },
});
