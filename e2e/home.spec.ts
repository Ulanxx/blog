// 共享数据库包直接发布 TypeScript 源码。
import "tsx/cjs";
import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";
import { createConnection, Types } from "mongoose";

import { reportOperationalFailure } from "@/app/lib/operations-service";
import { createLearner } from "./learner";
import { hashOpaqueToken } from "@/modules/identity/credentials";

const e2eOrigin = "http://127.0.0.1:3210";

test("renders the runnable project skeleton", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
  expect(response?.headers()["x-frame-options"]).toBe("DENY");
  expect(response?.headers()["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: /.+/,
    }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "阅读本期" })).toBeVisible();
  await expect(page.getByText(/全部内容永久免费/)).toBeVisible();
  await expect(page.locator('a[href="/pricing"]')).toHaveCount(0);
});

test("exposes a shallow health endpoint without a database", async ({
  request,
}) => {
  const response = await request.get("/api/health");

  expect(response.ok()).toBe(true);
  await expect(response.json()).resolves.toMatchObject({
    status: "ok",
    version: "0.1.0",
    database: {
      status: "not_checked",
    },
  });

  expect((await request.get("/api/admin/operations/summary")).status()).toBe(
    403,
  );
  expect((await request.get("/api/admin/export")).status()).toBe(403);
});

test("shows operational metrics, failure queue and protected data export", async ({
  page,
}) => {
  const adminLogin = await page.request.post("/api/auth/login", {
    headers: { Origin: e2eOrigin },
    data: {
      email: "admin@example.com",
      password: "local-demo-admin-password-2026",
    },
  });
  expect(adminLogin.ok()).toBe(true);

  const database = await createConnection(
    process.env.MONGODB_URI ??
      "mongodb://127.0.0.1:27017/muzhi_knowledge",
  ).asPromise();
  const suffix = Date.now().toString(36);
  const failureId = await reportOperationalFailure({
    category: "storage",
    severity: "error",
    code: "E2E_STORAGE_FAILURE",
    summary: "E2E 虚构存储故障",
    error: "仅用于验证管理员故障队列。",
    provider: "local",
    sourceType: "test",
    sourceId: suffix,
  });
  expect(failureId).not.toBeNull();
  const repeatedFailureId = await reportOperationalFailure({
    category: "storage",
    severity: "error",
    code: "E2E_STORAGE_FAILURE",
    summary: "E2E 虚构存储故障",
    error: "重复发生时应聚合到同一条记录。",
    provider: "local",
    sourceType: "test",
    sourceId: suffix,
  });
  expect(repeatedFailureId).toBe(failureId);
  expect(
    await database.collection("operationfailures").countDocuments({
      _id: new Types.ObjectId(failureId!),
      occurrenceCount: 2,
    }),
  ).toBe(1);

  await page.goto("/admin");
  await expect(
    page.getByRole("heading", { name: "运营与故障总览" }),
  ).toBeVisible();
  await expect(page.getByText("E2E 虚构存储故障")).toBeVisible();

  const summary = await page.request.get("/api/admin/operations/summary");
  expect(summary.ok()).toBe(true);
  await expect(summary.json()).resolves.toMatchObject({
    metrics: {
      users: expect.any(Number),
      courses: expect.any(Number),
      openFailures: expect.any(Number),
    },
  });

  const exported = await page.request.get("/api/admin/export");
  expect(exported.ok()).toBe(true);
  expect(exported.headers()["content-disposition"]).toContain(
    "blog-admin-export",
  );
  const exportBody = await exported.text();
  expect(exportBody).toContain('"schemaVersion": "1"');
  expect(exportBody).not.toContain("passwordHash");
  expect(exportBody).not.toContain("tokenHash");

  const resolve = await page.request.post(
    `/api/admin/operations/failures/${failureId}/resolve`,
    {
      headers: { Origin: e2eOrigin },
      data: { note: "E2E 已确认恢复" },
    },
  );
  expect(resolve.ok()).toBe(true);
  expect(
    await database.collection("operationfailures").countDocuments({
      _id: new Types.ObjectId(failureId!),
      status: "resolved",
    }),
  ).toBe(1);
  await database.collection("operationfailures").deleteOne({
    _id: new Types.ObjectId(failureId!),
  });
  await database.close();
});

