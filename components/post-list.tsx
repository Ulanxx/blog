import Link from "next/link";
import type { Post } from "@/modules/blog/frontmatter";

export function PostList({ posts }: { posts: Post[] }) {
  return (
    <>
        {posts.length === 0 ? (
          <p className="mt-16 border-t border-[var(--color-line)] pt-8 text-lg text-[var(--color-muted)]">
            还没有发布文章。
          </p>
        ) : (
          <ol className="mt-16">
            {posts.map((post, index) => (
              <li key={post.slug}>
                <Link
                  className="focus-ring group grid gap-4 border-t border-[var(--color-line)] py-8 transition-colors hover:bg-[var(--color-surface)] sm:grid-cols-[4rem_1fr_auto] sm:items-baseline sm:gap-8"
                  href={`/blog/${post.slug}`}
                >
                  <span className="font-mono text-2xl font-black text-[var(--color-muted)] tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>
                    <span className="block text-2xl font-bold tracking-[-0.02em] group-hover:underline sm:text-3xl">
                      {post.title}
                    </span>
                    <span className="mt-3 block max-w-[42rem] leading-7 text-[var(--color-muted)]">
                      {post.summary}
                    </span>
                    {post.tags.length > 0 ? (
                      <span className="mt-3 flex flex-wrap gap-2">
                        {post.tags.map((tag) => (
                          <span
                            className="eyebrow bg-[var(--color-surface-strong)] px-2 py-1"
                            key={tag}
                          >
                            {tag}
                          </span>
                        ))}
                      </span>
                    ) : null}
                  </span>
                  <time className="eyebrow whitespace-nowrap text-[var(--color-muted)]">
                    {post.date}
                  </time>
                </Link>
              </li>
            ))}
          </ol>
        )}
    </>
  );
}
