import { test, expect } from "@playwright/test";

test("引用案例按部署配置展示折页实验，其他专题无推广入口", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const prefix of ["/en", ""]) {
    await page.goto(prefix + "/cases/grading");
    const example = page.locator('article a[href*="utm_campaign=source_check"]');
    const origin = process.env.NEXT_PUBLIC_ZHEYE_ORIGIN;
    if (origin) {
      await expect(example).toHaveAttribute("href", new URL("/en/?utm_source=zmzai_blog&utm_medium=referral&utm_campaign=source_check", origin).href);
      await expect(example).toContainText(prefix ? "20-store" : "20 家门店");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    } else {
      await expect(example).toHaveCount(0);
    }
    await page.goto(prefix + "/cases/replay");
    await expect(example).toHaveCount(0);
  }
});

test("英文站的首页、搜索、实验、案例与语言切换", async ({ page, request }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const alternate = await page.locator('link[hreflang="zh-CN" i]').getAttribute("href");
  expect(new URL(alternate!).pathname).toBe("/");
  await page.getByRole("link", { name: "Start with a booking" }).click();
  await expect(page.locator("output")).toContainText("72");
  await page.getByRole("slider").press("ArrowRight");
  await expect(page.locator("output")).toContainText("92");
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("textbox").fill("podcast");
  await page.locator("dialog a").first().click();
  await expect(page).toHaveURL(/en\/topics\/replay$/);
  await page.getByRole("button", { name: "By wording" }).click();
  await expect(page.locator("#lab strong").first()).toContainText("36 / 36");
  await page.getByRole("button", { name: "By episode" }).click();
  await expect(page.locator("#lab strong").first()).toContainText("24 / 36");
  await page.locator('main a[href="/en/cases/replay"]').click();
  await expect(page.locator("article figure")).toContainText("2 intros");
  await expect(page.locator("article h2")).toHaveCount(4);
  await page.locator('aside a[href="#part-2"]').click();
  await expect(page.locator("#part-2")).toBeInViewport();
  await page.getByRole("link", { name: "中文" }).click();
  await expect(page).toHaveURL(/\/cases\/replay$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/cases\/replay$/);
  const feed = await (await request.get("/en/feed.xml")).text();
  expect(feed).toContain("<language>en</language>");
  expect(feed).toContain("/en/cases/replay");
  expect(feed).not.toContain("/blog/ai-daily");
  expect((await request.get("/api/library?lang=bad")).status()).toBe(400);
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/en/topics/rollout");
});

test("移动端中英文专题不溢出，发货实验可操作", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 768 });
  for (const path of ["/topics", "/en/topics", "/en/cases", "/en/cases/signals", "/en/topics/replay", "/en/topics/rollout"]) {
    await page.goto(path);
    if (path.startsWith("/en/")) expect(await page.locator("body").innerText().then(s => s.replace("中文", ""))).not.toMatch(/[\u4e00-\u9fff]/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320);
  }
  await expect(page.locator("output")).toHaveText("Stop");
  await page.getByRole("checkbox").last().check();
  await page.getByRole("checkbox").first().uncheck();
  await expect(page.locator("output")).toHaveText("Wait for evidence");
  await page.getByRole("checkbox").last().uncheck();
  await expect(page.locator("output")).toHaveText("Limited pilot");
});

test("三个新增实验可从首页进入，双语案例、配图、搜索和 RSS 对应", async ({ page, request }) => {
  await page.setViewportSize({ width: 375, height: 820 });
  const ids = ["retrieval", "memory", "grading"];
  for (const prefix of ["", "/en"]) {
    await page.goto(prefix || "/");
    const search = await (await request.get("/api/library" + (prefix ? "?lang=en" : ""))).json();
    const feed = await (await request.get(prefix + "/feed.xml")).text();
    for (const id of ids) {
      const topic = prefix + "/topics/" + id;
      const article = prefix + "/cases/" + id;
      await expect(page.locator('main a[href="' + topic + '"] svg[viewBox="0 0 600 360"]')).toHaveCount(1);
      expect(search.items.map((item: { href: string }) => item.href)).toEqual(expect.arrayContaining([topic, article]));
      expect(feed).toContain(article + "</link>");
    }
  }
  await page.locator('main a[href="/en/topics/retrieval"]').click();
  const lab = page.locator("#lab");
  await expect(lab).toContainText("Wrong promise");
  await lab.getByRole("checkbox").first().check();
  await expect(lab).toContainText("general rule still wins");
  await lab.getByRole("checkbox").last().check();
  await expect(lab.locator("output")).toHaveText("Cutoff missed");
  await page.locator('main a[href="/en/cases/retrieval"]').click();
  await expect(page.locator("article figure")).toContainText("15:30");
  await page.getByRole("link", { name: "中文" }).click();
  await expect(page).toHaveURL(/\/cases\/retrieval$/);
  await page.locator('main a[href="/cases/memory"]').click();
  await page.locator('aside a[href="/topics/memory#lab"]').click();
  await expect(lab.locator("output")).toHaveText("2 / 4");
  await lab.getByRole("radio", { name: "只在本期" }).check();
  await expect(lab.locator("output")).toHaveText("4 / 4");
  await lab.getByRole("radio", { name: "整本刊物" }).check();
  await expect(lab.locator("output")).toHaveText("3 / 4");
  await lab.getByRole("checkbox").check();
  await expect(lab.locator("output")).toHaveText("4 / 4");
  await page.locator('main a[href="/topics/grading"]').click();
  await expect(lab.locator("output")).toHaveText("4 / 10");
  await lab.getByRole("slider").first().press("ArrowRight");
  await expect(lab.locator("output")).toHaveText("1 / 10");
  await expect(lab.locator("li b")).toHaveText(["64", "1", "35"]);
  await expect(lab).toContainText("超出容量 20 条");
  for (let i = 0; i < 4; i++) await lab.getByRole("slider").last().press("ArrowRight");
  await expect(lab).toContainText("这批同时达标");
});

