"use client";

import { useId, useState } from "react";
import { countsBelow, type Sample } from "@/modules/blog/latency";
import styles from "./post-figures.module.css";

export function LatencyChart({ samples }: { samples: Sample[] }) {
  const id = useId();
  const [limit, setLimit] = useState(800);
  const [group, setGroup] = useState("");
  const groups = Array.from(new Set(samples.map((s) => s.group)));
  const rows = samples.filter((s) => !group || group === s.group);
  const counts = countsBelow(rows, limit);
  const max = Math.max(2000, ...samples.map((s) => (Math.floor(s.times[2] / 50) + 1) * 50));
  const min = samples.some((s) => s.times[0] < 500) ? 0 : 500;
  return (
    <figure className={styles.chart} aria-labelledby={id + "-title"}>
      <figcaption id={id + "-title"}>说完指令后，有多少次能赶上？</figcaption>
      {groups.length > 1 && <div className={styles.groups} role="group" aria-label="筛选测试路线">
        {["", ...groups].map((g) => (
          <button type="button" key={g} aria-pressed={g === group} onClick={() => setGroup(g)}>
            {g || "全部"}
          </button>
        ))}
      </div>}
      <label htmlFor={id}>耗时小于 <strong>{limit}</strong> 毫秒</label>
      <input id={id} type="range" min={min} max={max} step={50} value={limit}
        aria-valuetext={limit + " 毫秒"} onChange={(e) => setLimit(e.currentTarget.valueAsNumber)} />
      <div className={styles.scale}><span>{min} ms</span><span>{max} ms</span></div>
      <div aria-live="polite" aria-atomic="true">
        {["出现确认框", "收到点击", "返回结果"].map((name, i) => (
          <div className={styles.row} key={name}>
            <span>{name}</span>
            <span className={styles.track} aria-hidden><span style={{width: counts[i] / rows.length * 100 + "%"}} /></span>
            <b>{counts[i]} / {rows.length}</b>
          </div>
        ))}
      </div>
      <div className={styles.note}>
        <span>共 {rows.length} 次 · 拖动滑块或按左右键调整</span>
        <button type="button" onClick={() => { setGroup(""); setLimit(800); }}>重置</button>
      </div>
    </figure>
  );
}
