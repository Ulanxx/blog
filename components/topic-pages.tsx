import { Suspense } from "react";
import Link from "next/link";
import { readFile } from "node:fs/promises";
import { notFound } from "next/navigation";
import { getSiteConfig } from "@/config/site.config";
import { listPosts } from "@/modules/blog";
import { listEnglishPosts } from "@/modules/blog/translations";
import { localized, related, topicItems, type Locale } from "@/modules/blog/topics";
import { CaseChart } from "./case-chart";
import { Icon } from "./icon";
import { MarkdownBody } from "./markdown-body";
import { Masthead } from "./masthead";
import { SiteHeader } from "./site-header";
import { TopicPrint } from "./topic-print";
import { ReplayLab } from "./replay-lab";
import { RetrievalLab, MemoryLab, GradingLab } from "./diagnosis-labs";
import { AuditLab, ReleaseLab } from "./topic-lab";
import replayStyles from "./replay.module.css";
import styles from "./topics.module.css";

const labs = {
  signals: AuditLab, rollout: ReleaseLab, retrieval: RetrievalLab, memory: MemoryLab, grading: GradingLab,
  replay: ({ en }: { en: boolean }) => <div className={replayStyles.page}><ReplayLab en={en} /></div>,
};

function sourceExercise() {
  const origin = process.env.NEXT_PUBLIC_ZHEYE_ORIGIN;
  if (!origin || !URL.canParse(origin)) return;
  const url = new URL(origin);
  if (url.protocol !== "https:" || url.username || url.password) return;
  return new URL("/en/?utm_source=zmzai_blog&utm_medium=referral&utm_campaign=source_check", url).href;
}

type Language = { lang: Locale };
function Header({ lang }: Language) {
  const site = getSiteConfig();
  return lang === "en" ? <Masthead brand={site.name} /> : <SiteHeader site={site} />;
}

export function TopicShelf({ lang, index = false }: Language & { index?: boolean }) {
  const en = lang === "en";
  const items = topicItems(lang);
  return <section className={styles.shelf}>
    {!index && <div className={styles.heading}>
      <h2>{en ? "Latest field guides" : "最新实践专题"}</h2>
      <Link href={localized("/topics", lang)}>{en ? "All topics" : "全部专题"} <Icon name="arrow" /></Link>
    </div>}
    <div className={styles.grid}>
      {(index ? items : items.slice(-3)).map(t => <div key={t.id}>
        <Link className={styles.plate} href={t.href}>
          <TopicPrint id={t.id} />
          {index ? <h2><span>{t.number}</span>{t.name}<Icon name="arrow" size={21} /></h2>
            : <h3><span>{t.number}</span>{t.name}<Icon name="arrow" size={21} /></h3>}
          <p>{t.intro}</p>
        </Link>
        {index && <Link className={styles.pair} href={t.article}><Icon name="paper"/>{t.title}</Link>}
      </div>)}
    </div>
  </section>;
}

function Studies({ lang, index = false }: Language & { index?: boolean }) {
  const en = lang === "en";
  return <section className={styles.studies}>
    {!index && <div className={styles.heading}>
      <h2>{en ? "Case studies" : "案例长读"}</h2>
      <a href={localized("/feed.xml", lang)}><Icon name="rss" size={16}/> RSS</a>
    </div>}
    {topicItems(lang).map(t => <Link href={t.article} key={t.id}>
      {index ? <TopicPrint id={t.id} /> : <b>{t.number} / {t.name}</b>}
      <div>{index ? <h2>{t.title}</h2> : <h3>{t.title}</h3>}<p>{t.summary}</p></div>
      <Icon name="arrow" size={24} />
    </Link>)}
  </section>;
}

export async function EnglishHome() {
  const articles = await listEnglishPosts();
  return <>
    <Header lang="en" />
    <main className={"page-shell " + styles.page}>
      <header className={styles.hero}>
        <div>
          <span className={styles.kicker}>AI engineering / Field notes</span>
          <h1>What happens <em>after</em> the agent replies?</h1>
          <p>Trace a missed booking, a faulty memory or a citation that slipped through review. Change one decision at a time and see what breaks.</p>
          <Link href="/en/topics/signals">Start with a booking <Icon name="arrow" /></Link>
        </div>
        <TopicPrint id="bridge" />
      </header>
      {articles.length > 0 && <section id="articles" className={styles.studies} aria-labelledby="articles-heading">
        <div className={styles.heading}><h2 id="articles-heading">Latest articles</h2></div>
        {articles.slice(0, 4).map(post => <Link href={"/en/blog/" + post.slug} key={post.slug}>
          <b>{post.date}</b>
          <div><h3>{post.title}</h3><p>{post.summary}</p></div>
          <Icon name="arrow" size={24}/>
        </Link>)}
      </section>}
      <TopicShelf lang="en" />
      <Studies lang="en" />
    </main>
  </>;
}

