/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Children, isValidElement, type ReactNode } from "react";
import { notFound } from "next/navigation";
import { MarkdownBody } from "@/components/markdown-body";
import { SiteHeader } from "@/components/site-header";
import { getSiteConfig } from "@/config/site.config";
import { chapterText, getCourse, resolveCourseUrl } from "@/modules/agent-courses";
import styles from "./reader.module.css";

export const dynamic = "force-dynamic";
export default async function CourseChapter({ params }: { params: Promise<{ courseId: string; chapterId: string }> }) {
  const { courseId, chapterId } = await params;
  const course = await getCourse(courseId);
  if (!course) notFound();
  const index = course.chapters.findIndex((chapter) => chapter.id === chapterId);
  const chapter = course.chapters[index];
  const body = await chapterText(course, chapterId);
  if (!chapter || body === null) notFound();
  const url = (value: string, image = false) => resolveCourseUrl(course, chapter.file, value, image);
  const slugs = new Map<string, number>();
  function textOf(node: ReactNode): string {
    return Children.toArray(node).map((child) => typeof child === "string" || typeof child === "number" ? String(child) : isValidElement<{ children?: ReactNode }>(child) ? textOf(child.props.children) : "").join("");
  }
  function headingId(children: ReactNode) {
    const base = textOf(children).toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu, "").replace(/ /g, "-");
    const count = slugs.get(base) ?? 0;
    slugs.set(base, count + 1);
    return count ? `${base}-${count}` : base;
  }
  const previous = course.chapters[index - 1];
  const next = course.chapters[index + 1];
  return <>
    <SiteHeader site={getSiteConfig()} />
    <main className={"page-shell " + styles.page}>
      <Link className={styles.back} href="/docs/agent-courses">← 全部学习路线</Link>
      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <h2>{course.title}</h2>
          <p>{course.description}</p>
          <nav aria-label="课程章节">{course.chapters.map((item, i) => <Link key={item.id} href={`/docs/agent-courses/${course.id}/${item.id}`} aria-current={item.id === chapterId ? "page" : undefined}><span>{String(i + 1).padStart(2, "0")}</span>{item.title}</Link>)}</nav>
        </aside>
        <article className={styles.article}>
          <header><p>第 {index + 1} / {course.chapters.length} 章</p><h1>{chapter.title}</h1>
            <p>内容来自 <a href={course.sourceUrl}>课程仓库 ↗</a> · <a href={`${course.sourceUrl.replace(/\/$/, "")}/blob/${course.revision}/${chapter.file.split("/").map(encodeURIComponent).join("/")}`}>本章原文 ↗</a> · {(chapter.onlineUrl || course.courseUrl) && <><a href={chapter.onlineUrl || course.courseUrl}>在线课程 ↗</a> · </>}<a href={course.licenseUrl}>{course.license} 许可证 ↗</a> · 版本 {course.revision.slice(0, 12)}</p><p>站内按文本渲染，不执行原课程组件；互动测验、嵌入内容及部分 HTML 可能无法显示，请到原站查看完整内容。</p>{course.translationNotice && <p>{course.translationNotice}</p>}
          </header>
          <div className="prose"><MarkdownBody components={{
            a: ({ href, children, ...props }) => <a href={url(href ?? "")} {...props}>{children}</a>,
            img: ({ src, alt, ...props }) => {
              const imageUrl = url(typeof src === "string" ? src : "", true);
              if (/^https?:/i.test(imageUrl)) return <a href={imageUrl}>查看原图：{alt || "外部图片"} ↗</a>;
              const original = url(typeof src === "string" ? src : "");
              return <span><img src={imageUrl} alt={alt ?? ""} {...props} />{original && <a href={original}>图片未显示？查看原图 ↗</a>}</span>;
            },
            h1: ({ children }) => <h1 id={headingId(children)}>{children}</h1>,
            h2: ({ children }) => <h2 id={headingId(children)}>{children}</h2>,
            h3: ({ children }) => <h3 id={headingId(children)}>{children}</h3>,
            h4: ({ children }) => <h4 id={headingId(children)}>{children}</h4>,
            h5: ({ children }) => <h5 id={headingId(children)}>{children}</h5>,
            h6: ({ children }) => <h6 id={headingId(children)}>{children}</h6>,
          }}>{body}</MarkdownBody></div>
          <nav className={styles.adjacent} aria-label="相邻章节">
            {previous && <Link href={`/docs/agent-courses/${course.id}/${previous.id}`}>← {previous.title}</Link>}
            {next && <Link href={`/docs/agent-courses/${course.id}/${next.id}`}>{next.title} →</Link>}
          </nav>
        </article>
      </div>
    </main>
  </>;
}
