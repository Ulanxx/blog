import { expect, test } from "@playwright/test";

test("同一文章跨页面共用独立插画，专题和分类可导航", async ({ page, request }) => {
  const slug = "/blog/agent-loop-01-observation";
  await page.goto("/blog");
  const covers = await page.locator("main img").evaluateAll((items) => items.map((img) => img.getAttribute("src")));
  expect(covers.length).toBeGreaterThan(6);
  expect(new Set(covers).size).toBe(covers.length);
  const img = page.locator(`main a[href="${slug}"] img`);
  const key = await img.getAttribute("src");
  expect(key).toMatch(/^\/artwork\/[a-f0-9]{64}$/);
  const graphic = await request.get(key!);
  expect(graphic.headers()["content-type"]).toContain("image/svg+xml");
  expect(graphic.headers()["content-security-policy"]).toContain("sandbox");
  expect((await request.get("/artwork/invalid")).status()).toBe(404);

  const filters = page.getByRole("navigation", { name: "文章分类" });
  await filters.getByRole("link", { name: /工程文章/ }).click();
  await expect(img).toHaveCount(0);
  await filters.getByRole("link", { name: /实践文档/ }).click();
  await expect(img).toHaveAttribute("src", key!);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/docs");
  await page.getByRole("navigation", { name: "专题目录" }).getByRole("link", { name: /Agent 外循环实践/ }).click();
  await expect(page).toHaveURL(/#practice$/);
  await expect(img).toHaveAttribute("src", key!);
  await img.click();
  await expect(page.locator("article img.article-cover")).toHaveAttribute("src", key!);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