export function TopicIndex({ lang, kind }: Language & { kind: "topics" | "cases" }) {
  const en = lang === "en";
  const topics = kind === "topics";
  return <>
    <Header lang={lang} />
    <main className={"page-shell " + styles.page}>
      <header className={styles.intro}>
        <span className={styles.kicker}>{en ? "AI engineering" : "Agent 外循环"}</span>
        <h1>{topics ? en ? "Agent field guides" : "实践专题" : en ? "Case studies" : "案例长读"}</h1>
        <p>{topics
          ? en ? "Pick a problem. Run a small experiment in your browser, then read the case behind it." : "从一个问题开始，在浏览器里做个实验，再读背后的案例。"
          : en ? "Explore fictional incidents with evidence you can inspect. Each case comes with a hands-on experiment." : "每篇都用虚构案例还原一次失败，附上判断依据和动手实验。"}</p>
      </header>
      {topics ? <TopicShelf lang={lang} index /> : <Studies lang={lang} index />}
      <Link className={styles.more} href={localized(topics ? "/cases" : "/topics", lang)}>
        {topics ? en ? "Browse case studies" : "浏览案例长读" : en ? "Explore field guides" : "浏览实践专题"} <Icon name="arrow" />
      </Link>
    </main>
  </>;
}

export async function TopicDetail({ lang, kind, params }: Language & { kind: "topics" | "cases"; params: Promise<{slug: string}> }) {
  const { slug } = await params;
  const items = topicItems(lang);
  const item = items.find(t => t.id === slug);
  if (!item) notFound();
  const Lab = labs[item.id];
  const next = items[(items.indexOf(item) + 1) % items.length];
  const en = lang === "en";
  const study = kind === "cases";
  const exercise = study && item.id === "grading" ? sourceExercise() : undefined;
  const body = study ? await readFile(process.cwd() + "/content/cases/" + item.id + "." + lang + ".md", "utf8") : "";
  const [intro, ...parts] = body.split(/^## /m);
  const sections = parts.map(part => {
    const line = part.indexOf("\n");
    return { heading: part.slice(0, line), text: part.slice(line).trim() };
  });
  const posts = !en && !study ? await listPosts() : [];
  return <>
    <Header lang={lang} />
    <main className={"page-shell " + styles.page}>
      {/* Flight may deliver the sections and the next link in separate chunks.
          Let React resume those child lists without reclaiming main or article. */}
      <Suspense>
        <header className={styles.lead}>
          <div>
            <Link href={localized("/" + kind, lang)}>← {study ? en ? "Case studies" : "案例长读" : en ? "Topics" : "实践专题"} / {item.number}</Link>
            <h1>{study ? item.title : item.name}</h1>
            <p>{study ? item.summary : item.intro}</p>
          </div>
          <TopicPrint id={item.id} />
        </header>
        {study ? <div className={styles.read}>
          <aside>
            <span className={styles.kicker}>{en ? "Worked example" : "虚构案例"}</span>
            <Link href={item.href + "#lab"}>{en ? "Run the experiment" : "进入配套实验"} <Icon name="arrow"/></Link>
            {sections.map(({ heading }, i) => <a key={heading} href={"#part-" + (i + 1)}>{heading}</a>)}
          </aside>
          <article className="prose">
            <Suspense>
              <MarkdownBody>{intro}</MarkdownBody>
              <CaseChart id={item.id} lang={lang} />
              {sections.map(({ heading, text }, i) => <section key={heading}>
                <h2 id={"part-" + (i + 1)}>{heading}</h2>
                <MarkdownBody>{text}</MarkdownBody>
                {exercise && i === 0 && <a className={styles.exercise} href={exercise}>
                  <span>{en ? "Check the 20-store claim in Zheye" : "用折页核对这 20 家门店的原文"}
                    <small>{en ? "One-minute interactive example · No sign-up" : "一分钟英文互动示例 · 无需注册"}</small>
                  </span><Icon name="arrow" />
                </a>}
              </section>)}
              <Link className={styles.more} href={item.href + "#lab"}>{en ? "Try it yourself" : "动手验证"} <Icon name="arrow"/></Link>
            </Suspense>
          </article>
        </div> : <>
          <Lab en={en} />
          <div className={styles.notes}>
            <h2>{en ? "Read the case" : "读案例"}</h2>
            <Link href={item.article}><h3>{item.title} →</h3><p>{item.summary}</p></Link>
            {!en && <><h2>延伸阅读</h2><div>
              {item.id === "replay" && <Link href="/docs/replay">Agent 回放专题 · 六篇完整文档 →</Link>}
              {related[item.id].map(id => {
                const post = posts.find(p => p.slug === id);
                return post && <Link key={id} href={"/blog/" + id}>{post.title} →</Link>;
              })}
            </div></>}
          </div>
        </>}
        <Link className={styles.next} href={study ? next.article : next.href}>
          <span>{en ? "Up next" : "接着读"}</span>{study ? next.title : next.name}<Icon name="arrow" />
        </Link>
      </Suspense>
    </main>
  </>;
}
