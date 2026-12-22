import { expect, test } from "@playwright/test";

test("手机上按节目查错，切换索引后从实验进入连载", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/docs/replay");
  const lab = page.locator("#lab");
  await expect(lab.getByText("片头重复", { exact: true })).toBeVisible();
  await lab.getByRole("button", { name: /第 11 期/ }).click();
  await expect(lab.getByText("漏加片头", { exact: true })).toBeVisible();
  await lab.getByRole("button", { name: "误用全量库" }).click();
  await expect(lab.getByText("恰好一段", { exact: true })).toBeVisible();
  await expect(page.locator("main ol a")).toHaveCount(6);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.locator("main ol a").first().click();
  await expect(page.locator(".mermaid-wrapper svg")).toBeVisible();
  await page.locator(".adjacent a").first().click();
  await expect(page).toHaveURL(/replay-02-tools$/);
  await page.getByRole("link", { name: "Agent 回放专题" }).click();
  await expect(page).toHaveURL(/docs\/replay$/);
});
