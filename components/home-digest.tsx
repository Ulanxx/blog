"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { homeSections } from "@/modules/blog/home";
import { Icon } from "./icon";
import styles from "./home.module.css";

type Editions = ReturnType<typeof homeSections>["editions"];

export function HomeDigest({ editions }: { editions: Editions }) {
  const [index, setIndex] = useState(0);
  const issue = editions[index] ?? editions[0];
  if (!issue) return <h1 className="index-title">ZMZAI Blog</h1>;
  const href = "/blog/" + issue.slug;
  return (
    <section className={styles.digest} aria-label="AI 每日精选">
      <Link className={styles.cover} href={href} tabIndex={-1} aria-label={issue.title}>
        <Image src={issue.cover} alt="" width={1200} height={720} unoptimized priority />
      </Link>
      <div className={styles.copy}>
        <div className={styles.toolbar}>
          <div className={styles.meta}>
            <b><Icon name="paper" size={17} />AI 每日精选</b>
            <time dateTime={issue.date}>{issue.date.replaceAll("-", " / ")}</time>
          </div>
          {editions.length > 1 && <div className={styles.pager}>
            <button aria-label="上一张精选" type="button" onClick={() => setIndex((index + editions.length - 1) % editions.length)}>
              <Icon name="back" />
            </button>
            <span>{index + 1} / {editions.length}</span>
            <button aria-label="下一张精选" type="button" onClick={() => setIndex((index + 1) % editions.length)}>
              <Icon name="arrow" />
            </button>
          </div>}
        </div>
        <div aria-live="polite" aria-atomic="true">
          <h1><Link href={href}>{issue.title}</Link></h1>
          <p>{issue.summary}</p>
        </div>
        <div className={styles.actions}>
          <Link className="primary" href={href}>阅读本期 <Icon name="arrow" /></Link>
          <Link className="more" href="/daily">往期精选</Link>
        </div>
      </div>
    </section>
  );
}