test("plays a public local MP4 and downloads its material", async ({
  page,
}) => {
  await page.goto("/courses");
  await page.getByRole("link", { name: /从一节公开课开始/ }).click();

  const video = page.locator("video");
  await expect(video).toBeVisible();
  const source = await video.getAttribute("src");
  expect(source).toMatch(/^\/api\/media\/[a-f0-9]{24}\/stream$/);

  const rangeResponse = await page.request.get(source!, {
    headers: { Range: "bytes=0-1023" },
  });
  expect(rangeResponse.status()).toBe(206);
  expect(rangeResponse.headers()["content-range"]).toMatch(
    /^bytes 0-1023\/\d+$/,
  );

  const material = page.getByRole("link", { name: "Demo 课程说明" });
  const materialUrl = await material.getAttribute("href");
  const materialResponse = await page.request.get(materialUrl!);
  expect(materialResponse.ok()).toBe(true);
  expect(materialResponse.headers()["content-disposition"]).toContain(
    "attachment",
  );
});

test("allows the controlled admin account to open the course backend", async ({
  page,
}) => {
  const adminLogin = await page.request.post("/api/auth/login", {
    headers: { Origin: e2eOrigin },
    data: {
      email: "admin@example.com",
      password: "local-demo-admin-password-2026",
    },
  });
  expect(adminLogin.ok()).toBe(true);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "退出" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "主导航" }).getByRole("link"))
    .toHaveText(["首页", "专题", "AI 每日精选", "博客", "文档", "书签"]);
  await page.goto("/admin");
  await expect(
    page.getByRole("heading", { name: "课程交付后台" }),
  ).toBeVisible();
  await expect(
    page.locator("p").filter({ hasText: "从一节公开课开始" }),
  ).toBeVisible();

  const suffix = Date.now().toString(36);
  const seriesResponse = await page.request.post("/api/admin/series", {
    headers: { Origin: e2eOrigin },
    data: {
      title: `E2E 系列 ${suffix}`,
      slug: `e2e-series-${suffix}`,
      description: "浏览器测试创建的虚构系列。",
      accessLevel: "public",
    },
  });
  expect(seriesResponse.status()).toBe(201);
  const series = (await seriesResponse.json()) as {
    series: { id: string };
  };

  const courseResponse = await page.request.post("/api/admin/courses", {
    headers: { Origin: e2eOrigin },
    data: {
      seriesId: series.series.id,
      title: `E2E 课时 ${suffix}`,
      slug: `e2e-course-${suffix}`,
      summary: "验证上传、绑定和发布校验。",
      accessLevel: "public",
      position: 0,
    },
  });
  expect(courseResponse.status()).toBe(201);
  const course = (await courseResponse.json()) as {
    course: { id: string };
  };

  const video = await readFile("uploads/demo/public-introduction.mp4");
  const uploadTicket = await page.request.post(
    "/api/admin/media/upload-ticket",
    {
      headers: { Origin: e2eOrigin },
      data: {
        kind: "video",
        originalName: `e2e-${suffix}.mp4`,
        mimeType: "video/mp4",
        size: video.byteLength,
      },
    },
  );
  expect(uploadTicket.ok()).toBe(true);
  await expect(uploadTicket.json()).resolves.toMatchObject({ mode: "proxy" });

  const mediaResponse = await page.request.post("/api/admin/media", {
    headers: { Origin: e2eOrigin },
    multipart: {
      kind: "video",
      file: {
        name: `e2e-${suffix}.mp4`,
        mimeType: "video/mp4",
        buffer: video,
      },
    },
  });
  expect(mediaResponse.status()).toBe(201);
  const media = (await mediaResponse.json()) as {
    asset: { id: string };
  };

  const attachResponse = await page.request.patch(
    `/api/admin/courses/${course.course.id}`,
    {
      headers: { Origin: e2eOrigin },
      data: { videoAssetId: media.asset.id },
    },
  );
  expect(attachResponse.ok()).toBe(true);

  const publishResponse = await page.request.post(
    `/api/admin/courses/${course.course.id}/publish`,
    { headers: { Origin: e2eOrigin } },
  );
  expect(publishResponse.ok()).toBe(true);

  await page.goto(`/learn/${course.course.id}`);
  await expect(page.locator("video")).toBeVisible();
});

