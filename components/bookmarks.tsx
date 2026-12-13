"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { parseSaved, type Bookmark } from "@/modules/blog/bookmarks";
import { Icon } from "./icon";

const key = "zmzai.blog.bookmarks.v1";
const changed = "zmzai-bookmarks-changed";

function useSaved() {
  const [items, setItems] = useState<Bookmark[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    function read() {
      try {
        setItems(parseSaved(localStorage.getItem(key)));
        setFailed(false);
      } catch {
        setFailed(true);
      }
    }
    read();
    window.addEventListener("storage", read);
    window.addEventListener(changed, read);
    return () => {
      window.removeEventListener("storage", read);
      window.removeEventListener(changed, read);
    };
  }, []);
  return { items, failed };
}

function Editor({ item, previous, categories, close }: {
  item: Bookmark; previous?: Bookmark; categories: string[]; close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [category, setCategory] = useState(previous?.category ?? item.category);
  const [error, setError] = useState(false);
  useEffect(() => { ref.current?.showModal(); }, []);

  function update(remove: boolean) {
    try {
      const items = parseSaved(localStorage.getItem(key)).filter((row) => row.href !== item.href);
      if (!remove) items.unshift({ ...item, category: category.trim() });
      localStorage.setItem(key, JSON.stringify(items));
      window.dispatchEvent(new Event(changed));
      ref.current?.close();
    } catch {
      setError(true);
    }
  }

  return createPortal(
    <dialog className="bookmark-editor" aria-label="书签分类" ref={ref} onClose={close}>
      <form onSubmit={(e) => { e.preventDefault(); update(false); }}>
        <header><h2>{previous ? "编辑书签" : "添加书签"}</h2>
          <button type="button" aria-label="关闭" onClick={() => ref.current?.close()}><Icon name="close" /></button>
        </header>
        <p>{item.title}</p>
        <label>书签分类
          <input maxLength={32} value={category} placeholder="输入新分类或选择已有分类"
            onFocus={(e) => e.target.select()} onChange={(e) => setCategory(e.target.value)} />
        </label>
        <div className="topic-list">
          {Array.from(new Set([item.category, "稍后阅读", ...categories])).map((name) =>
            <button key={name} type="button" aria-pressed={category === name} onClick={() => setCategory(name)}>{name}</button>
          )}
        </div>
        {error && <p role="alert">写入失败，请检查浏览器存储权限和剩余空间。</p>}
        <footer>
          {previous && <button type="button" onClick={() => update(true)}>移除书签</button>}
          <button className="primary" disabled={!category.trim()} type="submit">保存</button>
        </footer>
      </form>
    </dialog>, document.body
  );
}

function Save({ item, items }: { item: Bookmark; items: Bookmark[] }) {
  const [open, setOpen] = useState(false);
  const previous = items.find((row) => row.href === item.href);
  return <>
    <button type="button" className="save-link" aria-haspopup="dialog" data-saved={!!previous}
      aria-label={(previous ? "编辑书签 " : "添加书签 ") + item.title} onClick={() => setOpen(true)}>
      <Icon name="bookmark" size={16} />{previous ? "已收藏" : "收藏"}
    </button>
    {open && <Editor item={item} previous={previous} categories={items.map((row) => row.category)} close={() => setOpen(false)} />}
  </>;
}

export function BookmarkButton({ item }: { item: Bookmark }) {
  const { items } = useSaved();
  return <Save item={item} items={items} />;
}

export function BookmarkLibrary({ sources }: { sources: Bookmark[] }) {
  const { items, failed } = useSaved();
  const [mine, setMine] = useState(false);
  const [topic, setTopic] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const list = mine ? items : sources;
  const topics = Array.from(new Set(list.map((item) => item.category)));
  const active = topic && topics.includes(topic) ? topic : null;
  const visible = list.filter((item) => (!active || item.category === active) &&
    [item.title, item.category, item.href].join(" ").toLowerCase().includes(query.toLowerCase().trim()));
  function select(personal: boolean) {
    setMine(personal);
    setTopic(null);
    setQuery("");
  }
  return <section className="bookmarks">
    <div className="bookmark-bar">
      <button aria-pressed={!mine} onClick={() => select(false)}>精选原文 <small>{sources.length}</small></button>
      <button aria-pressed={mine} onClick={() => select(true)}>我的书签 <small>{items.length}</small></button>
      <input type="search" placeholder="搜索标题、来源或分类" aria-label="搜索书签" value={query}
        onChange={(e) => setQuery(e.target.value)} />
    </div>
    <div className="topic-list">
      <button aria-pressed={!active} onClick={() => setTopic(null)}>全部</button>
      {topics.map((name) => <button key={name} aria-pressed={active === name} onClick={() => setTopic(name)}>{name}</button>)}
    </div>
    {failed && <p role="alert">无法读取个人书签，请检查浏览器存储设置。</p>}
    {!visible.length && <p className="blank">{mine && !items.length ? "还没有收藏。打开精选原文、博客或文档，点「收藏」创建第一个分类。" : "没有匹配的书签"}</p>}
    {visible.map((item) => <div className="bookmark-row" key={item.href}>
      <span>{item.category}</span>
      <a href={item.href} target={item.href.startsWith("https:") ? "_blank" : undefined} rel="noopener noreferrer">
        {item.title} {item.href.startsWith("https:") && <small>↗</small>}
      </a>
      <time>{item.date}</time>
      <Save item={item} items={items} />
    </div>)}
  </section>;
}
