"use client";

import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useCallback, useEffect, useMemo, useState } from "react";

interface ChapterMeta {
  chapterId: string;
  title: string;
  body: string;
}

export function DocumentReader({
  courseId,
  chapters,
  signedIn,
}: {
  courseId: string;
  chapters: ChapterMeta[];
  signedIn: boolean;
}) {
  const [activeId, setActiveId] = useState(chapters[0]?.chapterId ?? "");
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const active = useMemo(
    () => chapters.find((chapter) => chapter.chapterId === activeId),
    [chapters, activeId],
  );

  const markRead = useCallback(
    (chapterId: string) => {
      if (!signedIn || readIds.has(chapterId)) {
        return;
      }
      setReadIds((prev) => new Set(prev).add(chapterId));
      void fetch(`/api/courses/${courseId}/progress`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chapterId, read: true }),
      }).catch(() => undefined);
    },
    [courseId, readIds, signedIn],
  );

  useEffect(() => {
    if (active) markRead(active.chapterId);
  }, [active, markRead]);

  function selectChapter(id: string) {
    setActiveId(id);
    document.getElementById("chapter")?.scrollIntoView();
  }

  const activeIndex = chapters.findIndex((c) => c.chapterId === activeId);
  const previous = activeIndex > 0 ? chapters[activeIndex - 1] : null;
  const next =
    activeIndex < chapters.length - 1 ? chapters[activeIndex + 1] : null;

  return (
    <div className="reader">
      {/* 章节目录 */}
      <nav aria-label="章节目录" className="lg:sticky lg:top-24 lg:self-start">
        <p className="eyebrow text-[var(--color-muted)]">目录</p>
        <ol className="mt-4 border-t border-[var(--color-line)]">
          {chapters.map((chapter, index) => {
            const isActive = chapter.chapterId === activeId;
            const isRead = readIds.has(chapter.chapterId);
            return (
              <li key={chapter.chapterId}>
                <button
                  className={`focus-ring flex w-full items-baseline gap-3 border-b border-[var(--color-line)] px-2 py-3 text-left transition-colors ${
                    isActive
                      ? "bg-[var(--color-accent)] font-bold text-[var(--color-accent-ink)]"
                      : "hover:bg-[var(--color-surface)]"
                  }`}
                  aria-current={isActive ? "step" : undefined}
                  onClick={() => selectChapter(chapter.chapterId)}
                  type="button"
                >
                  <span className="font-mono text-xs tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="flex-1 text-sm leading-5">
                    {chapter.title}
                  </span>
                  {isRead ? (
                    <span aria-label="已读" className="text-xs">
                      ✓
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* 当前章正文 */}
      <article id="chapter">
        {active ? (
          <>
            <h2 className="text-3xl font-black tracking-[-0.02em]">
              {active.title}
            </h2>

            {active.body ? (
              <div className="prose chapter">
                <Markdown remarkPlugins={[remarkGfm]} skipHtml
                  components={{
                    table: ({ children }) => <div className="table-scroll"><table>{children}</table></div>,
                  }}>
                  {active.body}
                </Markdown>
              </div>
            ) : (
              <p className="mt-8 text-[var(--color-muted)]">这一章暂时没有内容。</p>
            )}

            {/* 上一章 / 下一章 */}
            <nav className="mt-14 grid gap-px border-t-2 border-[var(--color-rule)] pt-6 sm:grid-cols-2">
              {previous ? (
                <button
                  className="focus-ring group py-3 text-left"
                  onClick={() => selectChapter(previous.chapterId)}
                  type="button"
                >
                  <span className="eyebrow text-[var(--color-muted)]">上一章</span>
                  <span className="mt-1 block font-bold group-hover:underline">
                    {previous.title}
                  </span>
                </button>
              ) : (
                <span />
              )}
              {next ? (
                <button
                  className="focus-ring group py-3 text-left sm:text-right"
                  onClick={() => selectChapter(next.chapterId)}
                  type="button"
                >
                  <span className="eyebrow text-[var(--color-muted)]">下一章</span>
                  <span className="mt-1 block font-bold group-hover:underline">
                    {next.title}
                  </span>
                </button>
              ) : (
                <span />
              )}
            </nav>
          </>
        ) : (
          <p className="text-[var(--color-muted)]">这门课还没有章节。</p>
        )}
      </article>
    </div>
  );
}
