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
