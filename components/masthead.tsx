"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@zmzai/theme";
import { alternatePath } from "@/modules/blog/topics";
import { LogoutButton } from "./logout-button";
import { Icon } from "./icon";

type Result = { href: string; title: string; kind: string; text: string };

function Search({ en }: { en: boolean }) {
  const label = en ? "Search" : "搜索全站";
  const prompt = en ? "Search articles, topics and cases" : "搜索文章和文档";
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<{ items: Result[]; partial: boolean }>();
  const [error, setError] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    const control = new AbortController();
    fetch(en ? "/api/library?lang=en" : "/api/library", { signal: control.signal })
      .then((res) => { if (!res.ok) throw Error(); return res.json(); })
      .then(setIndex)
      .catch(() => { if (!control.signal.aborted) setError(true); });
    return () => control.abort();
  }, [open, en]);
  const results = index?.items.filter((item) =>
    query.trim().toLowerCase().split(/\s+/).every((word) =>
      [item.title, item.kind, item.text].join(" ").toLowerCase().includes(word)));
  return (
    <>
      <button className="search-button" aria-label={label} onClick={() => setOpen(true)}>
        <Icon name="search" size={19}/><span>{en ? "Search" : "搜索"}</span><kbd>⌘ K</kbd>
      </button>
      <dialog aria-label={label} ref={dialog} onClose={() => { setOpen(false); setQuery(""); setError(false); }}
        onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
        <div className="search-input">
          <Icon name="search" size={21}/>
          <input aria-label={prompt} placeholder={prompt + "…"} value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) dialog.current?.querySelector("a")?.click(); }}/>
          <button onClick={() => dialog.current?.close()} aria-label={en ? "Close search" : "关闭搜索"}><Icon name="close" /></button>
        </div>
        <div className="results">
          <p role="status">{en
            ? error ? "Search unavailable. Please try again." : !results ? "Loading…" : !results.length ? "No matches. Try another search." : query ? "Results (" + results.length + ")" : "Articles, topics and case studies"
            : error ? "搜索暂不可用，请稍后重试" : !results ? "正在加载…" : !results.length ? "没有匹配的内容，换个关键词试试" : query ? results.length + " 条结果" : "文章和文档"}</p>
          {index?.partial && <p>文档暂时无法加载</p>}
          {results?.map((item) => <Link href={item.href} key={item.href} onClick={() => dialog.current?.close()}>
            <small>{item.kind}</small>{item.title}
          </Link>)}
        </div>
      </dialog>
    </>
  );
}

export function Masthead({ brand, account, alternateHref }: { brand: string; account?: string; alternateHref?: string }) {
  const path = usePathname();
  const en = path === "/en" || path.startsWith("/en/");
  const feedLabel = en ? "English RSS feed" : "订阅 RSS";
  const active = en ? path.split("/").slice(0, 3).join("/") : path.startsWith("/cases") ? "/topics" : path.startsWith("/learn/") ? "/docs" : path.startsWith("/blog/ai-daily-") ? "/daily" : "/" + path.split("/")[1];
  const links = en ? [["/en", "Home"], ["/en/topics", "Topics"], ["/en/cases", "Case studies"]] : [["/", "首页"], ["/topics", "专题"], ["/daily", "AI 每日精选"], ["/blog", "博客"], ["/docs", "文档"], ["/bookmarks", "书签"]];
  return <header className="masthead">
    <div className="page-shell bar">
      <Link href={en ? "/en" : "/"} aria-label={brand} className="wordmark"><Logo size={36} alt="" />ZMZAI <em>Blog</em></Link>
      <nav aria-label={en ? "Main navigation" : "主导航"}>{links.map(([href, label]) =>
        <Link key={href} href={href} aria-current={href === active ? "page" : undefined}>{label}</Link>)}</nav>
      <div className="utilities">
        <Search en={en} />
        <a className="language" href={alternateHref ?? alternatePath(path)} hrefLang={en ? "zh-CN" : "en"} lang={en ? "zh-CN" : "en"}>{en ? "中文" : "English"}</a>
        <a href={en ? "/en/feed.xml" : "/feed.xml"} title={feedLabel} aria-label={feedLabel}><Icon name="rss" size={20}/></a>
        {en ? null : account ? <><Link className="account" href="/account/security">{account}</Link><LogoutButton /></>
          : <Link className="sign-in" href="/login">登录</Link>}
      </div>
    </div>
  </header>;
}