test("缓存脚本后中英文长文能保留服务端正文并正常接管搜索", async ({ context }) => {
  const paths = ["/en/cases/grading", "/cases/replay", "/en/cases/retrieval", "/cases/memory"];
  const warnings: string[] = [];
  await Promise.all(paths.map(async (_, index) => {
    const page = await context.newPage();
    page.on("pageerror", error => warnings.push(page.url() + " " + error.message));
    page.on("console", message => {
      if (message.type() === "error" && /hydration|hydrated|#418/i.test(message.text())) {
        warnings.push(page.url() + " " + message.text());
      }
    });
    // Watch the original node from the HTML parser, before application scripts run.
    await page.addInitScript(() => {
      const observer = new MutationObserver(records => {
        for (const record of records) for (const node of record.removedNodes) {
          if (node instanceof Element && !node.isConnected && (node.matches("article.prose") || node.querySelector("article.prose"))) {
            document.documentElement.dataset.articleReplaced = "true";
          }
        }
      });
      observer.observe(document, { childList: true, subtree: true });
    });
    for (let visit = 0; visit < 3; visit++) {
      const url = paths[(index + visit) % paths.length];
      await page.goto(url);
      await expect(page.locator("article figure")).toBeVisible();
      await page.getByRole("button", { name: url.startsWith("/en/") ? "Search" : "搜索全站" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expect(page.locator("html")).not.toHaveAttribute("data-article-replaced", "true");
    }
    await page.close();
  }));
  expect(warnings).toEqual([]);
});

test("Memory 发布文章在中英文博客之间双向切换", async ({ page, request }) => {
  const path = "/blog/memory-preview-policy";
  await page.setViewportSize({ width: 390, height: 820 });
  await page.goto(path);
  await expect(page.locator("article h1")).toContainText("用 Memory 核对两次评审");
  await expect(page.locator('article a[href="https://github.com/zmzai-cloud/memory"]')).toBeVisible();
  await expect(page.locator('article a[href="https://memory.zmzai.cloud/site/zh/docs/learn/"]')).toBeVisible();
  await expect(page.locator('article img.article-cover')).toHaveAttribute("src", "/blog-images/memory-preview-policy-zh.jpg");
  await page.getByRole("link", { name: "English", exact: true }).click();
  await expect(page).toHaveURL(new RegExp("/en" + path + "$"));
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("article h1")).toContainText("What about the PDF?");
  await expect(page.locator('article a[href="https://memory.zmzai.cloud/site/en/docs/learn/"]')).toBeVisible();
  await expect(page.locator('article h2')).toHaveCount(8);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("link", { name: "中文", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(path + "$"));
  const library = await (await request.get("/api/library?lang=en")).json();
  expect(library.items).toContainEqual(expect.objectContaining({ href: "/en" + path, kind: "Article" }));
  expect(await (await request.get("/en/feed.xml")).text()).toContain("/en" + path);
  expect((await request.get("/en/blog/missing-translation")).status()).toBe(404);
});

test.describe("Memory 英文文章的首屏正文", () => {
  test.use({ javaScriptEnabled: false });

  test("关闭脚本也可以阅读评审记录和打开来源", async ({ page }) => {
    for (const slug of ["memory-preview-policy", "memory-zheye-decisions"]) {
      await page.goto("/en/blog/" + slug);
      const body = page.locator("article .prose");
      await expect(body.locator("h2").first()).toBeVisible();
      await expect(body.locator("h2").last()).toBeVisible();
      await expect(body.locator("table").first()).toBeVisible();
      await expect(body.getByRole("link").last()).toBeVisible();
    }
  });
});
