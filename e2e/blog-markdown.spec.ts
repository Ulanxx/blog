import { expect, test } from "@playwright/test";

test("原创文章的代码留有内边距，长行和宽表格在手机上独立滚动", async ({ page }) => {
  await page.goto("/blog/engineering-2025-01-03");
  const block = page.locator(".prose pre");
  await expect(block).toContainText("package/index.mjs");

  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 850 });
    const spacing = await block.evaluate((el) => {
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return [
        parseFloat(style.paddingLeft),
        parseFloat(style.paddingTop),
        rect.top - el.previousElementSibling!.getBoundingClientRect().bottom,
        el.nextElementSibling!.getBoundingClientRect().top - rect.bottom,
      ];
    });
    expect(Math.min(...spacing)).toBeGreaterThanOrEqual(12);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }

  for (const region of [block, page.locator(".prose .table-scroll")]) {
    expect(await region.evaluate((el) => {
      el.scrollLeft = 40;
      return el.scrollLeft;
    })).toBeGreaterThan(0);
  }
});