test("enforces verified identity, open course access and password rotation", async ({
  page,
}) => {
  const suffix = `${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
  const email = `learner-${suffix}@example.com`;
  const password = "learner-password-2026";
  const newPassword = "learner-password-2027";
  const resetPassword = "learner-password-2028";

  const adminLogin = await page.request.post("/api/auth/login", {
    headers: { Origin: e2eOrigin },
    data: {
      email: "admin@example.com",
      password: "local-demo-admin-password-2026",
    },
  });
  expect(adminLogin.ok()).toBe(true);
  await page.goto("/admin");

  const seriesResponse = await page.request.post("/api/admin/series", {
    headers: { Origin: e2eOrigin },
    data: {
      title: `受控系列 ${suffix}`,
      slug: `protected-series-${suffix}`,
      description: "验证发布后游客可播放视频。",
      accessLevel: "course",
    },
  });
  expect(seriesResponse.status()).toBe(201);
  const series = (await seriesResponse.json()) as {
    series: { id: string };
  };

  const courseResponse = await page.request.post("/api/admin/courses", {
    headers: { Origin: e2eOrigin },
    data: {
      seriesId: series.series.id,
      title: `受控课时 ${suffix}`,
      slug: `protected-course-${suffix}`,
      summary: "历史访问等级不限制学习。",
      accessLevel: "course",
      position: 0,
    },
  });
  expect(courseResponse.status()).toBe(201);
  const course = (await courseResponse.json()) as {
    course: { id: string };
  };

  const video = await readFile("uploads/demo/public-introduction.mp4");
  const mediaResponse = await page.request.post("/api/admin/media", {
    headers: { Origin: e2eOrigin },
    multipart: {
      kind: "video",
      file: {
        name: `protected-${suffix}.mp4`,
        mimeType: "video/mp4",
        buffer: video,
      },
    },
  });
  expect(mediaResponse.status()).toBe(201);
  const media = (await mediaResponse.json()) as {
    asset: { id: string };
  };

  expect(
    (
      await page.request.patch(`/api/admin/courses/${course.course.id}`, {
        headers: { Origin: e2eOrigin },
        data: { videoAssetId: media.asset.id },
      })
    ).ok(),
  ).toBe(true);
  expect(
    (
      await page.request.post(
        `/api/admin/courses/${course.course.id}/publish`,
        { headers: { Origin: e2eOrigin } },
      )
    ).ok(),
  ).toBe(true);
  expect(
    (
      await page.request.post("/api/auth/logout", {
        headers: { Origin: e2eOrigin },
      })
    ).ok(),
  ).toBe(true);

  await page.goto(`/learn/${course.course.id}`);
  await expect(page.locator("video")).toBeVisible();
  expect((await page.request.get(`/api/media/${media.asset.id}/stream`, {
    headers: { Range: "bytes=0-1023" },
  })).status()).toBe(206);

  const injectedRole = await page.request.post("/api/auth/register", {
    headers: { Origin: e2eOrigin },
    data: {
      name: "Injected Admin",
      email: `injected-${email}`,
      password,
      role: "admin",
    },
  });
  expect(injectedRole.status()).toBe(410);
  const database = await createConnection(
    process.env.MONGODB_URI ??
      "mongodb://127.0.0.1:27017/muzhi_knowledge",
  ).asPromise();
  const userId = await createLearner(database, email, password);

  const unverifiedLogin = await page.request.post("/api/auth/login", {
    headers: { Origin: e2eOrigin },
    data: { email, password },
  });
  expect(unverifiedLogin.status()).toBe(403);

  const e2eSecret =
    process.env.AUTH_SECRET ??
    "playwright-local-secret-value-with-more-than-32-characters";
  const identityTokens = database.collection("identitytokens");
  const verificationToken = `verification-${suffix}-token-value`;
  await identityTokens.insertOne({
    userId,
    purpose: "verify_email",
    tokenHash: hashOpaqueToken(verificationToken, e2eSecret),
    expiresAt: new Date(Date.now() + 60 * 60 * 1_000),
    usedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  expect(
    (
      await page.request.post("/api/auth/verify-email", {
        headers: { Origin: e2eOrigin },
        data: { token: verificationToken },
      })
    ).ok(),
  ).toBe(true);
  expect(
    (
      await page.request.post("/api/auth/verify-email", {
        headers: { Origin: e2eOrigin },
        data: { token: verificationToken },
      })
    ).status(),
  ).toBe(400);

  // 站内登录页会跳转到外部 SSO，测试账号只提交给本地接口。
  const login = await page.request.post("/api/auth/login", {
    headers: { Origin: e2eOrigin },
    data: { email, password },
  });
  expect(login.ok()).toBe(true);

  await page.goto(`/learn/${course.course.id}`);
  await expect(page.locator("video")).toBeVisible();
  expect(
    (
      await page.request.get(
        `/api/media/${media.asset.id}/stream`,
        { headers: { Range: "bytes=0-1023" } },
      )
    ).status(),
  ).toBe(206);

  const changed = await page.request.post("/api/auth/change-password", {
    headers: { Origin: e2eOrigin },
    data: {
      currentPassword: password,
      newPassword,
    },
  });
  expect(changed.ok()).toBe(true);
  await page.request.post("/api/auth/logout", {
    headers: { Origin: e2eOrigin },
  });
  expect(
    (
      await page.request.post("/api/auth/login", {
        headers: { Origin: e2eOrigin },
        data: { email, password },
      })
    ).status(),
  ).toBe(401);
  expect(
    (
      await page.request.post("/api/auth/login", {
        headers: { Origin: e2eOrigin },
        data: { email, password: newPassword },
      })
    ).ok(),
  ).toBe(true);

  const resetToken = `password-reset-${suffix}-token-value`;
  await identityTokens.insertOne({
    userId,
    purpose: "reset_password",
    tokenHash: hashOpaqueToken(resetToken, e2eSecret),
    expiresAt: new Date(Date.now() + 60 * 60 * 1_000),
    usedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  expect(
    (
      await page.request.post("/api/auth/reset-password", {
        headers: { Origin: e2eOrigin },
        data: { token: resetToken, password: resetPassword },
      })
    ).ok(),
  ).toBe(true);
  expect(
    (
      await page.request.post("/api/auth/reset-password", {
        headers: { Origin: e2eOrigin },
        data: { token: resetToken, password: "another-password-2029" },
      })
    ).status(),
  ).toBe(400);
  await page.request.post("/api/auth/logout", {
    headers: { Origin: e2eOrigin },
  });
  expect(
    (
      await page.request.post("/api/auth/login", {
        headers: { Origin: e2eOrigin },
        data: { email, password: newPassword },
      })
    ).status(),
  ).toBe(401);
  expect(
    (
      await page.request.post("/api/auth/login", {
        headers: { Origin: e2eOrigin },
        data: { email, password: resetPassword },
      })
    ).ok(),
  ).toBe(true);

  await database.close();
});

test("retired checkout and order endpoints stay closed", async ({ request }) => {
  for (const path of ["/pricing", "/account/orders", "/redeem"]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    expect(response.headers().location).toMatch(/\/docs$/);
  }
  for (const path of ["/api/products", "/api/orders", "/api/orders/123", "/api/admin/orders"]) {
    expect((await request.get(path)).status()).toBe(410);
  }
  for (const path of [
    "/api/checkout", "/api/payments/mock/123/confirm",
    "/api/payments/webhooks/xorpay", "/api/admin/orders/123/confirm",
    "/api/admin/orders/123/retry", "/api/entitlements/redeem",
  ]) {
    expect((await request.post(path)).status()).toBe(410);
  }
});

test("search opens published articles and works on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "搜索全站" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox").fill("任务断了");
  await dialog.getByRole("link", { name: /任务断了/ }).click();
  await expect(page).toHaveURL(/blog\/agent-resume$/);
  await expect(page.getByText("本文目录").first()).toBeVisible();
  await page.keyboard.press("Control+k");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("textbox").fill("没有匹配条目_test_12345");
  await expect(dialog.getByText(/没有匹配的内容/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
});

test("按主题保存原文，重载后可编辑和移除个人书签", async ({ page }) => {
  await page.goto("/bookmarks");
  await page.getByRole("button", { name: "语音技术", exact: true }).click();
  await expect(page.locator(".bookmark-row").first()).toContainText("语音技术");
  await page.getByRole("button", { name: /^添加书签 / }).first().click();
  const dialog = page.getByRole("dialog", { name: "书签分类" });
  await dialog.getByRole("textbox").fill("周末读");
  await dialog.getByRole("button", { name: "保存" }).click();
  await expect(page.getByRole("button", { name: /^编辑书签 / })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: /我的书签/ }).click();
  await page.getByRole("button", { name: "周末读" }).click();
  await page.getByRole("button", { name: /^编辑书签 / }).click();
  await dialog.getByRole("button", { name: "移除书签" }).click();
  await expect(page.getByText(/还没有收藏/)).toBeVisible();
});

test("首页插画和推荐内容不重复，窄屏翻期同步更新标题、图片和入口", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const main = page.getByRole("main");
  const covers = await main.locator("img").evaluateAll((images) => images.map((image) => image.getAttribute("src")!));
  expect(covers.length).toBeGreaterThan(1);
  expect(new Set(covers).size).toBe(covers.length);
  const links = await main.locator('a[href^="/blog/"]:not([tabindex="-1"])').evaluateAll(
    (items) => items.filter((item) => !item.closest("h1")).map((item) => item.getAttribute("href")),
  );
  expect(links.filter((href) => href?.startsWith("/blog/agent-loop-"))).toHaveLength(6);
  expect(new Set(links).size).toBe(links.length);

  const digest = page.getByRole("region", { name: "AI 每日精选" });
  const read = digest.getByRole("link", { name: "阅读本期" });
  const initial = await read.getAttribute("href");
  const next = digest.getByRole("button", { name: "下一张精选" });
  await next.click();
  await expect(read).not.toHaveAttribute("href", initial!);
  await expect(digest.locator("img")).not.toHaveAttribute("src", covers[0]);
  await expect(digest.locator("h1 a")).toHaveAttribute("href", (await read.getAttribute("href"))!);
  await expect.poll(() => digest.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await digest.getByRole("button", { name: "上一张精选" }).click();
  await expect(read).toHaveAttribute("href", initial!);
});
