"use client";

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

  const activeIndex = chapters.findIndex((c) => c.chapterId === activeId);
  const previous = activeIndex > 0 ? chapters[activeIndex - 1] : null;
  const next =
    activeIndex < chapters.length - 1 ? chapters[activeIndex + 1] : null;

  return (
    <div className="mt-9 grid gap-10 lg:grid-cols-[16rem_1fr]">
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
                  onClick={() => setActiveId(chapter.chapterId)}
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
      <article>
        {active ? (
          <>
            <h2 className="text-3xl font-black tracking-[-0.02em]">
              {active.title}
            </h2>

            {active.body ? (
              <div className="mt-8">
                <ChapterMarkdown body={active.body} />
              </div>
            ) : (
              <p className="mt-8 text-[var(--color-muted)]">这一章暂时没有内容。</p>
            )}

            {/* 上一章 / 下一章 */}
            <nav className="mt-14 grid gap-px border-t-2 border-[var(--color-rule)] pt-6 sm:grid-cols-2">
              {previous ? (
                <button
                  className="focus-ring group py-3 text-left"
                  onClick={() => setActiveId(previous.chapterId)}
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
                  onClick={() => setActiveId(next.chapterId)}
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

/** 极简 Markdown 渲染：标题/加粗/代码块/列表/引用/段落，与全站排版一致。 */
function ChapterMarkdown({ body }: { body: string }) {
  const blocks = body.split(/\n{2,}/);
  return (
    <>
      {blocks.map((block, index) => (
        <MarkdownBlock block={block} key={index} />
      ))}
    </>
  );
}

function MarkdownBlock({ block }: { block: string }) {
  const trimmed = block.trim();
  if (trimmed.startsWith("```")) {
    const code = trimmed.replace(/^```[a-z]*\n?/, "").replace(/```$/, "");
    return (
      <pre className="mt-8 overflow-x-auto bg-[var(--color-ink)] p-5 font-mono text-sm leading-7 text-[var(--color-paper)]">
        <code>{code}</code>
      </pre>
    );
  }
  if (trimmed.startsWith("## ")) {
    return (
      <h3 className="mt-12 border-t-2 border-[var(--color-rule)] pt-6 text-2xl font-black tracking-[-0.02em]">
        {trimmed.slice(3)}
      </h3>
    );
  }
  if (trimmed.startsWith("### ")) {
    return (
      <h4 className="mt-10 text-xl font-bold">{trimmed.slice(4)}</h4>
    );
  }
  if (trimmed.startsWith("> ")) {
    return (
      <blockquote className="mt-8 border-l-4 border-[var(--color-rule)] bg-[var(--color-surface)] py-2 pl-6 italic text-[var(--color-muted)]">
        {trimmed.slice(2)}
      </blockquote>
    );
  }
  if (/^[-*] /m.test(trimmed)) {
    return (
      <ul className="mt-6 list-disc space-y-2 pl-6 leading-8">
        {trimmed.split("\n").map((line, index) => (
          <li key={index}>{renderInline(line.replace(/^[-*] /, ""))}</li>
        ))}
      </ul>
    );
  }
  return <p className="mt-6 leading-8">{renderInline(trimmed)}</p>;
}

function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          className="rounded bg-[var(--color-surface-strong)] px-1.5 py-0.5 font-mono text-[0.9em]"
          key={index}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={index}>{part}</span>;
  });
}
