"use client";

import { useEffect, useState } from "react";
import { Icon } from "./icon";

export function ReadingTools({ mobile = false }: { mobile?: boolean }) {
  const [headings, setHeadings] = useState<{ id: string; title: string }[]>([]);
  const [active, setActive] = useState("");
  const [copy, setCopy] = useState("复制链接");
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>(".prose h2"));
    setHeadings(elements.map((element, index) => {
      element.id ||= "section-" + (index + 1);
      return { id: element.id, title: element.innerText };
    }));
    if (mobile) return;
    function onScroll() {
      const current = elements.filter((el) => el.getBoundingClientRect().top <= 110).at(-1);
      setActive(current?.id ?? "");
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    return () => window.removeEventListener("scroll", onScroll);
  }, [mobile]);
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(location.origin + location.pathname);
      setCopy("已复制");
    } catch {
      setCopy("请复制地址栏链接");
    }
    setTimeout(() => setCopy("复制链接"), 2200);
  }
  if (mobile) return headings.length > 0 && <details className="mobile-toc">
      <summary>本文目录</summary>
      {headings.map((h) => <a key={h.id} href={"#" + h.id}>{h.title}</a>)}
    </details>;
  return <aside className="tools">
    {headings.length > 0 && <nav aria-label="文章目录">
      <strong>本文目录</strong>
      {headings.map((h) => <a key={h.id} href={"#" + h.id} aria-current={h.id === active ? "location" : undefined}>{h.title}</a>)}
    </nav>}
    <button onClick={copyLink} aria-live="polite"><Icon name={copy === "已复制" ? "check" : "copy"} size={16}/>{copy}</button>
    <a href="#top"><Icon name="up" size={16}/>回到顶部</a>
  </aside>;
}
