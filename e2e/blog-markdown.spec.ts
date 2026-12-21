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

test("原理图文字不裁切，窄屏可横向查看而不是缩成小字", async ({ page }) => {
  await page.goto("/blog/agent-loop-02-evaluation");
  const diagram = page.locator(".mermaid-wrapper").nth(1);
  await expect(diagram.locator("svg")).toBeVisible();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 850 });
    const metrics = await diagram.evaluate((region) => {
      const svg = region.querySelector("svg")!;
      const labels = [...region.querySelectorAll("foreignObject")].flatMap((node) => {
        const text = node.querySelector("p");
        return text ? [{ content: text.scrollHeight, box: node.height.baseVal.value }] : [];
      });
      return { labels, svgWidth: svg.getBoundingClientRect().width, viewWidth: svg.viewBox.baseVal.width,
        documentWidth: document.documentElement.scrollWidth };
    });
    expect(metrics.labels.length).toBeGreaterThan(0);
    for (const label of metrics.labels) expect(label.content).toBeLessThanOrEqual(label.box + 1);
    expect(metrics.svgWidth).toBeGreaterThanOrEqual(Math.min(640, metrics.viewWidth) - 1);
    expect(metrics.documentWidth).toBeLessThanOrEqual(width);
    if (width === 390) {
      await diagram.focus();
      await expect(diagram).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await expect.poll(() => diagram.evaluate((region) => region.scrollLeft)).toBeGreaterThan(0);
    }
  }
});
