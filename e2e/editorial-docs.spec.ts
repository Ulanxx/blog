import { expect, test } from "@playwright/test";

test("定时新增文档可从文档页打开，并出现在搜索与订阅源", async ({ page, request }) => {
  await page.goto("/docs");
  await page.getByRole("link", { name: /回放隔离验证/ }).click();
  await expect(page).toHaveURL(/\/blog\/guide-2025-01-08$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("回放隔离验证");
  const library = await (await request.get("/api/library")).json();
  expect(library.items.some((item: { href: string }) => item.href === "/blog/guide-2025-01-08")).toBe(true);
  for (const path of ["/feed.xml", "/sitemap.xml"]) {
    expect(await (await request.get(path)).text()).toContain("/blog/guide-2025-01-08");
  }
});

test("外循环深读展示流程图，手机页面无横向溢出", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/blog/outer-loop-prioritization");
  await expect(page.locator(".mermaid-wrapper svg")).toBeVisible();
  await expect(page.getByText("图表渲染失败")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
