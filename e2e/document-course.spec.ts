import { expect, test } from "@playwright/test";
import { createConnection, Types } from "mongoose";

import { createLearner } from "./learner";
import { hashOpaqueToken } from "@/modules/identity/credentials";

const e2eOrigin = "http://127.0.0.1:3210";
const e2eSecret =
  process.env.AUTH_SECRET ??
  "playwright-local-secret-value-with-more-than-32-characters";
const mongoUri =
  process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/muzhi_knowledge";

test("published chapters are open to guests and accounts can save progress", async ({
  page,
}) => {
  const suffix = `${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
  const email = `reader-${suffix}@example.com`;
  const password = "reader-password-2026";

  // 1. admin 建文档课
  const adminLogin = await page.request.post("/api/auth/login", {
    headers: { Origin: e2eOrigin },
    data: {
      email: "admin@example.com",
      password: "local-demo-admin-password-2026",
    },
  });
  expect(adminLogin.ok()).toBe(true);

  const seriesResponse = await page.request.post("/api/admin/series", {
    headers: { Origin: e2eOrigin },
    data: {
      title: `文档课系列 ${suffix}`,
      slug: `doc-series-${suffix}`,
      description: "验证文档课免费开放。",
      accessLevel: "course",
    },
  });
  expect(seriesResponse.status()).toBe(201);
  const series = (await seriesResponse.json()) as { series: { id: string } };

  const courseResponse = await page.request.post("/api/admin/courses", {
    headers: { Origin: e2eOrigin },
    data: {
      seriesId: series.series.id,
      title: `AI 手册 ${suffix}`,
      slug: `doc-course-${suffix}`,
      summary: "一门按章节阅读的文档课。",
      accessLevel: "course",
      contentType: "document",
      position: 0,
    },
  });
  expect(courseResponse.status()).toBe(201);
  const course = (await courseResponse.json()) as { course: { id: string } };

  // 无章节时发布应被拒绝
  expect(
    (
      await page.request.post(
        `/api/admin/courses/${course.course.id}/publish`,
        { headers: { Origin: e2eOrigin } },
      )
    ).status(),
  ).toBe(400);

  // 2. 加三章：一章试读 + 两章付费
  async function addChapter(
    title: string,
    position: number,
    isPreview: boolean,
    body: string,
  ) {
    const response = await page.request.post("/api/admin/chapters", {
      headers: { Origin: e2eOrigin },
      data: { courseId: course.course.id, title, position, body, isPreview },
    });
    expect(response.status()).toBe(201);
    return ((await response.json()) as { chapter: { id: string } }).chapter;
  }

  const previewChapter = await addChapter(
    `试读章 ${suffix}`,
    0,
    true,
    `这是试读内容 ${suffix}，任何人都能看。`,
  );
  const paidChapter1 = await addChapter(
    `付费章一 ${suffix}`,
    1,
    false,
    `付费正文一 ${suffix} 的独特密语 ALPHA-${suffix}。`,
  );
  const paidChapter2 = await addChapter(
    `付费章二 ${suffix}`,
    2,
    false,
    `付费正文二 ${suffix} 的独特密语 BETA-${suffix}。`,
  );

  expect((await page.request.get(`/api/chapters/${paidChapter1.id}`)).status()).toBe(404);

  // 有章节后发布成功（无需视频）
  expect(
    (
      await page.request.post(
        `/api/admin/courses/${course.course.id}/publish`,
        { headers: { Origin: e2eOrigin } },
      )
    ).ok(),
  ).toBe(true);
  await page.request.post("/api/auth/logout", {
    headers: { Origin: e2eOrigin },
  });

  // 模拟历史课程，游客可直接阅读所有章。
  const database = await createConnection(mongoUri).asPromise();
  const courses = database.collection("courses");
  const _id = new Types.ObjectId(course.course.id);
  expect((await courses.findOne({ _id }))?.accessLevel).toBe("public");
  await courses.updateOne({ _id }, { $set: { accessLevel: "member" } });
  for (const chapter of [previewChapter, paidChapter1, paidChapter2]) {
    const response = await page.request.get(`/api/chapters/${chapter.id}`);
    expect(response.status()).toBe(200);
    expect((await response.json()).body).toContain(suffix);
  }
  await page.goto(`/learn/${course.course.id}`);
  await expect(page.getByText(`这是试读内容 ${suffix}`)).toBeVisible();
  await page.getByRole("button", { name: /付费章一/ }).first().click();
  await expect(page.getByText(`ALPHA-${suffix}`)).toBeVisible();
  expect((await page.request.get(`/api/courses/${course.course.id}/progress`)).status()).toBe(401);

  const userId = await createLearner(database, email, password);
  const verificationToken = `verify-${suffix}`;
  await database.collection("identitytokens").insertOne({
    userId,
    purpose: "verify_email",
    tokenHash: hashOpaqueToken(verificationToken, e2eSecret),
    expiresAt: new Date(Date.now() + 60 * 60 * 1_000),
    usedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  await page.request.post("/api/auth/verify-email", {
    headers: { Origin: e2eOrigin },
    data: { token: verificationToken },
  });

  // 站内登录页会跳转到外部 SSO，测试账号只提交给本地接口。
  const login = await page.request.post("/api/auth/login", {
    headers: { Origin: e2eOrigin },
    data: { email, password },
  });
  expect(login.ok()).toBe(true);
  const unlocked = await page.request.get(`/api/chapters/${paidChapter1.id}`);
  expect(unlocked.status()).toBe(200);
  expect((await unlocked.json()).body).toContain(`ALPHA-${suffix}`);

  // 逐章进度：标记全部章节已读 → completed
  for (const chapter of [previewChapter, paidChapter1, paidChapter2]) {
    const mark = await page.request.put(
      `/api/courses/${course.course.id}/progress`,
      {
        headers: { Origin: e2eOrigin },
        data: { chapterId: chapter.id, read: true },
      },
    );
    expect(mark.ok()).toBe(true);
  }
  const progressResponse = await page.request.get(
    `/api/courses/${course.course.id}/progress`,
  );
  const progressPayload = (await progressResponse.json()) as {
    progress: { readChapterIds: string[]; completed: boolean };
  };
  expect(progressPayload.progress.readChapterIds).toHaveLength(3);
  expect(progressPayload.progress.completed).toBe(true);

  await database.close();
});
