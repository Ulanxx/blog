"use client";

import { useState } from "react";
import { modes, replay, type Mode } from "@/modules/blog/replay";
import styles from "./replay.module.css";

const tips = {
  phrase: "每期节目有三种问法。留出一种验收时，另外两种都在案例库里。",
  mixed: "只有第 7 期完全没见过。它恰好符合渠道惯例，旧版也能做对。",
  episode: "每轮留出四期完整节目。第 5、6 期多了片头，第 11、12 期少了片头。",
  stale: "名单按节目隔开了，索引却收进了验收答案。这份满分报告应当作废。",
};

const hints = {
  phrase: "Each episode has three requests. Two stay in the index when the third is tested.",
  mixed: "Only episode 7 is entirely unseen. It happens to follow the usual channel rule.",
  episode: "Each round holds out four entire episodes. Episodes 5 and 6 already have an intro. Episodes 11 and 12 lack one.",
  stale: "The split is clean, but the full index includes the test answers. Discard this score.",
};
const labels = { phrase: "By wording", mixed: "Shuffle", episode: "By episode", stale: "Leaky index" };

export function ReplayLab({ en = false }: { en?: boolean }) {
  const [mode, setMode] = useState<Mode>("episode");
  const [picked, pick] = useState(4);
  const { episodes, correct, seen, size } = replay(mode);
  const episode = episodes[picked];
  const result = episode.results[0];
  return (
    <section id="lab" className={styles.lab} aria-label={en ? "Podcast replay" : "播客导出回放实验"}>
      <div className={styles.setup}>
        <h2>{en ? "Can a split change the score?" : "换个分组，还能拿满分吗？"}</h2>
        <p>{en ? "Twelve fictional episodes, three requests each. Each of three rounds indexes 24 requests and tests 12. Without a match, the agent adds an intro to studio files and leaves mixes alone. Only one intro passes." : "12 期虚构播客，每期 3 种问法。分 3 轮，每轮用 24 条建库、12 条验收。助手查不到旧决定时，录音间来稿补片头，混音间来稿保留原样。成品恰好一段片头才算对。"}</p>
        <div className={styles.options} role="group" aria-label={en ? "Split and index" : "分组与索引"}>
          {(Object.keys(modes) as Mode[]).map((key) => <button key={key} type="button"
            aria-pressed={mode === key} onClick={() => setMode(key)}>{en ? labels[key] : modes[key]}</button>)}
        </div>
        <p aria-live="polite">{en ? hints[mode] : tips[mode]}</p>
      </div>
      <div className={styles.board}>
        <div className={styles.scores} aria-live="polite">
          <div>{en ? "Correct" : "答对请求"} <strong>{correct}<small> / {size}</small></strong></div>
          <div>{en ? "Index hits" : "查到同一期"} <strong>{seen}<small> / {size}</small></strong></div>
        </div>
        <div className={styles.matrix} role="group" aria-label={en ? "Pick an episode to inspect" : "点选节目查看判断过程"}>
          {episodes.map((ep, i) => <button type="button" key={ep.number} aria-pressed={picked === i}
            aria-label={en ? `Episode ${ep.number}, ${ep.results.filter(r => r.total === 1).length} correct` : `第 ${ep.number} 期，答对 ${ep.results.filter(r => r.total === 1).length} 条`}
            onClick={() => pick(i)}>
            <span>{String(ep.number).padStart(2, "0")}</span>
            {ep.results.map(({total}, j) => <i key={j} data-ok={total === 1}>{total === 1 ? "✓" : "×"}</i>)}
          </button>)}
        </div>
        <p className={styles.hint}>{en ? "Pick a column to inspect an episode. Rows show export, copy and delivery." : "每列一期，三行分别为导出、做副本、交付。"}</p>
        <div className={styles.trace} aria-live="polite">
          {en ? <>
            <b>Episode {episode.number}</b> · {episode.baseline ? "Studio" : "Mix"} · Initial intros {episode.count}
            <p>{result.seen ? "Saved decision" : "Channel rule"} → {result.add ? "Add intro" : "Keep file"} → <b>{["Missing intro", "One intro", "Duplicate intro"][result.total]}</b></p>
          </> : <>
          <b>第 {episode.number} 期</b> · {episode.baseline ? "录音间" : "混音间"} · 原有 {episode.count} 段
          <p>{result.seen ? "查到旧决定" : "未命中，按渠道"} → {result.add ? "补一段" : "保留原样"} → <b>{["漏加片头", "恰好一段", "片头重复"][result.total]}</b></p>
          </>}
        </div>
      </div>
    </section>
  );
}
