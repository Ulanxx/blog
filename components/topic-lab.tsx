"use client";

import { useState } from "react";
import { audit, gate } from "@/modules/blog/topics";
import styles from "./topics.module.css";

export function AuditLab({ en }: { en: boolean }) {
  const [misses, select] = useState(3);
  const result = audit(misses);
  return <section className={styles.lab} id="lab">
    <div>
      <h2>{en ? "Audit the quiet bookings" : "抽查没有投诉的预约"}</h2>
      <p>{en ? "Of 1,000 bookings, 20 drew complaints. We verified 12 failures among those 20. Now take a random sample of 49 from the other 980." : "1,000 单里有 20 单投诉，逐单核实后确认 12 单失败。从剩余 980 单里随机抽 49 单。"}</p>
      <label htmlFor="misses">{en ? "Failures in the sample" : "抽查发现的失败数"} <strong>{misses} / 49</strong></label>
      <input type="range" id="misses" min="0" max="49" value={misses} onChange={e => select(e.target.valueAsNumber)} />
    </div>
    <div aria-live="polite">
      {en ? "Estimated failures across all bookings" : "全部预约中的估计失败数"}
      <output>{result.total} <small>/ 1,000</small></output>
      <p>12 + ({misses} ÷ 49) × 980 = {result.total}</p>
      <p>{en ? `Only ${result.observed} failures are confirmed. ${result.projected} is an estimate for all quiet bookings, including the sample.` : `实查确认了 ${result.observed} 单失败。未投诉组估计失败 ${result.projected} 单，已包含样本。`}</p>
      {!misses && <p>{en ? "A sample can miss rare failures." : "样本中零失败仍可能漏掉低频错误。"}</p>}
    </div>
  </section>;
}

export function ReleaseLab({ en }: { en: boolean }) {
  const [duplicate, setDuplicate] = useState(true);
  const [missing, setMissing] = useState(false);
  const result = gate(duplicate, missing);
  const decisions = {
    stop: en ? "Stop" : "拦截发布",
    hold: en ? "Wait for evidence" : "等待回执",
    pilot: en ? "Limited pilot" : "小流量试跑",
  };
  return <section className={styles.lab} id="lab">
    <div>
      <h2>{en ? "Would you ship this change?" : "你会放行这一版吗？"}</h2>
      <p>{en ? "100 paired orders. Six improve and two regress. Change the risk on those two orders while keeping their scores fixed." : "100 单逐一配对，6 单修好，2 单退步。保持分数不变，只改这两单的风险记录。"}</p>
      <label><input type="checkbox" checked={duplicate} onChange={e => setDuplicate(e.target.checked)} />{en ? "Order A produced a second shipment" : "A 单生成了第二张出库单"}</label>
      <label><input type="checkbox" checked={missing} onChange={e => setMissing(e.target.checked)} />{en ? "Order B lacks a warehouse receipt" : "B 单缺少仓库回执"}</label>
    </div>
    <div aria-live="polite">
      {en ? "Correct orders" : "正确订单"} · {result.before} → {result.after} / 100
      <output>{decisions[result.decision]}</output>
      <p>{duplicate ? (en ? "Freeze new writes. Reconcile both shipment IDs before retrying." : "暂停新增写入，核对两张出库单后再决定是否重试。")
        : missing ? (en ? "Resolve the unknown write before allocating traffic." : "查清写入结果再分流，避免把未知算成安全。")
        : (en ? "Both regressions are wording errors only. Cap exposure and watch for new duplicate writes." : "两单都仅有措辞问题。限制试跑范围，监测新增重复写入。")}</p>
    </div>
  </section>;
}
