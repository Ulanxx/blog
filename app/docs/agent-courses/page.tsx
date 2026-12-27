import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { getSiteConfig } from "@/config/site.config";
import { learningPaths } from "./data";
import { listCourses } from "@/modules/agent-courses";
import styles from "./page.module.css";

export const metadata = {
  title: "Agent 学习路线与课程",
  description: "三条 Agent 主线与基础、手写和工程进阶专题，按顺序直达课程及开源资料。",
};

export const dynamic = "force-dynamic";
export default async function AgentCoursesPage() {
  const courses = await listCourses();
  return <>
    <SiteHeader site={getSiteConfig()} />
    <main className={"page-shell " + styles.page}>
      <header className={styles.header}>
        <Link href="/docs">← 实践文档</Link>
        <p className={styles.eyebrow}>LEARNING PATHS / AGENT</p>
        <h1>Agent 学习路线<span>与课程</span></h1>
        <p>选一条主线学完，再围绕自己的项目补基础、手写循环和工程实践。</p>
      </header>
      <div className={styles.layout}>
        <nav aria-label="学习路线目录">
          <h2>选择学习路线</h2>
          {learningPaths.map((path, i) => <a key={path.id} href={"#" + path.id}><span>{String(i + 1).padStart(2, "0")}</span>{path.title}</a>)}
        </nav>
        <div>
          <p className={styles.note}>这里整理学习顺序；已导入的课程可在站内阅读，也可直达原站。外部资源的语言、运行环境、账号要求和模型调用费用以各站说明为准。资源线索来自 <a href="https://x.com/Suercha007/status/2134838579549651205">苏茶的 Agent 学习清单 ↗</a>。</p>
          {courses.length > 0 && <section className={styles.imported} aria-labelledby="imported-courses">
            <h2 id="imported-courses">已导入的课程</h2>
            <p>在站内按章节阅读，课程来源与许可证标注在阅读页。</p>
            <ul>{courses.map((course) => <li key={course.id}><Link href={"/docs/agent-courses/" + course.id}>{course.title} →</Link></li>)}</ul>
          </section>}
          {learningPaths.map((path, i) => <section className={styles.path} id={path.id} key={path.id}>
            <p className={styles.number}>PATH {String(i + 1).padStart(2, "0")}</p>
            <h2>{path.title}</h2>
            <p className={styles.summary}>{path.summary}</p>
            <p className={styles.goal}><strong>实践目标</strong> {path.goal}</p>
            <ol>{path.resources.map((resource, index) => <li key={resource.url}>
              <span className={styles.step}>{String(index + 1).padStart(2, "0")}</span>
              <div><p className={styles.kind}>{resource.kind}</p><h3><a href={resource.url}>{resource.name} <span aria-hidden="true">↗</span></a></h3>{courses.filter((course) => course.sourceUrl.replace(/\/$/, "") === resource.url.replace(/\/$/, "")).map((course) => <Link key={course.id} href={"/docs/agent-courses/" + course.id}>站内阅读 →</Link>)}<p>{resource.action}</p></div>
            </li>)}</ol>
          </section>)}
        </div>
      </div>
    </main>
  </>;
}
