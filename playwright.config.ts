import { defineConfig } from "@playwright/test";
export default defineConfig({
  use: { baseURL: "http://127.0.0.1:4355", reducedMotion: "reduce" },
  webServer: {
    command: "python3 -m http.server 4355 -b 127.0.0.1 -d dist",
    url: "http://127.0.0.1:4355",
    stderr: "ignore",
  },
});
