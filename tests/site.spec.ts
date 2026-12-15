import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
for (const width of [320, 390, 768, 1440]) {
  test("responsive reading " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    for (const path of [
      "/",
      "/es/",
      "/archive/",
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
  await expect(page.locator("#suggest")).toBeVisible();
  await page.locator('[aria-label="Theme"]').click();
  await page.getByText("Dark", { exact: true }).click();
  await page.locator("#suggest").click();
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
  await page.locator(".byline a").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
});
