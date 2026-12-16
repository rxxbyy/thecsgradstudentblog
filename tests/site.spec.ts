import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
for (const width of [320, 390, 768, 1440]) {
  test("responsive reading " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    for (const path of [
      "/",
      "/es/",
      "/posts/",
      "/es/posts/",
      "/es/about/",
      "/posts/welcome/",
      "/es/posts/grafo/",
    ]) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        path,
      ).toBeLessThanOrEqual(width);
      if (width === 390) {
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(
          violations.map((v) => [path, v.id, v.nodes.map((n) => n.target)]),
        ).toEqual([]);
      }
    }
  });
}
test("themes, language and reading controls", async ({ browser }) => {
  const page = await browser.newPage({
    locale: "es-MX",
    viewport: { width: 390, height: 650 },
  });
  await page.goto("/posts/graph/");
  await expect(page.locator("#suggest, .byline a")).toHaveCount(0);
  await page.locator('[aria-label="Theme"]').click();
  await page.getByText("Dark", { exact: true }).click();
  await page.locator('[aria-label="EN · Language"]').click();
  await page.locator('header a[lang="es"]').click();
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.locator(".reader summary").click();
  await page.getByText("Grande").click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-size", "large");
  await expect(page.locator(".katex-display")).toBeVisible();
  await page.evaluate(() => {
    document.documentElement.requestFullscreen = () => Promise.reject();
    window.scrollTo(0, 500);
  });
  const pos = () =>
    page
      .locator(".prose h2")
      .nth(1)
      .evaluate((el) => el.getBoundingClientRect().top);
  const before = await pos();
  await page.locator("#focus").click();
  expect(Math.abs((await pos()) - before)).toBeLessThan(3);
  await page.locator("#full").click();
  await expect(page.locator("header")).toBeHidden();
  await page.locator("#focus").click();
  await expect(page.locator("header")).toBeVisible();
});
test("core content without scripts", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto("/");
  await page.locator(".entry").first().click();
  await expect(page.locator(".prose")).toBeVisible();
  await page.locator('[aria-label="EN · Language"]').click();
  await page.locator('header a[lang="es"]').click();
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
});

test("minimal layout and one language menu per edition", async ({ page }) => {
  for (const path of [
    "/",
    "/es/",
    "/posts/welcome/",
    "/es/posts/bienvenida/",
  ]) {
    await page.goto(path);
    await expect(
      page.locator(".brand,.hero,main img,.entry svg,#suggest,.byline a"),
    ).toHaveCount(0);
    await expect(page.locator("header a[lang=es]")).toHaveCount(1);
    expect(
      await page
        .locator("body *")
        .evaluateAll((els) =>
          els
            .filter((el) => getComputedStyle(el).fontStyle !== "normal")
            .map((el) => el.tagName),
        ),
    ).toEqual([]);
    await expect(page.locator("footer")).toContainText(
      "© 2026 thecsgradstudent",
    );
    const es = path.startsWith("/es/");
    await expect(
      page
        .getByRole("navigation")
        .getByRole("link", { name: es ? "Publicaciones" : "Posts" }),
    ).toHaveAttribute("href", es ? "/es/posts/" : "/posts/");
  }
});
test("old archive bookmarks open the posts index", async ({ page }) => {
  for (const base of ["/", "/es/"]) {
    await page.goto(base + "archive/");
    await expect(page).toHaveURL(new URL(base + "posts/", page.url()).href);
    await expect(page.locator(".entry").first()).toBeVisible();
  }
});

test("welcome posts link to local About pages with social profiles", async ({
  page,
}) => {
  for (const [base, slug] of [
    ["/", "welcome"],
    ["/es/", "bienvenida"],
  ]) {
    await page.goto(base + "posts/" + slug + "/");
    await page.locator(".prose a").first().click();
    await expect(page).toHaveURL(new URL(base + "about/", page.url()).href);
    for (const [name, url] of [
      ["Instagram", "https://www.instagram.com/mangolito.21/"],
      ["LinkedIn", "https://www.linkedin.com/in/manuel21/"],
      ["GitHub", "https://github.com/rxxbyy"],
    ]) {
      await expect(page.getByRole("link", { name })).toHaveAttribute(
        "href",
        url,
      );
    }
  }
});

test("the map previews a passage and opens it in the original post", async ({
  page,
}) => {
  await page.goto("/");
  const node = page.getByRole("link", {
    name: "Computer science",
    exact: true,
  });
  await node.hover();
  await expect(node).toHaveAttribute("data-active", "");
  const preview = page.locator(".peek:visible");
  await expect(preview).toContainText("The purpose of this blog");
  await preview.getByRole("link").click();
  await expect(page).toHaveURL(/posts\/welcome\/#passage-1$/);
  await expect(page.locator("#passage-1")).toContainText(
    "The purpose of this blog",
  );
});
test("pan, zoom, reset and switch to the static list", async ({ page }) => {
  await page.goto("/");
  const first = page.locator(".vertex").first();
  const pos = () => first.evaluate((el) => el.style.transform);
  await expect(first).toBeVisible();
  const initial = await pos();
  await page.mouse.move(100, 260);
  await page.mouse.down();
  await page.mouse.move(160, 310, { steps: 4 });
  await page.mouse.up();
  expect(await pos()).not.toBe(initial);
  await page.getByRole("button", { name: "Recenter map" }).click();
  expect(await pos()).toBe(initial);
  await page.getByRole("button", { name: "Zoom in" }).click();
  expect(await pos()).not.toBe(initial);
  await first.focus();
  await expect(page.locator(".peek:visible")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.locator(".peek:visible")).toHaveCount(0);
  await page.getByRole("button", { name: "List view" }).click();
  await expect(page.locator(".recent")).toBeVisible();
  await expect(page.locator(".recent .view-switch")).toHaveText("Map view");
  await expect(page.getByText("All posts", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Map view" }).click();
  await expect(first).toBeVisible();
});
test("touch previews in Spanish before following a link", async ({
  browser,
}) => {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 375, height: 740 },
  });
  await page.goto("/es/");
  await page
    .getByRole("link", { name: "Inteligencia artificial", exact: true })
    .tap();
  const preview = page.locator(".peek:visible");
  await expect(preview).toContainText("No estaré usando IA");
  await preview.getByRole("link").tap();
  await expect(page).toHaveURL(/es\/posts\/bienvenida\/#passage-1$/);
});

test("the left outline tracks scrolling in both directions", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 620 });
  await page.goto("/posts/graph/");
  const nav = page.getByRole("navigation", { name: "On this page" });
  const active = nav.locator('[aria-current="location"]');
  await expect(active).toHaveText("A tiny graph");
  await page
    .locator(".prose h2")
    .nth(1)
    .evaluate((el) => el.scrollIntoView());
  await expect(active).toHaveText("Follow the queue");
  await expect(nav).toBeInViewport();
  await nav.getByText("Count the work").click();
  await expect(active).toHaveText("Count the work");
  await page.evaluate(() => scrollTo(0, 0));
  await expect(active).toHaveText("A tiny graph");
  await page.goto("/posts/welcome/");
  await expect(nav).toHaveCount(0);
});

test("mobile section picker jumps to a heading and closes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 680 });
  await page.goto("/es/posts/grafo/");
  const nav = page.getByRole("navigation", { name: "En esta publicación" });
  const toggle = nav.getByRole("button");
  await toggle.click();
  await nav.getByRole("link", { name: "Seguir la cola" }).click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toHaveText("Seguir la cola");
  await expect(page.locator(".prose h2").nth(1)).toBeInViewport();
});
